import { describe, it, expect } from 'vitest';
import { dedupeSources } from '../../src/research/dedupe';
import type { SourceRecord } from '../../src/types';

function s(partial: Partial<SourceRecord>): SourceRecord {
  return {
    id: partial.id ?? Math.random().toString(36).slice(2),
    title: partial.title ?? 'A Study',
    authors: partial.authors ?? ['Alice Smith'],
    year: partial.year ?? 2020,
    venue: partial.venue,
    doi: partial.doi,
    abstract: partial.abstract,
    url: partial.url,
    openAccessPdfUrl: partial.openAccessPdfUrl,
    source: partial.source ?? 'openalex',
    fetchedAt: new Date().toISOString(),
    externalId: partial.externalId,
  };
}

describe('dedupeSources', () => {
  it('dedupes by DOI (case/URL normalized)', () => {
    const out = dedupeSources([
      s({ id: '1', doi: '10.1000/ABC', title: 'T1', abstract: 'a' }),
      s({ id: '2', doi: 'https://doi.org/10.1000/abc', title: 'T1 longer', abstract: undefined, url: 'https://x' }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].doi).toBe('10.1000/abc');
    expect(out[0].abstract).toBe('a'); // merged from better
    expect(out[0].url).toBe('https://x');
  });

  it('dedupes by title+author+year when DOI missing', () => {
    const out = dedupeSources([
      s({ id: '1', title: 'Deep Learning in Education', authors: ['Jane Doe'], year: 2021 }),
      s({ id: '2', title: 'Deep   learning in education!', authors: ['Jane X. Doe'], year: 2021, abstract: 'has abstract' }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].abstract).toBe('has abstract');
  });

  it('keeps distinct records', () => {
    const out = dedupeSources([
      s({ title: 'Paper A', doi: '10.1/a' }),
      s({ title: 'Paper B', doi: '10.1/b' }),
    ]);
    expect(out).toHaveLength(2);
  });
});
