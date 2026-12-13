/* 3D lab: free exploration of the robot */
import * as K from './kin.js';
import { createRobot, statusFor, PRESETS, LIMITS } from './robot3d.js';
import { createPad } from './pad.js';
import { tr, fmt, icon, TXT, robotTexts, statusHtml, onLang, onTheme, fillRange } from './i18n.js';

const D = Math.PI / 180;
const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);

const stage = $('#lab-stage');
const status = $('#lab-status');
const sliders = [];
let pad = null;

const robot = createRobot($('#lab-canvas'), {
    view: 'home',
    scene: params.get('scene') === 'bench' ? 'bench' : 'clinic',
    tooltip: $('#lab-tip'),
    texts: robotTexts,
    onUpdate: update,
    onAnim: animLabels,
    onPick: j => { selectTab('joints'); sliders[j]?.row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
});
stage.classList.add('ready');

/* ---------------- sliders ---------------- */
const box = $('#sliders');
K.JOINT_NAMES.forEach((name, i) => {
    const prism = K.SIGMA[i] === 1;
    const row = document.createElement('label');
    row.className = 'joint-row';
    row.innerHTML = `<span class="name"></span><span class="jtag ${prism ? 'p' : 'r'}">${name}</span>
        <input type="range" min="${LIMITS[i][0]}" max="${LIMITS[i][1]}" step="${LIMITS[i][2]}" aria-label="${name}">
        <output></output>`;
    box.appendChild(row);
    const input = row.querySelector('input');
    input.addEventListener('input', () => {
        robot.stop();
        const q = robot.state.q.slice();
        q[i] = prism ? +input.value : +input.value * D;
        robot.setQ(q);
        robot.highlight(i);
    });
    input.addEventListener('change', () => robot.highlight(-1));
    sliders.push({ row, input, out: row.querySelector('output'), name: row.querySelector('.name') });
});
function names() { sliders.forEach((s, i) => { s.name.textContent = tr(TXT.joints[i]).split('· ')[1] || ''; }); }

function syncSliders() {
    const q = robot.state.q;
    sliders.forEach((s, i) => {
        const prism = K.SIGMA[i] === 1;
        let v = prism ? q[i] : K.wrap(q[i]) / D;
        if (!prism && Math.abs(Math.abs(v) - 180) < 1e-6) v = q[i] < 0 ? -180 : 180;
        if (document.activeElement !== s.input) { s.input.value = v; fillRange(s.input); }
        s.out.textContent = prism ? `${fmt(v, 1)} mm` : `${fmt(v, 1)}°`;
        s.row.classList.toggle('hl', i === robot.state.highlight);
    });
}

/* ---------------- HUD & status ---------------- */
let lastStatus = '';
function update(r) {
    const st = r.state, q4 = st.q[3], al = st.alpha;
    $('#hud-tilt').textContent = fmt(K.tiltDeg(q4, al), 1) + '°';
    $('#hud-det').textContent = fmt(K.detFormula(q4, al), 4);
    $('#hud-cond').textContent = fmt(K.invCond(q4, al), 3);
    $('#hud-rate').textContent = fmt(st.wristSpeed, 2) + ' rad/s';
    const s = statusFor(st);
    const html = statusHtml(s);
    if (html !== lastStatus) {
        lastStatus = html;
        status.className = 'status' + (s && s.level ? ' ' + s.level : '');
        status.innerHTML = html;
    }
    syncSliders();
    if (pad) pad.draw();
}

/* ---------------- presets & animations ---------------- */
document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
    robot.stop();
    robot.tweenTo(PRESETS[b.dataset.preset]);
}));
const animBtns = [...document.querySelectorAll('[data-anim]')];
const ANIM = {
    exam: [{ en: 'Play an exam', fr: 'Lancer un examen' }, 'play'],
    pivot: [{ en: 'Pivot about the skin', fr: 'Pivoter sur la peau' }, 'target'],
    cross: [{ en: 'Cross the singularity', fr: 'Traverser la singularité' }, 'alert']
};
function animLabels() {
    const cur = robot.state.anim && robot.state.anim.type;
    animBtns.forEach(b => {
        const t = b.dataset.anim, on = cur === t;
        b.innerHTML = on ? `${icon('stop')}<span>${tr({ en: 'Stop', fr: 'Arrêter' })}</span>` : `${icon(ANIM[t][1])}<span>${tr(ANIM[t][0])}</span>`;
        b.setAttribute('aria-pressed', String(on));
    });
}
animBtns.forEach(b => b.addEventListener('click', () => robot.toggle(b.dataset.anim)));

/* ---------------- tabs ---------------- */
function selectTab(name) {
    document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
    document.querySelectorAll('.tabpanel').forEach(p => { p.hidden = p.id !== 'p-' + name; });
    if (name === 'doctor') { if (!pad) pad = createPad($('#pad'), robot); pad.draw(); }
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => selectTab(t.dataset.tab)));
document.querySelector('.tabs').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const tabs = [...document.querySelectorAll('.tab')];
    const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    n.focus(); selectTab(n.dataset.tab);
});

/* ---------------- doctor tab ---------------- */
$('#spin').addEventListener('input', e => { $('#spin-v').textContent = e.target.value + '°'; pad?.setSpin(+e.target.value); });
$('#push').addEventListener('input', e => { $('#push-v').textContent = fmt(+e.target.value, 1) + ' mm'; pad?.setPush(+e.target.value); });

/* ---------------- display tab ---------------- */
document.querySelectorAll('[data-show]').forEach(c => c.addEventListener('change', () => robot.show(c.dataset.show, c.checked)));
document.querySelectorAll('[data-scene]').forEach(b => b.addEventListener('click', () => {
    robot.setScene(b.dataset.scene);
    document.querySelectorAll('[data-scene]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
}));
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => robot.flyTo(b.dataset.view)));
const alphaIn = $('#alpha');
alphaIn.addEventListener('input', () => {
    robot.setAlpha(+alphaIn.value);
    $('#alpha-v').textContent = fmt(+alphaIn.value, 1) + '°';
    pad?.invalidate();
});
$('#alpha-reset').addEventListener('click', () => { alphaIn.value = K.ALPHA_DEG; fillRange(alphaIn); alphaIn.dispatchEvent(new Event('input')); });

/* ---------------- language / theme ---------------- */
onLang(() => { names(); animLabels(); lastStatus = '?'; update(robot); $('#alpha-v').textContent = fmt(+alphaIn.value, 1) + '°'; });
onTheme(() => { pad?.invalidate(); });

/* ---------------- start (URL options: ?pose= ?joint= ?tab= ?anim= ?scene=) ---------------- */
names();
animLabels();
document.querySelectorAll('[data-scene]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.scene === robot.scene3d)));
const pose = params.get('pose');
if (pose && PRESETS[pose]) robot.setQ(PRESETS[pose]);
if (params.get('tab')) selectTab(params.get('tab'));
const joint = params.get('joint');
if (joint !== null && +joint >= 0 && +joint < 6) { robot.highlight(+joint, 4500); robot.wiggle(+joint, 600); }
else if (params.get('anim') && ANIM[params.get('anim')]) robot.play(params.get('anim'));
else if (!pose && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) robot.play('exam');
