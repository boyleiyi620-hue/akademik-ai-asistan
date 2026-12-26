import type { Draft, DraftSectionKey, Language, ReferenceEntry, SourceRecord } from '../../types';

export function sectionLabel(key: DraftSectionKey | 'abstract' | 'title' | 'keywords', lang: Language): string {
  const tr: Record<string, string> = {
    title: 'Başlık',
    abstract: 'Özet',
    keywords: 'Anahtar Kelimeler',
    introduction: 'Giriş',
    related_work: 'İlgili Çalışmalar',
    method: 'Yöntem',
    results: 'Bulgular',
    discussion: 'Tartışma',
    conclusion: 'Sonuç',
  };
  const en: Record<string, string> = {
    title: 'Title',
    abstract: 'Abstract',
    keywords: 'Keywords',
    introduction: 'Introduction',
    related_work: 'Related Work',
    method: 'Method',
    results: 'Results',
    discussion: 'Discussion',
    conclusion: 'Conclusion',
  };
  return (lang === 'tr' ? tr : en)[key] || key;
}

export function formatSourceForPrompt(s: SourceRecord, index: number): string {
  const authors = s.authors.length ? s.authors.join(', ') : (s.source === 'arxiv' ? 'arXiv authors' : 'Unknown');
  const year = s.year ?? 'n.d.';
  const venue = s.venue ? ` ${s.venue}.` : '';
  const doi = s.doi ? ` DOI: ${s.doi}.` : '';
  const url = s.url ? ` URL: ${s.url}.` : '';
  const abstract = s.abstract ? `\n   Abstract: ${s.abstract.slice(0, 800)}` : '';
  return `[S${index}] ${authors} (${year}). ${s.title}.${venue}${doi}${url}${abstract}`;
}

export function buildSourcesBlock(sources: SourceRecord[]): string {
  return sources.map((s, i) => formatSourceForPrompt(s, i + 1)).join('\n\n');
}

export function buildSystemPrompt(lang: Language): string {
  if (lang === 'tr') {
    return [
      'Sen akademik yazım konusunda dikkatli bir araştırma asistanısın.',
      'SADECE kullanıcı tarafından sağlanan kaynak listesindeki bilgileri kullan.',
      'Listede olmayan hiçbir kaynağı, yazarı, DOI\'yi veya bulguyu uydurma; atıf uydurma kesinlikle yasaktır.',
      'Metin içinde atıf verirken [S1], [S2] biçiminde kaynak kimliklerini kullan.',
      'Türkçe, akademik ve tarafsız bir dil kullan.',
      'Çıktıyı düz metin (Markdown başlığı olmadan) ver; bölüm başlığını tekrar yazma.',
      'Somut, temkinli ve kanıta dayalı yaz; abartılı genellemelerden kaçın.',
    ].join(' ');
  }
  return [
    'You are a careful academic writing assistant.',
    'Use ONLY the information from the source list provided by the user.',
    'Do not invent any sources, authors, DOIs, or findings not in the list; fabricated citations are strictly forbidden.',
    'When citing in-text, use source IDs in the form [S1], [S2].',
    'Write in clear, neutral academic English.',
    'Return plain text (no Markdown heading); do not repeat the section title.',
    'Be specific, cautious, and evidence-based; avoid overgeneralization.',
  ].join(' ');
}

export function buildSectionPrompt(params: {
  lang: Language;
  topic: string;
  focus?: string;
  section: DraftSectionKey | 'abstract' | 'title' | 'keywords';
  sources: SourceRecord[];
  draftSoFar?: Partial<Draft>;
  instruction?: string;
}): string {
  const { lang, topic, focus, section, sources, draftSoFar, instruction } = params;
  const srcBlock = buildSourcesBlock(sources);
  const contextParts: string[] = [];
  if (draftSoFar?.title) contextParts.push(`Title: ${draftSoFar.title}`);
  if (draftSoFar?.abstract) contextParts.push(`Abstract: ${draftSoFar.abstract}`);
  if (draftSoFar?.introduction) contextParts.push(`Introduction (summary context): ${draftSoFar.introduction.slice(0, 800)}`);
  if (draftSoFar?.related_work && section !== 'related_work') contextParts.push(`Related Work (summary context): ${draftSoFar.related_work.slice(0, 600)}`);
  const context = contextParts.length ? `\n\nCurrent draft context:\n${contextParts.join('\n\n')}` : '';

  const sectionGuidance: Record<string, { tr: string; en: string }> = {
    title: {
      tr: 'Konuyu ve seçili kaynakların odağını yansıtan, özgün ve bilgilendirici bir Türkçe makale başlığı üret. Yalnızca başlık metnini döndür.',
      en: 'Produce a single informative academic title reflecting the topic and selected sources. Return only the title text.',
    },
    keywords: {
      tr: '5-7 anahtar kelime üret. Virgülle ayırarak tek satır döndür.',
      en: 'Produce 5-7 keywords. Return a single comma-separated line.',
    },
    abstract: {
      tr: '150-250 kelimelik yapılandırılmamış bir özet yaz. Amaç, kapsam, yöntem yaklaşımı, beklenen/özet bulgular ve sonucu kapsasın. [S#] atıfları kullan.',
      en: 'Write an unstructured abstract of 150-250 words covering aim, scope, approach, key findings/synthesis, and conclusion. Use [S#] citations.',
    },
    introduction: {
      tr: 'Giriş bölümünü yaz (yaklaşık 400-700 kelime). Problemi, bağlamı, çalışmanın amacını ve katkısını açıkla. İddiaları [S#] ile destekle.',
      en: 'Write the Introduction (about 400-700 words). Explain the problem, context, aim, and contribution. Support claims with [S#].',
    },
    related_work: {
      tr: 'İlgili Çalışmalar bölümünü yaz (yaklaşık 400-700 kelime). Seçili kaynakları tematik olarak grupla, benzerlik/farkları tartış. Her önemli iddiada [S#] kullan.',
      en: 'Write the Related Work section (about 400-700 words). Group selected sources thematically and discuss similarities/differences. Use [S#] for key claims.',
    },
    method: {
      tr: 'Yöntem bölümünü yaz (yaklaşık 300-600 kelime). Bu bir literatür/sentez taslağı olduğundan, kaynak seçimi, dahil etme mantığı ve sentez yaklaşımını açıkla. [S#] ile kaynaklara atıf yap.',
      en: 'Write the Method section (about 300-600 words). Since this is a literature/synthesis draft, describe source selection, inclusion rationale, and synthesis approach. Cite sources with [S#].',
    },
    results: {
      tr: 'Bulgular/Sentez bölümünü yaz (yaklaşık 400-700 kelime). Seçili kaynaklardan çıkan ana bulguları ve temaları sentezle. Uydurma sayı/veri üretme; yalnızca kaynaklarda desteklenen noktaları yaz. [S#] kullan.',
      en: 'Write the Results/Synthesis section (about 400-700 words). Synthesize main findings and themes from the selected sources. Do not fabricate numbers/data; only report points supported by sources. Use [S#].',
    },
    discussion: {
      tr: 'Tartışma bölümünü yaz (yaklaşık 350-600 kelime). Bulguların anlamını, sınırlılıkları ve literatürle ilişkisini tartış. [S#] kullan.',
      en: 'Write the Discussion section (about 350-600 words). Discuss implications, limitations, and relation to the literature. Use [S#].',
    },
    conclusion: {
      tr: 'Sonuç bölümünü yaz (yaklaşık 200-350 kelime). Ana çıkarımları özetle ve gelecek çalışma önerilerini belirt. [S#] kullan.',
      en: 'Write the Conclusion (about 200-350 words). Summarize key takeaways and suggest future work. Use [S#].',
    },
  };

  const guide = sectionGuidance[section][lang];
  const focusLine = focus ? (lang === 'tr' ? `\nOdak: ${focus}` : `\nFocus: ${focus}`) : '';
  const instr = instruction ? (lang === 'tr' ? `\nEk kullanıcı talimatı: ${instruction}` : `\nAdditional user instruction: ${instruction}`) : '';

  return [
    lang === 'tr' ? `Konu: ${topic}` : `Topic: ${topic}`,
    focusLine,
    instr,
    context,
    '',
    lang === 'tr' ? 'İzinli kaynak listesi (yalnızca bunları kullan):' : 'Allowed source list (use only these):',
    srcBlock,
    '',
    lang === 'tr' ? `Görev: ${sectionLabel(section, lang)} bölümünü üret.` : `Task: produce the ${sectionLabel(section, lang)} section.`,
    guide,
  ].join('\n');
}

export function buildReferences(sources: SourceRecord[]): ReferenceEntry[] {
  // APA 7 - gerçek kaynak kayıtlarından deterministik üretim (LLM'e bırakılmaz).
  return sources.map((s) => {
    const authors = formatApaAuthors(s.authors);
    const year = s.year ? `(${s.year}).` : '(n.d.).';
    const title = s.title.endsWith('.') ? s.title : `${s.title}.`;
    const venue = s.venue ? ` ${italicPlain(s.venue)}.` : '';
    const doi = s.doi ? ` https://doi.org/${s.doi}` : (s.url ? ` ${s.url}` : '');
    const apa = `${authors} ${year} ${title}${venue}${doi}`.replace(/\s+/g, ' ').trim();
    return { id: s.id, apa, doi: s.doi, url: s.url };
  });
}

function italicPlain(s: string): string {
  // PDF/PPTX düz metin üretecek; markdown italik işareti kullanmıyoruz.
  return s;
}

function formatApaAuthors(authors: string[]): string {
  if (!authors.length) return 'Unknown';
  const formatted = authors.map(formatOneAuthor);
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`;
  if (formatted.length <= 20) {
    const allButLast = formatted.slice(0, -1).join(', ');
    const last = formatted[formatted.length - 1];
    return `${allButLast}, & ${last}`;
  }
  // 21+ authors: first 19, ..., last
  const first19 = formatted.slice(0, 19).join(', ');
  const last = formatted[formatted.length - 1];
  return `${first19}, ... ${last}`;
}

function formatOneAuthor(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Unknown';
  // "Last, First" zaten biçimliyse dokunma
  if (clean.includes(',') && clean.split(',').length === 2) return clean;
  const parts = clean.split(' ');
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const initials = parts.slice(0, -1).map((p) => (p ? `${p[0].toUpperCase()}.` : '')).filter(Boolean).join(' ');
  return initials ? `${last}, ${initials}` : last;
}
