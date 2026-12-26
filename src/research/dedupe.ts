import type { SourceRecord } from '../types';

function normTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f\u1e00-\u1eff\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstAuthorSurname(authors: string[]): string {
  if (!authors.length) return '';
  const a = authors[0].trim().toLowerCase();
  const parts = a.split(/\s+/);
  return parts[parts.length - 1] || a;
}

function normalizeDoi(doi?: string): string | undefined {
  if (!doi) return undefined;
  const d = doi.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
  return d || undefined;
}

function fallbackKey(s: SourceRecord): string {
  return `${normTitle(s.title)}|${firstAuthorSurname(s.authors)}|${s.year ?? ''}`;
}

function completenessScore(s: SourceRecord): number {
  let score = 0;
  if (s.abstract) score += 3;
  if (s.doi) score += 2;
  if (s.openAccessPdfUrl) score += 2;
  if (s.authors.length) score += 1;
  if (s.venue) score += 1;
  if (s.year) score += 1;
  return score;
}

// Aynı kaydı temsil eden kayıtları tekilleştirir.
// Öncelik: DOI. DOI yoksa normalize başlık + ilk yazar soyadı + yıl.
// Birleşirken daha "dolu" kaydı baz alır, eksik alanları diğerinden tamamlar.
export function dedupeSources(records: SourceRecord[]): SourceRecord[] {
  const byKey = new Map<string, SourceRecord>();

  for (const rec of records) {
    const doi = normalizeDoi(rec.doi);
    const key = doi ? `doi:${doi}` : `fb:${fallbackKey(rec)}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { ...rec, doi: normalizeDoi(rec.doi) });
      continue;
    }
    // Hangisi daha dolu?
    const [better, other] = completenessScore(rec) >= completenessScore(existing)
      ? [rec, existing]
      : [existing, rec];
    byKey.set(key, {
      ...better,
      externalId: better.externalId ?? other.externalId,
      authors: better.authors.length ? better.authors : other.authors,
      year: better.year ?? other.year,
      venue: better.venue ?? other.venue,
      doi: normalizeDoi(better.doi) ?? normalizeDoi(other.doi),
      abstract: better.abstract ?? other.abstract,
      url: better.url ?? other.url,
      openAccessPdfUrl: better.openAccessPdfUrl ?? other.openAccessPdfUrl,
    });
  }

  return Array.from(byKey.values());
}
