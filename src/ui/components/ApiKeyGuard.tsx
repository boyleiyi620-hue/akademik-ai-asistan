import { useAppStore } from '../../app/store';
import { hasApiKey } from '../../storage/settings';

export function ApiKeyGuard() {
  const settings = useAppStore((s) => s.settings);
  const setView = useAppStore((s) => s.setView);
  if (hasApiKey(settings)) return null;
  return (
    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
      <p className="font-medium">OpenRouter API anahtarı gerekli</p>
      <p className="mt-1">Ücretsiz modelle taslak üretmek için Ayarlar ekranından OpenRouter API anahtarınızı girin. Anahtar yalnızca tarayıcınızın localStorage'ında saklanır.</p>
      <button className="btn-primary mt-3" onClick={() => setView('settings')}>Ayarlar'a git</button>
    </div>
  );
}
