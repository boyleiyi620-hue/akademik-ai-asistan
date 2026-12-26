import { create } from 'zustand';
import type { AppSettings, Draft, Project, ResearchResult, SourceRecord } from '../types';
import { loadSettings, saveSettings, DEFAULT_SETTINGS } from '../storage/settings';
import type { View } from './navigation';

interface AppState {
  view: View;
  settings: AppSettings;
  currentProject: Project | null;
  researchResult: ResearchResult | null;
  isBusy: boolean;
  busyMessage: string;
  toast: { kind: 'info' | 'error' | 'success'; message: string } | null;
  updateAvailable: boolean;
  applyUpdate: (() => void) | null;

  setView: (view: View) => void;
  setSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
  setCurrentProject: (project: Project | null) => void;
  updateCurrentProject: (patch: Partial<Project>) => void;
  setResearchResult: (result: ResearchResult | null) => void;
  toggleSourceSelection: (sourceId: string) => void;
  setSelectedSourceIds: (ids: string[]) => void;
  setDraft: (draft: Draft) => void;
  setSources: (sources: SourceRecord[]) => void;
  setBusy: (busy: boolean, message?: string) => void;
  setToast: (toast: AppState['toast']) => void;
  setUpdateAvailable: (available: boolean, apply?: (() => void) | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  view: 'home',
  settings: loadSettings(),
  currentProject: null,
  researchResult: null,
  isBusy: false,
  busyMessage: '',
  toast: null,
  updateAvailable: false,
  applyUpdate: null,

  setView: (view) => set({ view }),
  setSettings: (patch) => {
    const next = { ...get().settings, ...patch };
    saveSettings(next);
    set({ settings: next });
  },
  resetSettings: () => {
    saveSettings(DEFAULT_SETTINGS);
    set({ settings: { ...DEFAULT_SETTINGS } });
  },
  setCurrentProject: (project) => set({ currentProject: project }),
  updateCurrentProject: (patch) => {
    const cur = get().currentProject;
    if (!cur) return;
    set({ currentProject: { ...cur, ...patch, updatedAt: new Date().toISOString() } });
  },
  setResearchResult: (result) => set({ researchResult: result }),
  toggleSourceSelection: (sourceId) => {
    const cur = get().currentProject;
    if (!cur) return;
    const has = cur.selectedSourceIds.includes(sourceId);
    const selectedSourceIds = has
      ? cur.selectedSourceIds.filter((id) => id !== sourceId)
      : [...cur.selectedSourceIds, sourceId];
    set({ currentProject: { ...cur, selectedSourceIds, updatedAt: new Date().toISOString() } });
  },
  setSelectedSourceIds: (ids) => {
    const cur = get().currentProject;
    if (!cur) return;
    set({ currentProject: { ...cur, selectedSourceIds: ids, updatedAt: new Date().toISOString() } });
  },
  setDraft: (draft) => {
    const cur = get().currentProject;
    if (!cur) return;
    set({ currentProject: { ...cur, draft, status: 'ready', updatedAt: new Date().toISOString() } });
  },
  setSources: (sources) => {
    const cur = get().currentProject;
    if (!cur) return;
    set({ currentProject: { ...cur, sources, updatedAt: new Date().toISOString() } });
  },
  setBusy: (isBusy, busyMessage = '') => set({ isBusy, busyMessage }),
  setToast: (toast) => set({ toast }),
  setUpdateAvailable: (available, apply = null) => set({ updateAvailable: available, applyUpdate: apply }),
}));
