import { describe, it, expect } from 'vitest';
import { buildReferences } from '../../src/draft/prompts/templates';
import type { SourceRecord } from '../../src/types';

const src: SourceRecord = {
  id: 's1',
  title: 'A Great Paper',
  authors: ['Jane Doe', 'John Smith'],
  year: 2023,
  venue: 'Journal of Tests',
  doi: '10.1000/xyz',
  url: 'https://example.com',
  source: 'crossref',
  fetchedAt: new Date().toISOString(),
};

describe('buildReferences', () => {
  it('builds APA-like reference from real record', () => {
    const refs = buildReferences([src]);
    expect(refs).toHaveLength(1);
    expect(refs[0].apa).toContain('Doe, J.');
    expect(refs[0].apa).toContain('(2023).');
    expect(refs[0].apa).toContain('A Great Paper.');
    expect(refs[0].apa).toContain('https://doi.org/10.1000/xyz');
    expect(refs[0].id).toBe('s1');
  });

  it('handles missing year/authors', () => {
    const refs = buildReferences([{ ...src, authors: [], year: undefined, doi: undefined }]);
    expect(refs[0].apa).toContain('Unknown');
    expect(refs[0].apa).toContain('(n.d.).');
  });
});
