import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import { setupPWA } from './pwa/registerSW';
import { useAppStore } from './app/store';

setupPWA((apply) => {
  useAppStore.getState().setUpdateAvailable(true, apply);
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
