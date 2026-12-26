import type { AppSettings, Draft, DraftSectionKey, SourceRecord } from '../types';
import { DRAFT_SECTION_ORDER } from '../types';
import { createLlmClient, getModelName } from './llm';
import { buildReferences, buildSectionPrompt, buildSystemPrompt } from './prompts/templates';

export type DraftProgress = {
  section: DraftSectionKey | 'title' | 'abstract' | 'keywords' | 'references' | 'done';
  status: 'started' | 'streaming' | 'done' | 'error';
  text?: string;
  message?: string;
};

function parseKeywords(text: string): string[] {
  return text
    .split(/[,;\n]/)
    .map((k) => k.replace(/^[-*\d.\s]+/, '').trim())
    .filter((k) => k.length > 0)
    .slice(0, 8);
}

export async function generateDraft(params: {
  topic: string;
  focus?: string;
  language: AppSettings['language'];
  sources: SourceRecord[];
  settings: AppSettings;
  signal?: AbortSignal;
  onProgress?: (p: DraftProgress) => void;
}): Promise<Draft> {
  const { topic, focus, language, sources, settings, signal, onProgress } = params;
  const client = createLlmClient(settings);
  const model = getModelName(settings);
  const system = buildSystemPrompt(language);

  const draft: Draft = {
    title: '',
    abstract: '',
    keywords: [],
    introduction: '',
    related_work: '',
    method: '',
    results: '',
    discussion: '',
    conclusion: '',
    references: [],
    generatedAt: new Date().toISOString(),
    modelInfo: { provider: settings.provider, model },
  };

  async function runSection(section: DraftSectionKey | 'abstract' | 'title' | 'keywords'): Promise<string> {
    onProgress?.({ section, status: 'started' });
    let acc = '';
    const text = await client.generateText({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: buildSectionPrompt({ lang: language, topic, focus, section, sources, draftSoFar: draft }) },
      ],
      temperature: section === 'title' || section === 'keywords' ? 0.5 : 0.4,
      maxOutputTokens: section === 'keywords' ? 200 : section === 'title' ? 120 : 1800,
      signal,
      onToken: (chunk) => {
        acc += chunk;
        onProgress?.({ section, status: 'streaming', text: acc });
      },
    });
    onProgress?.({ section, status: 'done', text });
    return text;
  }

  // 1) Başlık
  draft.title = (await runSection('title')).replace(/^["'#\s]+|["'\s]+$/g, '').trim();
  // 2) Anahtar kelimeler
  draft.keywords = parseKeywords(await runSection('keywords'));
  // 3) Özet
  draft.abstract = await runSection('abstract');
  // 4) Bölümler sırayla (streaming + kademeli bağlam)
  for (const section of DRAFT_SECTION_ORDER) {
    const text = await runSection(section);
    draft[section] = text;
  }

  // 5) Referanslar (deterministik, LLM yok)
  onProgress?.({ section: 'references', status: 'started' });
  draft.references = buildReferences(sources);
  draft.generatedAt = new Date().toISOString();
  onProgress?.({ section: 'references', status: 'done' });

  onProgress?.({ section: 'done', status: 'done' });
  return draft;
}
