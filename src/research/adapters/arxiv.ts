import type { SourceAdapter } from './types';
import type { ResearchQuery, SourceRecord } from '../../types';
import { fetchWithRetry } from '../../utils/retry';
import { uid } from '../../utils/id';

function getText(el: Element | null, tag: string): string | undefined {
  if (!el) return undefined;
  const nodes = el.getElementsByTagName(tag);
  if (!nodes.length) return undefined;
  const t = nodes[0].textContent?.trim();
  return t || undefined;
}

function getAllTexts(el: Element, tag: string): string[] {
  const nodes = el.getElementsByTagName(tag);
  const out: string[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const t = nodes[i].textContent?.trim();
    if (t) out.push(t);
  }
  return out;
}

export const arxivAdapter: SourceAdapter = {
  name: 'arxiv',
  async search(query: ResearchQuery, signal?: AbortSignal): Promise<SourceRecord[]> {
    const q = [query.topic, query.focus].filter(Boolean).join(' ');
    // arXiv API: basit all: sorgusu; hız limiti için tek istek yapıyoruz.
    const url = new URL('https://export.arxiv.org/api/query');
    url.searchParams.set('search_query', `all:${q}`);
    url.searchParams.set('start', '0');
    url.searchParams.set('max_results', String(Math.min(query.maxResultsPerSource, 15)));
    url.searchParams.set('sortBy', 'relevance');
    url.searchParams.set('sortOrder', 'descending');

    const res = await fetchWithRetry(url.toString(), {
      signal,
      headers: { 'Accept': 'application/atom+xml' },
    }, { retries: 2, minTimeout: 3000 });
    const xml = await res.text();
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const entries = Array.from(doc.getElementsByTagName('entry'));

    return entries
      .map((entry) => {
        const title = getText(entry, 'title')?.replace(/\s+/g, ' ');
        if (!title) return null;
        const idUrl = getText(entry, 'id');
        const summary = getText(entry, 'summary')?.replace(/\s+/g, ' ');
        const published = getText(entry, 'published');
        const year = published ? Number(published.slice(0, 4)) : undefined;
        const authors = getAllTexts(entry, 'name');
        // link'lerden pdf ve abs bul
        const links = Array.from(entry.getElementsByTagName('link'));
        let pdfUrl: string | undefined;
        let absUrl: string | undefined = idUrl;
        for (const l of links) {
          const href = l.getAttribute('href') || undefined;
          const type = l.getAttribute('type') || '';
          const titleAttr = l.getAttribute('title') || '';
          if (titleAttr === 'pdf' || type === 'application/pdf') pdfUrl = href;
          if (l.getAttribute('rel') === 'alternate') absUrl = href || absUrl;
        }
        // doi varsa
        const doiRaw = getText(entry, 'arxiv:doi') || getText(entry, 'doi');
        const doi = doiRaw ? doiRaw.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '') : undefined;
        const rec: SourceRecord = {
          id: uid('src'),
          externalId: idUrl,
          title,
          authors,
          year: year && !Number.isNaN(year) ? year : undefined,
          venue: 'arXiv',
          doi,
          abstract: summary,
          url: absUrl,
          openAccessPdfUrl: pdfUrl,
          source: 'arxiv',
          fetchedAt: new Date().toISOString(),
        };
        return rec;
      })
      .filter((x): x is SourceRecord => x !== null);
  },
};
