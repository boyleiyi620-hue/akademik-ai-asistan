import type { GenerateTextOptions, LLMClient } from './types';

export class OpenAICompatibleClient implements LLMClient {
  constructor(private baseUrl: string, private apiKey: string) {}

  async generateText(options: GenerateTextOptions): Promise<string> {
    const url = `${this.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const body = {
      model: options.model,
      messages: options.messages.map((m) => ({ role: m.role, content: m.content })),
      temperature: options.temperature ?? 0.4,
      max_tokens: options.maxOutputTokens ?? 2048,
      stream: Boolean(options.onToken),
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Akademik AI Asistanı',
      },
      body: JSON.stringify(body),
      signal: options.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`LLM HTTP ${res.status}: ${text.slice(0, 300)}`);
    }

    if (!options.onToken) {
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const text = data.choices?.[0]?.message?.content?.trim() || '';
      if (!text) throw new Error('OpenRouter boş yanıt döndürdü. Ücretsiz model geçici olarak meşgul olabilir; modeli değiştirip tekrar deneyin.');
      return text;
    }

    // SSE stream
    const reader = res.body?.getReader();
    if (!reader) return '';
    const decoder = new TextDecoder();
    let full = '';
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const json = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> };
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) {
            full += delta;
            options.onToken(delta);
          }
        } catch {
          // ignore partial JSON
        }
      }
    }
    const text = full.trim();
    if (!text) throw new Error('OpenRouter boş akış döndürdü. Ücretsiz model geçici olarak meşgul olabilir; tekrar deneyin.');
    return text;
  }
}
