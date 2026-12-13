/* Guided tour: each step sets the camera, the pose, the highlighted joint and what is shown */
import * as K from './kin.js';
import { createRobot, statusFor, PRESETS } from './robot3d.js';
import { createPad } from './pad.js';
import { tr, fmt, icon, robotTexts, statusHtml, onLang, onTheme, fillRange } from './i18n.js';

const D = Math.PI / 180;
const $ = s => document.querySelector(s);
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const status = $('#tour-status');
let lastStatus = '';
let pad = null;

const robot = createRobot($('#tour-canvas'), {
    view: 'wide',
    tooltip: $('#tour-tip'),
    texts: robotTexts,
    onUpdate: r => {
        const st = r.state;
        $('#hud-tilt').textContent = fmt(K.tiltDeg(st.q[3], st.alpha), 1) + '°';
        $('#hud-rate').textContent = fmt(st.wristSpeed, 2) + ' rad/s';
        const s = statusFor(st);
        const html = steps[cur]?.status === false ? '' : statusHtml(s);
        if (html !== lastStatus) { lastStatus = html; status.className = 'status tour-status' + (s && s.level ? ' ' + s.level : ''); status.innerHTML = html; }
        if (pad) pad.draw();
    }
});
$('#tour-stage').classList.add('ready');

const BASE_SHOW = { axes: false, frames: false, beam: true, cone: false, labels: true, patient: true, housing: true };
const p = (en, fr) => ({ en, fr });
const btn = (label, ic, act, cls = 'btn-ghost') => ({ label, ic, act, cls });

/* ---------------- the steps ---------------- */
const steps = [
    {
        title: p('Meet OTELO 1', 'Voici OTELO 1'),
        text: p(
            '<p>This small robot holds an <b>ultrasound probe</b> on a patient’s belly. A doctor far away moves a fake probe, and OTELO 1 copies the gesture on the real one.</p><p>In 12 short steps you will see what each of its <b>6 motors</b> does and why it is designed this way. You can drag the 3D view at any time.</p>',
            '<p>Ce petit robot tient une <b>sonde d’échographie</b> sur le ventre d’un patient. Un médecin à distance bouge une fausse sonde, et OTELO 1 copie le geste sur la vraie.</p><p>En 12 étapes courtes, vous verrez à quoi sert chacun de ses <b>6 moteurs</b> et pourquoi il est conçu ainsi. Vous pouvez faire tourner la vue 3D à tout moment.</p>'),
        view: 'wide', anim: 'exam', show: { labels: false }, status: false
    },
    {
        title: p('Why do we need it?', 'Pourquoi en a-t-on besoin ?'),
        text: p(
            '<p>An ultrasound image is made by a probe that sends sound into the body and listens to the echoes (the blue fan). The picture is only good if an <b>expert hand</b> holds the probe.</p><p>On an island, a ship or in a small village there is often no expert. With OTELO 1, the expert stays in the hospital and the robot becomes their hand.</p>',
            '<p>Une image échographique est faite par une sonde qui envoie des ultrasons dans le corps et écoute les échos (l’éventail bleu). L’image n’est bonne que si une <b>main experte</b> tient la sonde.</p><p>Sur une île, un bateau ou dans un petit village, il n’y a souvent aucun expert. Avec OTELO 1, l’expert reste à l’hôpital et le robot devient sa main.</p>'),
        view: 'probe', anim: 'exam', show: { labels: false }, status: false
    },
    {
        title: p('It sits on the patient', 'Il est posé sur le patient'),
        text: p(
            '<p>The white <b>ring</b> rests on the belly. Three legs and handles let an assistant (not a specialist) hold the robot in place.</p><p>The green box contains the heavy motors for the slides. Keeping them high, near the base, makes the moving part light, so the probe does not shake.</p>',
            '<p>L’<b>anneau</b> blanc repose sur le ventre. Trois pieds et des poignées permettent à un assistant (non spécialiste) de maintenir le robot.</p><p>Le boîtier vert contient les moteurs lourds des glissières. Les garder en haut, près de la base, allège la partie mobile : la sonde ne tremble pas.</p>'),
        view: 'housing', pose: 'rest', status: false,
        try: [btn(p('Lab bench view (as in the photos)', 'Vue sur paillasse (comme les photos)'), 'layers', () => robot.setScene(robot.scene3d === 'bench' ? 'clinic' : 'bench'))]
    },
    {
        title: p('P1 and P2: choose the spot', 'P1 et P2 : choisir l’endroit'),
        text: p(
            '<p>Two <b>slides</b> move the whole wrist sideways, 5 cm along x (P1) and 5 cm along y (P2). Together they choose <b>where</b> the probe touches the skin.</p><p>“P” means prismatic: a joint that slides.</p>',
            '<p>Deux <b>glissières</b> déplacent tout le poignet latéralement, 5 cm selon x (P1) et 5 cm selon y (P2). Ensemble, elles choisissent <b>où</b> la sonde touche la peau.</p><p>« P » signifie prismatique : une articulation qui glisse.</p>'),
        view: 'slides', pose: 'rest', highlight: 0, wiggle: 0, status: false,
        try: [btn(p('Move P1', 'Bouger P1'), 'play', () => { robot.highlight(0); robot.wiggle(0, 0); }), btn(p('Move P2', 'Bouger P2'), 'play', () => { robot.highlight(1); robot.wiggle(1, 0); })]
    },
    {
        title: p('R1: which way to lean', 'R1 : de quel côté pencher'),
        text: p(
            '<p>The first <b>rotation</b> turns the whole wrist around a vertical axis. It chooses the <b>direction</b> in which the probe leans: towards the head, the feet, left or right.</p><p>“R” means revolute: a joint that turns.</p>',
            '<p>La première <b>rotation</b> fait tourner tout le poignet autour d’un axe vertical. Elle choisit la <b>direction</b> dans laquelle la sonde penche : vers la tête, les pieds, à gauche ou à droite.</p><p>« R » signifie rotoïde : une articulation qui tourne.</p>'),
        view: 'wrist', pose: 'rest', highlight: 2, wiggle: 2, show: { axes: true }, status: false,
        try: [btn(p('Turn R1 again', 'Tourner R1 encore'), 'play', () => robot.wiggle(2, 0))]
    },
    {
        title: p('R2: how much to tilt', 'R2 : de combien incliner'),
        text: p(
            '<p>The big pink motor tilts the probe. Its angle alone sets the <b>tilt</b>: from 0° (probe straight down) to <b>85.4°</b> (almost flat).</p><p>The green cone shows every direction the probe can reach.</p>',
            '<p>Le gros moteur rose incline la sonde. Son angle fixe à lui seul l’<b>inclinaison</b> : de 0° (sonde verticale) à <b>85,4°</b> (presque à plat).</p><p>Le cône vert montre toutes les directions que la sonde peut atteindre.</p>'),
        view: 'wrist', pose: 'rest', highlight: 3, wiggle: 3, show: { axes: true, cone: true }, hud: true, status: false,
        try: [btn(p('Tilt again', 'Incliner encore'), 'play', () => robot.wiggle(3, 0))]
    },
    {
        title: p('R3: turn the image', 'R3 : tourner l’image'),
        text: p(
            '<p>The last rotation spins the probe <b>around its own axis</b>. The probe stays in place but the blue image plane turns, like a doctor rotating the probe to see an organ lengthwise or crosswise.</p>',
            '<p>La dernière rotation fait tourner la sonde <b>sur elle-même</b>. La sonde reste en place mais le plan de l’image bleue tourne, comme un médecin qui tourne la sonde pour voir un organe en long ou en travers.</p>'),
        view: 'probe', pose: 'rest', highlight: 4, wiggle: 4, status: false,
        try: [btn(p('Spin again', 'Tourner encore'), 'play', () => robot.wiggle(4, 0))]
    },
    {
        title: p('P3: press on the skin', 'P3 : appuyer sur la peau'),
        text: p(
            '<p>A third slide pushes the probe <b>along its axis</b> (3 cm), to press more or less on the skin. A force sensor measures the contact so the patient is not hurt.</p><p>That makes 6 motors: 3 slides (P1, P2, P3) and 3 rotations (R1, R2, R3).</p>',
            '<p>Une troisième glissière pousse la sonde <b>le long de son axe</b> (3 cm), pour appuyer plus ou moins sur la peau. Un capteur d’effort mesure le contact pour ne pas blesser le patient.</p><p>Cela fait 6 moteurs : 3 glissières (P1, P2, P3) et 3 rotations (R1, R2, R3).</p>'),
        view: 'probe', pose: 'rest', highlight: 5, wiggle: 5, status: false,
        try: [btn(p('Push again', 'Appuyer encore'), 'play', () => robot.wiggle(5, 0))]
    },
    {
        title: p('The clever trick: a fixed pivot point', 'L’astuce : un point de pivot fixe'),
        text: p(
            '<p>Watch a sonographer: the tip of the probe stays on <b>one point</b> of the skin while the hand tilts and turns it.</p><p>OTELO 1 does the same mechanically: the three rotation axes (dashed lines) always cross at the <b>red point on the skin</b>. Engineers call it a <b>remote centre of motion</b> (RCM).</p>',
            '<p>Observez un échographiste : la pointe de la sonde reste sur <b>un point</b> de la peau pendant que la main l’incline et la tourne.</p><p>OTELO 1 fait de même, mécaniquement : les trois axes de rotation (pointillés) se croisent toujours au <b>point rouge sur la peau</b>. Les ingénieurs l’appellent <b>centre de rotation déporté</b> (RCM).</p>'),
        view: 'wrist', pose: 'rest', anim: 'pivot', show: { axes: true }, status: false
    },
    {
        title: p('α: the shape that matters', 'α : la forme qui compte'),
        text: p(
            '<p>The wrist axes are not at 90°: they meet at a fixed angle <b>α = 42.7°</b>. It is a shape of the metal, not a motor, and it sets the maximum tilt (2α).</p><p>Researchers chose 42.7° by calculation, so that the wrist moves well in every direction. Try another value:</p>',
            '<p>Les axes du poignet ne sont pas à 90° : ils se rejoignent selon un angle fixe <b>α = 42,7°</b>. C’est une forme du métal, pas un moteur, et il fixe l’inclinaison maximale (2α).</p><p>Les chercheurs ont choisi 42,7° par le calcul, pour que le poignet bouge bien dans toutes les directions. Essayez une autre valeur :</p>'),
        view: 'wide', pose: 'max', show: { axes: true, cone: true, labels: false }, alpha: true, hud: true, status: false
    },
    {
        title: p('The weak spot: the singularity', 'Le point faible : la singularité'),
        text: p(
            '<p>When the probe points <b>straight down</b>, the R1 and R3 axes line up and do the same thing: the robot loses one rotation. Near this position, a small calm gesture of the doctor needs the wrist motors to spin <b>very fast</b>.</p><p>Sadly it is the position doctors use the most! Press the button and watch the motor speed.</p>',
            '<p>Quand la sonde pointe <b>droit vers le bas</b>, les axes R1 et R3 s’alignent et font la même chose : le robot perd une rotation. Près de cette position, un petit geste calme du médecin oblige les moteurs du poignet à tourner <b>très vite</b>.</p><p>C’est malheureusement la position la plus utilisée ! Appuyez sur le bouton et regardez la vitesse des moteurs.</p>'),
        view: 'wrist', pose: 'perp', show: { axes: true }, hud: true,
        try: [btn(p('Cross the singularity', 'Traverser la singularité'), 'alert', () => robot.play('cross'), 'btn-rose')],
        why: p('Fixes: limit the motor speeds, use only R1 or R3 near the vertical, avoid passing exactly through it, or change the mechanics (done for OTELO 2).', 'Solutions : limiter la vitesse des moteurs, n’utiliser que R1 ou R3 près de la verticale, éviter de passer exactement par elle, ou changer la mécanique (fait pour OTELO 2).')
    },
    {
        title: p('Your turn: be the doctor', 'À vous : jouez le médecin'),
        text: p(
            '<p><b>Drag the dot</b> to aim the probe, like the expert with the fake probe. The robot computes its 6 motor angles live (its “inverse model”). Red areas are close to a singularity.</p>',
            '<p><b>Faites glisser le point</b> pour orienter la sonde, comme l’expert avec la fausse sonde. Le robot calcule ses 6 angles moteurs en direct (son « modèle inverse »). Les zones rouges sont proches d’une singularité.</p>'),
        view: 'home', pose: 'rest', show: { axes: true }, pad: true, hud: true,
        end: true
    }
];

/* ---------------- render a step ---------------- */
let cur = 0;
const progress = $('#tour-progress');
steps.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => go(i));
    progress.appendChild(b);
});

function body(s) {
    let h = tr(s.text);
    if (s.try) h += `<div class="tour-try">${s.try.map((t, k) => `<button class="btn btn-sm ${t.cls}" data-try="${k}">${icon(t.ic)}<span>${tr(t.label)}</span></button>`).join('')}</div>`;
    if (s.alpha) h += `<label class="range tour-mini"><span><span>α</span><b id="t-alpha-v">${fmt(robot.state.alpha / D, 1)}°</b></span><input type="range" id="t-alpha" min="20" max="50" step="0.1" value="${(robot.state.alpha / D).toFixed(1)}"></label>`;
    if (s.pad) h += `<div class="pad-wrap"><canvas id="t-pad" class="pad" width="420" height="420" style="width:min(100%,230px)" aria-label="Probe direction pad"></canvas></div>`;
    if (s.why) h += `<p class="why">${tr(s.why)}</p>`;
    if (s.end) h += `<div class="btn-row" style="margin-top:6px">
        <a class="btn btn-sm btn-primary" href="quiz.html">${icon('help')}<span>${tr(p('Take the quiz', 'Faire le quiz'))}</span></a>
        <a class="btn btn-sm btn-ghost" href="lab.html">${icon('cube')}<span>${tr(p('Free 3D lab', 'Labo 3D libre'))}</span></a>
        <a class="btn btn-sm btn-ghost" href="learn.html">${icon('book')}<span>${tr(p('The maths', 'Les maths'))}</span></a></div>`;
    return h;
}

function go(i, { instant = false, textOnly = false } = {}) {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    const s = steps[cur];
    if (!textOnly) apply3d(s, instant);
    card3(s);
}
function apply3d(s, instant) {
    robot.stop();
    robot.highlight(s.highlight ?? -1);
    robot.show(Object.assign({}, BASE_SHOW, s.show || {}));
    if (!s.alpha && Math.abs(robot.state.alpha - K.ALPHA) > 1e-6) robot.setAlpha(K.ALPHA_DEG);
    if (cur !== 2 && robot.scene3d !== 'clinic') robot.setScene('clinic');
    robot.flyTo(s.view, instant ? 1 : 1300);
    if (s.pose) robot.tweenTo(PRESETS[s.pose], instant ? 1 : 900);
    if (s.anim && !reduce) setTimeout(() => { if (steps[cur] === s) robot.play(s.anim); }, instant ? 0 : 500);
    if (s.wiggle !== undefined && !reduce) setTimeout(() => { if (steps[cur] === s && !robot.state.anim) robot.wiggle(s.wiggle, 0); }, 1300);
    $('#tour-hud').hidden = !s.hud;
}
function card3(s) {
    $('#tour-n').innerHTML = `${icon('compass')}<span>${tr(p('Step', 'Étape'))} ${cur + 1} / ${steps.length}</span>`;
    $('#tour-title').textContent = tr(s.title);
    $('#tour-body').innerHTML = body(s);
    $('#tour-body').scrollTop = 0;
    $('#tour-count').textContent = `${cur + 1}/${steps.length}`;
    $('#tour-prev').disabled = cur === 0;
    const next = $('#tour-next');
    next.innerHTML = s.end ? `${icon('check')}<span>${tr(p('Finish', 'Terminer'))}</span>` : `<span>${tr(p(cur === 0 ? 'Start' : 'Next', cur === 0 ? 'Commencer' : 'Suivant'))}</span>${icon('arrow-right')}`;
    [...progress.children].forEach((b, k) => {
        b.className = k === cur ? 'on' : k < cur ? 'done' : '';
        b.setAttribute('aria-selected', String(k === cur));
        b.setAttribute('aria-label', `${tr(p('Step', 'Étape'))} ${k + 1}: ${tr(steps[k].title)}`);
    });
    // step widgets
    document.querySelectorAll('[data-try]').forEach(b => b.addEventListener('click', () => s.try[+b.dataset.try].act()));
    if (s.alpha) {
        const a = $('#t-alpha'); fillRange(a);
        a.addEventListener('input', () => { robot.setAlpha(+a.value); $('#t-alpha-v').textContent = fmt(+a.value, 1) + '°'; robot.tweenTo([0, 0, 30 * D, 0, 0, 5], 1); });
    }
    pad = s.pad ? createPad($('#t-pad'), robot) : null;
    if (pad) setTimeout(() => pad && pad.draw(), 50);
    lastStatus = '?';
    history.replaceState(null, '', '#step-' + (cur + 1));
    try { localStorage.setItem('otelo-tour', String(cur)); } catch (e) { /* ignore */ }
}

$('#tour-prev').addEventListener('click', () => go(cur - 1));
$('#tour-next').addEventListener('click', () => { if (steps[cur].end) location.href = 'quiz.html'; else go(cur + 1); });
document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
});

/* leave room for the card on wide screens */
const card = $('#tour-card');
function layout() {
    const wide = window.innerWidth > 760;
    robot.setShift(wide ? Math.min(0.24, (card.offsetWidth + 20) / window.innerWidth / 2) : 0);
}
new ResizeObserver(layout).observe(document.body);

onLang(() => go(cur, { textOnly: true }));
onTheme(() => pad && pad.invalidate());

const m = location.hash.match(/step-(\d+)/);
layout();
go(m ? +m[1] - 1 : 0, { instant: true });
