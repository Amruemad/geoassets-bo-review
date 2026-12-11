import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { AuthProvider } from './auth';
import './i18n';
import './styles/tokens.css';
import './styles/app.css';
import { initTheme } from './theme';

initTheme();

// Transitions start after the first paint, so the page does not animate on load.
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('motion')));

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>,
);
