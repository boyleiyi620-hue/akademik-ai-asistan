import { GoogleGenerativeAI } from '@google/generative-ai';
import type { GenerateTextOptions, LLMClient } from './types';

export class GeminiClient implements LLMClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateText(options: GenerateTextOptions): Promise<string> {
    const genAI = new GoogleGenerativeAI(this.apiKey);
    const model = genAI.getGenerativeModel({
      model: options.model,
      generationConfig: {
        temperature: options.temperature ?? 0.4,
        maxOutputTokens: options.maxOutputTokens ?? 2048,
      },
    });

    const system = options.messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const nonSystem = options.messages.filter((m) => m.role !== 'system');
    // Gemini SDK expects history + last user message; we fold into a single prompt for simplicity.
    const promptParts: string[] = [];
    if (system) promptParts.push(`[SYSTEM]\n${system}\n[/SYSTEM]`);
    for (const m of nonSystem) {
      promptParts.push(`${m.role.toUpperCase()}:\n${m.content}`);
    }
    const prompt = promptParts.join('\n\n');

    try {
      if (options.onToken) {
        const result = await model.generateContentStream({ contents: [{ role: 'user', parts: [{ text: prompt }] }] });
        let full = '';
        for await (const chunk of result.stream) {
          if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
          const text = chunk.text();
          if (text) {
            full += text;
            options.onToken(text);
          }
        }
        return full.trim();
      }

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      if (!text) throw new Error('Gemini boş yanıt döndürdü; model güvenlik filtresi veya içerik politikası nedeniyle yanıt üretmemiş olabilir.');
      return text;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      const message = error instanceof Error ? error.message : String(error);
      if (/400|invalid|not found|unsupported|model/i.test(message)) {
        throw new Error(`Gemini isteği reddetti (400). Ayarlar > Gemini model alanını kontrol edin; önerilen model: gemini-2.5-flash. Ayrıntı: ${message}`);
      }
      if (/401|403|api key|permission/i.test(message)) {
        throw new Error(`Gemini API anahtarı geçersiz veya yetkisiz. Ayarlar'daki anahtarı yenileyin. Ayrıntı: ${message}`);
      }
      throw new Error(`Gemini sağlayıcısına ulaşılamadı. Ayrıntı: ${message}`);
    }
  }
}
