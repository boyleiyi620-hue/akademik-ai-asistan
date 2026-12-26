import type { AppSettings, Draft, DraftSectionKey, SourceRecord } from '../types';
import { createLlmClient, getModelName } from './llm';
import { buildSectionPrompt, buildSystemPrompt } from './prompts/templates';

export async function regenerateSection(params: {
  section: DraftSectionKey | 'abstract' | 'title' | 'keywords';
  instruction?: string;
  topic: string;
  focus?: string;
  language: AppSettings['language'];
  sources: SourceRecord[];
  draft: Draft;
  settings: AppSettings;
  signal?: AbortSignal;
  onToken?: (text: string) => void;
}): Promise<string> {
  const { section, instruction, topic, focus, language, sources, draft, settings, signal, onToken } = params;
  const client = createLlmClient(settings);
  const model = getModelName(settings);
  const system = buildSystemPrompt(language);
  let acc = '';
  const text = await client.generateText({
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: buildSectionPrompt({ lang: language, topic, focus, section, sources, draftSoFar: draft, instruction }) },
    ],
    temperature: 0.5,
    maxOutputTokens: section === 'keywords' ? 200 : section === 'title' ? 120 : 1800,
    signal,
    onToken: (chunk) => {
      acc += chunk;
      onToken?.(acc);
    },
  });
  return text;
}
