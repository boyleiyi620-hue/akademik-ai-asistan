import { Layout } from './ui/components/Layout';
import { HomePage } from './ui/pages/HomePage';
import { ResearchPage } from './ui/pages/ResearchPage';
import { DraftPage } from './ui/pages/DraftPage';
import { SettingsPage } from './ui/pages/SettingsPage';
import { useAppStore } from './app/store';

export default function App() {
  const view = useAppStore((s) => s.view);
  return (
    <Layout>
      {view === 'home' && <HomePage />}
      {view === 'research' && <ResearchPage />}
      {view === 'draft' && <DraftPage />}
      {view === 'settings' && <SettingsPage />}
    </Layout>
  );
}
