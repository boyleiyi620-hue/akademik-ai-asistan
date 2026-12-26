import { PDFDocument, PDFFont, PDFPage, rgb, StandardFonts } from 'pdf-lib';
import type { Draft, Language } from '../types';
import fontUrl from './fonts/DejaVuSans.ttf?url';

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN = 56;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function sectionLabel(key: string, lang: Language): string {
  const tr: Record<string, string> = {
    abstract: 'Özet',
    keywords: 'Anahtar Kelimeler',
    introduction: '1. Giriş',
    related_work: '2. İlgili Çalışmalar',
    method: '3. Yöntem',
    results: '4. Bulgular / Sentez',
    discussion: '5. Tartışma',
    conclusion: '6. Sonuç',
    references: 'Kaynakça',
  };
  const en: Record<string, string> = {
    abstract: 'Abstract',
    keywords: 'Keywords',
    introduction: '1. Introduction',
    related_work: '2. Related Work',
    method: '3. Method',
    results: '4. Results / Synthesis',
    discussion: '5. Discussion',
    conclusion: '6. Conclusion',
    references: 'References',
  };
  return (lang === 'tr' ? tr : en)[key] || key;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split(/\n+/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      const width = font.widthOfTextAtSize(candidate, size);
      if (width <= maxWidth) {
        line = candidate;
      } else {
        if (line) lines.push(line);
        // Çok uzun tek kelimeyi kaba böl
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            const c2 = chunk + ch;
            if (font.widthOfTextAtSize(c2, size) <= maxWidth) chunk = c2;
            else { if (chunk) lines.push(chunk); chunk = ch; }
          }
          line = chunk;
        } else {
          line = word;
        }
      }
    }
    if (line) lines.push(line);
    lines.push(''); // paragraf arası boş satır
  }
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export async function generatePdf(draft: Draft, lang: Language): Promise<Uint8Array> {
  // pdf-lib: vektör/metin tabanlı PDF üretir; tarayıcıda çalışır, ek sunucu gerektirmez.
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(draft.title || 'Academic Draft');
  pdfDoc.setCreator('Akademik AI Asistanı');

  let font: PDFFont;
  let fontBold: PDFFont;
  try {
    const fontBytes = await fetch(fontUrl).then((r) => {
      if (!r.ok) throw new Error('Font yüklenemedi');
      return r.arrayBuffer();
    });
    // Türkçe karakter desteği için Unicode font gömülür.
    font = await pdfDoc.embedFont(fontBytes, { subset: false });
    // DejaVu Sans tek dosyada; kalın için aynı fontu kullanıp kalınlık taklidi yerine
    // bold başlıkları biraz daha büyük/aynı fontla yazıyoruz (tek TTF ile güvenli yol).
    fontBold = font;
  } catch {
    // Font yüklenemezse fallback (Türkçe karakterler bozulabilir).
    font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  }

  const pages: PDFPage[] = [];
  const addPage = (): PDFPage => {
    const p = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    pages.push(p);
    return p;
  };
  let page = addPage();
  let y = PAGE_HEIGHT - MARGIN;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN) {
      page = addPage();
      y = PAGE_HEIGHT - MARGIN;
    }
  };

  const drawLines = (lines: string[], size: number, lineHeight: number, opts?: { indent?: number; color?: ReturnType<typeof rgb> }) => {
    const indent = opts?.indent ?? 0;
    const color = opts?.color ?? rgb(0.1, 0.1, 0.1);
    for (const line of lines) {
      if (line === '') {
        y -= lineHeight * 0.5;
        continue;
      }
      ensureSpace(lineHeight);
      // sanitize: pdf-lib WinAnsi olmayan glyph'larda hata verebilir; gömülü Unicode font ile sorun olmaz.
      page.drawText(line, { x: MARGIN + indent, y, size, font, color });
      y -= lineHeight;
    }
  };

  const drawHeading = (text: string, size: number) => {
    ensureSpace(size + 16);
    const lines = wrapText(text, fontBold, size, CONTENT_WIDTH);
    for (const line of lines) {
      if (!line) continue;
      ensureSpace(size + 6);
      page.drawText(line, { x: MARGIN, y, size, font: fontBold, color: rgb(0.1, 0.2, 0.35) });
      y -= size + 6;
    }
    y -= 4;
  };

  // Başlık
  drawHeading(draft.title || 'Untitled Draft', 18);
  y -= 4;

  // Meta
  const meta = `${lang === 'tr' ? 'Oluşturulma' : 'Generated'}: ${new Date(draft.generatedAt).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US')}`;
  drawLines([meta], 9, 12, { color: rgb(0.35, 0.35, 0.35) });
  y -= 6;

  // Özet
  drawHeading(sectionLabel('abstract', lang), 12);
  drawLines(wrapText(draft.abstract, font, 10, CONTENT_WIDTH), 10, 14);
  y -= 6;

  // Anahtar kelimeler
  if (draft.keywords.length) {
    drawHeading(sectionLabel('keywords', lang), 11);
    drawLines(wrapText(draft.keywords.join(', '), font, 10, CONTENT_WIDTH), 10, 14);
    y -= 6;
  }

  const sections: Array<{ key: string; text: string }> = [
    { key: 'introduction', text: draft.introduction },
    { key: 'related_work', text: draft.related_work },
    { key: 'method', text: draft.method },
    { key: 'results', text: draft.results },
    { key: 'discussion', text: draft.discussion },
    { key: 'conclusion', text: draft.conclusion },
  ];

  for (const sec of sections) {
    if (!sec.text?.trim()) continue;
    drawHeading(sectionLabel(sec.key, lang), 12);
    drawLines(wrapText(sec.text, font, 10, CONTENT_WIDTH), 10, 14);
    y -= 6;
  }

  // Kaynakça
  if (draft.references.length) {
    drawHeading(sectionLabel('references', lang), 12);
    for (const ref of draft.references) {
      const lines = wrapText(ref.apa, font, 9.5, CONTENT_WIDTH - 18);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line === '') { y -= 6; continue; }
        ensureSpace(13);
        page.drawText(line, { x: MARGIN + (i === 0 ? 0 : 18), y, size: 9.5, font, color: rgb(0.1, 0.1, 0.1) });
        y -= 13;
      }
      y -= 4;
    }
  }

  // Sayfa numaraları
  const total = pages.length;
  for (let i = 0; i < total; i++) {
    const p = pages[i];
    const label = `${i + 1} / ${total}`;
    const size = 9;
    const w = font.widthOfTextAtSize(label, size);
    p.drawText(label, { x: (PAGE_WIDTH - w) / 2, y: 28, size, font, color: rgb(0.45, 0.45, 0.45) });
  }

  return pdfDoc.save();
}
