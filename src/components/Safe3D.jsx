import { Component, useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n.jsx';

/* The 3D needs WebGL. When the browser cannot give it (hardware acceleration off, old graphics
   driver, or Chrome blocking 3D after a graphics crash), only the 3D view is replaced by a short
   message: the rest of the page keeps working. */

let gl = null, soft = false, weak = false;
export function hasWebGL() {
    if (gl !== null) return gl;
    try {
        const c = document.createElement('canvas');
        const ctx = c.getContext('webgl2') || c.getContext('webgl');
        gl = !!ctx;
        if (ctx) {
            const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
            const r = dbg ? String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
            soft = /swiftshader|basic render|llvmpipe|software|microsoft basic/i.test(r);
            // graphics built into the processor (most laptops): fine for 3D, but not for full effects at high resolution
            weak = soft || /intel|uhd|iris|radeon\(tm\) graphics|amd radeon graphics|vega \d|mali|adreno|powervr/i.test(r);
            const ext = ctx.getExtension('WEBGL_lose_context'); ext && ext.loseContext();
        }
    } catch { gl = false; }
    return gl;
}
/* true when the 3D is drawn by the processor instead of a graphics card (very slow) */
export function softwareGL() { hasWebGL(); return soft; }
/* true on graphics built into the processor (laptops, phones): lighter 3D settings */
export function weakGPU() { hasWebGL(); return weak; }

/* start the 3D only once the page text has been drawn, so a slow computer shows the text first */
function useAfterPaint() {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        let id, t;
        const go = () => { t = setTimeout(() => setReady(true), softwareGL() ? 900 : 250); };
        const idle = () => (window.requestIdleCallback ? (id = requestIdleCallback(go, { timeout: 1500 })) : go());
        if (document.readyState === 'complete') requestAnimationFrame(() => requestAnimationFrame(idle));
        else addEventListener('load', idle, { once: true });
        return () => { removeEventListener('load', idle); id && cancelIdleCallback(id); clearTimeout(t); };
    }, []);
    return ready;
}

export function No3D({ lost = false }) {
    const { t } = useLang();
    return (
        <div className="absolute inset-0 grid place-items-center p-4">
            <div className="glass-strong max-w-sm rounded-2xl p-5 text-center">
                <p className="font-semibold">{lost ? t('The 3D view stopped', 'La 3D s’est arrêtée') : t('The 3D view cannot start here', 'La 3D ne peut pas s’afficher ici')}</p>
                <p className="mt-2 text-sm leading-relaxed text-soft">
                    {t('Your browser blocks 3D (WebGL). Turn on “Use graphics acceleration” in the browser settings (System), restart the browser, then reload. The texts of the page still work.',
                        'Votre navigateur bloque la 3D (WebGL). Activez « Utiliser l’accélération graphique » dans les paramètres du navigateur (Système), redémarrez-le, puis rechargez. Les textes de la page marchent quand même.')}
                </p>
                <button onClick={() => location.reload()} className="btn btn-primary btn-sm mt-4">{t('Reload', 'Recharger')}</button>
            </div>
        </div>
    );
}

class Boundary extends Component {
    state = { err: false };
    static getDerivedStateFromError() { return { err: true }; }
    componentDidCatch(e) { console.warn('3D view failed:', e && e.message); }
    render() { return this.state.err ? <No3D /> : this.props.children; }
}

export default function Safe3D({ children }) {
    const ref = useRef();
    const [lost, setLost] = useState(false);
    const ready = useAfterPaint();
    useEffect(() => {
        let timer, canvas;
        const onLost = () => { clearTimeout(timer); timer = setTimeout(() => setLost(true), 2500); };
        const onBack = () => { clearTimeout(timer); setLost(false); };
        const find = setInterval(() => {
            canvas = ref.current && ref.current.querySelector('canvas');
            if (!canvas) return;
            clearInterval(find);
            canvas.addEventListener('webglcontextlost', onLost);
            canvas.addEventListener('webglcontextrestored', onBack);
        }, 400);
        return () => { clearInterval(find); clearTimeout(timer); if (canvas) { canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack); } };
    }, []);
    if (!hasWebGL()) return <No3D />;
    return (
        <div ref={ref} className="contents">
            {ready && <Boundary>{children}</Boundary>}
            {lost && <No3D lost />}
        </div>
    );
}

/* last safety net for the whole page: a message and a reload button instead of a blank screen */
export class PageBoundary extends Component {
    state = { err: false };
    static getDerivedStateFromError() { return { err: true }; }
    componentDidCatch(e) { console.warn('page failed:', e && e.message); }
    render() {
        if (!this.state.err) return this.props.children;
        const fr = (localStorage.getItem('otelo-lang') || navigator.language || '').startsWith('fr');
        return (
            <div className="grid min-h-screen place-items-center p-6 text-center">
                <div className="box max-w-md p-6">
                    <p className="text-lg font-semibold">{fr ? 'Cette page n’a pas pu s’afficher' : 'This page could not be shown'}</p>
                    <p className="mt-2 text-sm text-soft">{fr ? 'Rechargez la page. Si ça continue, essayez un autre navigateur.' : 'Reload the page. If it keeps happening, try another browser.'}</p>
                    <div className="mt-4 flex justify-center gap-2">
                        <button onClick={() => location.reload()} className="btn btn-primary btn-sm">{fr ? 'Recharger' : 'Reload'}</button>
                        <a href="/" className="btn btn-ghost btn-sm">{fr ? 'Accueil' : 'Home'}</a>
                    </div>
                </div>
            </div>
        );
    }
}
