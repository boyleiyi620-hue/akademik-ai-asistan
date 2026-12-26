import type { AppSettings } from '../../types';
import type { LLMClient } from './types';
import { GeminiClient } from './geminiClient';
import { OpenAICompatibleClient } from './openaiCompatibleClient';

export function createLlmClient(settings: AppSettings): LLMClient {
  if (settings.provider === 'openai-compatible') {
    return new OpenAICompatibleClient(settings.openAiCompatibleBaseUrl, settings.openAiCompatibleApiKey);
  }
  return new GeminiClient(settings.geminiApiKey);
}

export function getModelName(settings: AppSettings): string {
  return settings.provider === 'openai-compatible'
    ? settings.openAiCompatibleModel
    : settings.geminiModel;
}
