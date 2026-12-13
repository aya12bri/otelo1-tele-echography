/* Small canvas chart helper: axes, grid, lines, markers, direct labels and a hover tooltip.
   Colours come from the CSS tokens so light and dark modes both work. */
import { fmt, css } from './i18n.js';

function setup(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!cv.dataset.ratio) cv.dataset.ratio = cv.height / cv.width;
    const w = cv.clientWidth || cv.parentElement.clientWidth;
    if (!w) return null;
    const h = Math.round(w * Math.max(+cv.dataset.ratio, w < 560 ? 0.62 : 0));
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    cv.style.height = h + 'px';
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    return { g, w, h };
}

export function chart(cv, o) {
    const s = setup(cv);
    if (!s) return;
    const { g, w, h } = s;
    const narrow = w < 420;
    const pad = { l: 50, r: o.padR ?? 18, t: 16, b: 44 };
    if (narrow) pad.r = Math.min(pad.r, o.padRNarrow ?? pad.r);
    const X = v => pad.l + (v - o.x[0]) / (o.x[1] - o.x[0]) * (w - pad.l - pad.r);
    const Y = v => h - pad.b - (v - o.y[0]) / (o.y[1] - o.y[0]) * (h - pad.t - pad.b);
    const text = css('--text'), muted = css('--muted'), border = css('--border');
    g.font = '12px Inter, sans-serif';
    g.lineWidth = 1;
    g.strokeStyle = border; g.fillStyle = muted;
    o.yt.forEach(v => {
        g.beginPath(); g.moveTo(pad.l, Y(v)); g.lineTo(w - pad.r, Y(v)); g.stroke();
        g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(fmt(v, o.yd ?? 1), pad.l - 8, Y(v));
    });
    o.xt.filter((v, i) => !narrow || i % 2 === 0 || o.xt.length < 6).forEach(v => {
        g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(fmt(v, 0), X(v), h - pad.b + 8);
    });
    if (o.zero) { g.strokeStyle = muted; g.beginPath(); g.moveTo(pad.l, Y(0)); g.lineTo(w - pad.r, Y(0)); g.stroke(); }
    g.fillStyle = muted; g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.fillText(o.xl, pad.l + (w - pad.l - pad.r) / 2, h - 4);
    g.save(); g.translate(12, pad.t + (h - pad.t - pad.b) / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText(o.yl, 0, 0); g.restore();
    g.save();
    g.beginPath(); g.rect(pad.l, pad.t - 2, w - pad.l - pad.r, h - pad.t - pad.b + 4); g.clip();
    (o.hlines || []).forEach(l => {
        g.strokeStyle = l.color; g.setLineDash([5, 4]); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(pad.l, Y(l.y)); g.lineTo(w - pad.r, Y(l.y)); g.stroke(); g.setLineDash([]);
    });
    o.series.forEach(sr => {
        g.strokeStyle = sr.color; g.lineWidth = 2; g.lineJoin = 'round';
        if (sr.dash) g.setLineDash([6, 4]);
        g.beginPath();
        sr.pts.forEach(([x, y], i) => { const py = Y(Math.max(o.y[0] - 1, Math.min(o.y[1] + 1, y))); i ? g.lineTo(X(x), py) : g.moveTo(X(x), py); });
        g.stroke(); g.setLineDash([]);
    });
    (o.vlines || []).forEach(l => {
        g.strokeStyle = l.color; g.lineWidth = 1.5; g.setLineDash([4, 4]);
        g.beginPath(); g.moveTo(X(l.x), pad.t); g.lineTo(X(l.x), h - pad.b); g.stroke(); g.setLineDash([]);
    });
    (o.dots || []).forEach(d => {
        g.beginPath(); g.arc(X(d.x), Y(d.y), d.r || 5, 0, 2 * Math.PI);
        g.fillStyle = d.color; g.fill(); g.lineWidth = 2; g.strokeStyle = css('--surface'); g.stroke();
    });
    g.restore();
    (o.labels || []).forEach(l => {
        g.fillStyle = text; g.font = '600 12px Inter, sans-serif'; g.textAlign = l.align || 'left'; g.textBaseline = 'middle';
        let x = X(l.x) + (l.dx || 0);
        const tw = g.measureText(l.text).width;
        if ((l.align || 'left') === 'left') x = Math.min(x, w - tw - 2);
        g.fillText(l.text, x, Y(l.y) + (l.dy || 0));
    });
    cv._chart = { X, Y, pad, w, h, o };
}

export function hover(cv, tip, fn) {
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
        tip.style.left = Math.max(70, Math.min(r.width - 70, left)) + 'px';
        tip.style.top = (c.Y(res.y) / c.h * r.height) + 'px';
        tip.hidden = false;
    };
    cv.addEventListener('pointermove', show);
    cv.addEventListener('pointerdown', show);
    cv.addEventListener('pointerleave', () => { tip.hidden = true; });
}
