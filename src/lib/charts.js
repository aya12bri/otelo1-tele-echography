/* Small canvas chart helper (dark HUD theme): axes, grid, lines, markers, direct labels and a hover tooltip. */
import { fmt } from './i18n.jsx';

const DARK = {
    text: '#c3cdd8', muted: '#8a98a8', grid: 'rgba(255,255,255,0.07)', axis: 'rgba(255,255,255,0.28)',
    cyan: '#4de8ff', orange: '#ff9f43', violet: '#a78bfa', red: '#ff4d5e', white: '#ffffff', surface: '#0a1016'
};
const LIGHT = {
    text: '#3a4b5c', muted: '#5b6b7b', grid: 'rgba(12,28,44,0.08)', axis: 'rgba(12,28,44,0.35)',
    cyan: '#0891b2', orange: '#ea580c', violet: '#7c3aed', red: '#e11d48', white: '#0b1824', surface: '#ffffff'
};
/** chart colours for the current theme (read at draw time) */
export const C = new Proxy({}, { get: (_, k) => (document.documentElement.classList.contains('light') ? LIGHT : DARK)[k] });

function setup(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!cv.dataset.ratio) cv.dataset.ratio = cv.height / cv.width;
    const w = cv.clientWidth || cv.parentElement.clientWidth;
    if (!w) return null;
    const h = Math.round(w * Math.max(+cv.dataset.ratio, w < 560 ? 0.62 : 0));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    cv.style.height = h + 'px';
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    return { g, w, h };
}

export function chart(cv, o, lang = 'en') {
    const s = cv && setup(cv);
    if (!s) return;
    const { g, w, h } = s;
    const narrow = w < 420;
    const pad = { l: 50, r: o.padR ?? 18, t: 16, b: 44 };
    const X = v => pad.l + (v - o.x[0]) / (o.x[1] - o.x[0]) * (w - pad.l - pad.r);
    const Y = v => h - pad.b - (v - o.y[0]) / (o.y[1] - o.y[0]) * (h - pad.t - pad.b);
    g.font = '11px "JetBrains Mono Variable", ui-monospace, monospace';
    g.lineWidth = 1;
    g.strokeStyle = C.grid; g.fillStyle = C.muted;
    o.yt.forEach(v => {
        g.beginPath(); g.moveTo(pad.l, Y(v)); g.lineTo(w - pad.r, Y(v)); g.stroke();
        g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(fmt(v, o.yd ?? 1, lang), pad.l - 8, Y(v));
    });
    o.xt.filter((v, i) => !narrow || i % 2 === 0 || o.xt.length < 6).forEach(v => {
        g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(fmt(v, 0, lang), X(v), h - pad.b + 8);
    });
    if (o.zero) { g.strokeStyle = C.axis; g.beginPath(); g.moveTo(pad.l, Y(0)); g.lineTo(w - pad.r, Y(0)); g.stroke(); }
    g.font = '12px "Inter Variable", sans-serif';
    g.fillStyle = C.muted; g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.fillText(o.xl, pad.l + (w - pad.l - pad.r) / 2, h - 4);
    g.save(); g.translate(12, pad.t + (h - pad.t - pad.b) / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText(o.yl, 0, 0); g.restore();
    g.save();
    g.beginPath(); g.rect(pad.l, pad.t - 2, w - pad.l - pad.r, h - pad.t - pad.b + 4); g.clip();
    (o.hlines || []).forEach(l => {
        g.strokeStyle = l.color; g.setLineDash([5, 4]); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(pad.l, Y(l.y)); g.lineTo(w - pad.r, Y(l.y)); g.stroke(); g.setLineDash([]);
    });
    o.series.forEach(sr => {
        const path = () => {
            g.beginPath();
            sr.pts.forEach(([x, y], i) => { const py = Y(Math.max(o.y[0] - 1, Math.min(o.y[1] + 1, y))); i ? g.lineTo(X(x), py) : g.moveTo(X(x), py); });
        };
        g.lineJoin = 'round';
        g.strokeStyle = sr.color; g.globalAlpha = 0.22; g.lineWidth = 6; path(); g.stroke();   // soft glow
        g.globalAlpha = 1; g.lineWidth = 2; path(); g.stroke();
    });
    (o.vlines || []).forEach(l => {
        g.strokeStyle = l.color; g.lineWidth = 1.5; g.setLineDash([4, 4]);
        g.beginPath(); g.moveTo(X(l.x), pad.t); g.lineTo(X(l.x), h - pad.b); g.stroke(); g.setLineDash([]);
    });
    (o.dots || []).forEach(d => {
        g.beginPath(); g.arc(X(d.x), Y(d.y), d.r || 5, 0, 2 * Math.PI);
        g.fillStyle = d.color; g.shadowColor = d.color; g.shadowBlur = 12; g.fill(); g.shadowBlur = 0;
        g.lineWidth = 2; g.strokeStyle = C.surface; g.stroke();
    });
    g.restore();
    (o.labels || []).forEach(l => {
        g.fillStyle = C.text; g.font = '600 12px "Inter Variable", sans-serif'; g.textAlign = l.align || 'left'; g.textBaseline = 'middle';
        let x = X(l.x) + (l.dx || 0);
        const tw = g.measureText(l.text).width;
        if ((l.align || 'left') === 'left') x = Math.min(x, w - tw - 2);
        g.fillText(l.text, x, Y(l.y) + (l.dy || 0));
    });
    cv._chart = { X, Y, pad, w, h, o };
}

export function hover(cv, tip, fn) {
    if (!cv || !tip) return () => {};
    const show = ev => {
        const c = cv._chart; if (!c) return;
        const r = cv.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width * c.w;
        const x = c.o.x[0] + (px - c.pad.l) / (c.w - c.pad.l - c.pad.r) * (c.o.x[1] - c.o.x[0]);
        if (x < c.o.x[0] || x > c.o.x[1]) { tip.hidden = true; return; }
        const res = fn(x);
        if (!res) { tip.hidden = true; return; }
        tip.innerHTML = res.html;
        const left = c.X(res.x) / c.w * r.width;
        tip.style.left = Math.max(80, Math.min(r.width - 80, left)) + 'px';
        tip.style.top = (c.Y(res.y) / c.h * r.height) + 'px';
        tip.hidden = false;
    };
    const hide = () => { tip.hidden = true; };
    cv.addEventListener('pointermove', show);
    cv.addEventListener('pointerdown', show);
    cv.addEventListener('pointerleave', hide);
    return () => { cv.removeEventListener('pointermove', show); cv.removeEventListener('pointerdown', show); cv.removeEventListener('pointerleave', hide); };
}
