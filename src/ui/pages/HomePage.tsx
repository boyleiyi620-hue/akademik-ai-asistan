import { useEffect, useState } from 'react';
import { useAppStore } from '../../app/store';
import { listProjects, deleteProject, putProject } from '../../storage/projectsRepo';
import type { Project } from '../../types';
import { uid } from '../../utils/id';
import { formatDate } from '../../utils/format';

export function HomePage() {
  const settings = useAppStore((s) => s.settings);
  const setView = useAppStore((s) => s.setView);
  const setCurrentProject = useAppStore((s) => s.setCurrentProject);
  const setToast = useAppStore((s) => s.setToast);
  const [projects, setProjects] = useState<Project[]>([]);
  const [topic, setTopic] = useState('');
  const [focus, setFocus] = useState('');
  const [language, setLanguage] = useState(settings.language);

  async function refresh() {
    setProjects(await listProjects());
  }

  useEffect(() => { void refresh(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const t = topic.trim();
    if (!t) return;
    const now = new Date().toISOString();
    const project: Project = {
      id: uid('prj'),
      name: t.slice(0, 80),
      topic: t,
      focus: focus.trim() || undefined,
      language,
      createdAt: now,
      updatedAt: now,
      selectedSourceIds: [],
      sources: [],
      status: 'idle',
    };
    await putProject(project);
    setCurrentProject(project);
    setTopic('');
    setFocus('');
    setToast({ kind: 'success', message: 'Proje oluşturuldu. Araştırma adımına geçebilirsiniz.' });
    setView('research');
    await refresh();
  }

  async function handleOpen(p: Project) {
    setCurrentProject(p);
    setView(p.draft ? 'draft' : p.sources.length ? 'research' : 'research');
  }

  async function handleDelete(id: string) {
    if (!confirm('Bu proje silinsin mi?')) return;
    await deleteProject(id);
    const cur = useAppStore.getState().currentProject;
    if (cur?.id === id) setCurrentProject(null);
    await refresh();
  }

  async function handleExport(p: Project) {
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${p.name.replace(/[^a-zA-Z0-9-_ ]/g, '-').slice(0, 60) || 'proje'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h1 className="text-2xl font-semibold text-slate-900">Yeni akademik taslak</h1>
        <p className="mt-1 text-sm text-slate-600">Konu girin, gerçek kaynakları bulun, seçtiklerinize dayanarak sıfırdan taslak üretin.</p>
        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="topic">Konu / araştırma sorusu *</label>
            <textarea id="topic" className="input min-h-[90px]" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Örn. Yapay zekânın yükseköğretimde değerlendirme süreçlerine etkisi" required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="language">Dil</label>
              <select id="language" className="input" value={language} onChange={(e) => setLanguage(e.target.value as 'tr' | 'en')}>
                <option value="tr">Türkçe</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="focus">Odak alanları (isteğe bağlı)</label>
              <input id="focus" className="input" value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="Örn. etik, ölçme-değerlendirme, 2020 sonrası" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className="btn-primary">Proje oluştur ve araştır</button>
            <p className="text-xs text-slate-500">Verileriniz tarayıcıda (IndexedDB) saklanır.</p>
          </div>
        </form>
      </section>

      <section className="card p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Projelerim</h2>
          <button className="btn-secondary" onClick={() => void refresh()}>Yenile</button>
        </div>
        {projects.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">Henüz proje yok.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {projects.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{p.name}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {p.language.toUpperCase()} · {p.sources.length} kaynak · {p.selectedSourceIds.length} seçili · {p.status}
                    {' · '}Güncelleme: {formatDate(p.updatedAt)}
                  </p>
                  {p.focus && <p className="mt-1 text-xs text-slate-500">Odak: {p.focus}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-primary !py-1.5" onClick={() => void handleOpen(p)}>Aç</button>
                  <button className="btn-secondary !py-1.5" onClick={() => void handleExport(p)}>JSON indir</button>
                  <button className="btn-danger !py-1.5" onClick={() => void handleDelete(p.id)}>Sil</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
