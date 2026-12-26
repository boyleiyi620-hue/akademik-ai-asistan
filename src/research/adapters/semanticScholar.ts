import type { SourceAdapter } from './types';
import type { ResearchQuery, SourceRecord } from '../../types';
import { fetchWithRetry } from '../../utils/retry';
import { uid } from '../../utils/id';

function normalizeDoi(doi?: string | null): string | undefined {
  if (!doi) return undefined;
  const d = doi.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
  return d || undefined;
}

export const semanticScholarAdapter: SourceAdapter = {
  name: 'semanticscholar',
  async search(query: ResearchQuery, signal?: AbortSignal): Promise<SourceRecord[]> {
    const q = [query.topic, query.focus].filter(Boolean).join(' ');
    const url = new URL('https://api.semanticscholar.org/graph/v1/paper/search');
    url.searchParams.set('query', q);
    url.searchParams.set('limit', String(Math.min(query.maxResultsPerSource, 20)));
    url.searchParams.set('fields', 'title,authors,year,venue,externalIds,abstract,url,openAccessPdf');

    const res = await fetchWithRetry(url.toString(), {
      signal,
      headers: { 'Accept': 'application/json' },
    });
    const data = (await res.json()) as {
      data?: Array<{
        paperId?: string;
        title?: string | null;
        authors?: Array<{ name?: string | null }>;
        year?: number | null;
        venue?: string | null;
        externalIds?: { DOI?: string | null; ArXiv?: string | null } | null;
        abstract?: string | null;
        url?: string | null;
        openAccessPdf?: { url?: string | null } | null;
      }>;
    };

    return (data.data ?? [])
      .filter((p) => p.title)
      .map((p) => ({
        id: uid('src'),
        externalId: p.paperId,
        title: p.title!.trim(),
        authors: (p.authors ?? []).map((a) => a.name?.trim()).filter((x): x is string => Boolean(x)),
        year: p.year ?? undefined,
        venue: p.venue || undefined,
        doi: normalizeDoi(p.externalIds?.DOI),
        abstract: p.abstract || undefined,
        url: p.url || (p.externalIds?.ArXiv ? `https://arxiv.org/abs/${p.externalIds.ArXiv}` : undefined),
        openAccessPdfUrl: p.openAccessPdf?.url || undefined,
        source: 'semanticscholar' as const,
        fetchedAt: new Date().toISOString(),
      }));
  },
};
