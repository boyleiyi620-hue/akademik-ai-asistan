import PptxGenJS from 'pptxgenjs';
import type { Draft, Language } from '../types';
import { safeFileName } from '../utils/format';

function sectionLabel(key: string, lang: Language): string {
  const tr: Record<string, string> = {
    introduction: 'Giriş',
    related_work: 'İlgili Çalışmalar',
    method: 'Yöntem',
    results: 'Bulgular / Sentez',
    discussion: 'Tartışma',
    conclusion: 'Sonuç',
  };
  const en: Record<string, string> = {
    introduction: 'Introduction',
    related_work: 'Related Work',
    method: 'Method',
    results: 'Results / Synthesis',
    discussion: 'Discussion',
    conclusion: 'Conclusion',
  };
  return (lang === 'tr' ? tr : en)[key] || key;
}

function splitBullets(text: string, max = 5): string[] {
  // Metni cümlelere bölüp kısa maddeler üret.
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9])/).map((s) => s.trim()).filter(Boolean);
  const bullets: string[] = [];
  for (const s of sentences) {
    if (bullets.length >= max) break;
    bullets.push(s.length > 180 ? s.slice(0, 177).trimEnd() + '…' : s);
  }
  if (bullets.length === 0 && cleaned) bullets.push(cleaned.slice(0, 200));
  return bullets;
}

export async function generatePptx(draft: Draft, lang: Language): Promise<Blob> {
  // PptxGenJS: tarayıcıda PPTX üretir, sunucu gerekmez.
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'Akademik AI Asistanı';
  pptx.subject = draft.title;
  pptx.title = draft.title;

  const brand = '1E3A5F';
  const muted = '475569';

  // 1) Başlık slaytı
  const s1 = pptx.addSlide();
  s1.background = { color: 'F8FAFC' };
  s1.addText(draft.title || (lang === 'tr' ? 'Akademik Taslak' : 'Academic Draft'), {
    x: 0.7, y: 1.4, w: 12, h: 1.2, fontSize: 30, bold: true, color: brand, align: 'left',
  });
  s1.addText(lang === 'tr' ? 'AI destekli akademik taslak (gerçek kaynaklara dayalı)' : 'AI-assisted academic draft (grounded in real sources)', {
    x: 0.7, y: 2.7, w: 11, h: 0.5, fontSize: 14, color: muted,
  });
  s1.addText(new Date(draft.generatedAt).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US'), {
    x: 0.7, y: 6.8, w: 3, h: 0.3, fontSize: 11, color: '64748B',
  });

  // 2) Outline
  const s2 = pptx.addSlide();
  s2.addText(lang === 'tr' ? 'İçerik' : 'Outline', { x: 0.7, y: 0.5, w: 12, h: 0.6, fontSize: 24, bold: true, color: brand });
  const outline = [
    sectionLabel('introduction', lang),
    sectionLabel('related_work', lang),
    sectionLabel('method', lang),
    sectionLabel('results', lang),
    sectionLabel('discussion', lang),
    sectionLabel('conclusion', lang),
    lang === 'tr' ? 'Kaynakça' : 'References',
  ];
  s2.addText(outline.map((t) => ({ text: t, options: { bullet: true, breakLine: true, fontSize: 18, color: '1F2937', paraSpaceAfter: 8 } })), {
    x: 1.0, y: 1.4, w: 10, h: 5.2,
  });

  // 3) Özet
  const sAbs = pptx.addSlide();
  sAbs.addText(lang === 'tr' ? 'Özet' : 'Abstract', { x: 0.7, y: 0.5, w: 12, h: 0.6, fontSize: 24, bold: true, color: brand });
  sAbs.addText(splitBullets(draft.abstract, 5).map((t) => ({ text: t, options: { bullet: true, breakLine: true, fontSize: 16, color: '1F2937', paraSpaceAfter: 6 } })), {
    x: 0.9, y: 1.4, w: 11.5, h: 5.2,
  });

  // 4) Bölüm slaytları
  const sections: Array<{ key: string; text: string }> = [
    { key: 'introduction', text: draft.introduction },
    { key: 'related_work', text: draft.related_work },
    { key: 'method', text: draft.method },
    { key: 'results', text: draft.results },
    { key: 'discussion', text: draft.discussion },
  ];
  for (const sec of sections) {
    if (!sec.text?.trim()) continue;
    const sl = pptx.addSlide();
    sl.addText(sectionLabel(sec.key, lang), { x: 0.7, y: 0.5, w: 12, h: 0.6, fontSize: 24, bold: true, color: brand });
    sl.addText(splitBullets(sec.text, 6).map((t) => ({ text: t, options: { bullet: true, breakLine: true, fontSize: 15, color: '1F2937', paraSpaceAfter: 6 } })), {
      x: 0.9, y: 1.4, w: 11.5, h: 5.2,
    });
  }

  // 5) Sonuç
  const sConc = pptx.addSlide();
  sConc.addText(sectionLabel('conclusion', lang), { x: 0.7, y: 0.5, w: 12, h: 0.6, fontSize: 24, bold: true, color: brand });
  sConc.addText(splitBullets(draft.conclusion, 5).map((t) => ({ text: t, options: { bullet: true, breakLine: true, fontSize: 16, color: '1F2937', paraSpaceAfter: 6 } })), {
    x: 0.9, y: 1.4, w: 11.5, h: 5.2,
  });

  // 6) Kaynakça (ilk 8)
  if (draft.references.length) {
    const sRef = pptx.addSlide();
    sRef.addText(lang === 'tr' ? 'Kaynakça (seçili)' : 'References (selected)', { x: 0.7, y: 0.5, w: 12, h: 0.6, fontSize: 24, bold: true, color: brand });
    const refs = draft.references.slice(0, 8).map((r) => r.apa.length > 180 ? r.apa.slice(0, 177) + '…' : r.apa);
    sRef.addText(refs.map((t) => ({ text: t, options: { bullet: true, breakLine: true, fontSize: 10.5, color: '334155', paraSpaceAfter: 4 } })), {
      x: 0.7, y: 1.3, w: 12, h: 5.8,
    });
  }

  const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
  // file name handled by caller; keep function pure
  void safeFileName;
  return blob;
}
