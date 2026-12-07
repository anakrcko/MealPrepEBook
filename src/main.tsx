import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource/lora/latin-ext-600.css';
import '@fontsource/lora/latin-600.css';
import '@fontsource/lora/latin-ext-700.css';
import '@fontsource/lora/latin-700.css';
import '@fontsource/nunito-sans/latin-ext-400.css';
import '@fontsource/nunito-sans/latin-400.css';
import '@fontsource/nunito-sans/latin-ext-700.css';
import '@fontsource/nunito-sans/latin-700.css';
import './styles/global.css';
import { App } from './App';
import { KuvaricaProvider } from './store/Kuvarica';
import { registerSW } from 'virtual:pwa-register';

try {
  registerSW({ immediate: true, onRegisterError: () => {} });
} catch {
  /* service worker nije dostupan (npr. u ugrađenom prikazu) – aplikacija radi i bez njega */
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <KuvaricaProvider>
        <App />
      </KuvaricaProvider>
    </HashRouter>
  </React.StrictMode>,
);
