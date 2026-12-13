import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { LangProvider } from './lib/i18n.jsx';
import App from './App.jsx';
import './styles.css';

// After a new version is deployed, a page that was already open asks for old code files that no
// longer exist: reload once to get the new version instead of showing a broken page.
const reloadOnce = () => {
    const k = 'otelo-reloaded-at';
    if (Date.now() - Number(sessionStorage.getItem(k) || 0) < 15000) return;
    sessionStorage.setItem(k, String(Date.now()));
    location.reload();
};
window.addEventListener('vite:preloadError', e => { e.preventDefault(); reloadOnce(); });
window.addEventListener('unhandledrejection', e => {
    if (/dynamically imported module|Importing a module script failed|error loading dynamically/i.test(String(e.reason && e.reason.message))) reloadOnce();
});

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <BrowserRouter>
            <LangProvider>
                <App />
            </LangProvider>
        </BrowserRouter>
    </StrictMode>
);
