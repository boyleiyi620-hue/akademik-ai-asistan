import type { ResearchQuery, SourceRecord } from '../../types';

export interface SourceAdapter {
  name: SourceRecord['source'];
  search(query: ResearchQuery, signal?: AbortSignal): Promise<SourceRecord[]>;
}
