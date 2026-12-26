import type { SourceAdapter } from './types';
import type { ResearchQuery, SourceRecord } from '../../types';
import { fetchWithRetry } from '../../utils/retry';
import { uid } from '../../utils/id';

function normalizeDoi(doi?: string | null): string | undefined {
  if (!doi) return undefined;
  const d = doi.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
  return d || undefined;
}

function stripJats(html?: string | null): string | undefined {
  if (!html) return undefined;
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return text || undefined;
}

export const crossrefAdapter: SourceAdapter = {
  name: 'crossref',
  async search(query: ResearchQuery, signal?: AbortSignal): Promise<SourceRecord[]> {
    const q = [query.topic, query.focus].filter(Boolean).join(' ');
    const url = new URL('https://api.crossref.org/works');
    url.searchParams.set('query', q);
    url.searchParams.set('rows', String(Math.min(query.maxResultsPerSource, 20)));
    url.searchParams.set('select', 'DOI,title,author,issued,container-title,abstract,URL,link');

    const res = await fetchWithRetry(url.toString(), {
      signal,
      headers: { 'Accept': 'application/json', 'User-Agent': 'AkademikAI-Asistan/0.1 (mailto:anonymous@example.com)' },
    });
    const data = (await res.json()) as {
      message?: {
        items?: Array<{
          DOI?: string;
          title?: string[];
          author?: Array<{ given?: string; family?: string; name?: string }>;
          issued?: { 'date-parts'?: number[][] };
          'container-title'?: string[];
          abstract?: string | null;
          URL?: string;
          link?: Array<{ URL?: string; 'content-type'?: string }>;
        }>;
      };
    };

    return (data.message?.items ?? [])
      .filter((it) => it.title && it.title[0])
      .map((it) => {
        const authors = (it.author ?? []).map((a) => {
          if (a.name) return a.name.trim();
          const parts = [a.given, a.family].filter(Boolean);
          return parts.join(' ').trim();
        }).filter(Boolean);
        const year = it.issued?.['date-parts']?.[0]?.[0];
        const pdfLink = (it.link ?? []).find((l) => (l['content-type'] || '').includes('pdf'));
        return {
          id: uid('src'),
          externalId: it.DOI,
          title: it.title![0].trim(),
          authors,
          year: typeof year === 'number' ? year : undefined,
          venue: it['container-title']?.[0] || undefined,
          doi: normalizeDoi(it.DOI),
          abstract: stripJats(it.abstract),
          url: it.URL || undefined,
          openAccessPdfUrl: pdfLink?.URL || undefined,
          source: 'crossref' as const,
          fetchedAt: new Date().toISOString(),
        };
      });
  },
};
