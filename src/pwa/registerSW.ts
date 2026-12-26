import { registerSW } from 'virtual:pwa-register';

export function setupPWA(onNeedRefresh: (apply: () => void) => void): void {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      onNeedRefresh(() => {
        void updateSW(true);
      });
    },
    onOfflineReady() {
      // Uygulama kabuğu çevrimdışı hazır; sessizce geç.
      console.info('[PWA] Offline ready');
    },
  });
}
