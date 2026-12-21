import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import Stage, { detectLow } from '../three/Stage.jsx';
import { createDirector, createTelemetry, SHOTS } from '../three/director.js';
import { PRESETS, LIMITS } from '../three/otelo.js';
import * as K from '../lib/kin.js';
import { useLang, useTitle, fmt } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { StatusPill, useTelemetry, JOINT_COLORS } from '../components/hud.jsx';

const D = Math.PI / 180;
const isLight = () => document.documentElement.classList.contains('light');
const fgA = a => (isLight() ? `rgba(11,24,36,${a})` : `rgba(255,255,255,${a})`);
const NAMES = ['P1', 'P2', 'R1', 'R2', 'R3', 'P3'];
const ROLES = [
    ['left / right', 'gauche / droite'],
    ['forward / back', 'avant / arrière'],
    ['direction of the tilt', 'direction de l’inclinaison'],
    ['how much it tilts', 'combien elle penche'],
    ['spins the probe on itself', 'fait tourner la sonde sur elle-même'],
    ['presses on the skin', 'appuie sur la peau']
];
const GROUPS = [
    ['3 slides: the probe moves', '3 translations : la sonde se déplace', 'move', [0, 1, 5]],
    ['3 rotations: the probe turns', '3 rotations : la sonde tourne', 'rotate', [2, 3, 4]]
];
const DEMOS = {
    exam: ['Exam', 'Examen', 'play', 'The probe sweeps the belly, as in a real exam.', 'La sonde balaie le ventre, comme pendant un vrai examen.'],
    pivot: ['Fixed point', 'Point fixe', 'rotate', 'The probe tilts around one point of the skin: it never slides.', 'La sonde penche autour d’un seul point de la peau : elle ne glisse jamais.'],
    cross: ['Singularity', 'Singularité', 'alert', 'The probe passes vertical: R1 must spin very fast. That is the singularity.', 'La sonde passe à la verticale : R1 doit tourner très vite. C’est la singularité.']
};
const LAYERS = [
    ['axes', 'Motor axes', 'Axes des moteurs', 'coloured arrows on each motor', 'flèches de couleur sur chaque moteur'],
    ['beam', 'Ultrasound beam', 'Faisceau d’ultrasons', 'what the probe “sees”', 'ce que la sonde « voit »'],
    ['cone', 'Reachable zone', 'Zone atteignable', 'every direction the probe can aim', 'toutes les directions possibles'],
    ['housing', 'Housing', 'Boîtier', 'the box that hides P1 and P2', 'la boîte qui cache P1 et P2']
];
const TIPS = {
    0: ['P1 · slide along x (±25 mm)', 'P1 · glissière selon x (±25 mm)'],
    1: ['P2 · slide along y (±25 mm)', 'P2 · glissière selon y (±25 mm)'],
    2: ['R1 · turns the wrist about the vertical', 'R1 · tourne le poignet autour de la verticale'],
    3: ['R2 · sets the probe tilt (0 → 85.4°)', 'R2 · règle l’inclinaison (0 → 85,4°)'],
    4: ['R3 · spins the probe: image plane', 'R3 · fait tourner la sonde : plan de coupe'],
    5: ['P3 · pushes the probe on the skin', 'P3 · appuie la sonde sur la peau'],
    housing: ['Housing · contains the P1/P2 slides', 'Boîtier · contient les glissières P1/P2'],
    rcm: ['RCM · the point the probe pivots about', 'RCM · le point autour duquel la sonde pivote']
};
const VIEWS = [['lab', '3/4', '3/4'], ['top', 'Top', 'Dessus'], ['side', 'Side', 'Côté'], ['wrist', 'Wrist', 'Poignet'], ['probe', 'Probe', 'Sonde']];

const toDisp = (q, j) => (K.SIGMA[j] ? q[j] : (((q[j] / D) + 540) % 360) - 180);
const fromDisp = (v, j) => (K.SIGMA[j] ? v : v * D);

export default function Lab() {
    const { lang, t } = useLang();
    useTitle('Move the robot', 'Bouger le robot');
    const [params] = useSearchParams();
    const director = useMemo(() => {
        const preset = PRESETS[params.get('pose')] || PRESETS.report;
        const scene = ['studio', 'clinic', 'bench', 'ward'].includes(params.get('scene')) ? params.get('scene') : 'ward';
        const d = createDirector({
            shot: scene === 'ward' ? SHOTS.room : SHOTS.lab, shotOffset: [innerWidth >= 1024 ? 0.12 : 0, 0], scene, q: preset.slice(), anim: null, telRate: 0.05,
            show: { axes: true, beam: true, cone: false, frames: false, patient: true, housing: true, rcm: true }
        });
        const a = params.get('anim');
        if (a && ['exam', 'pivot', 'cross'].includes(a)) d.play(a, a === 'cross' ? { dur: 7 } : {});
        return d;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const telemetry = useMemo(createTelemetry, []);
    const tel = useTelemetry(telemetry);
    const [tab, setTabRaw] = useState(params.get('tab') || 'joints');
    const [show, setShow] = useState(director.show);
    // opening the DH table shows the DH frames in 3D
    const setTab = (id) => { setTabRaw(id); if (id === 'dh') { director.scene = 'studio'; setScene('studio'); director.fly({ pos: [6.2, 1.2, 6.6], target: [0, -0.6, 0] }); { const sh = { ...director.show, frames: true, patient: false }; director.show = sh; setShow(sh); } } };
    const [scene, setScene] = useState(director.scene);
    const [xray, setXray] = useState(false);
    const [alphaDeg, setAlphaDeg] = useState(42.7);
    const [hl, setHl] = useState(-1);
    const [tip, setTip] = useState(null);
    const [panelOpen, setPanelOpen] = useState(true);
    const hlTimer = useRef();

    useEffect(() => {
        const j = params.get('joint');
        if (j !== null && +j >= 0 && +j < 6) setTimeout(() => wiggle(+j), 600);
        return () => { document.body.style.cursor = ''; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const highlight = (j, ms = 2600) => {
        director.highlight = j; setHl(j);
        clearTimeout(hlTimer.current);
        if (ms) hlTimer.current = setTimeout(() => { director.highlight = -1; setHl(-1); }, ms);
    };
    const setJoint = (j, v) => {
        director.stop();
        const q = director.q.slice();
        q[j] = fromDisp(v, j);
        director.q = q;
        highlight(j, 1200);
    };
    const wiggle = (j) => { director.play('wiggle', { joint: j, from: director.q.slice() }); highlight(j, 3400); };
    const preset = (name) => director.goto(PRESETS[name]);
    const toggleShow = (k) => { const s = { ...director.show, [k]: !director.show[k] }; director.show = s; setShow(s); };
    const pickScene = (s) => { director.scene = s; setScene(s); director.fly(s === 'ward' ? 'room' : 'lab'); };
    const toggleXray = () => { director.xray = !director.xray; setXray(director.xray); };
    const setAlpha = (v) => { setAlphaDeg(v); director.alpha = v * D; };
    const play = (a) => (director.anim === a ? director.stop() : director.play(a, a === 'cross' ? { dur: 7 } : {}));

    const onPick = (p) => { if (typeof p === 'number') { highlight(p); setTab('joints'); } };
    const onHover = (p, e) => {
        if (p === null || p === undefined || detectLow()) { setTip(null); document.body.style.cursor = ''; return; }
        document.body.style.cursor = typeof p === 'number' ? 'pointer' : '';
        setTip({ p, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY });
    };
    const L = lang === 'fr' ? 1 : 0;

    return (
        <div className="fixed inset-0 overflow-hidden bg-ink">
            <h1 className="sr-only">{t('Move the robot: OTELO 1 in the exam room', 'Bouger le robot : OTELO 1 dans la salle d’examen')}</h1>
            <Stage director={director} telemetry={telemetry} orbit bare={scene === 'ward'} floor={false} className="absolute inset-x-0 top-16 h-[calc(100%-4rem)] max-lg:h-[calc(52%-4rem)]" onPick={onPick} onHover={onHover} />
            {tip && TIPS[tip.p] && (
                <div className="pointer-events-none fixed z-40 glass-strong rounded-lg px-3 py-2 text-xs text-fg" style={{ left: tip.x + 14, top: tip.y + 14 }}>
                    {TIPS[tip.p][L]}
                </div>
            )}

            <div className={`pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 transition-[left] duration-500 max-lg:hidden ${panelOpen ? 'lg:left-[calc(50%+207px)]' : ''}`}>
                <StatusPill tel={tel} className="glass-strong" />
            </div>

            {/* ---------- control panel ---------- */}
            <aside className={`absolute z-30 flex flex-col glass-strong transition-transform duration-500
                lg:bottom-4 lg:left-4 lg:top-20 lg:w-[390px] lg:rounded-2xl
                max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-[52%] max-lg:rounded-t-3xl ${panelOpen ? '' : 'lg:-translate-x-[110%]'}`} aria-label={t('Controls', 'Commandes')}>
                <div className="flex items-center gap-1 overflow-x-auto border-b border-line p-2 [scrollbar-width:none]" role="tablist">
                    {[['joints', 'sliders', t('Motors', 'Moteurs')], ['dh', 'grid', t('DH table', 'Tableau DH')], ['doctor', 'hand', t('Steer', 'Piloter')], ['scene', 'eye', t('Display', 'Affichage')], ['data', 'pulse', t('Data', 'Données')]].map(([id, icon, label]) => (
                        <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                            className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-1.5 py-2 max-sm:flex-none max-sm:px-2.5 text-[0.76rem] font-medium transition-colors ${id === 'data' ? 'lg:hidden' : ''} ${tab === id ? 'bg-cyan/15 text-cyan' : 'text-soft hover:bg-fg/5 hover:text-fg'}`}>
                            <Icon name={icon} className="h-4 w-4 shrink-0" /><span className="whitespace-nowrap">{label}</span>
                        </button>
                    ))}
                    <button className="ml-1 hidden h-8 w-8 place-items-center rounded-lg text-mute hover:text-fg lg:grid" onClick={() => { setPanelOpen(false); director.shotOffset = [0, 0]; }} aria-label={t('Hide panel', 'Masquer le panneau')}><Icon name="arrowL" className="h-4 w-4" /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-4" data-lenis-prevent>
                    {tab === 'joints' && (
                        <div className="space-y-5">
                            <p className="text-sm leading-relaxed text-soft">{t('OTELO 1 has 6 motors. Drag a slider, or click a name to see that motor move.', 'OTELO 1 a 6 moteurs. Glissez un curseur, ou cliquez un nom pour voir ce moteur bouger.')}</p>
                            {GROUPS.map(([gen, gfr, gic, js]) => (
                                <div key={gen}>
                                    <p className="mb-1.5 flex items-center gap-2 text-[0.82rem] font-semibold"><Icon name={gic} className="h-4 w-4 text-cyan" />{L ? gfr : gen}</p>
                                    {js.map(j => {
                                        const n = NAMES[j];
                                        const [lo, hi, step] = LIMITS[j];
                                        const v = toDisp(tel.q, j);
                                        return (
                                            <div key={n} className={`rounded-xl px-2.5 py-2 transition-colors ${hl === j ? 'bg-fg/[0.06] ring-1 ring-inset ring-fg/10' : ''}`}>
                                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                                    <button className="group flex items-center gap-2 text-left" onClick={() => wiggle(j)} title={t('Show me', 'Montre-moi')}>
                                                        <span className="grid h-6 min-w-8 place-items-center rounded-md px-1 text-xs font-semibold" style={{ color: JOINT_COLORS[j], background: `color-mix(in srgb, ${JOINT_COLORS[j]} 14%, transparent)` }}>{n}</span>
                                                        <span className="text-[0.85rem] text-fg">{ROLES[j][L]}</span>
                                                        <Icon name="play" className="h-3 w-3 text-mute opacity-0 transition-opacity group-hover:opacity-100" />
                                                    </button>
                                                    <span className="num text-xs text-soft">{fmt(v, 1, lang)}{K.SIGMA[j] ? ' mm' : '°'}</span>
                                                </div>
                                                <input type="range" className="range" min={lo} max={hi} step={step} value={v}
                                                    style={{ '--p': `${(v - lo) / (hi - lo) * 100}%` }}
                                                    onChange={e => setJoint(j, +e.target.value)} aria-label={`${n} · ${ROLES[j][L]}`} />
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                            <div>
                                <p className="mb-2 text-[0.82rem] font-semibold">{t('Ready-made positions', 'Positions prêtes')}</p>
                                <div className="flex flex-wrap gap-2">
                                    {[['rest', t('Rest', 'Repos')], ['perp', t('Probe vertical', 'Sonde verticale')], ['report', t('Typical exam', 'Examen type')], ['max', t('Max tilt', 'Inclinaison max')]].map(([k, l]) => (
                                        <button key={k} className="chip" onClick={() => preset(k)}>{l}</button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                    {tab === 'dh' && <DHTab director={director} tel={tel} t={t} lang={lang} alphaDeg={alphaDeg} setAlpha={setAlpha} show={show} toggleShow={toggleShow} highlight={highlight} />}
                    {tab === 'doctor' && <DoctorTab director={director} tel={tel} t={t} lang={lang} />}
                    {tab === 'scene' && (
                        <div className="space-y-6">
                            <div>
                                <p className="mb-2 text-[0.82rem] font-semibold">{t('Where is the robot?', 'Où est le robot ?')}</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {[['ward', 'hospital', t('Exam room', 'Salle d’examen'), t('realistic', 'réaliste')], ['studio', 'cube', t('Hologram', 'Hologramme'), t('to see the parts', 'pour voir les pièces')]].map(([k, ic, l, sub]) => (
                                        <button key={k} onClick={() => pickScene(k)} aria-pressed={scene === k}
                                            className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${scene === k ? 'border-cyan bg-cyan/10' : 'border-line hover:border-fg/30'}`}>
                                            <Icon name={ic} className={`h-4 w-4 ${scene === k ? 'text-cyan' : 'text-soft'}`} />
                                            <span className="text-sm font-semibold">{l}</span>
                                            <span className="text-xs text-mute">{sub}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <p className="mb-1 text-[0.82rem] font-semibold">{t('Show or hide', 'Afficher ou cacher')}</p>
                                <div className="divide-y divide-line">
                                    {[...LAYERS, ...(scene === 'ward' ? [] : [['patient', 'Patient', 'Patient', 'the belly under the probe', 'le ventre sous la sonde']])].map(([k, en, fr, den, dfr]) => (
                                        <Toggle key={k} on={!!show[k]} onClick={() => toggleShow(k)} label={L ? fr : en} desc={L ? dfr : den} />
                                    ))}
                                    <Toggle on={xray} onClick={toggleXray} label={t('See through', 'Voir à travers')} desc={t('makes the housing transparent', 'rend le boîtier transparent')} />
                                </div>
                            </div>
                            <details className="group rounded-xl border border-line p-3">
                                <summary className="cursor-pointer list-none text-[0.82rem] font-semibold text-soft group-open:text-fg">{t('For engineers', 'Pour les ingénieurs')} <span className="text-mute">+</span></summary>
                                <div className="mt-3 space-y-4">
                                    <Toggle on={!!show.frames} onClick={() => toggleShow('frames')} label={t('DH frames', 'Repères DH')} desc={t('one x-y-z frame per joint', 'un repère x-y-z par articulation')} />
                                    <div>
                                        <div className="mb-2 flex items-baseline justify-between">
                                            <p className="text-xs text-soft">{t('Wrist angle α', 'Angle du poignet α')}</p>
                                            <span className="num text-xs text-cyan">{fmt(alphaDeg, 1, lang)}° · max {fmt(2 * alphaDeg, 1, lang)}°</span>
                                        </div>
                                        <input type="range" className="range" min="20" max="44" step="0.1" value={alphaDeg} style={{ '--p': `${(alphaDeg - 20) / 24 * 100}%` }} onChange={e => setAlpha(+e.target.value)} aria-label="α" />
                                        <button className="chip mt-3" onClick={() => setAlpha(42.7)}>{t('Back to 42.7°', 'Revenir à 42,7°')}</button>
                                    </div>
                                </div>
                            </details>
                            <div className="sm:hidden">
                                <p className="mb-2 text-[0.82rem] font-semibold">{t('Camera', 'Caméra')}</p>
                                <div className="grid grid-cols-3 gap-2">
                                    {VIEWS.map(([k, en, fr]) => <button key={k} className="chip justify-center" onClick={() => director.fly(k === 'lab' && scene === 'ward' ? 'room' : k)}>{L ? fr : en}</button>)}
                                </div>
                            </div>
                        </div>
                    )}
                    {tab === 'data' && <DataPanel tel={tel} telemetry={telemetry} t={t} lang={lang} />}
                </div>
            </aside>
            {!panelOpen && (
                <button className="absolute left-4 top-20 z-30 btn btn-ghost btn-sm max-lg:hidden" onClick={() => { setPanelOpen(true); director.shotOffset = [innerWidth >= 1024 ? 0.12 : 0, 0]; }}><Icon name="sliders" className="h-4 w-4" />{t('Controls', 'Commandes')}</button>
            )}

            {/* ---------- demos + camera, with a line saying what is happening ---------- */}
            <div className={`absolute left-1/2 z-30 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-col items-center gap-2 transition-[left] duration-500 lg:bottom-4 max-lg:top-[calc(52%-3.6rem)] ${panelOpen ? 'lg:left-[calc(50%+207px)]' : ''}`}>
                <p key={tel.anim || 'none'} className="glass-strong rounded-full px-4 py-1.5 text-center text-[0.82rem] text-soft max-lg:hidden" style={{ animation: 'fadeUp .4s var(--ease-out-expo) both' }}>
                    {tel.anim && DEMOS[tel.anim] ? <><strong className="text-fg">{DEMOS[tel.anim][L]} : </strong>{DEMOS[tel.anim][3 + L]}</> : t('Start a demo, or move the motors on the left. Drag the 3D to turn it.', 'Lancez une démo, ou bougez les moteurs à gauche. Glissez la 3D pour la tourner.')}
                </p>
                <div className="flex items-center gap-1.5 rounded-full glass-strong p-1.5">
                    <span className="px-2 text-xs font-semibold text-mute max-sm:hidden">{t('Demos', 'Démos')}</span>
                    {Object.entries(DEMOS).map(([a, [en, fr, icon]]) => (
                        <button key={a} onClick={() => play(a)} className={`chip border-0 max-sm:px-3 ${tel.anim === a ? 'on' : ''}`}>
                            <Icon name={tel.anim === a ? 'stop' : icon} className="h-3.5 w-3.5" />{L ? fr : en}
                        </button>
                    ))}
                    <span className="mx-1 h-5 w-px bg-line max-sm:hidden" />
                    <span className="flex items-center gap-1 px-1 text-xs font-semibold text-mute max-sm:hidden"><Icon name="camera" className="h-3.5 w-3.5" />{t('View', 'Vue')}</span>
                    <div className="flex items-center gap-1 max-sm:hidden">
                        {VIEWS.map(([k, en, fr]) => (
                            <button key={k} className="chip border-0 px-2.5" onClick={() => director.fly(k === 'lab' && scene === 'ward' ? 'room' : k)}>{L ? fr : en}</button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function Toggle({ on, onClick, label, desc }) {
    return (
        <button onClick={onClick} aria-pressed={on} className="flex w-full items-center gap-3 py-2.5 text-left">
            <span className="flex-1">
                <span className="block text-sm font-medium">{label}</span>
                {desc && <span className="block text-xs text-mute">{desc}</span>}
            </span>
            <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-cyan' : 'bg-fg/20'}`}>
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? 'left-[1.1rem]' : 'left-0.5'}`} />
            </span>
        </button>
    );
}

/* ---------- live data: big numbers, speed trace, T6 ---------- */
function DataPanel({ tel, telemetry, t, lang }) {
    const canvas = useRef();
    useEffect(() => {
        const hist = [];
        const draw = () => {
            const s = telemetry.get();
            hist.push(s.speed); if (hist.length > 120) hist.shift();
            const c = canvas.current; if (!c || !c.clientWidth) return;
            const W = c.width = c.clientWidth * 2, H = c.height = c.clientHeight * 2, g = c.getContext('2d');
            const max = Math.max(4, ...hist);
            g.strokeStyle = fgA(0.07); g.lineWidth = 1;
            [0.25, 0.5, 0.75].forEach(f => { g.beginPath(); g.moveTo(0, H * f); g.lineTo(W, H * f); g.stroke(); });
            const y3 = H - 3 / max * H;
            g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,77,94,0.6)'; g.beginPath(); g.moveTo(0, y3); g.lineTo(W, y3); g.stroke(); g.setLineDash([]);
            const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, 'rgba(77,232,255,0.35)'); grad.addColorStop(1, 'rgba(77,232,255,0)');
            g.beginPath();
            hist.forEach((v, i) => { const x = i / 119 * W, y = H - Math.min(v, max) / max * H; i ? g.lineTo(x, y) : g.moveTo(x, y); });
            g.lineWidth = 3; g.strokeStyle = '#4de8ff'; g.stroke();
            g.lineTo((hist.length - 1) / 119 * W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = grad; g.fill();
        };
        return telemetry.subscribe(draw);
    }, [telemetry]);
    const big = [
        [t('Tilt θ', 'Inclinaison θ'), `${fmt(tel.tilt, 1, lang)}°`, tel.tilt < 10 ? 'text-amber' : 'text-fg'],
        ['det J', fmt(tel.det, 3, lang), Math.abs(tel.det) < 0.05 ? 'text-danger' : 'text-fg'],
        ['1/κ', fmt(tel.invk, 3, lang), tel.invk < 0.1 ? 'text-amber' : 'text-fg'],
        [t('Wrist ω', 'Poignet ω'), fmt(tel.speed, 2, lang), tel.speed > 3 ? 'text-danger' : 'text-fg']
    ];
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <p className="mono text-[0.62rem] tracking-[0.2em] text-cyan">{t('LIVE KINEMATICS', 'CINÉMATIQUE LIVE')}</p>
                <span className="flex items-center gap-1.5 mono text-[0.6rem] text-teal"><span className="h-1.5 w-1.5 rounded-full bg-teal shadow-[0_0_8px_#2ee6a6]" />LIVE</span>
            </div>
            <div className="lg:hidden"><StatusPill tel={tel} /></div>
            <div className="grid grid-cols-2 gap-2">
                {big.map(([k, v, c]) => (
                    <div key={k} className="rounded-xl border border-line bg-fg/[0.02] p-3">
                        <p className="mono text-[0.6rem] uppercase tracking-[0.16em] text-mute">{k}</p>
                        <p className={`mt-1 font-display text-2xl font-semibold num ${c}`}>{v}</p>
                    </div>
                ))}
            </div>
            <div>
                <div className="mb-1.5 flex justify-between mono text-[0.6rem] uppercase tracking-[0.16em] text-mute"><span>{t('wrist speed · rad/s', 'vitesse poignet · rad/s')}</span><span className="text-danger/80">— 3</span></div>
                <canvas ref={canvas} className="h-20 w-full rounded-lg border border-line bg-ink/20" aria-hidden="true" />
            </div>
            {tel.T6 && (
                <div>
                    <p className="mb-1.5 mono text-[0.6rem] uppercase tracking-[0.16em] text-mute">⁰T₆ · {t('probe pose (mm)', 'pose de la sonde (mm)')}</p>
                    <div className="grid grid-cols-4 gap-x-2 gap-y-1 rounded-lg border border-line bg-ink/20 p-2.5 mono num text-[0.68rem]">
                        {tel.T6.flatMap((row, i) => row.map((v, j) => (
                            <span key={`${i}${j}`} className={`text-right ${j === 3 && i < 3 ? 'text-cyan' : 'text-soft'}`}>{fmt(Math.abs(v) < 5e-4 ? 0 : v, j === 3 ? 1 : 3, lang)}</span>
                        )))}
                    </div>
                </div>
            )}
            <p className="text-xs leading-relaxed text-mute">
                {t('det J = 0: stuck. ω > 3: too fast.', 'det J = 0 : bloqué. ω > 3 : trop rapide.')}
                {' '}<Link to="/singularity" className="text-cyan hover:underline">{t('Why?', 'Pourquoi ?')}</Link>
            </p>
        </div>
    );
}

/* ---------- "be the doctor": aim the probe like on the expert station ---------- */
function DoctorTab({ director, tel, t, lang }) {
    const pad = useRef();
    const bg = useRef(null);
    const [psi, setPsi] = useState(0);
    const [push, setPush] = useState(5);
    const drag = useRef(false);
    const { theta, phi } = K.probeDirection(tel.q, tel.alpha);
    const W = 440, R = W / 2 - 8;

    useEffect(() => {
        const c = pad.current; c.width = W; c.height = W;
        const g = c.getContext('2d'), al = tel.alpha;
        const img = g.createImageData(W, W), ics = [];
        for (let k = 0; k <= 200; k++) ics.push(K.invCond(K.tiltToQ4(2 * al * k / 200, al), al));
        const icMax = Math.max(...ics);
        for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
            const r = Math.hypot(x - W / 2, y - W / 2), i = (y * W + x) * 4;
            if (r > R) continue;
            const ic = ics[Math.min(200, Math.round(r / R * 200))];
            const bad = ic < 0.1;
            const f = bad ? 0.35 + 0.65 * (1 - ic / 0.1) : Math.min(1, ic / icMax);
            const col = bad ? [255, 77, 94] : [77, 232, 255];
            img.data[i] = col[0] * f * 0.5 + 6; img.data[i + 1] = col[1] * f * 0.5 + 10; img.data[i + 2] = col[2] * f * 0.5 + 14; img.data[i + 3] = 255;
        }
        bg.current = img;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tel.alpha]);

    useEffect(() => {
        const c = pad.current, g = c.getContext('2d'), al = tel.alpha;
        if (!bg.current) return;
        g.putImageData(bg.current, 0, 0);
        g.save(); g.translate(W / 2, W / 2);
        g.strokeStyle = `rgba(255,255,255,0.22)`; g.fillStyle = `rgba(255,255,255,0.6)`; g.font = '500 18px "Geist Variable", monospace'; g.lineWidth = 1.5;
        [20, 40, 60, 80].forEach(d => {
            if (d * D > 2 * al - 6 * D) return;
            const r = d * D / (2 * al) * R;
            g.beginPath(); g.arc(0, 0, r, 0, 2 * Math.PI); g.stroke();
            g.fillText(`${d}°`, r * 0.71 + 4, -r * 0.71 - 4);
        });
        g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.moveTo(0, -R); g.lineTo(0, R); g.strokeStyle = `rgba(255,255,255,0.1)`; g.stroke();
        g.beginPath(); g.arc(0, 0, R, 0, 2 * Math.PI); g.strokeStyle = 'rgba(77,232,255,0.7)'; g.lineWidth = 2; g.stroke();
        const r = theta / (2 * al) * R, px = r * Math.cos(phi), py = -r * Math.sin(phi);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(px, py); g.strokeStyle = `rgba(255,255,255,1)`; g.lineWidth = 2.5; g.stroke();
        g.shadowColor = '#4de8ff'; g.shadowBlur = 24;
        g.beginPath(); g.arc(px, py, 14, 0, 2 * Math.PI); g.fillStyle = `rgba(255,255,255,1)`; g.fill();
        g.restore();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [theta, phi, tel.alpha]);

    const fromEvent = (ev) => {
        const rc = pad.current.getBoundingClientRect();
        const Rp = rc.width / 2 * (R / (W / 2));
        let dx = ev.clientX - rc.left - rc.width / 2, dy = -(ev.clientY - rc.top - rc.height / 2);
        const rr = Math.hypot(dx, dy);
        if (rr > Rp) { dx *= Rp / rr; dy *= Rp / rr; }
        const al = director.alpha;
        const th = Math.min(Math.hypot(dx, dy) / Rp, 0.999) * 2 * al;
        director.stop();
        director.q = K.solveDirection(th, Math.atan2(dy, dx), psi * D, director.q[0], director.q[1], push, director.q, al);
    };
    const apply = (newPsi, newPush) => {
        const { theta: th, phi: ph } = K.probeDirection(director.q, director.alpha);
        director.stop();
        director.q = K.solveDirection(th, ph, newPsi * D, director.q[0], director.q[1], newPush, director.q, director.alpha);
    };
    return (
        <div className="space-y-5">
            <p className="text-sm leading-relaxed text-soft">{t('Do what the expert does: drag the white dot to aim the probe. The centre = probe vertical, the edge = maximum tilt. Red = zone where the robot struggles.', 'Faites comme l’expert : glissez le point blanc pour orienter la sonde. Au centre = sonde verticale, au bord = inclinaison max. Rouge = zone où le robot a du mal.')}</p>
            <canvas ref={pad} className="mx-auto block aspect-square w-full max-w-[260px] cursor-grab touch-none rounded-full shadow-[0_0_60px_-20px_#4de8ff]"
                onPointerDown={e => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); fromEvent(e); }}
                onPointerMove={e => drag.current && fromEvent(e)}
                onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}
                role="slider" aria-label={t('Probe direction', 'Direction de la sonde')} aria-valuetext={`${fmt(theta / D, 1, lang)}°`} />
            <div className="flex justify-center gap-6 mono num text-xs">
                <span><span className="text-mute">θ</span> {fmt(theta / D, 1, lang)}°</span>
                <span><span className="text-mute">φ</span> {fmt(((phi / D) + 360) % 360, 0, lang)}°</span>
            </div>
            <label className="block">
                <span className="mb-2 flex justify-between mono text-[0.65rem] uppercase tracking-[0.16em] text-mute"><span>{t('Spin the image plane', 'Tourner le plan de coupe')}</span><span className="num text-fg">{psi}°</span></span>
                <input type="range" className="range" min="-90" max="90" value={psi} style={{ '--p': `${(psi + 90) / 180 * 100}%` }} onChange={e => { setPsi(+e.target.value); apply(+e.target.value, push); }} />
            </label>
            <label className="block">
                <span className="mb-2 flex justify-between mono text-[0.65rem] uppercase tracking-[0.16em] text-mute"><span>{t('Push (P3)', 'Appui (P3)')}</span><span className="num text-fg">{fmt(push, 1, lang)} mm</span></span>
                <input type="range" className="range" min="-10" max="20" step="0.5" value={push} style={{ '--p': `${(push + 10) / 30 * 100}%` }} onChange={e => { setPush(+e.target.value); apply(psi, +e.target.value); }} />
            </label>
        </div>
    );
}

/* ---------- modified DH table (Khalil-Kleinfinger): the joint variables and α are editable ---------- */
function DHTab({ director, tel, t, lang, alphaDeg, setAlpha, show, toggleShow, highlight }) {
    const rows = K.dhTable(tel.q, tel.alpha);
    const deg = v => v / D;
    const setQ = (j, v) => {
        const [lo, hi] = LIMITS[j];
        if (!Number.isFinite(v)) return;
        director.stop();
        const q = director.q.slice();
        q[j] = fromDisp(Math.max(lo, Math.min(hi, v)), j);
        director.q = q;
        highlight(j, 1200);
    };
    // which cell of row j is the joint variable: θ for revolute, r for prismatic
    const cell = (j, kind, value, unit) => {
        const variable = (kind === 'th' && !K.SIGMA[j]) || (kind === 'r' && K.SIGMA[j]);
        const isAlpha = kind === 'al' && (j === 3 || j === 4);
        const v = kind === 'r' || kind === 'd' ? value : deg(value);
        const shown = Math.abs(v) < 5e-4 ? 0 : v;
        if (variable) {
            const [lo, hi, step] = LIMITS[j];
            return <NumIn value={toDisp(tel.q, j)} min={lo} max={hi} step={step} onCommit={x => setQ(j, x)} color={JOINT_COLORS[j]} label={`${K.JOINT_NAMES[j]}`} unit={unit} />;
        }
        if (isAlpha) return <NumIn value={alphaDeg} min={20} max={44} step={0.1} onCommit={x => Number.isFinite(x) && setAlpha(Math.max(20, Math.min(44, x)))} color="var(--color-amber)" label="α" unit="°" />;
        return <span className="num text-mute">{fmt(shown, kind === 'r' || kind === 'd' ? 0 : 1, lang)}{unit}</span>;
    };
    return (
        <div className="space-y-4">
            <p className="text-sm leading-relaxed text-soft">{t('Modified DH table (Khalil-Kleinfinger), the one in the report. Coloured cells are the joint variables: type a value, the 3D robot moves. The yellow cells are the wrist angle α.', 'Tableau DH modifié (Khalil-Kleinfinger), celui du rapport. Les cases en couleur sont les variables articulaires : tapez une valeur, le robot 3D bouge. Les cases jaunes sont l’angle du poignet α.')}</p>
            <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-center text-[0.8rem]">
                    <thead className="bg-fg/[0.04] text-xs text-soft">
                        <tr><th className="px-1.5 py-2 font-semibold">j</th><th className="px-1.5 py-2 font-semibold">σ<sub>j</sub></th><th className="px-1.5 py-2 font-semibold">α<sub>j</sub></th><th className="px-1.5 py-2 font-semibold">d<sub>j</sub></th><th className="px-1.5 py-2 font-semibold">θ<sub>j</sub></th><th className="px-1.5 py-2 font-semibold">r<sub>j</sub></th></tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {rows.map(([al, d, th, r], j) => (
                            <tr key={j}>
                                <td className="px-1.5 py-1.5"><span className="font-semibold" style={{ color: JOINT_COLORS[j] }}>{j + 1}</span><span className="block text-[0.62rem] text-mute">{K.JOINT_NAMES[j]}</span></td>
                                <td className="px-1.5 py-1.5 num text-mute">{K.SIGMA[j]}</td>
                                <td className="px-1 py-1.5">{cell(j, 'al', al, '°')}</td>
                                <td className="px-1 py-1.5">{cell(j, 'd', d, '')}</td>
                                <td className="px-1 py-1.5">{cell(j, 'th', th, '°')}</td>
                                <td className="px-1 py-1.5">{cell(j, 'r', r, '')}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-mute">{t('Lengths in mm, angles in degrees. σ = 1: prismatic (slides), σ = 0: revolute (turns). The other cells are fixed by the mechanics.', 'Longueurs en mm, angles en degrés. σ = 1 : prismatique (glisse), σ = 0 : rotoïde (tourne). Les autres cases sont fixées par la mécanique.')}</p>
            <Toggle on={!!show.frames} onClick={() => toggleShow('frames')} label={t('Show the DH frames in 3D', 'Afficher les repères DH en 3D')} desc={t('red x, green y, blue z; each z is labelled z0 … z6', 'x rouge, y vert, z bleu ; chaque z est nommé z0 … z6')} />
            {tel.T6 && (
                <div>
                    <p className="mb-1.5 text-xs font-semibold text-soft">⁰T₆ = {t('probe pose (result of the table)', 'pose de la sonde (résultat du tableau)')}</p>
                    <div className="grid grid-cols-4 gap-x-2 gap-y-1 rounded-lg border border-line bg-ink/20 p-2.5 num text-[0.72rem]">
                        {tel.T6.flatMap((row, i) => row.map((v, j) => (
                            <span key={`${i}${j}`} className={`text-right ${j === 3 && i < 3 ? 'text-cyan' : 'text-soft'}`}>{fmt(Math.abs(v) < 5e-4 ? 0 : v, j === 3 ? 1 : 3, lang)}</span>
                        )))}
                    </div>
                </div>
            )}
            <button className="chip" onClick={() => { director.goto(PRESETS.report); setAlpha(42.7); }}><Icon name="reset" className="h-3.5 w-3.5" />{t('Reset the table', 'Réinitialiser le tableau')}</button>
        </div>
    );
}

/* number box that only applies the value on Enter / leaving the box, so typing "-" or "1." is not lost */
function NumIn({ value, min, max, step, onCommit, color, label, unit }) {
    const [draft, setDraft] = useState(null);
    const shown = draft ?? (Math.round(value * 10) / 10).toString();
    const commit = () => { if (draft !== null) { onCommit(parseFloat(draft.replace(',', '.'))); setDraft(null); } };
    return (
        <label className="inline-flex items-center rounded-md px-1 py-0.5 ring-1 ring-inset" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, '--tw-ring-color': `color-mix(in srgb, ${color} 45%, transparent)` }} title={`${label} (${min} … ${max}${unit})`}>
            <input type="text" inputMode="decimal" value={shown} aria-label={`${label}, ${min} … ${max}`}
                onChange={e => setDraft(e.target.value)} onBlur={commit}
                onKeyDown={e => { if (e.key === 'Enter') { commit(); e.currentTarget.blur(); } if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); onCommit(Math.max(min, Math.min(max, value + (e.key === 'ArrowUp' ? 1 : -1) * (step || 1)))); } }}
                className="num w-12 bg-transparent text-center font-semibold text-fg outline-none" style={{ color }} />
        </label>
    );
}
