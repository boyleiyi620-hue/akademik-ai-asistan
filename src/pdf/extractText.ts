import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

export async function extractPdfText(source: ArrayBuffer | Uint8Array): Promise<string> {
  // pdfjs-dist: tarayıcıda PDF'ten metin çıkarmak için. Vektör PDF'lerde güvenilir, taranmış PDF'lerde OCR yok (MVP).
  const data = source instanceof Uint8Array ? source : new Uint8Array(source);
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;
  const parts: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = (content.items as Array<{ str?: string }>).map((it) => it.str ?? '').filter(Boolean);
    parts.push(strings.join(' '));
  }
  return parts.join('\n\n').replace(/\s+/g, ' ').trim();
}
