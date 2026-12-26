import type { SourceAdapter } from './types';
import type { ResearchQuery, SourceRecord } from '../../types';
import { fetchWithRetry } from '../../utils/retry';
import { uid } from '../../utils/id';

function normalizeDoi(doi?: string | null): string | undefined {
  if (!doi) return undefined;
  const d = doi.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
  return d || undefined;
}

function reconstructAbstract(inverted?: Record<string, number[]> | null): string | undefined {
  if (!inverted) return undefined;
  const pairs: Array<[string, number]> = [];
  for (const [word, positions] of Object.entries(inverted)) {
    for (const pos of positions) pairs.push([word, pos]);
  }
  pairs.sort((a, b) => a[1] - b[1]);
  const text = pairs.map((p) => p[0]).join(' ').trim();
  return text || undefined;
}

export const openAlexAdapter: SourceAdapter = {
  name: 'openalex',
  async search(query: ResearchQuery, signal?: AbortSignal): Promise<SourceRecord[]> {
    const q = [query.topic, query.focus].filter(Boolean).join(' ');
    const url = new URL('https://api.openalex.org/works');
    url.searchParams.set('search', q);
    url.searchParams.set('per-page', String(Math.min(query.maxResultsPerSource, 25)));
    url.searchParams.set('sort', 'relevance_score:desc');
    url.searchParams.set('select', 'id,doi,display_name,publication_year,authorships,primary_location,abstract_inverted_index,open_access,best_oa_location');

    const res = await fetchWithRetry(url.toString(), {
      signal,
      headers: { 'Accept': 'application/json', 'User-Agent': 'AkademikAI-Asistan/0.1 (mailto:anonymous@example.com)' },
    });
    const data = (await res.json()) as {
      results?: Array<{
        id?: string;
        doi?: string | null;
        display_name?: string | null;
        publication_year?: number | null;
        authorships?: Array<{ author?: { display_name?: string | null } }>;
        primary_location?: { source?: { display_name?: string | null }; landing_page_url?: string | null } | null;
        best_oa_location?: { pdf_url?: string | null; landing_page_url?: string | null } | null;
        abstract_inverted_index?: Record<string, number[]> | null;
        open_access?: { oa_url?: string | null } | null;
      }>;
    };

    return (data.results ?? [])
      .filter((w) => w.display_name)
      .map((w) => ({
        id: uid('src'),
        externalId: w.id,
        title: w.display_name!.trim(),
        authors: (w.authorships ?? []).map((a) => a.author?.display_name?.trim()).filter((x): x is string => Boolean(x)),
        year: w.publication_year ?? undefined,
        venue: w.primary_location?.source?.display_name ?? undefined,
        doi: normalizeDoi(w.doi),
        abstract: reconstructAbstract(w.abstract_inverted_index),
        url: w.primary_location?.landing_page_url ?? w.best_oa_location?.landing_page_url ?? undefined,
        openAccessPdfUrl: w.best_oa_location?.pdf_url ?? w.open_access?.oa_url ?? undefined,
        source: 'openalex' as const,
        fetchedAt: new Date().toISOString(),
      }));
  },
};
