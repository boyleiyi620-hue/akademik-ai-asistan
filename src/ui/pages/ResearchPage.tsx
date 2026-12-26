import { useMemo, useState } from 'react';
import { useAppStore } from '../../app/store';
import { searchAllSources, type ResearchProgress } from '../../research';
import { putProject } from '../../storage/projectsRepo';
import type { Project, SourceRecord } from '../../types';
import { extractPdfText } from '../../pdf/extractText';

export function ResearchPage() {
  const project = useAppStore((s) => s.currentProject);
  const settings = useAppStore((s) => s.settings);
  const setView = useAppStore((s) => s.setView);
  const setCurrentProject = useAppStore((s) => s.setCurrentProject);
  const updateCurrentProject = useAppStore((s) => s.updateCurrentProject);
  const setBusy = useAppStore((s) => s.setBusy);
  const setToast = useAppStore((s) => s.setToast);
  const [progress, setProgress] = useState<ResearchProgress[]>([]);
  const [filter, setFilter] = useState('');
  const [extractingId, setExtractingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = project?.sources ?? [];
    if (!q) return list;
    return list.filter((s) => `${s.title} ${s.abstract ?? ''} ${s.authors.join(' ')} ${s.venue ?? ''}`.toLowerCase().includes(q));
  }, [project?.sources, filter]);

  if (!project) {
    return (
      <div className="card p-6">
        <p className="text-sm text-slate-700">Önce Ana Sayfa'dan bir proje oluşturun.</p>
        <button className="btn-primary mt-3" onClick={() => setView('home')}>Ana Sayfa</button>
      </div>
    );
  }

  async function runSearch() {
    const curProject = useAppStore.getState().currentProject;
    if (!curProject) return;
    setBusy(true, 'Kaynaklar aranıyor (OpenAlex, Semantic Scholar, arXiv, Crossref)…');
    setProgress([]);
    updateCurrentProject({ status: 'researching', statusMessage: undefined });
    try {
      const result = await searchAllSources(
        { topic: curProject.topic, focus: curProject.focus, language: curProject.language, maxResultsPerSource: settings.maxResultsPerSource },
        (p) => setProgress((prev) => {
          const next = prev.filter((x) => x.source !== p.source);
          next.push(p);
          return next;
        }),
      );
      const defaultN = Math.max(1, settings.defaultSelectedSources);
      const selectedSourceIds = result.sources.slice(0, defaultN).map((s) => s.id);
      const latest = useAppStore.getState().currentProject;
      if (!latest) return;
      const updated: Project = {
        ...latest,
        sources: result.sources,
        selectedSourceIds,
        status: result.sources.length ? 'idle' : 'error',
        statusMessage: result.sources.length ? undefined : 'Hiç kaynak bulunamadı.',
        updatedAt: new Date().toISOString(),
      };
      setCurrentProject(updated);
      await putProject(updated);
      if (result.errors.length) {
        setToast({ kind: 'info', message: `${result.sources.length} kaynak bulundu. Bazı kaynaklar hata verdi: ${result.errors.map((e) => e.source).join(', ')}` });
      } else {
        setToast({ kind: 'success', message: `${result.sources.length} kaynak bulundu.` });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Arama başarısız';
      updateCurrentProject({ status: 'error', statusMessage: msg });
      setToast({ kind: 'error', message: msg });
    } finally {
      setBusy(false);
    }
  }

  function toggle(id: string) {
    const cur = useAppStore.getState().currentProject;
    if (!cur) return;
    const has = cur.selectedSourceIds.includes(id);
    const selectedSourceIds = has ? cur.selectedSourceIds.filter((x) => x !== id) : [...cur.selectedSourceIds, id];
    const next = { ...cur, selectedSourceIds, updatedAt: new Date().toISOString() };
    setCurrentProject(next);
    void putProject(next);
  }

  function selectAll(ids: string[]) {
    const cur = useAppStore.getState().currentProject;
    if (!cur) return;
    const next = { ...cur, selectedSourceIds: ids, updatedAt: new Date().toISOString() };
    setCurrentProject(next);
    void putProject(next);
  }

  async function extractPdf(s: SourceRecord) {
    if (!s.openAccessPdfUrl) {
      setToast({ kind: 'info', message: 'Bu kaynağın açık erişim PDF bağlantısı yok.' });
      return;
    }
    setExtractingId(s.id);
    try {
      const res = await fetch(s.openAccessPdfUrl);
      if (!res.ok) throw new Error(`PDF indirilemedi (HTTP ${res.status}). CORS engeli olabilir.`);
      const buf = await res.arrayBuffer();
      const text = await extractPdfText(buf);
      if (!text) throw new Error('PDF metni çıkarılamadı (taranmış olabilir).');
      // Çıkarılan metni abstract alanına ek bağlam olarak yaz (MVP).
      const cur = useAppStore.getState().currentProject;
      if (!cur) return;
      const sources = cur.sources.map((x) => x.id === s.id ? { ...x, abstract: (x.abstract ? x.abstract + '\n\n' : '') + `[PDF metni özeti]\n${text.slice(0, 4000)}` } : x);
      const next = { ...cur, sources, updatedAt: new Date().toISOString() };
      setCurrentProject(next);
      await putProject(next);
      setToast({ kind: 'success', message: 'PDF metni çıkarıldı ve kaynak bağlamına eklendi.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PDF metni çıkarılamadı';
      setToast({ kind: 'error', message: msg });
    } finally {
      setExtractingId(null);
    }
  }

  const selectedCount = project.selectedSourceIds.length;

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Kaynak araştırma</h1>
            <p className="mt-1 text-sm text-slate-600"><span className="font-medium">Konu:</span> {project.topic}</p>
            {project.focus && <p className="text-sm text-slate-600"><span className="font-medium">Odak:</span> {project.focus}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => void runSearch()}>Kaynakları ara</button>
            <button className="btn-secondary" onClick={() => setView('draft')} disabled={selectedCount === 0}>
              Taslağa geç ({selectedCount} seçili)
            </button>
          </div>
        </div>

        {progress.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {progress.map((p) => (
              <div key={p.source} className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <div className="font-medium text-slate-800">{p.source}</div>
                <div className={p.status === 'error' ? 'text-red-700' : p.status === 'done' ? 'text-green-700' : 'text-slate-600'}>
                  {p.status === 'loading' ? 'aranıyor…' : p.status === 'done' ? `${p.count ?? 0} sonuç` : `hata: ${p.message}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Sonuçlar ({project.sources.length})</h2>
          <div className="flex flex-wrap gap-2">
            <input className="input !w-auto min-w-[220px]" placeholder="Filtrele (başlık/yazar)" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Kaynakları filtrele" />
            <button className="btn-secondary !py-1.5" onClick={() => selectAll(filtered.map((s) => s.id))}>Görünenleri seç</button>
            <button className="btn-secondary !py-1.5" onClick={() => selectAll([])}>Seçimi temizle</button>
          </div>
        </div>

        {project.sources.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">Henüz kaynak yok. "Kaynakları ara" ile başlayın.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {filtered.map((s) => {
              const selected = project.selectedSourceIds.includes(s.id);
              return (
                <li key={s.id} className={`rounded-lg border p-4 ${selected ? 'border-brand-700 bg-brand-50/40' : 'border-slate-200 bg-white'}`}>
                  <div className="flex gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-800 focus:ring-brand-700"
                      checked={selected}
                      onChange={() => toggle(s.id)}
                      aria-label={`Kaynağı seç: ${s.title}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-medium text-slate-900">{s.title}</h3>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] uppercase tracking-wide text-slate-600">{s.source}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {(s.authors.length ? s.authors.slice(0, 4).join(', ') + (s.authors.length > 4 ? ' vd.' : '') : 'Yazar bilgisi yok')}
                        {s.year ? ` · ${s.year}` : ''}
                        {s.venue ? ` · ${s.venue}` : ''}
                      </p>
                      {s.doi && <p className="mt-1 text-xs text-slate-500">DOI: {s.doi}</p>}
                      {s.abstract && <p className="mt-2 text-sm text-slate-700 line-clamp-3">{s.abstract}</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {s.url && <a className="btn-secondary !py-1 !text-xs" href={s.url} target="_blank" rel="noreferrer">Kaynağı aç</a>}
                        {s.openAccessPdfUrl && <a className="btn-secondary !py-1 !text-xs" href={s.openAccessPdfUrl} target="_blank" rel="noreferrer">PDF</a>}
                        {s.openAccessPdfUrl && (
                          <button className="btn-secondary !py-1 !text-xs" onClick={() => void extractPdf(s)} disabled={extractingId === s.id}>
                            {extractingId === s.id ? 'Çıkarılıyor…' : 'PDF metnini çıkar'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
