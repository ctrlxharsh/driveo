if (typeof window !== 'undefined') {
  (window as any).process = (window as any).process || { env: {}, versions: {}, cwd: () => '/' };
  (window as any).global = (window as any).global || window;
  if (typeof (window as any).require === 'undefined') {
    const polyfillRequire: any = () => ({});
    polyfillRequire.main = undefined;
    (window as any).require = polyfillRequire;
  }
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
