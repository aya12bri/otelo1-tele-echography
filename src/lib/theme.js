/* light / dark theme: a tiny store shared by React and the 3D scenes */
import { useSyncExternalStore } from 'react';

const subs = new Set();
const read = () => (typeof document !== 'undefined' && document.documentElement.classList.contains('light') ? 'light' : 'dark');
let theme = read();

export const getTheme = () => theme;
export function setTheme(t) {
    theme = t;
    document.documentElement.classList.toggle('light', t === 'light');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#f6f8fb' : '#04070a');
    try { localStorage.setItem('otelo-theme-v2', t); } catch (e) { /* private mode */ }
    subs.forEach(f => f());
}
export function subscribeTheme(f) { subs.add(f); return () => subs.delete(f); }
export const useTheme = () => useSyncExternalStore(subscribeTheme, getTheme, getTheme);

/** read a CSS colour token (for canvas drawing) */
export const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
