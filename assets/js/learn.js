/* Learn page: level switch, contents, live tables, charts and a lazy 3D viewer */
import * as K from './kin.js';
import { chart, hover } from './charts.js';
import { tr, fmt, css, robotTexts, statusHtml, onLang, onTheme, fillRange } from './i18n.js';

const D = Math.PI / 180;
const $ = s => document.querySelector(s);
const AL = K.ALPHA;
const PRESETS = {
    rest: [0, 0, 35 * D, 140 * D, 0, 5],
    perp: [0, 0, 0, 180 * D, 0, 5],
    report: [10, -15, 30 * D, 120 * D, -40 * D, 5],
    max: [0, 0, 30 * D, 0, 0, 5]
};
const LIMITS = [[-25, 25, 0.5], [-25, 25, 0.5], [-180, 180, 1], [-180, 180, 1], [-180, 180, 1], [-10, 20, 0.5]];
const state = { q: PRESETS.report.slice() };
let robot = null;

const T = {
    joint: { en: 'Joint', fr: 'Articulation' },
    current: { en: 'q (current)', fr: 'q (actuel)' },
    back: { en: 'q from inverse model', fr: 'q par le modèle inverse' },
    tiltM: { en: 'Tilt from the matrix, acos(−T₃₃)', fr: 'Inclinaison par la matrice, acos(−T₃₃)' },
    tiltF: { en: 'Tilt from the formula', fr: 'Inclinaison par la formule' },
    tip: { en: 'Probe tip p (mm)', fr: 'Pointe de la sonde p (mm)' },
    rcmPos: { en: 'Contact point O (mm)', fr: 'Point de contact O (mm)' },
    detN: { en: 'det J (numerical)', fr: 'det J (numérique)' },
    detF: { en: 'det J (closed form)', fr: 'det J (formule)' },
    fd: { en: 'max |J − J finite differences|', fr: 'max |J − J différences finies|' },
    rangeCol: { en: 'Tilt range with 1/κ ≥ 0.1', fr: 'Plage d’inclinaison avec 1/κ ≥ 0,1' },
    maxCol: { en: 'Max tilt 2α', fr: 'Inclinaison max 2α' },
    teresa: { en: 'TERESA', fr: 'TERESA' },
    proto: { en: 'first prototype', fr: 'premier prototype' },
    report: { en: 'this report', fr: 'ce rapport' },
    detAxis: { en: 'q₄ (deg)', fr: 'q₄ (deg)' },
    rateX: { en: 'distance to the singularity, 180° − q₄ (deg)', fr: 'distance à la singularité, 180° − q₄ (deg)' },
    rateY: { en: 'wrist rate (rad/s)', fr: 'vitesse poignet (rad/s)' },
    condX: { en: 'probe tilt θ (deg)', fr: 'inclinaison θ (deg)' },
    threshold: { en: '1/κ = 0.1', fr: '1/κ = 0,1' },
    singular: { en: 'singularity', fr: 'singularité' },
    expert: { en: 'expert', fr: 'expert' },
    robot: { en: 'robot', fr: 'robot' },
    tilt: { en: 'tilt (deg)', fr: 'incl. (deg)' },
    time: { en: 'time (s)', fr: 'temps (s)' }
};

/* ---------------- level switch ---------------- */
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
const urlLevel = new URLSearchParams(location.search).get('level');
function setLevel(l) {
    document.body.classList.toggle('simple', l === 'simple');
    document.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === l)));
    store.set('otelo-level', l);
    requestAnimationFrame(drawAll);
}
document.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => setLevel(b.dataset.level)));
setLevel(urlLevel === 'eng' || urlLevel === 'simple' ? urlLevel : (store.get('otelo-level') || 'simple'));

/* ---------------- contents: highlight the current chapter ---------------- */
const tocLinks = [...document.querySelectorAll('#toc a')];
const chapters = tocLinks.map(a => document.querySelector(a.getAttribute('href')));
const tocIO = new IntersectionObserver(() => {
    let cur = chapters[0];
    chapters.forEach(c => { if (c.getBoundingClientRect().top < window.innerHeight * 0.35) cur = c; });
    tocLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
}, { rootMargin: '0px 0px -60% 0px', threshold: [0, 1] });
chapters.forEach(c => tocIO.observe(c));

/* ---------------- pose sliders (engineer mode) ---------------- */
const poseBox = $('#pose-box');
const sliders = [];
K.JOINT_NAMES.forEach((name, i) => {
    const prism = K.SIGMA[i] === 1;
    const l = document.createElement('label');
    l.className = 'range';
    l.innerHTML = `<span><span>${name} · q${'₁₂₃₄₅₆'[i]}</span><b></b></span><input type="range" min="${LIMITS[i][0]}" max="${LIMITS[i][1]}" step="${LIMITS[i][2]}" aria-label="q${i + 1}">`;
    poseBox.insertBefore(l, poseBox.querySelector('.btn-row'));
    const input = l.querySelector('input');
    input.addEventListener('input', () => { state.q[i] = prism ? +input.value : +input.value * D; changed(); });
    sliders.push({ input, out: l.querySelector('b') });
});
function syncSliders() {
    sliders.forEach((s, i) => {
        const prism = K.SIGMA[i] === 1;
        let v = prism ? state.q[i] : K.wrap(state.q[i]) / D;
        if (!prism && Math.abs(Math.abs(v) - 180) < 1e-6) v = state.q[i] < 0 ? -180 : 180;
        if (document.activeElement !== s.input) { s.input.value = v; fillRange(s.input); }
        s.out.textContent = prism ? `${fmt(v, 1)} mm` : `${fmt(v, 1)}°`;
    });
    const pose = Object.keys(PRESETS).find(k => PRESETS[k].every((v, j) => Math.abs(v - state.q[j]) < 1e-9));
    $('#pose-lab').href = 'lab.html' + (pose ? '?pose=' + pose : '');
}
document.querySelectorAll('[data-pose]').forEach(b => b.addEventListener('click', () => { state.q = PRESETS[b.dataset.pose].slice(); changed(true); }));

let queued = false;
function changed(tween = false) {
    syncSliders();
    if (robot) { if (tween) { robot.stop(); robot.tweenTo(state.q); } else { robot.stop(); robot.setQ(state.q); } }
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; updateTables(); drawDet(); }); }
}

/* ---------------- live tables ---------------- */
const deg = r => fmt(r / D, 1) + '°';
function updateTables() {
    const q = state.q, al = AL;
    const Tf = K.frames(q, al);
    const DH = K.dhTable(q, al);
    const sym = ['q₁', 'q₂', 'q₃', 'q₄', 'q₅', 'q₆'];
    const val = j => K.SIGMA[j] ? `${sym[j]} = ${fmt(q[j], 1)} mm` : `${sym[j]} = ${deg(q[j])}`;
    const angle = (v, isAlpha) => (Math.abs(v - al) < 1e-9 && isAlpha) ? `α = ${fmt(al / D, 1)}°` : `${fmt(v / D, 0)}°`;
    let h = `<thead><tr><th>j</th><th>${tr(T.joint)}</th><th>σ<sub>j</sub></th><th>α<sub>j</sub></th><th>d<sub>j</sub></th><th>θ<sub>j</sub></th><th>r<sub>j</sub></th></tr></thead><tbody>`;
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
        <div><span>${tr(T.tiltM)}</span><b>${fmt(tiltM, 2)}°</b></div>
        <div><span>${tr(T.tiltF)}</span><b>${fmt(K.tiltDeg(q[3], al), 2)}°</b></div>
        <div><span>${tr(T.rcmPos)}</span><b>(${fmt(q[0], 1)}, ${fmt(q[1], 1)}, 0)</b></div>
        <div><span>${tr(T.tip)}</span><b>(${[T6[0][3], T6[1][3], T6[2][3]].map(v => fmt(v, 1)).join(', ')})</b></div>`;

    const qi = K.inverse(T6, al, K.wrap(q[3]) < 0 ? -1 : 1);
    const singular = Math.abs(Math.sin(q[3])) < 1e-3;
    let ik = `<thead><tr><th>${tr(T.joint)}</th><th>${tr(T.current)}</th><th>${tr(T.back)}</th><th></th></tr></thead><tbody>`;
    q.forEach((v, j) => {
        const prism = K.SIGMA[j] === 1;
        const a = prism ? v : K.wrap(v), b = prism ? qi[j] : K.wrap(qi[j]);
        const ok = prism ? Math.abs(a - b) < 1e-6 : Math.abs(K.wrap(a - b)) < 1e-6;
        let mark = ok ? '✓' : '≠';
        if (!ok && singular && (j === 2 || j === 4)) mark = 'q₃+q₅ ✓';
        ik += `<tr><td>${K.JOINT_NAMES[j]}</td><td>${prism ? fmt(a, 2) + ' mm' : fmt(a / D, 2) + '°'}</td><td>${prism ? fmt(b, 2) + ' mm' : fmt(b / D, 2) + '°'}</td><td class="${ok || mark !== '≠' ? 'ok' : ''}">${mark}</td></tr>`;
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
        <div><span>${tr(T.detN)}</span><b>${fmt(K.det(J), 4)}</b></div>
        <div><span>${tr(T.detF)}</span><b>${fmt(K.detFormula(q[3], al), 4)}</b></div>
        <div><span>${tr(T.fd)}</span><b>${err.toExponential(1)}</b></div>`;
}

/* ---------------- charts ---------------- */
function drawDet() {
    const pts = [];
    for (let k = 0; k <= 360; k++) { const q4 = -180 + k; pts.push([q4, K.detFormula(q4 * D, AL)]); }
    const ymax = Math.max(...pts.map(p => Math.abs(p[1]))) * 1.15;
    const q4 = K.wrap(state.q[3]) / D;
    chart($('#plot-det'), {
        x: [-180, 180], y: [-ymax, ymax], xt: [-180, -135, -90, -45, 0, 45, 90, 135, 180],
        yt: [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].filter(v => Math.abs(v) <= ymax), yd: 1, zero: true,
        xl: tr(T.detAxis), yl: 'det J',
        series: [{ pts, color: css('--c-blue') }],
        vlines: [{ x: q4, color: css('--heading') }],
        dots: [...[-180, 0, 180].map(z => ({ x: z, y: 0, color: css('--c-red') })), { x: q4, y: K.detFormula(q4 * D, AL), color: css('--c-blue'), r: 6 }],
        labels: [{ x: 0, y: 0, text: `${tr(T.singular)} (q₄ = 0)`, dx: 8, dy: 16 }]
    });
}
hover($('#plot-det'), $('#tip-det'), x => {
    const y = K.detFormula(x * D, AL);
    return { x, y, html: `q₄ = ${fmt(x, 0)}° · det J = <b>${fmt(y, 4)}</b> · θ = ${fmt(K.tiltDeg(x * D, AL), 1)}°` };
});

const distIn = $('#dist');
function drawRate() {
    const pts = [];
    for (let d = 0.5; d <= 90; d += 0.5) pts.push([d, K.wristRate((180 - d) * D, AL)]);
    const cur = +distIn.value, rate = K.wristRate((180 - cur) * D, AL), ref = K.wristRate(90 * D, AL);
    chart($('#plot-rate'), {
        x: [0, 90], y: [0, 13], xt: [0, 15, 30, 45, 60, 75, 90], yt: [0, 2, 4, 6, 8, 10, 12], yd: 0,
        xl: tr(T.rateX), yl: tr(T.rateY),
        series: [{ pts, color: css('--c-blue') }],
        vlines: [{ x: cur, color: css('--heading') }],
        dots: [{ x: cur, y: Math.min(rate, 13), color: rate > 3 ? css('--c-red') : css('--c-blue'), r: 6 }],
        labels: [{ x: cur, y: Math.min(rate, 12.2), text: `${fmt(rate, 2)} rad/s`, dx: 10, dy: -4 }]
    });
    $('#dist-v').textContent = fmt(cur, 1) + '°';
    $('#gauge-rate').textContent = fmt(rate, 2);
    $('#gauge-x').textContent = '×' + fmt(rate / ref, 0);
    const bar = $('#gauge-bar');
    bar.style.width = Math.min(100, rate / 12 * 100) + '%';
    bar.classList.toggle('hot', rate > 3);
}
distIn.addEventListener('input', drawRate);
hover($('#plot-rate'), $('#tip-rate'), x => {
    const y = K.wristRate((180 - x) * D, AL);
    return { x, y: Math.min(y, 13), html: `180° − q₄ = ${fmt(x, 1)}° · <b>${fmt(y, 2)} rad/s</b>` };
});

const ALPHAS = [
    { a: 22.5, name: T.teresa, color: '--c-aqua' },
    { a: 30, name: T.proto, color: '--c-orange' },
    { a: 42.7, name: T.report, color: '--c-blue' }
];
const condCache = {};
function condCurve(aDeg) {
    if (condCache[aDeg]) return condCache[aDeg];
    const al = aDeg * D, pts = [];
    for (let k = 0; k <= 360; k++) { const q4 = k * 0.5 * D; pts.push([K.tiltDeg(q4, al), K.invCond(q4, al)]); }
    return (condCache[aDeg] = pts.sort((p, q) => p[0] - q[0]));
}
function drawCond() {
    const series = ALPHAS.map(s => ({ pts: condCurve(s.a), color: css(s.color) }));
    const ymax = Math.max(...series.flatMap(s => s.pts.map(p => p[1]))) * 1.12;
    chart($('#plot-cond'), {
        x: [0, 100], y: [0, Math.max(0.35, ymax)], xt: [0, 20, 40, 60, 80, 100], yt: [0, 0.1, 0.2, 0.3, 0.4, 0.5].filter(v => v <= Math.max(0.35, ymax)), yd: 1,
        xl: tr(T.condX), yl: '1/κ', padR: 24,
        series, hlines: [{ y: 0.1, color: css('--muted') }],
        labels: [{ x: 99, y: 0.1, text: tr(T.threshold), dy: -10, align: 'right' },
            ...ALPHAS.map(s => ({ x: Math.min(2 * s.a, 99), y: 0, text: `${fmt(s.a, 1)}°`, dx: 4, dy: -12 }))]
    });
    $('#legend-cond').innerHTML = ALPHAS.map(s => `<span><i style="background:${css(s.color)}"></i>α = ${fmt(s.a, 1)}° (${tr(s.name)})</span>`).join('');
    let h = `<thead><tr><th>α</th><th>${tr(T.rangeCol)}</th><th>${tr(T.maxCol)}</th></tr></thead><tbody>`;
    ALPHAS.forEach(s => {
        const good = condCurve(s.a).filter(p => p[1] >= 0.1).map(p => p[0]);
        const range = good.length ? `${fmt(Math.min(...good), 1)}° – ${fmt(Math.max(...good), 1)}°` : '–';
        h += `<tr class="${s.a === 42.7 ? 'hl' : ''}"><td>${fmt(s.a, 1)}° (${tr(s.name)})</td><td>${range}</td><td>${fmt(2 * s.a, 1)}°</td></tr>`;
    });
    $('#cond-table').innerHTML = h + '</tbody>';
}
hover($('#plot-cond'), $('#tip-cond'), x => {
    const rows = ALPHAS.map(s => {
        const p = condCurve(s.a).find(q => q[0] >= x);
        return p && x <= 2 * s.a ? `α ${fmt(s.a, 1)}°: <b>${fmt(p[1], 3)}</b>` : null;
    }).filter(Boolean);
    if (!rows.length) return null;
    const p = condCurve(42.7).find(q => q[0] >= x);
    return { x, y: p ? p[1] : 0.1, html: `θ = ${fmt(x, 0)}° · ${rows.join(' · ')}` };
});

const delayIn = $('#delay');
const gesture = t => 22 + 12 * Math.sin(1.6 * t) + 6 * Math.sin(4.1 * t + 0.6) * (0.3 + 0.7 / (1 + Math.exp(-4 * (t - 2))));
function drawDelay() {
    const d = +delayIn.value / 1000, ex = [], rb = [];
    for (let k = 0; k <= 400; k++) { const t = k / 100; ex.push([t, gesture(t)]); rb.push([t, t < d ? gesture(0) : gesture(t - d)]); }
    chart($('#plot-delay'), {
        x: [0, 4], y: [0, 45], xt: [0, 1, 2, 3, 4], yt: [0, 15, 30, 45], yd: 0,
        xl: tr(T.time), yl: tr(T.tilt), padR: 70,
        series: [{ pts: ex, color: css('--c-blue') }, { pts: rb, color: css('--c-orange') }],
        labels: [{ x: 4, y: ex[400][1], text: tr(T.expert), dx: 8, dy: -8 }, { x: 4, y: rb[400][1], text: tr(T.robot), dx: 8, dy: 10 }]
    });
    $('#delay-v').textContent = `${delayIn.value} ms`;
}
delayIn.addEventListener('input', drawDelay);

function drawAll() { drawDelay(); drawDet(); drawRate(); drawCond(); }

/* ---------------- lazy 3D viewer in the anatomy chapter ---------------- */
const stage = $('#learn-stage');
const status = $('#learn-status');
let lastStatus = '';
const viewerIO = new IntersectionObserver(async entries => {
    if (!entries[0].isIntersecting || robot) return;
    viewerIO.disconnect();
    try {
        const { createRobot, statusFor } = await import('./robot3d.js');
        robot = createRobot($('#learn-canvas'), {
            view: 'home', touchGate: true, tooltip: $('#learn-tip'), texts: robotTexts,
            onUpdate: r => {
                const s = statusFor(r.state), html = statusHtml(s);
                if (html !== lastStatus) { lastStatus = html; status.className = 'status' + (s && s.level ? ' ' + s.level : ''); status.innerHTML = html; }
            },
            onAnim: type => { if (!type) document.querySelectorAll('.joint-card').forEach(c => c.classList.remove('on')); }
        });
        robot.setQ(document.body.classList.contains('simple') ? PRESETS.rest : state.q);
        stage.classList.add('ready');
    } catch (e) { stage.querySelector('.stage-loading').textContent = 'WebGL is not available.'; }
}, { rootMargin: '300px' });
viewerIO.observe(stage);

document.querySelectorAll('.joint-card').forEach(c => c.addEventListener('click', () => {
    const j = +c.dataset.joint;
    document.querySelectorAll('.joint-card').forEach(x => x.classList.toggle('on', x === c));
    stage.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    const go = () => { robot.highlight(j, 4200); robot.wiggle(j, 500); };
    if (robot) go(); else { const t = setInterval(() => { if (robot) { clearInterval(t); go(); } }, 100); }
}));
document.querySelectorAll('[data-learn-anim]').forEach(b => b.addEventListener('click', () => {
    stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const go = () => { robot.show('axes', true); robot.toggle(b.dataset.learnAnim); };
    if (robot) go(); else { const t = setInterval(() => { if (robot) { clearInterval(t); go(); } }, 100); }
}));

/* ---------------- language / theme / resize ---------------- */
onLang(() => { updateTables(); drawAll(); syncSliders(); lastStatus = '?'; });
onTheme(() => setTimeout(drawAll, 20));
let rz = null;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawAll, 120); });

syncSliders();
updateTables();
drawAll();
