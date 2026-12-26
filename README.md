# Akademik AI Asistanı (MVP)

Tarayıcıda çalışan (backend'siz) bir Akademik AI Asistanı. Konu girersiniz, uygulama **gerçek akademik kaynakları** arar (OpenAlex, Semantic Scholar, arXiv, Crossref), seçtiğiniz kaynaklara dayanarak **sıfırdan akademik taslak** üretir, PDF ve PPTX olarak dışa aktarır. PWA olarak kurulabilir; uygulama kabuğu çevrimdışı açılır.

## Öne çıkan özellikler

- **Tamamen client-side:** Sunucu yok. Tüm mantık tarayıcıda çalışır.
- **Gerçek kaynaklar:** 4 akademik API paralel sorgulanır, DOI'ye göre tekilleştirilir. Uydurma atıf yok.
- **LLM:** Google Gemini API (ücretsiz katman) varsayılan. API anahtarı yalnızca `localStorage`'da tutulur, repoya girmez.
- **OpenAI-uyumlu alternatif:** Ayarlardan base URL + API key + model girerek OpenAI-uyumlu bir uç noktaya bağlanabilirsiniz.
- **PDF dışa aktarma:** `pdf-lib` ile metin tabanlı (vektör) PDF, gömülü Unicode font (DejaVu Sans) ile Türkçe karakter desteği.
- **PPTX dışa aktarma:** `PptxGenJS` ile sunum.
- **PWA:** `vite-plugin-pwa` (Workbox) ile installable + offline app shell. Yeni sürüm geldiğinde güncelleme bildirimi.
- **Depolama:** Projeler/taslaklar/kaynaklar IndexedDB'de; ayarlar ve API anahtarı localStorage'da.

## Klasör yapısı

```text
src/
  app/            # Zustand store, view navigasyonu
  research/       # Kaynak adapter'ları (openalex, semanticscholar, arxiv, crossref), dedupe, rank
  draft/          # LLM istemcisi (Gemini + OpenAI-uyumlu), prompt şablonları, bölüm bölüm üretim
  export/         # pdf.ts (pdf-lib), pptx.ts (PptxGenJS), gömülü font
  pdf/            # pdfjs-dist ile PDF metin çıkarma
  storage/        # IndexedDB (idb) proje deposu, localStorage ayarlar
  ui/             # Sayfalar ve bileşenler
  pwa/            # Service worker kaydı / güncelleme akışı
  utils/          # retry, id, format yardımcıları
  types/          # Ortak TypeScript tipleri
```

## Kurulum

Gereksinim: Node.js 18+ (önerilen 20+).

```bash
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:5173` adresinde açılır.

## Gemini API anahtarı alma

1. [Google AI Studio](https://aistudio.google.com/) adresine gidin.
2. Google hesabınızla giriş yapın.
3. **Get API key** / **API anahtarı oluştur** adımından ücretsiz bir anahtar oluşturun.
4. Uygulamada **Ayarlar** ekranına gidin, anahtarı yapıştırın ve kaydedin.

> Not: Anahtar yalnızca tarayıcınızın `localStorage` alanında saklanır. Bu repoya veya herhangi bir sunucuya yazılmaz. Ağ isteği olarak yalnızca Google Gemini API'sine gönderilir.

## Kullanım (uçtan uca)

1. **Ana Sayfa:** Konuyu, dili (TR/EN) ve isteğe bağlı odak alanını girin; "Proje oluştur" deyin.
2. **Araştırma:** "Kaynakları ara" ile OpenAlex/Semantic Scholar/arXiv/Crossref'ten sonuçları çekin. Gelen listeden kullanmak istediğiniz kaynakları seçin (varsayılan en alakalı ~10). İsterseniz açık erişimli PDF metnini çıkarıp bağlama ekleyin.
3. **Taslak:** "Taslak üret" ile seçili kaynaklara dayalı bölümlerin (başlık, özet, giriş, ilgili çalışmalar, yöntem, bulgular, tartışma, sonuç, kaynakça) oluşturulmasını izleyin. Her bölüm için "Bu bölümü yeniden yaz" kullanabilirsiniz.
4. **Dışa aktarma:** "PDF indir" veya "PPTX indir" ile çıktıyı alın.
5. **Projeler:** Ana sayfadan projeleri tekrar açabilir, JSON olarak dışa aktarabilir veya silebilirsiniz.

## PWA / çevrimdışı

- Uygulama kabuğu (HTML/CSS/JS/font) service worker ile önbelleğe alınır; çevrimdışı açılır.
- Araştırma ve LLM çağrıları ağ gerektirir; çevrimdışı çalışmaz.
- Yeni bir sürüm yayınlandığında uygulama içinde "Yeni sürüm hazır" bildirimi görünür.

## Geliştirme komutları

```bash
npm run dev       # geliştirme sunucusu
npm run build     # tip kontrolü + üretim derlemesi
npm run preview   # üretim derlemesini yerelde önizleme
npm run test      # vitest testleri
```

## Önemli kısıtlar ve notlar

- **Atıf doğruluğu:** Referans listesi, seçilen gerçek kaynak kayıtlarından APA 7 biçiminde deterministik üretilir. LLM'in uydurma kaynak eklemesi prompt ile engellenir; yine de akademik kullanımda çıktıyı gözden geçirin.
- **PDF metin çıkarma:** `pdfjs-dist` ile yapılır; taranmış (görsel) PDF'lerde metin çıkarılamaz (OCR yok).
- **CORS:** Bazı açık erişim PDF bağlantıları tarayıcıdan indirmeye izin vermeyebilir; bu durumda PDF metni çıkarma başarısız olabilir, kaynak yine de URL/DOI ile kullanılabilir.
- **Gizlilik:** API anahtarını paylaşmayın; tarayıcıda saklanan veriler yereldir.

## Lisans

MVP örnek proje. DejaVu Sans fontu DejaVu Fonts lisansı altındadır (bkz. https://dejavu-fonts.github.io/).
