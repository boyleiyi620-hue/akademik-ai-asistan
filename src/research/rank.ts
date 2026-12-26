import type { ResearchQuery, SourceRecord } from '../types';

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f\u1e00-\u1eff\s]/gi, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

export function rankSources(sources: SourceRecord[], query: ResearchQuery): SourceRecord[] {
  const terms = new Set(tokenize([query.topic, query.focus].filter(Boolean).join(' ')));
  const scored = sources.map((s, idx) => {
    const hay = tokenize(`${s.title} ${s.abstract ?? ''} ${s.venue ?? ''}`);
    let score = 0;
    for (const t of hay) {
      if (terms.has(t)) score += 2;
    }
    // başlıkta geçen terimler daha değerli
    const titleTokens = tokenize(s.title);
    for (const t of titleTokens) {
      if (terms.has(t)) score += 3;
    }
    // daha yeni ve abstract'i olan kaynağa küçük bonus
    if (s.abstract) score += 2;
    if (s.year) score += Math.max(0, Math.min(5, (s.year - 2000) / 5));
    // stabil sıralama için orijinal index'i küçük tie-breaker olarak kullan
    return { s, score, idx };
  });
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.map((x) => x.s);
}
