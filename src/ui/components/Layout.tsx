import type { ReactNode } from 'react';
import { useAppStore } from '../../app/store';
import type { View } from '../../app/navigation';

const navItems: Array<{ view: View; label: string }> = [
  { view: 'home', label: 'Ana Sayfa' },
  { view: 'research', label: 'Araştırma' },
  { view: 'draft', label: 'Taslak' },
  { view: 'settings', label: 'Ayarlar' },
];

export function Layout({ children }: { children: ReactNode }) {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const busy = useAppStore((s) => s.isBusy);
  const busyMessage = useAppStore((s) => s.busyMessage);
  const toast = useAppStore((s) => s.toast);
  const setToast = useAppStore((s) => s.setToast);
  const updateAvailable = useAppStore((s) => s.updateAvailable);
  const applyUpdate = useAppStore((s) => s.applyUpdate);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2" href="#main">
        İçeriğe atla
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-800 text-sm font-bold text-white" aria-hidden="true">
              AI
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-900">Akademik AI Asistanı</p>
              <p className="text-xs text-slate-500">Gerçek kaynaklarla sıfırdan taslak · Tarayıcıda çalışır</p>
            </div>
          </div>
          <nav aria-label="Ana gezinme" className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <button
                key={item.view}
                onClick={() => setView(item.view)}
                className={`rounded-md px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 ${
                  view === item.view ? 'bg-brand-800 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
                aria-current={view === item.view ? 'page' : undefined}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
        {busy && (
          <div className="border-t border-brand-100 bg-brand-50 px-4 py-2 text-sm text-brand-800" role="status" aria-live="polite">
            <span className="inline-block animate-pulse">{busyMessage || 'İşleniyor…'}</span>
          </div>
        )}
        {updateAvailable && (
          <div className="flex items-center justify-between gap-3 border-t border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
            <span>Yeni sürüm hazır.</span>
            <button className="btn-secondary !py-1" onClick={() => applyUpdate?.()}>
              Güncelle
            </button>
          </div>
        )}
      </header>

      <main id="main" className="mx-auto max-w-7xl px-4 py-6">
        {children}
      </main>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm" role="status" aria-live="polite">
          <div className={`rounded-lg border px-4 py-3 shadow-lg ${toast.kind === 'error' ? 'border-red-200 bg-red-50 text-red-800' : toast.kind === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-slate-200 bg-white text-slate-800'}`}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm">{toast.message}</p>
              <button className="text-slate-500 hover:text-slate-800" onClick={() => setToast(null)} aria-label="Bildirimi kapat">×</button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
        <p>Kaynaklar OpenAlex, Semantic Scholar, arXiv ve Crossref'ten alınır. LLM yalnızca seçtiğiniz kaynaklara dayanır; yine de çıktıyı kontrol edin.</p>
      </footer>
    </div>
  );
}
