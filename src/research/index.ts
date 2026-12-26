import type { ResearchQuery, ResearchResult, SourceError, SourceRecord } from '../types';
import { openAlexAdapter } from './adapters/openalex';
import { semanticScholarAdapter } from './adapters/semanticScholar';
import { arxivAdapter } from './adapters/arxiv';
import { crossrefAdapter } from './adapters/crossref';
import { dedupeSources } from './dedupe';
import { rankSources } from './rank';

const ADAPTERS = [openAlexAdapter, semanticScholarAdapter, arxivAdapter, crossrefAdapter] as const;

export type ResearchProgress = {
  source: SourceRecord['source'];
  status: 'loading' | 'done' | 'error';
  count?: number;
  message?: string;
};

export async function searchAllSources(
  query: ResearchQuery,
  onProgress?: (p: ResearchProgress) => void,
  signal?: AbortSignal,
): Promise<ResearchResult> {
  const errors: SourceError[] = [];
  const all: SourceRecord[] = [];

  const tasks = ADAPTERS.map(async (adapter) => {
    onProgress?.({ source: adapter.name, status: 'loading' });
    try {
      const results = await adapter.search(query, signal);
      all.push(...results);
      onProgress?.({ source: adapter.name, status: 'done', count: results.length });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bilinmeyen hata';
      const status = /HTTP (\d{3})/.exec(message)?.[1];
      errors.push({ source: adapter.name, message, status: status ? Number(status) : undefined });
      onProgress?.({ source: adapter.name, status: 'error', message });
    }
  });

  await Promise.allSettled(tasks);

  const deduped = dedupeSources(all);
  const ranked = rankSources(deduped, query);

  return {
    query,
    sources: ranked,
    errors,
    completedAt: new Date().toISOString(),
  };
}
