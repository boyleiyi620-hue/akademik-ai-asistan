import { useState } from 'react';
import { useAppStore } from '../../app/store';


export function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const resetSettings = useAppStore((s) => s.resetSettings);
  const setToast = useAppStore((s) => s.setToast);
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h1 className="text-xl font-semibold text-slate-900">Ayarlar</h1>
        <p className="mt-1 text-sm text-slate-600">API anahtarınız yalnızca bu tarayıcının localStorage alanında saklanır; repoya veya sunucuya gönderilmez.</p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="provider">LLM sağlayıcı</label>
            <select id="provider" className="input" value={settings.provider} onChange={(e) => setSettings({ provider: e.target.value as 'gemini' | 'openai-compatible' })}>
              <option value="openai-compatible">OpenRouter (ücretsiz modeller)</option>
              <option value="gemini">Google Gemini</option>
            </select>
          </div>

          {settings.provider === 'gemini' ? (
            <>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="geminiKey">Gemini API anahtarı</label>
                <div className="flex gap-2">
                  <input id="geminiKey" className="input" type={showKey ? 'text' : 'password'} value={settings.geminiApiKey} onChange={(e) => setSettings({ geminiApiKey: e.target.value })} placeholder="AIza..." autoComplete="off" />
                  <button type="button" className="btn-secondary" onClick={() => setShowKey((v) => !v)} aria-label={showKey ? 'Anahtarı gizle' : 'Anahtarı göster'}>
                    {showKey ? 'Gizle' : 'Göster'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-500">Anahtar almak için Google AI Studio'da ücretsiz bir anahtar oluşturun.</p>
              </div>
              <div>
                <label className="label" htmlFor="geminiModel">Gemini model</label>
                <input id="geminiModel" className="input" value={settings.geminiModel} onChange={(e) => setSettings({ geminiModel: e.target.value })} placeholder="gemini-1.5-flash" />
              </div>
            </>
          ) : (
            <>
              <div>
                  <label className="label" htmlFor="oaiBase">OpenRouter Base URL</label>
                  <input id="oaiBase" className="input" value={settings.openAiCompatibleBaseUrl} onChange={(e) => setSettings({ openAiCompatibleBaseUrl: e.target.value })} placeholder="https://openrouter.ai/api/v1" />
              </div>
              <div>
                  <label className="label" htmlFor="oaiKey">OpenRouter API anahtarı</label>
                <input id="oaiKey" className="input" type={showKey ? 'text' : 'password'} value={settings.openAiCompatibleApiKey} onChange={(e) => setSettings({ openAiCompatibleApiKey: e.target.value })} placeholder="sk-..." autoComplete="off" />
              </div>
              <div>
                <label className="label" htmlFor="oaiModel">Model</label>
                  <input id="oaiModel" className="input" value={settings.openAiCompatibleModel} onChange={(e) => setSettings({ openAiCompatibleModel: e.target.value })} placeholder="openrouter/free" />
                  <p className="mt-1 text-xs text-slate-500">Ücretsiz yönlendirici: <code>openrouter/free</code>. OpenRouter hesabından ücretsiz API anahtarı oluşturun.</p>
              </div>
              <div className="flex items-end">
                <button type="button" className="btn-secondary" onClick={() => setShowKey((v) => !v)}>{showKey ? 'Anahtarı gizle' : 'Anahtarı göster'}</button>
              </div>
            </>
          )}

          <div>
            <label className="label" htmlFor="lang">Varsayılan dil</label>
            <select id="lang" className="input" value={settings.language} onChange={(e) => setSettings({ language: e.target.value as 'tr' | 'en' })}>
              <option value="tr">Türkçe</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="maxPerSource">Kaynak başına maksimum sonuç</label>
            <input id="maxPerSource" className="input" type="number" min={3} max={25} value={settings.maxResultsPerSource} onChange={(e) => setSettings({ maxResultsPerSource: Math.max(3, Math.min(25, Number(e.target.value) || 10)) })} />
          </div>
          <div>
            <label className="label" htmlFor="defaultSel">Varsayılan seçili kaynak sayısı</label>
            <input id="defaultSel" className="input" type="number" min={1} max={25} value={settings.defaultSelectedSources} onChange={(e) => setSettings({ defaultSelectedSources: Math.max(1, Math.min(25, Number(e.target.value) || 10)) })} />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => { resetSettings(); setToast({ kind: 'success', message: 'Ayarlar varsayılana döndürüldü (API anahtarı da temizlendi).' }); }}>
            Varsayılanlara dön
          </button>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-base font-semibold text-slate-900">Gizlilik ve çalışma şekli</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>Uygulama tamamen tarayıcıda çalışır; arka uç sunucusu yoktur.</li>
          <li>API anahtarınız yalnızca localStorage'da tutulur ve yalnızca seçtiğiniz sağlayıcıya istek atarken kullanılır.</li>
          <li>Projeler ve taslaklar tarayıcınızdaki IndexedDB'de saklanır.</li>
          <li>Araştırma sorguları OpenAlex, Semantic Scholar, arXiv ve Crossref API'lerine gönderilir.</li>
          <li>LLM, yalnızca seçtiğiniz kaynakların özetlerine dayanarak taslak üretir; referanslar kaynak kayıtlarından APA 7 formatında oluşturulur.</li>
        </ul>
      </section>
    </div>
  );
}
