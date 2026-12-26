import { describe, it, expect } from 'vitest';
import { rankSources } from '../../src/research/rank';
import type { ResearchQuery, SourceRecord } from '../../src/types';

function s(title: string, abstract?: string, year?: number): SourceRecord {
  return { id: title, title, authors: ['A'], year, abstract, source: 'openalex', fetchedAt: new Date().toISOString() };
}

describe('rankSources', () => {
  it('ranks title-matching sources higher', () => {
    const q: ResearchQuery = { topic: 'machine learning education', language: 'en', maxResultsPerSource: 10 };
    const ranked = rankSources([
      s('Cooking recipes', 'food and kitchen'),
      s('Machine learning in education', 'a study'),
      s('Machine learning for healthcare', 'medical'),
    ], q);
    expect(ranked[0].title).toBe('Machine learning in education');
  });
});
