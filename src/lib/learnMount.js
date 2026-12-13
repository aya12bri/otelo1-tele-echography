/* Imperative logic of the Learn article (ported from the static site):
   pose sliders, live DH / matrices / checks tables, and the four canvas charts. */
import * as K from './kin.js';
import { chart, hover, C } from './charts.js';
import { fmt as fmtL } from './i18n.jsx';
import { PRESETS, LIMITS } from '../three/otelo.js';
import { P as ICONS } from '../components/Icon.jsx';

const D = Math.PI / 180;
const AL = K.ALPHA;

const T = {
    joint: ['Joint', 'Articulation'],
    current: ['q (current)', 'q (actuel)'],
    back: ['q from inverse model', 'q par le modèle inverse'],
    tiltM: ['Tilt from the matrix, acos(−T₃₃)', 'Inclinaison par la matrice, acos(−T₃₃)'],
    tiltF: ['Tilt from the formula', 'Inclinaison par la formule'],
    tip: ['Probe tip p (mm)', 'Pointe de la sonde p (mm)'],
    rcmPos: ['Contact point O (mm)', 'Point de contact O (mm)'],
    detN: ['det J (numerical)', 'det J (numérique)'],
    detF: ['det J (closed form)', 'det J (formule)'],
    fd: ['max |J − J finite differences|', 'max |J − J différences finies|'],
    rangeCol: ['Tilt range with 1/κ ≥ 0.1', 'Plage d’inclinaison avec 1/κ ≥ 0,1'],
    maxCol: ['Max tilt 2α', 'Inclinaison max 2α'],
    teresa: ['TERESA', 'TERESA'],
    proto: ['first prototype', 'premier prototype'],
    report: ['this report', 'ce rapport'],
    detAxis: ['q₄ (deg)', 'q₄ (deg)'],
    rateX: ['distance to the singularity, 180° − q₄ (deg)', 'distance à la singularité, 180° − q₄ (deg)'],
    rateY: ['wrist rate (rad/s)', 'vitesse poignet (rad/s)'],
    condX: ['probe tilt θ (deg)', 'inclinaison θ (deg)'],
    threshold: ['1/κ = 0.1', '1/κ = 0,1'],
    singular: ['singularity', 'singularité'],
    expert: ['expert', 'expert'],
    robot: ['robot', 'robot'],
    tilt: ['tilt (deg)', 'incl. (deg)'],
    time: ['time (s)', 'temps (s)']
};
const ALPHAS = [
    { a: 22.5, name: 'teresa', color: 'violet' },
    { a: 30, name: 'proto', color: 'orange' },
    { a: 42.7, name: 'report', color: 'cyan' }
];

export function mountLearn(root, { lang: lang0 = 'en', onPose, onJoint, onAnim, onNavigate } = {}) {
    let lang = lang0;
    const $ = s => root.querySelector(s);
    const tr = k => T[k][lang === 'fr' ? 1 : 0];
    const fmt = (v, d) => fmtL(v, d, lang);
    const state = { q: PRESETS.report.slice() };
    const offs = [];
    const on = (el, ev, fn) => { if (!el) return; el.addEventListener(ev, fn); offs.push(() => el.removeEventListener(ev, fn)); };

    /* icons */
    root.querySelectorAll('i[data-ico]').forEach(i => {
        i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[i.dataset.ico] || ''}"/></svg>`;
    });

    /* internal links go through the router */
    on(root, 'click', e => {
        const a = e.target.closest('a[href^="/"]');
        if (!a || a.hasAttribute('download') || a.target === '_blank' || a.getAttribute('href').startsWith('/docs') || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        onNavigate && onNavigate(a.getAttribute('href'));
    });

    /* pose sliders */
    const poseBox = $('#pose-box');
    const sliders = [];
    if (poseBox && !poseBox.querySelector('.lrange')) {
        K.JOINT_NAMES.forEach((name, i) => {
            const l = document.createElement('label');
            l.className = 'lrange';
            const lim = LIMITS[i];
            l.innerHTML = `<span><span>${name} · q${'₁₂₃₄₅₆'[i]}</span><b></b></span><input type="range" class="range" min="${lim[0]}" max="${lim[1]}" step="${lim[2] || (K.SIGMA[i] ? 0.5 : 1)}" aria-label="q${i + 1}">`;
            poseBox.insertBefore(l, poseBox.querySelector('.btn-row'));
        });
    }
    poseBox && poseBox.querySelectorAll('.lrange').forEach((l, i) => {
        const input = l.querySelector('input');
        on(input, 'input', () => { state.q[i] = K.SIGMA[i] ? +input.value : +input.value * D; changed(false); });
        sliders.push({ input, out: l.querySelector('b') });
    });
    const fill = el => { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); };
    function syncSliders() {
        sliders.forEach((s, i) => {
            const prism = K.SIGMA[i] === 1;
            let v = prism ? state.q[i] : K.wrap(state.q[i]) / D;
            if (!prism && Math.abs(Math.abs(v) - 180) < 1e-6) v = state.q[i] < 0 ? -180 : 180;
            if (document.activeElement !== s.input) s.input.value = v;
            fill(s.input);
            s.out.textContent = prism ? `${fmt(v, 1)} mm` : `${fmt(v, 1)}°`;
        });
        const pose = Object.keys(PRESETS).find(k => PRESETS[k].every((v, j) => Math.abs(v - state.q[j]) < 1e-9));
        const pl = $('#pose-lab');
        if (pl) pl.setAttribute('href', '/lab' + (pose ? '?pose=' + pose : ''));
    }
    root.querySelectorAll('[data-pose]').forEach(b => on(b, 'click', () => { state.q = PRESETS[b.dataset.pose].slice(); changed(true); }));

    let queued = false;
    function changed(tween) {
        syncSliders();
        onPose && onPose(state.q.slice(), tween);
        if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; updateTables(); drawDet(); }); }
    }

    /* live tables */
    const deg = r => fmt(r / D, 1) + '°';
    function updateTables() {
        const q = state.q, al = AL;
        const Tf = K.frames(q, al);
        const DH = K.dhTable(q, al);
        const sym = ['q₁', 'q₂', 'q₃', 'q₄', 'q₅', 'q₆'];
        const val = j => K.SIGMA[j] ? `${sym[j]} = ${fmt(q[j], 1)} mm` : `${sym[j]} = ${deg(q[j])}`;
        const angle = (v, isAlpha) => (Math.abs(v - al) < 1e-9 && isAlpha) ? `α = ${fmt(al / D, 1)}°` : `${fmt(v / D, 0)}°`;
        let h = `<thead><tr><th>j</th><th>${tr('joint')}</th><th>σ<sub>j</sub></th><th>α<sub>j</sub></th><th>d<sub>j</sub></th><th>θ<sub>j</sub></th><th>r<sub>j</sub></th></tr></thead><tbody>`;
        DH.forEach((row, j) => {
            const prism = K.SIGMA[j] === 1;
            h += `<tr><td>${j + 1}</td><td>${K.JOINT_NAMES[j]}</td><td>${K.SIGMA[j]}</td><td>${angle(row[0], true)}</td><td>0</td>
                <td class="${prism ? '' : 'var'}">${prism ? angle(row[2]) : val(j)}</td><td class="${prism ? 'var' : ''}">${prism ? val(j) : '0'}</td></tr>`;
        });
        $('#dh-table').innerHTML = h + '</tbody>';

        const T6 = Tf[5];
        $('#m-T6').innerHTML = T6.map(r => r.map((v, c) => `<span class="${Math.abs(v) < 5e-5 ? 'z' : ''}">${fmt(v, c === 3 ? 2 : 4)}</span>`).join('')).join('');
        const tiltM = Math.acos(Math.max(-1, Math.min(1, -T6[2][2]))) / D;
        $('#fk-checks').innerHTML = `
            <div><span>${tr('tiltM')}</span><b>${fmt(tiltM, 2)}°</b></div>
            <div><span>${tr('tiltF')}</span><b>${fmt(K.tiltDeg(q[3], al), 2)}°</b></div>
            <div><span>${tr('rcmPos')}</span><b>(${fmt(q[0], 1)}; ${fmt(q[1], 1)}; 0)</b></div>
            <div><span>${tr('tip')}</span><b>(${[T6[0][3], T6[1][3], T6[2][3]].map(v => fmt(v, 1)).join('; ')})</b></div>`;

        const qi = K.inverse(T6, al, K.wrap(q[3]) < 0 ? -1 : 1);
        const singular = Math.abs(Math.sin(q[3])) < 1e-3;
        let ik = `<thead><tr><th>${tr('joint')}</th><th>${tr('current')}</th><th>${tr('back')}</th><th></th></tr></thead><tbody>`;
        q.forEach((v, j) => {
            const prism = K.SIGMA[j] === 1;
            const a = prism ? v : K.wrap(v), b = prism ? qi[j] : K.wrap(qi[j]);
            const ok = prism ? Math.abs(a - b) < 1e-6 : Math.abs(K.wrap(a - b)) < 1e-6;
            let mark = ok ? '✓' : '≠';
            if (!ok && singular && (j === 2 || j === 4)) mark = 'q₃+q₅ ✓';
            ik += `<tr><td>${K.JOINT_NAMES[j]}</td><td>${prism ? fmt(a, 2) + ' mm' : fmt(a / D, 2) + '°'}</td><td>${prism ? fmt(b, 2) + ' mm' : fmt(b / D, 2) + '°'}</td><td class="${ok || mark !== '≠' ? 'ok' : 'bad'}">${mark}</td></tr>`;
        });
        $('#ik-table').innerHTML = ik + '</tbody>';

        const { J } = K.jacobian(q, al);
        $('#m-J').innerHTML = J.map(r => r.map(v => `<span class="${Math.abs(v) < 5e-5 ? 'z' : ''}">${fmt(v, 3)}</span>`).join('')).join('');
        const h0 = 1e-6, p0 = [T6[0][3], T6[1][3], T6[2][3]];
        let err = 0;
        for (let j = 0; j < 6; j++) {
            const dq = q.slice(); dq[j] += h0;
            const T1 = K.frames(dq, al)[5];
            const dR = [0, 1, 2].map(r => [0, 1, 2].map(c => (T1[r][c] - T6[r][c]) / h0));
            const W = [0, 1, 2].map(r => [0, 1, 2].map(c => dR[r][0] * T6[c][0] + dR[r][1] * T6[c][1] + dR[r][2] * T6[c][2]));
            const col = [(T1[0][3] - p0[0]) / h0, (T1[1][3] - p0[1]) / h0, (T1[2][3] - p0[2]) / h0, W[2][1], W[0][2], W[1][0]];
            col.forEach((v, i) => { err = Math.max(err, Math.abs(v - J[i][j])); });
        }
        $('#j-checks').innerHTML = `
            <div><span>${tr('detN')}</span><b>${fmt(K.det(J), 4)}</b></div>
            <div><span>${tr('detF')}</span><b>${fmt(K.detFormula(q[3], al), 4)}</b></div>
            <div><span>${tr('fd')}</span><b>${err.toExponential(1)}</b></div>`;
    }

    /* charts */
    function drawDet() {
        const pts = [];
        for (let k = 0; k <= 360; k++) { const q4 = -180 + k; pts.push([q4, K.detFormula(q4 * D, AL)]); }
        const ymax = Math.max(...pts.map(p => Math.abs(p[1]))) * 1.15;
        const q4 = K.wrap(state.q[3]) / D;
        chart($('#plot-det'), {
            x: [-180, 180], y: [-ymax, ymax], xt: [-180, -135, -90, -45, 0, 45, 90, 135, 180],
            yt: [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].filter(v => Math.abs(v) <= ymax), yd: 1, zero: true,
            xl: tr('detAxis'), yl: 'det J',
            series: [{ pts, color: C.cyan }],
            vlines: [{ x: q4, color: C.white }],
            dots: [...[-180, 0, 180].map(z => ({ x: z, y: 0, color: C.red })), { x: q4, y: K.detFormula(q4 * D, AL), color: C.cyan, r: 6 }],
            labels: [{ x: 0, y: 0, text: `${tr('singular')} (q₄ = 0)`, dx: 8, dy: 16 }]
        }, lang);
    }
    offs.push(hover($('#plot-det'), $('#tip-det'), x => {
        const y = K.detFormula(x * D, AL);
        return { x, y, html: `q₄ = ${fmt(x, 0)}° · det J = <b>${fmt(y, 4)}</b> · θ = ${fmt(K.tiltDeg(x * D, AL), 1)}°` };
    }));

    const distIn = $('#dist');
    function drawRate() {
        if (!distIn) return;
        const pts = [];
        for (let d = 0.5; d <= 90; d += 0.5) pts.push([d, K.wristRate((180 - d) * D, AL)]);
        const cur = +distIn.value, rate = K.wristRate((180 - cur) * D, AL), ref = K.wristRate(90 * D, AL);
        chart($('#plot-rate'), {
            x: [0, 90], y: [0, 13], xt: [0, 15, 30, 45, 60, 75, 90], yt: [0, 2, 4, 6, 8, 10, 12], yd: 0,
            xl: tr('rateX'), yl: tr('rateY'),
            series: [{ pts, color: C.cyan }],
            hlines: [{ y: 3, color: 'rgba(255,77,94,0.55)' }],
            vlines: [{ x: cur, color: C.white }],
            dots: [{ x: cur, y: Math.min(rate, 13), color: rate > 3 ? C.red : C.cyan, r: 6 }],
            labels: [{ x: cur, y: Math.min(rate, 12.2), text: `${fmt(rate, 2)} rad/s`, dx: 10, dy: -4 }]
        }, lang);
        fill(distIn);
        $('#dist-v').textContent = fmt(cur, 1) + '°';
        $('#gauge-rate').textContent = fmt(rate, 2);
        $('#gauge-x').textContent = '×' + fmt(rate / ref, 0);
        const bar = $('#gauge-bar');
        bar.style.width = Math.min(100, rate / 12 * 100) + '%';
        bar.classList.toggle('hot', rate > 3);
    }
    on(distIn, 'input', drawRate);
    offs.push(hover($('#plot-rate'), $('#tip-rate'), x => {
        const y = K.wristRate((180 - x) * D, AL);
        return { x, y: Math.min(y, 13), html: `180° − q₄ = ${fmt(x, 1)}° · <b>${fmt(y, 2)} rad/s</b>` };
    }));

    const condCache = {};
    function condCurve(aDeg) {
        if (condCache[aDeg]) return condCache[aDeg];
        const al = aDeg * D, pts = [];
        for (let k = 0; k <= 360; k++) { const q4 = k * 0.5 * D; pts.push([K.tiltDeg(q4, al), K.invCond(q4, al)]); }
        return (condCache[aDeg] = pts.sort((p, q) => p[0] - q[0]));
    }
    function drawCond() {
        const series = ALPHAS.map(s => ({ pts: condCurve(s.a), color: C[s.color] }));
        const ymax = Math.max(...series.flatMap(s => s.pts.map(p => p[1]))) * 1.12;
        chart($('#plot-cond'), {
            x: [0, 100], y: [0, Math.max(0.35, ymax)], xt: [0, 20, 40, 60, 80, 100], yt: [0, 0.1, 0.2, 0.3, 0.4, 0.5].filter(v => v <= Math.max(0.35, ymax)), yd: 1,
            xl: tr('condX'), yl: '1/κ', padR: 24,
            series, hlines: [{ y: 0.1, color: C.muted }],
            labels: [{ x: 99, y: 0.1, text: tr('threshold'), dy: -10, align: 'right' },
                ...ALPHAS.map(s => ({ x: Math.min(2 * s.a, 99), y: 0, text: `${fmt(s.a, 1)}°`, dx: 4, dy: -12 }))]
        }, lang);
        $('#legend-cond').innerHTML = ALPHAS.map(s => `<span><i style="background:${C[s.color]}"></i>α = ${fmt(s.a, 1)}° (${tr(s.name)})</span>`).join('');
        let h = `<thead><tr><th>α</th><th>${tr('rangeCol')}</th><th>${tr('maxCol')}</th></tr></thead><tbody>`;
        ALPHAS.forEach(s => {
            const good = condCurve(s.a).filter(p => p[1] >= 0.1).map(p => p[0]);
            const range = good.length ? `${fmt(Math.min(...good), 1)}° – ${fmt(Math.max(...good), 1)}°` : '–';
            h += `<tr class="${s.a === 42.7 ? 'hl' : ''}"><td>${fmt(s.a, 1)}° (${tr(s.name)})</td><td>${range}</td><td>${fmt(2 * s.a, 1)}°</td></tr>`;
        });
        $('#cond-table').innerHTML = h + '</tbody>';
    }
    offs.push(hover($('#plot-cond'), $('#tip-cond'), x => {
        const rows = ALPHAS.map(s => {
            const p = condCurve(s.a).find(q => q[0] >= x);
            return p && x <= 2 * s.a ? `α ${fmt(s.a, 1)}°: <b>${fmt(p[1], 3)}</b>` : null;
        }).filter(Boolean);
        if (!rows.length) return null;
        const p = condCurve(42.7).find(q => q[0] >= x);
        return { x, y: p ? p[1] : 0.1, html: `θ = ${fmt(x, 0)}° · ${rows.join(' · ')}` };
    }));

    const delayIn = $('#delay');
    const gesture = t => 22 + 12 * Math.sin(1.6 * t) + 6 * Math.sin(4.1 * t + 0.6) * (0.3 + 0.7 / (1 + Math.exp(-4 * (t - 2))));
    function drawDelay() {
        if (!delayIn) return;
        const d = +delayIn.value / 1000, ex = [], rb = [];
        for (let k = 0; k <= 400; k++) { const t = k / 100; ex.push([t, gesture(t)]); rb.push([t, t < d ? gesture(0) : gesture(t - d)]); }
        chart($('#plot-delay'), {
            x: [0, 4], y: [0, 45], xt: [0, 1, 2, 3, 4], yt: [0, 15, 30, 45], yd: 0,
            xl: tr('time'), yl: tr('tilt'), padR: 70,
            series: [{ pts: ex, color: C.cyan }, { pts: rb, color: C.orange }],
            labels: [{ x: 4, y: ex[400][1], text: tr('expert'), dx: 8, dy: -8 }, { x: 4, y: rb[400][1], text: tr('robot'), dx: 8, dy: 10 }]
        }, lang);
        fill(delayIn);
        $('#delay-v').textContent = `${delayIn.value} ms`;
    }
    on(delayIn, 'input', drawDelay);

    function drawAll() { drawDelay(); drawDet(); drawRate(); drawCond(); }

    /* joint cards and the pivot button drive the 3D viewer */
    root.querySelectorAll('.joint-card').forEach(c => on(c, 'click', () => {
        root.querySelectorAll('.joint-card').forEach(x => x.classList.toggle('on', x === c));
        onJoint && onJoint(+c.dataset.joint);
    }));
    root.querySelectorAll('[data-learn-anim]').forEach(b => on(b, 'click', () => onAnim && onAnim(b.dataset.learnAnim)));

    let rz = null;
    const onResize = () => { clearTimeout(rz); rz = setTimeout(drawAll, 120); };
    window.addEventListener('resize', onResize);
    offs.push(() => window.removeEventListener('resize', onResize));
    const ro = new ResizeObserver(onResize);
    ro.observe(root);
    offs.push(() => ro.disconnect());

    syncSliders();
    updateTables();
    drawAll();

    return {
        setLang(l) { lang = l; syncSliders(); updateTables(); drawAll(); },
        redraw: drawAll,
        clearJoint() { root.querySelectorAll('.joint-card').forEach(x => x.classList.remove('on')); },
        destroy() { offs.forEach(f => f()); clearTimeout(rz); }
    };
}
