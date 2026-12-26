export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GenerateTextOptions {
  model: string;
  messages: LlmMessage[];
  temperature?: number;
  maxOutputTokens?: number;
  signal?: AbortSignal;
  onToken?: (chunk: string) => void;
}

export interface LLMClient {
  generateText(options: GenerateTextOptions): Promise<string>;
}
