export type Language = 'tr' | 'en';
export type ProviderKind = 'gemini' | 'openai-compatible';

export interface AppSettings {
  provider: ProviderKind;
  geminiApiKey: string; // Yalnızca localStorage'da saklanır, repoya girmez
  geminiModel: string;
  openAiCompatibleBaseUrl: string;
  openAiCompatibleApiKey: string;
  openAiCompatibleModel: string;
  language: Language;
  maxResultsPerSource: number;
  defaultSelectedSources: number;
}

export type SourceOrigin = 'openalex' | 'semanticscholar' | 'arxiv' | 'crossref';

export interface SourceRecord {
  id: string;
  externalId?: string;
  title: string;
  authors: string[];
  year?: number;
  venue?: string;
  doi?: string; // normalize: lowercase, "https://doi.org/" prefixsiz
  abstract?: string;
  url?: string;
  openAccessPdfUrl?: string;
  source: SourceOrigin;
  fetchedAt: string;
}

export interface ResearchQuery {
  topic: string;
  focus?: string;
  language: Language;
  maxResultsPerSource: number;
}

export interface SourceError {
  source: SourceOrigin;
  message: string;
  status?: number;
}

export interface ResearchResult {
  query: ResearchQuery;
  sources: SourceRecord[];
  errors: SourceError[];
  completedAt: string;
}

export type DraftSectionKey =
  | 'introduction'
  | 'related_work'
  | 'method'
  | 'results'
  | 'discussion'
  | 'conclusion';

export const DRAFT_SECTION_ORDER: DraftSectionKey[] = [
  'introduction',
  'related_work',
  'method',
  'results',
  'discussion',
  'conclusion',
];

export interface ReferenceEntry {
  id: string; // SourceRecord.id
  apa: string;
  doi?: string;
  url?: string;
}

export interface Draft {
  title: string;
  abstract: string;
  keywords: string[];
  introduction: string;
  related_work: string;
  method: string;
  results: string;
  discussion: string;
  conclusion: string;
  references: ReferenceEntry[];
  generatedAt: string;
  modelInfo: { provider: ProviderKind; model: string };
}

export type ProjectStatus = 'idle' | 'researching' | 'drafting' | 'ready' | 'error';

export interface Project {
  id: string;
  name: string;
  topic: string;
  focus?: string;
  language: Language;
  createdAt: string;
  updatedAt: string;
  selectedSourceIds: string[];
  sources: SourceRecord[];
  draft?: Draft;
  status: ProjectStatus;
  statusMessage?: string;
}
