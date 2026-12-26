import type { AppSettings } from '../types';

const KEY = 'aia:settings';

export const DEFAULT_SETTINGS: AppSettings = {
  provider: 'openai-compatible',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  openAiCompatibleBaseUrl: 'https://openrouter.ai/api/v1',
  openAiCompatibleApiKey: '',
  openAiCompatibleModel: 'openrouter/free',
  language: 'tr',
  maxResultsPerSource: 10,
  defaultSelectedSources: 10,
};

export function loadSettings(): AppSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const legacyGeminiDefault = parsed.provider === 'gemini'
      && !parsed.geminiApiKey
      && !parsed.openAiCompatibleBaseUrl
      && !parsed.openAiCompatibleModel;
    return legacyGeminiDefault ? { ...DEFAULT_SETTINGS, ...parsed, ...{
      provider: 'openai-compatible' as const,
      openAiCompatibleBaseUrl: DEFAULT_SETTINGS.openAiCompatibleBaseUrl,
      openAiCompatibleModel: DEFAULT_SETTINGS.openAiCompatibleModel,
    } } : { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}

export function updateSettings(patch: Partial<AppSettings>): AppSettings {
  const next = { ...loadSettings(), ...patch };
  saveSettings(next);
  return next;
}

export function hasApiKey(settings: AppSettings): boolean {
  if (settings.provider === 'gemini') return settings.geminiApiKey.trim().length > 0;
  return settings.openAiCompatibleApiKey.trim().length > 0 && settings.openAiCompatibleBaseUrl.trim().length > 0;
}
