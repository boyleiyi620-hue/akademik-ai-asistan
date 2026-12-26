import { useMemo, useState } from 'react';
import { useAppStore } from '../../app/store';
import { hasApiKey } from '../../storage/settings';
import { ApiKeyGuard } from '../components/ApiKeyGuard';
import { generateDraft, type DraftProgress } from '../../draft/generateDraft';
import { regenerateSection } from '../../draft/regenerateSection';
import { putProject } from '../../storage/projectsRepo';
import { generatePdf } from '../../export/pdf';
import { generatePptx } from '../../export/pptx';
import type { Draft, DraftSectionKey, Project } from '../../types';
import { DRAFT_SECTION_ORDER } from '../../types';
import { sectionLabel } from '../../draft/prompts/templates';
import { safeFileName } from '../../utils/format';

const SECTION_KEYS: Array<DraftSectionKey | 'abstract' | 'title' | 'keywords'> = ['title', 'abstract', 'keywords', ...DRAFT_SECTION_ORDER];

function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function DraftPage() {
  const project = useAppStore((s) => s.currentProject);
  const settings = useAppStore((s) => s.settings);
  const setView = useAppStore((s) => s.setView);
  const setCurrentProject = useAppStore((s) => s.setCurrentProject);
  const setBusy = useAppStore((s) => s.setBusy);
  const setToast = useAppStore((s) => s.setToast);
  const [progress, setProgress] = useState<DraftProgress | null>(null);
  const [regenInstruction, setRegenInstruction] = useState<Record<string, string>>({});
  const [regenBusy, setRegenBusy] = useState<string | null>(null);

  const selectedSources = useMemo(() => {
    if (!project) return [];
    const set = new Set(project.selectedSourceIds);
    return project.sources.filter((s) => set.has(s.id));
  }, [project]);

  if (!project) {
    return (
      <div className="card p-6">
        <p className="text-sm text-slate-700">Önce bir proje oluşturun.</p>
        <button className="btn-primary mt-3" onClick={() => setView('home')}>Ana Sayfa</button>
      </div>
    );
  }

  async function persist(next: typeof project) {
    if (!next) return;
    setCurrentProject(next);
    await putProject(next);
  }

  async function handleGenerate() {
    const curProject = useAppStore.getState().currentProject;
    if (!curProject) return;
    if (!hasApiKey(settings)) {
      setToast({ kind: 'error', message: 'Önce Ayarlar\'dan API anahtarını girin.' });
      setView('settings');
      return;
    }
    if (selectedSources.length === 0) {
      setToast({ kind: 'error', message: 'En az bir kaynak seçin (Araştırma ekranı).' });
      setView('research');
      return;
    }
    setBusy(true, 'Taslak üretiliyor (bölüm bölüm)…');
    setProgress(null);
    const base: Project = { ...curProject, status: 'drafting', statusMessage: undefined, updatedAt: new Date().toISOString() };
    await persist(base);
    try {
      const draft = await generateDraft({
        topic: curProject.topic,
        focus: curProject.focus,
        language: curProject.language,
        sources: selectedSources,
        settings,
        onProgress: (p) => {
          setProgress(p);
          if (p.status === 'streaming' && p.text && p.section !== 'references' && p.section !== 'done') {
            // canlı önizleme: kısmi metni taslağa yaz
            const cur = useAppStore.getState().currentProject;
            if (!cur) return;
            const partial: Draft = {
              ...(cur.draft ?? emptyDraft(settings)),
              [p.section]: p.section === 'keywords' ? p.text.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean) : p.text,
              generatedAt: new Date().toISOString(),
              modelInfo: { provider: settings.provider, model: settings.provider === 'gemini' ? settings.geminiModel : settings.openAiCompatibleModel },
            } as Draft;
            setCurrentProject({ ...cur, draft: partial, status: 'drafting' });
          }
        },
      });
      const latest = useAppStore.getState().currentProject;
      if (!latest) return;
      const next: Project = { ...latest, draft, status: 'ready', statusMessage: undefined, updatedAt: new Date().toISOString() };
      await persist(next);
      setToast({ kind: 'success', message: 'Taslak üretildi.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Taslak üretilemedi';
      setToast({ kind: 'error', message: msg });
      const latest = useAppStore.getState().currentProject;
      if (latest) await persist({ ...latest, status: 'error', statusMessage: msg });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  function emptyDraft(s = settings): Draft {
    return {
      title: '', abstract: '', keywords: [], introduction: '', related_work: '', method: '', results: '', discussion: '', conclusion: '',
      references: [], generatedAt: new Date().toISOString(),
      modelInfo: { provider: s.provider, model: s.provider === 'gemini' ? s.geminiModel : s.openAiCompatibleModel },
    };
  }

  async function handleRegen(section: DraftSectionKey | 'abstract' | 'title' | 'keywords') {
    const curProject = useAppStore.getState().currentProject;
    if (!curProject?.draft) return;
    if (!hasApiKey(settings)) { setToast({ kind: 'error', message: 'API anahtarı gerekli.' }); return; }
    setRegenBusy(section);
    try {
      const text = await regenerateSection({
        section,
        instruction: regenInstruction[section],
        topic: curProject.topic,
        focus: curProject.focus,
        language: curProject.language,
        sources: selectedSources,
        draft: curProject.draft,
        settings,
        onToken: (t) => {
          const cur = useAppStore.getState().currentProject;
          if (!cur?.draft) return;
          const updated: Draft = { ...cur.draft, [section]: section === 'keywords' ? t.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean) : t } as Draft;
          setCurrentProject({ ...cur, draft: updated });
        },
      });
      const cur = useAppStore.getState().currentProject;
      if (!cur?.draft) return;
      const updated: Draft = { ...cur.draft, [section]: section === 'keywords' ? text.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean) : text } as Draft;
      const next: Project = { ...cur, draft: updated, updatedAt: new Date().toISOString() };
      await persist(next);
      setToast({ kind: 'success', message: `${sectionLabel(section, curProject.language)} güncellendi.` });
    } catch (err) {
      setToast({ kind: 'error', message: err instanceof Error ? err.message : 'Bölüm yeniden yazılamadı' });
    } finally {
      setRegenBusy(null);
    }
  }

  async function handleExportPdf() {
    const cur = useAppStore.getState().currentProject;
    if (!cur?.draft) return;
    setBusy(true, 'PDF oluşturuluyor…');
    try {
      const bytes = await generatePdf(cur.draft, cur.language);
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }), `${safeFileName(cur.draft.title || cur.name)}.pdf`);
      setToast({ kind: 'success', message: 'PDF indirildi.' });
    } catch (err) {
      setToast({ kind: 'error', message: err instanceof Error ? err.message : 'PDF oluşturulamadı' });
    } finally {
      setBusy(false);
    }
  }

  async function handleExportPptx() {
    const cur = useAppStore.getState().currentProject;
    if (!cur?.draft) return;
    setBusy(true, 'PPTX oluşturuluyor…');
    try {
      const blob = await generatePptx(cur.draft, cur.language);
      downloadBlob(blob, `${safeFileName(cur.draft.title || cur.name)}.pptx`);
      setToast({ kind: 'success', message: 'PPTX indirildi.' });
    } catch (err) {
      setToast({ kind: 'error', message: err instanceof Error ? err.message : 'PPTX oluşturulamadı' });
    } finally {
      setBusy(false);
    }
  }

  const draft = project.draft;

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Taslak</h1>
            <p className="mt-1 text-sm text-slate-600"><span className="font-medium">Proje:</span> {project.name}</p>
            <p className="text-sm text-slate-600"><span className="font-medium">Seçili kaynak:</span> {selectedSources.length}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => void handleGenerate()} disabled={useAppStore.getState().isBusy}>
              {draft ? 'Taslağı yeniden üret' : 'Taslak üret'}
            </button>
            <button className="btn-secondary" onClick={() => void handleExportPdf()} disabled={!draft}>PDF indir</button>
            <button className="btn-secondary" onClick={() => void handleExportPptx()} disabled={!draft}>PPTX indir</button>
          </div>
        </div>
        <ApiKeyGuard />
        {progress && (
          <p className="mt-3 text-sm text-brand-800" role="status" aria-live="polite">
            Durum: {sectionLabel((progress.section === 'done' || progress.section === 'references') ? 'conclusion' : progress.section, project.language)} — {progress.status}
          </p>
        )}
        {project.status === 'error' && project.statusMessage && (
          <p className="mt-3 text-sm text-red-700">Hata: {project.statusMessage}</p>
        )}
      </section>

      {!draft ? (
        <section className="card p-6">
          <p className="text-sm text-slate-600">Henüz taslak yok. Seçili kaynaklara dayanarak taslak üretmek için "Taslak üret"e basın.</p>
          {selectedSources.length === 0 && (
            <button className="btn-secondary mt-3" onClick={() => setView('research')}>Kaynak seçmeye git</button>
          )}
        </section>
      ) : (
        <div className="space-y-4">
          {SECTION_KEYS.map((key) => {
            const value = key === 'keywords' ? draft.keywords.join(', ') : (draft[key] as string);
            if (!value) return null;
            return (
              <section key={key} className="card p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <h2 className="text-base font-semibold text-slate-900">{sectionLabel(key, project.language)}</h2>
                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[320px]">
                    <label className="sr-only" htmlFor={`regen-${key}`}>Yeniden yazma talimatı</label>
                    <input id={`regen-${key}`} className="input !py-1.5 text-xs" placeholder="İsteğe bağlı talimat (örn. daha kısa yaz)" value={regenInstruction[key] ?? ''} onChange={(e) => setRegenInstruction((p) => ({ ...p, [key]: e.target.value }))} />
                    <button className="btn-secondary !py-1.5 !text-xs" onClick={() => void handleRegen(key)} disabled={regenBusy === key}>
                      {regenBusy === key ? 'Yazılıyor…' : 'Bu bölümü yeniden yaz'}
                    </button>
                  </div>
                </div>
                <div className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-800">{value}</div>
              </section>
            );
          })}

          <section className="card p-5">
            <h2 className="text-base font-semibold text-slate-900">{project.language === 'tr' ? 'Kaynakça (APA 7)' : 'References (APA 7)'}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-800">
              {draft.references.map((r) => (
                <li key={r.id}>
                  {r.apa}{' '}
                  {r.doi && <a className="text-brand-700 underline" href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer">DOI</a>}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-slate-500">Referanslar seçtiğiniz gerçek kaynak kayıtlarından otomatik biçimlendi; LLM tarafından uydurulmadı.</p>
          </section>
        </div>
      )}
    </div>
  );
}
