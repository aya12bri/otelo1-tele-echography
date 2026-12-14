import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useLang, useTitle, fmt } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { createDirector, createTelemetry } from '../three/director.js';
import { PRESETS, LIMITS } from '../three/otelo.js';
import { useTelemetry } from '../components/hud.jsx';
import KinChain, { CHAIN_COLORS as JOINT_COLORS } from '../components/KinChain.jsx';
import * as K from '../lib/kin.js';
const Stage = lazy(() => import('../three/Stage.jsx'));


/* The geometric model of OTELO 1, in order: frames and DH tables (classic + modified),
   forward model (q -> probe pose), inverse model (probe pose -> q), then "try it" with the
   robot alone. A live 3D robot stays on the side and follows every number on the page. */

const D = Math.PI / 180;
const NAMES = K.JOINT_NAMES;
const VIEW_DEFAULT = { az: -0.62, el: 0.42 };
const SOLO_BASE = [0, 0, 30 * D, 100 * D, 0, 5];
// each joint alone: how it moves, the best view to see it, and what to notice
const SOLO = [
    { move: (q, t) => (q[0] = 25 * Math.sin(t * 1.6), q), view: { az: -0.62, el: 0.8 }, say: ['the whole wrist slides along x.', 'tout le poignet glisse selon x.'] },
    { move: (q, t) => (q[1] = 25 * Math.sin(t * 1.6), q), view: { az: -0.62, el: 0.8 }, say: ['the whole wrist slides along y.', 'tout le poignet glisse selon y.'] },
    { move: (q, t) => (q[2] += t * 0.9, q), view: { az: -0.62, el: 1.32 }, say: ['seen from above: the probe turns around the vertical, its tip stays on the red point.', 'vue de dessus : la sonde tourne autour de la verticale, sa pointe reste sur le point rouge.'] },
    { move: (q, t) => (q[3] = (95 + 75 * Math.sin(t * 1.2)) * D, q), view: { az: -1.6, el: 0.14 }, say: ['seen from the side: the probe tilts from vertical to 85°, its tip stays on the red point.', 'vue de côté : la sonde s’incline de la verticale à 85°, sa pointe reste sur le point rouge.'] },
    { move: (q, t) => (q[4] += t * 1.2, q), view: { az: -0.62, el: 0.5 }, say: ['the probe spins on its own axis: watch the blue image plane turn.', 'la sonde tourne sur son axe : regardez le plan d’image bleu tourner.'] },
    { move: (q, t) => (q[5] = 5 + 15 * Math.sin(t * 1.6), q), view: { az: -1.6, el: 0.14 }, say: ['the probe goes in and out along its axis: it presses more or less.', 'la sonde avance et recule sur son axe : elle appuie plus ou moins.'] }
];
const CLOSE = { pos: [6.2, 1.4, 6.6], target: [0, -0.4, 0] };
const VIEW = {
    intro: { shot: { pos: [10.6, 4.6, 12.2], target: [0, 2.0, 0] }, frames: false },
    dh: { shot: CLOSE, frames: true },
    mgd: { shot: { pos: [8.2, 3.2, 9.0], target: [0, 1.2, 0] }, frames: true },
    mgi: { shot: { pos: [7.2, 2.4, 7.8], target: [0, 0.8, 0] }, frames: false },
    ws: { shot: { pos: [9.4, 7.0, 10.2], target: [0, 1.4, 0] }, frames: false },
    try: { shot: { pos: [9.4, 5.0, 10.2], target: [0, 2.0, 0] }, frames: false }
};
const PARTS = [
    ['dh', 'Frames and DH tables', 'Repères et tableaux DH'],
    ['mgd', 'Forward model (MGD)', 'Modèle direct (MGD)'],
    ['mgi', 'Inverse model (MGI)', 'Modèle inverse (MGI)'],
    ['ws', 'Workspace', 'Espace de travail'],
    ['try', 'Try with the robot', 'Essayer avec le robot']
];
const disp = (q, j) => (K.SIGMA[j] ? q[j] : K.wrap(q[j]) / D);
const unit = j => (K.SIGMA[j] ? 'mm' : '°');

export default function Model() {
    const { t, lang } = useLang();
    useTitle('Geometric model', 'Modèle géométrique');
    const director = useMemo(() => createDirector({
        shot: VIEW.intro.shot, scene: 'studio', q: PRESETS.report.slice(), anim: null, telRate: 0.05, autoSpin: 0,
        show: { axes: false, beam: true, cone: false, frames: false, patient: false, housing: true, rcm: true, glow: false }
    }), []);
    const telemetry = useMemo(createTelemetry, []);
    const tel = useTelemetry(telemetry);
    const [params, setParams] = useSearchParams();
    const part = PARTS.some(p => p[0] === params.get('p')) ? params.get('p') : 'dh';
    const idx = PARTS.findIndex(p => p[0] === part);
    const [frames, setFrames] = useState(false);
    const [housing, setHousing] = useState(true);
    const [mode, setMode] = useState('chain');        // what fills the panel: the kinematic chain or the 3D robot
    const [hl, setHl] = useState(-1);
    const hover = j => { setHl(j); director.highlight = j; };

    const setQ = (q) => { director.stop(); director.q = q.slice(); };
    const setJoint = (j, v) => { const q = director.q.slice(); q[j] = K.SIGMA[j] ? v : v * D; setQ(q); director.highlight = j; setHl(j); };
    const showFrames = (on) => { director.show = { ...director.show, frames: on }; setFrames(on); };
    const showHousing = (on) => { director.show = { ...director.show, housing: on }; setHousing(on); };
    const open = (id) => { setParams({ p: id }, { replace: true }); scrollTo({ top: 0, behavior: 'smooth' }); };
    // each part has its own camera view
    useEffect(() => { const v = VIEW[part]; director.fly(v.shot); showFrames(v.frames); }, [part]); // eslint-disable-line react-hooks/exhaustive-deps

    // one joint moves alone, the others stay still: the clearest way to see what each joint does
    const [solo, setSoloS] = useState(null);
    const [qa, setQa] = useState(null);
    const [trail, setTrail] = useState(null);
    const setSolo = j => {
        setSoloS(j); setTrail(null);
        if (j === null) { setQa(null); hover(-1); return; }
        setMode('chain'); hover(j);
    };
    useEffect(() => {
        if (solo === null) return;
        const B = SOLO_BASE, t0 = performance.now(); let raf, tr = [];
        const loop = () => {
            const t = (performance.now() - t0) / 1000, qq = SOLO[solo].move(B.slice(), t);
            const T = K.frames(qq, K.ALPHA), z6 = [T[5][0][2], T[5][1][2], T[5][2][2]];
            tr.push([qq[0] * 1.6 - z6[0] * 70, qq[1] * 1.6 - z6[1] * 70, -z6[2] * 70]);
            if (tr.length > 150) tr = tr.slice(-150);
            director.stop(); director.q = qq; director.highlight = solo;
            setQa(qq); setTrail(tr.slice());
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, [solo]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { if (part !== 'try') setSolo(null); }, [part]); // eslint-disable-line react-hooks/exhaustive-deps

    const q = qa || tel.q;
    const content = {
        dh: <DHTables t={t} lang={lang} q={q} al={tel.alpha} setJoint={setJoint} hl={hl} hover={hover} />,
        mgd: <Forward t={t} lang={lang} q={q} al={tel.alpha} setJoint={setJoint} />,
        mgi: <Inverse t={t} lang={lang} q={q} al={tel.alpha} setQ={setQ} />,
        ws: <Workspace t={t} lang={lang} q={q} al={tel.alpha} setQ={setQ} />,
        try: <Try t={t} lang={lang} q={q} al={tel.alpha} setQ={q => { setSolo(null); setQ(q); }} setJoint={(j, v) => { setSolo(null); setJoint(j, v); }} director={director} hl={hl} hover={hover} solo={solo} setSolo={setSolo} />
    }[part];
    return (
        <main id="main" className="relative isolate pb-10">
            <div className="glass-bg" aria-hidden="true"><i /><i /><i /></div>
            <div className="mx-auto max-w-[1320px] px-4 pt-20 md:px-8 md:pt-24">
                <p className="text-sm font-medium text-cyan">{t('Try it · the maths of the robot', 'Essayer · les maths du robot')}</p>
                <h1 className="mt-2 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-semibold leading-tight">{t('The geometric model of OTELO 1', 'Le modèle géométrique d’OTELO 1')}</h1>
            </div>

            {/* ---------- the bar: one page per part ---------- */}
            <nav aria-label={t('Parts', 'Parties')} className="sticky top-[4.25rem] z-30 mx-auto mt-5 max-w-[1320px] px-4 md:px-8">
                <div className="glass-strong flex gap-1 overflow-x-auto rounded-2xl p-1.5 [scrollbar-width:none]">
                    {PARTS.map(([id, en, fr], i) => (
                        <button key={id} onClick={() => open(id)} aria-current={part === id ? 'page' : undefined}
                            className={`flex flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${part === id ? 'bg-cyan text-on-accent shadow' : 'text-soft hover:bg-fg/5 hover:text-fg'}`}>
                            <span className={`grid h-5 w-5 place-items-center rounded-full text-[0.7rem] font-semibold ${part === id ? 'bg-black/15' : 'bg-fg/10'}`}>{i + 1}</span>{t(en, fr)}
                        </button>
                    ))}
                    <Link to="/lab" className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-soft hover:bg-fg/5 hover:text-fg">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-fg/10 text-[0.7rem] font-semibold">6</span>{t('Application', 'Application')}<Icon name="arrow" className="h-3.5 w-3.5" />
                    </Link>
                </div>
            </nav>

            <div className="mx-auto grid max-w-[1320px] gap-6 px-4 pt-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-10 md:px-8">
                {/* ---------- the robot alone, live (sticky) ---------- */}
                <div className="z-20 max-md:sticky max-md:top-[8rem] md:order-2">
                    <div className="box relative h-[40svh] overflow-hidden p-0 md:sticky md:top-[9rem] md:h-[calc(100svh-10.5rem)]">
                        {/* the kinematic chain (like the textbook figure) and the 3D robot: one big, the other small */}
                        <div className={`absolute transition-all duration-500 ${mode === 'chain' ? 'inset-0 pb-12 pt-12' : 'pointer-events-none inset-0 opacity-0'}`}>
                            <KinChain q={q} al={tel.alpha} hl={hl} onHover={hover} compact={mode !== 'chain'} frames={part === 'dh'} t={t} workspace={part === 'ws'}
                                ghost={solo !== null ? SOLO_BASE : null} wide={solo !== null} trail={trail} fan={part === 'try'} viewTo={solo !== null ? SOLO[solo].view : VIEW_DEFAULT} />
                            {solo !== null && <div className="pointer-events-none absolute inset-x-3 bottom-14 z-10 md:inset-x-4">
                                <div className="glass-strong mx-auto max-w-md rounded-2xl px-4 py-2.5 text-center text-sm">
                                    <b style={{ color: JOINT_COLORS[solo] }}>{t('Only ', 'Seule ')}{NAMES[solo]}{t(' moves', ' bouge')}</b>
                                    <span className="text-soft"> · {t(...SOLO[solo].say)}</span>
                                </div>
                            </div>}
                        </div>
                        <div className={`absolute transition-all duration-500 ${mode === '3d' ? 'inset-0' : 'pointer-events-none inset-0 opacity-0'}`}>
                            <Suspense fallback={null}>
                                <Stage director={director} telemetry={telemetry} bare floor={false} calm glow={false} orbit={mode === '3d'} orbitZoom={false} className="absolute inset-0" />
                            </Suspense>
                        </div>
                        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 md:p-4">
                            <div className="glass-strong pointer-events-auto flex gap-1 rounded-full p-1 text-sm font-medium">
                                {[['chain', 'Kinematic chain', 'Chaîne cinématique'], ['3d', '3D robot', 'Robot 3D']].map(([m, en, fr]) => (
                                    <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`rounded-full px-3 py-1 transition-colors ${mode === m ? 'bg-cyan text-on-accent' : 'text-soft hover:text-fg'}`}>{t(en, fr)}</button>
                                ))}
                            </div>
                            <span className="glass-strong rounded-full px-3 py-1.5 text-xs font-medium text-soft max-sm:hidden">{t('Drag to turn', 'Glissez pour tourner')}</span>
                        </div>
                        <div className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center gap-2 md:inset-x-4 md:bottom-4">
                            {mode === '3d' && <>
                                <button onClick={() => showFrames(!frames)} aria-pressed={frames} className={`glass-strong rounded-full px-3 py-1.5 text-xs font-medium ${frames ? '!bg-cyan text-on-accent' : 'text-soft'}`}>{t('DH frames', 'Repères DH')}</button>
                                <button onClick={() => showHousing(!housing)} aria-pressed={housing} className={`glass-strong rounded-full px-3 py-1.5 text-xs font-medium ${housing ? '!bg-cyan text-on-accent' : 'text-soft'}`}>{t('Housing', 'Boîtier')}</button>
                            </>}
                            {mode === 'chain' && <span className="glass-strong flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-3 py-1.5 text-xs text-soft">
                                <span className="flex items-center gap-1.5"><span className="h-2.5 w-3.5 rounded-sm bg-fg/50" />{t('slide (P)', 'glissière (P)')}</span>
                                <span className="flex items-center gap-1.5"><span className="h-3 w-2.5 rounded-full bg-fg/50" />{t('rotation (R)', 'rotation (R)')}</span>
                                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#ef4444]" />{t('fixed point', 'point fixe')}</span>
                            </span>}
                            <span className="glass-strong ml-auto rounded-full px-3 py-1.5 text-[0.7rem] num text-soft max-sm:hidden">
                                q = ({q.map((v, j) => fmt(disp(q, j), 0, lang)).join(' ; ')})
                            </span>
                        </div>
                    </div>
                </div>

                {/* ---------- the current part only ---------- */}
                <div key={part} className="min-w-0 md:order-1" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                    {content}
                    <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
                        {idx > 0
                            ? <button onClick={() => open(PARTS[idx - 1][0])} className="box-row flex items-center gap-2 px-4 py-2.5 text-sm font-medium"><Icon name="arrowL" className="h-4 w-4" />{t(PARTS[idx - 1][1], PARTS[idx - 1][2])}</button>
                            : <span />}
                        {idx < PARTS.length - 1
                            ? <button onClick={() => open(PARTS[idx + 1][0])} className="btn btn-primary btn-sm">{t('Next', 'Suivant')} : {t(PARTS[idx + 1][1], PARTS[idx + 1][2])}<Icon name="arrow" className="h-4 w-4" /></button>
                            : <Link to="/lab" className="btn btn-primary btn-sm">{t('Next: the application', 'Suivant : l’application')}<Icon name="arrow" className="h-4 w-4" /></Link>}
                    </div>
                </div>
            </div>
        </main>
    );
}

/* ---------- small building blocks ---------- */
function Section({ id, n, title, lead, children }) {
    return (
        <section id={id} data-part={id} className="py-6">
            <div data-rise className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-cyan text-sm font-semibold text-on-accent">{n}</span>
                <h2 className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-tight">{title}</h2>
            </div>
            {lead && <p data-rise className="mt-3 max-w-2xl leading-relaxed text-soft">{lead}</p>}
            <div className="mt-6 space-y-4">{children}</div>
        </section>
    );
}
const Box = ({ title, children, className = '' }) => (
    <div data-rise className={`box p-5 ${className}`}>
        {title && <h3 className="mb-3 text-[1.02rem] font-semibold">{title}</h3>}
        {children}
    </div>
);
const Formula = ({ children }) => (
    <div className="overflow-x-auto rounded-xl border border-line bg-fg/[0.03] px-4 py-3 text-[0.95rem] leading-relaxed">{children}</div>
);
function Matrix({ M, lang, hl = [] }) {
    return (
        <div className="inline-grid grid-cols-4 gap-x-3 gap-y-0.5 border-x-2 border-fg/40 px-2.5 py-1 num text-[0.78rem]">
            {M.flatMap((row, i) => row.map((v, j) => (
                <span key={`${i}${j}`} className={`text-right ${hl.some(([a, b]) => a === i && b === j) ? 'font-semibold text-cyan' : 'text-soft'}`}>{fmt(Math.abs(v) < 5e-4 ? 0 : v, j === 3 && i < 3 ? 1 : 3, lang)}</span>
            )))}
        </div>
    );
}
function JointInput({ j, q, setJoint, lang }) {
    const [lo, hi, step] = LIMITS[j];
    const v = disp(q, j);
    return (
        <label className="block">
            <span className="mb-1 flex items-center justify-between text-xs">
                <span className="font-semibold" style={{ color: JOINT_COLORS[j] }}>q{j + 1} · {NAMES[j]}</span>
                <span className="num text-soft">{fmt(v, 1, lang)} {unit(j)}</span>
            </span>
            <input type="range" className="range" min={lo} max={hi} step={step} value={v} style={{ '--p': `${(v - lo) / (hi - lo) * 100}%` }}
                onChange={e => setJoint(j, +e.target.value)} aria-label={`q${j + 1}`} />
        </label>
    );
}
const Step = ({ n, children }) => <span className="flex items-center gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cyan text-xs font-semibold text-on-accent">{n}</span>{children}</span>;
const sym = (s) => <span className="font-semibold text-fg">{s}</span>;

/* ---------- workspace: what the probe can reach ---------- */
function Workspace({ t, lang, q, al, setQ }) {
    const { theta, phi } = K.probeDirection(q, al);
    const TMAX = 2 * al / D;                                    // 85.4°: R2 opens the two angles α fully
    const th = theta / D, ph = phi;
    // polar map of the probe direction: centre = vertical, edge = 90°
    const PR = 120, pc = 140, pr = d => d / 90 * PR;
    const dot = [pc + pr(th) * Math.cos(ph), pc - pr(th) * Math.sin(ph)];
    const aim = e => {
        const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 280 - pc, y = -((e.clientY - b.top) / b.height * 280 - pc);
        const tt = Math.min(TMAX - 0.5, Math.hypot(x, y) / PR * 90), pp = Math.atan2(y, x);
        setQ(K.solveDirection(Math.max(tt, 0.5) * D, pp, 0, q[0], q[1], q[5], q, al));
    };
    // top view of the contact point: 50 mm × 50 mm
    const SQ = 200, mm = v => (v + 25) / 50 * SQ;
    // click in the square: viewBox is (-14 -14, SQ+28), the square spans 0..SQ
    const place = e => {
        const b = e.currentTarget.getBoundingClientRect(), k = (SQ + 28) / b.width;
        const x = ((e.clientX - b.left) * k - 14) / SQ * 50 - 25, y = 25 - ((e.clientY - b.top) * k - 14) / SQ * 50;
        const n = q.slice(); n[0] = Math.max(-25, Math.min(25, Math.round(x * 2) / 2)); n[1] = Math.max(-25, Math.min(25, Math.round(y * 2) / 2)); setQ(n);
    };
    const reach = th <= TMAX + 0.2;
    return (
        <Section id="ws" n="4" title={t('The workspace', 'L’espace de travail')}
            lead={t('The workspace is everything the probe can reach. For OTELO 1 it has three parts: where the probe touches, which way it points, and how hard it presses. On the right: the blue square and the green bowl.', 'L’espace de travail, c’est tout ce que la sonde peut atteindre. Pour OTELO 1, il a trois parties : où la sonde touche, dans quelle direction elle pointe, et combien elle appuie. À droite : le carré bleu et le bol vert.')}>
            <Box title={<Step n="1">{t('Three parts, three groups of joints', 'Trois parties, trois groupes de liaisons')}</Step>}>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-sm">
                        <thead className="text-mute"><tr>{[t('What', 'Quoi'), t('Joints', 'Liaisons'), t('Reach', 'Étendue'), t('Shape', 'Forme')].map(h => <th key={h} className="border-b border-line px-3 py-2 font-medium">{h}</th>)}</tr></thead>
                        <tbody className="divide-y divide-line">
                            <tr><td className="px-3 py-2.5 font-medium">{t('Contact point on the skin', 'Point de contact sur la peau')}</td><td className="px-3 py-2.5"><b style={{ color: JOINT_COLORS[0] }}>P1, P2</b></td><td className="num px-3 py-2.5">±25 mm × ±25 mm</td><td className="px-3 py-2.5 text-soft">{t('a 5 cm square', 'un carré de 5 cm')}</td></tr>
                            <tr><td className="px-3 py-2.5 font-medium">{t('Probe direction', 'Direction de la sonde')}</td><td className="px-3 py-2.5"><b style={{ color: JOINT_COLORS[2] }}>R1</b>, <b style={{ color: JOINT_COLORS[3] }}>R2</b></td><td className="num px-3 py-2.5">θ 0 … {fmt(TMAX, 1, lang)}°, φ 0 … 360°</td><td className="px-3 py-2.5 text-soft">{t('a bowl around the vertical', 'un bol autour de la verticale')}</td></tr>
                            <tr><td className="px-3 py-2.5 font-medium">{t('Image plane', 'Plan de coupe')}</td><td className="px-3 py-2.5"><b style={{ color: JOINT_COLORS[4] }}>R3</b></td><td className="num px-3 py-2.5">0 … 360°</td><td className="px-3 py-2.5 text-soft">{t('a full turn', 'un tour complet')}</td></tr>
                            <tr><td className="px-3 py-2.5 font-medium">{t('Pressure (depth)', 'Appui (profondeur)')}</td><td className="px-3 py-2.5"><b style={{ color: JOINT_COLORS[5] }}>P3</b></td><td className="num px-3 py-2.5">−10 … +20 mm</td><td className="px-3 py-2.5 text-soft">{t('a 3 cm stroke', 'une course de 3 cm')}</td></tr>
                        </tbody>
                    </table>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-soft">{t('The tip of the probe never leaves the fixed point (RCM): the wrist only changes the direction. So the workspace is small in position but wide in orientation, which is what an echography needs.', 'La pointe de la sonde ne quitte jamais le point fixe (RCM) : le poignet ne change que la direction. L’espace de travail est donc petit en position mais large en orientation, et c’est ce qu’il faut pour une échographie.')}</p>
            </Box>

            <Box title={<Step n="2">{t('The map of directions: click to aim the probe', 'La carte des directions : cliquez pour orienter la sonde')}</Step>}>
                <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                    <svg viewBox="0 0 280 280" className="w-full max-w-[320px] cursor-crosshair justify-self-center" onClick={aim} role="img" aria-label={t('Map of the reachable probe directions', 'Carte des directions atteignables par la sonde')}>
                        <circle cx={pc} cy={pc} r={pr(90)} fill="none" stroke="var(--color-line)" strokeDasharray="3 4" />
                        <circle cx={pc} cy={pc} r={pr(TMAX)} fill="color-mix(in srgb, #10b981 14%, transparent)" stroke="#10b981" strokeWidth="1.6" />
                        {[30, 60].map(d => <g key={d}><circle cx={pc} cy={pc} r={pr(d)} fill="none" stroke="var(--color-line)" /><text x={pc + 3} y={pc - pr(d) - 3} fontSize="9" fill="var(--color-mute)">{d}°</text></g>)}
                        <text x={pc + pr(TMAX) * 0.72 + 4} y={pc + pr(TMAX) * 0.72 + 4} fontSize="9.5" fontWeight="600" fill="#10b981">θmax {fmt(TMAX, 1, lang)}°</text>
                        <path d={`M${pc - PR - 6} ${pc}H${pc + PR + 6}M${pc} ${pc - PR - 6}V${pc + PR + 6}`} stroke="var(--color-line)" />
                        <text x={pc + PR + 2} y={pc - 5} fontSize="9" fill="var(--color-mute)" textAnchor="end">φ 0°</text>
                        <text x={pc + 4} y={pc - PR - 1} fontSize="9" fill="var(--color-mute)">φ 90°</text>
                        <circle cx={pc} cy={pc} r="9" fill="color-mix(in srgb, #ef4444 25%, transparent)" stroke="#ef4444" />
                        <text x={pc - 12} y={pc + 20} fontSize="9" fontWeight="600" fill="#ef4444" textAnchor="end">{t('singular', 'singulier')}</text>
                        <path d={`M${pc} ${pc}L${dot[0]} ${dot[1]}`} stroke="var(--color-fg)" strokeOpacity=".5" strokeDasharray="2 3" />
                        <circle cx={dot[0]} cy={dot[1]} r="7" fill={reach ? 'var(--color-cyan)' : '#ef4444'} stroke="#fff" strokeWidth="2" />
                    </svg>
                    <div className="space-y-2 text-sm">
                        <p className="text-soft">{t('Centre: probe vertical. Edge: probe flat. Distance from the centre = tilt θ, angle = direction φ.', 'Centre : sonde verticale. Bord : sonde à plat. Distance au centre = inclinaison θ, angle = direction φ.')}</p>
                        <p><span className="inline-block h-2.5 w-2.5 rounded-full bg-[#10b981]" /> <b>{t('Green disk', 'Disque vert')}</b><span className="text-soft"> : {t('reachable, up to θ = 2α.', 'atteignable, jusqu’à θ = 2α.')}</span></p>
                        <p><span className="inline-block h-2.5 w-2.5 rounded-full bg-[#ef4444]" /> <b>{t('Red centre', 'Centre rouge')}</b><span className="text-soft"> : {t('singularity, R1 and R3 on the same axis.', 'singularité, R1 et R3 sur le même axe.')}</span> <Link to="/singularity" className="text-cyan hover:underline">{t('Why', 'Pourquoi')} →</Link></p>
                        <p className="rounded-lg bg-fg/[0.05] px-3 py-2"><span className="text-mute">{t('Now: ', 'Maintenant : ')}</span><span className="num font-semibold">θ = {fmt(th, 1, lang)}°, φ = {fmt(((ph / D) % 360 + 360) % 360, 0, lang)}°</span></p>
                    </div>
                </div>
            </Box>

            <Box title={<Step n="3">{t('The contact point and the pressure', 'Le point de contact et l’appui')}</Step>}>
                <div className="grid items-center gap-5 sm:grid-cols-[auto_auto_minmax(0,1fr)]">
                    <svg viewBox={`-14 -14 ${SQ + 28} ${SQ + 28}`} className="w-44 cursor-crosshair justify-self-center" onClick={place}
                        role="img" aria-label={t('Top view of the contact point', 'Vue de dessus du point de contact')}>
                        <rect x="0" y="0" width={SQ} height={SQ} rx="6" fill="color-mix(in srgb, var(--color-cyan) 12%, transparent)" stroke="var(--color-cyan)" strokeWidth="1.5" />
                        <path d={`M${SQ / 2} 0V${SQ}M0 ${SQ / 2}H${SQ}`} stroke="var(--color-line)" />
                        <text x={SQ / 2} y="-4" fontSize="10" fill="var(--color-mute)" textAnchor="middle">50 mm</text>
                        <circle cx={mm(q[0])} cy={SQ - mm(q[1])} r="7" fill="#ef4444" stroke="#fff" strokeWidth="2" />
                    </svg>
                    <svg viewBox="0 0 60 200" className="h-44 justify-self-center" role="img" aria-label={t('Stroke of P3', 'Course de P3')}>
                        <rect x="22" y="0" width="16" height="200" rx="5" fill="color-mix(in srgb, #f59e0b 14%, transparent)" stroke="#f59e0b" />
                        <path d={`M14 ${(10 / 30) * 200}H46`} stroke="var(--color-fg)" strokeDasharray="2 2" />
                        <rect x="18" y={((q[5] + 10) / 30) * 200 - 4} width="24" height="8" rx="2" fill="#f59e0b" />
                    </svg>
                    <div className="space-y-2 text-sm text-soft">
                        <p>{t('Click the square: P1 and P2 move the contact point (top view).', 'Cliquez dans le carré : P1 et P2 déplacent le point de contact (vue de dessus).')}</p>
                        <p>{t('Orange bar: P3, from −10 mm (lifted) to +20 mm (pressed). Dashed line: skin.', 'Barre orange : P3, de −10 mm (levée) à +20 mm (appuyée). Pointillés : la peau.')}</p>
                        <p className="rounded-lg bg-fg/[0.05] px-3 py-2"><span className="num font-semibold text-fg">q1 = {fmt(q[0], 1, lang)} mm, q2 = {fmt(q[1], 1, lang)} mm, q6 = {fmt(q[5], 1, lang)} mm</span></p>
                    </div>
                </div>
            </Box>

            <Box title={<Step n="4">{t('And outside the workspace?', 'Et en dehors de l’espace de travail ?')}</Step>}>
                <ul className="space-y-2 text-sm leading-relaxed text-soft">
                    <li><b className="text-fg">{t('Further than 2.5 cm: ', 'Plus loin que 2,5 cm : ')}</b>{t('the assistant moves the whole robot on the belly. The robot only does the fine motion.', 'l’assistant déplace tout le robot sur le ventre. Le robot ne fait que le mouvement fin.')}</li>
                    <li><b className="text-fg">{t('More tilted than 85.4°: ', 'Plus incliné que 85,4° : ')}</b>{t('impossible, R2 is at its limit (both angles α are open). This is set by the design: θmax = 2α.', 'impossible, R2 est en butée (les deux angles α sont ouverts). C’est fixé par la conception : θmax = 2α.')}</li>
                    <li><b className="text-fg">{t('Near vertical: ', 'Près de la verticale : ')}</b>{t('reachable, but R1 and R3 line up and the robot must turn them very fast to change direction.', 'atteignable, mais R1 et R3 s’alignent et le robot doit les tourner très vite pour changer de direction.')}</li>
                </ul>
            </Box>
        </Section>
    );
}

/* ---------- 1. frames and the modified DH table ---------- */
const COLS = [
    ['αj', 'angle from z(j−1) to z(j), turning around x(j−1)', 'angle de z(j−1) à z(j), en tournant autour de x(j−1)'],
    ['dj', 'distance from z(j−1) to z(j), along x(j−1)', 'distance de z(j−1) à z(j), le long de x(j−1)'],
    ['θj', 'angle from x(j−1) to x(j), turning around z(j)', 'angle de x(j−1) à x(j), en tournant autour de z(j)'],
    ['rj', 'distance from x(j−1) to x(j), along z(j)', 'distance de x(j−1) à x(j), le long de z(j)']
];
function DHTables({ t, lang, q, al, setJoint, hl, hover }) {
    const [mode, setMode] = useState('sym');
    const [col, setCol] = useState(-1);
    const ad = al / D;
    const S = mode === 'sym';
    const deg = v => `${fmt(Math.abs(v) < 5e-6 ? 0 : v / D, 1, lang)}°`;
    const mm = v => `${fmt(v, 1, lang)} mm`;
    const qv = (j) => S ? `q${j + 1}` : (K.SIGMA[j] ? mm(q[j]) : deg(q[j]));
    const aS = S ? 'α' : `${fmt(ad, 1, lang)}°`;
    const V = (j, s) => <span className="rounded-md px-1.5 py-0.5 font-semibold text-white" style={{ background: JOINT_COLORS[j] }}>{s}</span>;
    const mod = [
        [0, 0, 0, V(0, qv(0))], ['−90°', 0, '−90°', V(1, qv(1))], ['−90°', 0, V(2, qv(2)), 0],
        [aS, 0, V(3, qv(3)), 0], [aS, 0, V(4, qv(4)), 0], [0, 0, 0, V(5, qv(5))]
    ];
    const cla = [
        [0, V(0, qv(0)), 0, '−90°'], ['−90°', V(1, qv(1)), 0, '−90°'], [V(2, qv(2)), 0, 0, aS],
        [V(3, qv(3)), 0, 0, aS], [V(4, qv(4)), 0, 0, 0], [0, V(5, qv(5)), 0, 0]
    ];
    const Tm = K.frames(q, al)[5], Tc = K.framesClassic(q, al)[5];
    let err = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) err = Math.max(err, Math.abs(Tm[i][j] - Tc[i][j]));
    const Toggle = (
        <div className="glass-strong inline-flex rounded-full p-1">
            {[['sym', t('Symbols', 'Symboles')], ['num', t('Live values', 'Valeurs en direct')]].map(([k, l]) => (
                <button key={k} onClick={() => setMode(k)} aria-pressed={mode === k} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${mode === k ? 'bg-cyan text-on-accent' : 'text-soft hover:text-fg'}`}>{l}</button>
            ))}
        </div>
    );
    return (
        <Section id="dh" n="1" title={t('Frames and the modified DH table', 'Repères et tableau DH modifié')}
            lead={t('OTELO 1 is a chain of 6 joints: 2 slides (P1, P2), 3 rotations meeting at one point (R1, R2, R3), 1 slide along the probe (P3). One frame per joint, then one row of 4 numbers per joint: that is the DH table.', 'OTELO 1 est une chaîne de 6 liaisons : 2 glissières (P1, P2), 3 rotations qui se croisent en un point (R1, R2, R3), 1 glissière le long de la sonde (P3). Un repère par liaison, puis une ligne de 4 nombres par liaison : c’est le tableau DH.')}>
            {/* step 1: the frames */}
            <Box title={<Step n="1">{t('Place one frame on each joint', 'Placer un repère sur chaque liaison')}</Step>}>
                <ul className="space-y-2 text-sm leading-relaxed">
                    <li className="flex gap-2"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan" /><span><b>z<sub>j</sub></b> {t('on the axis of joint j: the direction it slides or turns around.', 'sur l’axe de la liaison j : la direction où elle glisse ou autour de laquelle elle tourne.')}</span></li>
                    <li className="flex gap-2"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-soft" /><span><b>x<sub>j</sub></b> {t('perpendicular to z(j) and z(j+1) (their common normal).', 'perpendiculaire à z(j) et z(j+1) (leur perpendiculaire commune).')}</span></li>
                    <li className="flex gap-2"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#ef4444]" /><span>{t('z3, z4, z5 all pass through the red point (RCM): that is why d = r = 0 for R1, R2, R3.', 'z3, z4, z5 passent tous par le point rouge (RCM) : c’est pour ça que d = r = 0 pour R1, R2, R3.')}</span></li>
                </ul>
                <p className="mt-3 rounded-xl bg-fg/[0.04] px-3 py-2 text-xs text-soft">{t('The frames are drawn on the chain on the right. Point a row of the table to see its frame alone.', 'Les repères sont dessinés sur la chaîne à droite. Pointez une ligne du tableau pour voir son repère seul.')}</p>
            </Box>

            {/* step 2: the table */}
            <Box title={<Step n="2">{t('The modified DH table (Khalil-Kleinfinger)', 'Le tableau DH modifié (Khalil-Kleinfinger)')}</Step>}>
                <div className="mb-3 flex flex-wrap items-center gap-2">{Toggle}<span className="text-xs text-mute">{t('Coloured = the motor variables.', 'En couleur = les variables moteurs.')}</span></div>
                <div className="overflow-x-auto rounded-2xl border border-line">
                    <table className="w-full text-center text-[0.95rem]">
                        <thead className="bg-fg/[0.05] text-sm">
                            <tr>
                                <th className="px-3 py-2.5 text-left">j</th><th className="px-2 py-2.5 text-soft">{t('joint', 'liaison')}</th><th className="px-2 py-2.5 text-soft">σ<sub>j</sub></th>
                                {COLS.map(([h], k) => <th key={h} onPointerEnter={() => setCol(k)} onPointerLeave={() => setCol(-1)} className={`cursor-help px-3 py-2.5 font-semibold ${col === k ? 'text-cyan' : ''}`}>{h.slice(0, 1)}<sub>j</sub></th>)}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {mod.map((r, j) => (
                                <tr key={j} onPointerEnter={() => hover(j)} onPointerLeave={() => hover(-1)} className={`transition-colors ${hl === j ? 'bg-fg/[0.06]' : ''}`}>
                                    <td className="px-3 py-2.5 text-left font-semibold">{j + 1}</td>
                                    <td className="px-2 py-2.5"><span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: JOINT_COLORS[j] }}><span className={K.SIGMA[j] ? 'h-2.5 w-3 rounded-[2px]' : 'h-3 w-2.5 rounded-full'} style={{ background: JOINT_COLORS[j] }} />{NAMES[j]}</span></td>
                                    <td className="px-2 py-2.5 text-mute">{K.SIGMA[j]}</td>
                                    {r.map((c, k) => <td key={k} className={`px-3 py-2.5 num ${col === k ? 'bg-cyan/[0.07]' : ''}`}>{c}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="mt-3 grid gap-1.5 text-xs text-soft sm:grid-cols-2">
                    {COLS.map(([h, en, fr], k) => <p key={h} onPointerEnter={() => setCol(k)} onPointerLeave={() => setCol(-1)} className={`rounded-lg px-2.5 py-1.5 ${col === k ? 'bg-cyan/10 text-fg' : 'bg-fg/[0.03]'}`}><b className="text-fg">{h}</b> : {t(en, fr)}</p>)}
                    <p className="rounded-lg bg-fg/[0.03] px-2.5 py-1.5 sm:col-span-2"><b className="text-fg">σj</b> : {t('1 = slide (the variable is rj), 0 = rotation (the variable is θj).', '1 = glissière (la variable est rj), 0 = rotation (la variable est θj).')}</p>
                </div>
                <div className="mt-4"><Formula><sup>j−1</sup>T<sub>j</sub> = Rot(x, α<sub>j</sub>) · Trans(x, d<sub>j</sub>) · Rot(z, θ<sub>j</sub>) · Trans(z, r<sub>j</sub>)</Formula></div>
            </Box>

            {/* step 3: try */}
            <Box title={<Step n="3">{t('Change a variable: its cell and the chain move', 'Changez une variable : sa case et la chaîne bougent')}</Step>}>
                <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    {[0, 1, 5, 2, 3, 4].map(j => <div key={j} onPointerEnter={() => hover(j)} onPointerLeave={() => hover(-1)}><JointInput j={j} q={q} setJoint={(jj, v) => { setMode("num"); setJoint(jj, v); }} lang={lang} /></div>)}
                </div>
            </Box>

            {/* the classic table, for comparison */}
            <details className="box group p-5">
                <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold"><Icon name="down" className="h-4 w-4 transition-transform group-open:rotate-180" />{t('Compare with the classic DH table', 'Comparer avec le tableau DH classique')}</summary>
                <div className="mt-4">
                    <Formula><sup>i−1</sup>T<sub>i</sub> = Rot(z, θ<sub>i</sub>) · Trans(z, d<sub>i</sub>) · Trans(x, a<sub>i</sub>) · Rot(x, α<sub>i</sub>)</Formula>
                    <div className="mt-3 overflow-x-auto rounded-xl border border-line">
                        <table className="w-full text-center text-[0.85rem]">
                            <thead className="bg-fg/[0.04] text-xs text-soft"><tr><th className="px-2 py-2">i</th>{['θi', 'di', 'ai', 'αi'].map(h => <th key={h} className="px-2 py-2 font-semibold">{h}</th>)}</tr></thead>
                            <tbody className="divide-y divide-line">{cla.map((r, j) => <tr key={j}><td className="px-2 py-1.5 font-semibold">{j + 1}</td>{r.map((c, k) => <td key={k} className="px-2 py-1.5 num">{c}</td>)}</tr>)}</tbody>
                        </table>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-mute">{t('Frame i is at the end of link i. Here: θi = θj, di = rj, ai = dj+1 = 0, αi = αj+1.', 'Le repère i est au bout du segment i. Ici : θi = θj, di = rj, ai = dj+1 = 0, αi = αj+1.')}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><Icon name="check" className="h-4 w-4 text-teal" />{t('Same probe pose ⁰T₆ with both tables. Live difference:', 'Même pose de sonde ⁰T₆ avec les deux tableaux. Écart en direct :')}<span className="num font-semibold text-teal">{err < 1e-9 ? '0' : err.toExponential(1)}</span></p>
                </div>
            </details>
        </Section>
    );
}

/* ---------- 2. forward model ---------- */
function Forward({ t, lang, q, al, setJoint }) {
    const [open, setOpen] = useState(-1);
    const rows = K.dhTable(q, al);
    const Ts = rows.map(r => K.dhMatrix(...r));
    const T6 = K.frames(q, al)[5];
    const u = [T6[0][2], T6[1][2], T6[2][2]];
    const tilt = Math.acos(Math.max(-1, Math.min(1, -u[2]))) / D;
    const tiltF = K.tiltDeg(q[3], al);
    return (
        <Section id="mgd" n="2" title={t('Forward geometric model (MGD)', 'Modèle géométrique direct (MGD)')}
            lead={t('Known: the 6 motor values q. Wanted: where the probe is and where it points. Multiply the 6 matrices of the table.', 'On connaît : les 6 valeurs moteurs q. On cherche : où est la sonde et où elle pointe. On multiplie les 6 matrices du tableau.')}>
            <Box title={<Step n="1">{t('Move the motors', 'Bougez les moteurs')}</Step>}>
                <div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3, 4, 5].map(j => <JointInput key={j} j={j} q={q} setJoint={setJoint} lang={lang} />)}</div>
            </Box>
            <Box title={<Step n="2">{t('The product of the matrices', 'Le produit des matrices')}</Step>}>
                <Formula><sup>w</sup>T<sub>6</sub> = Z<sub>0</sub> · <sup>0</sup>T<sub>1</sub> · <sup>1</sup>T<sub>2</sub> · <sup>2</sup>T<sub>3</sub> · <sup>3</sup>T<sub>4</sub> · <sup>4</sup>T<sub>5</sub> · <sup>5</sup>T<sub>6</sub></Formula>
                <p className="mt-2 text-xs text-mute">{t('Z0 turns the world frame into frame 0 (x0 = −zw, y0 = yw, z0 = xw). Click a matrix to see its values.', 'Z0 passe du repère monde au repère 0 (x0 = −zw, y0 = yw, z0 = xw). Cliquez une matrice pour voir ses valeurs.')}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                    {Ts.map((_, j) => (
                        <button key={j} onClick={() => setOpen(open === j ? -1 : j)} aria-pressed={open === j}
                            className={`rounded-lg px-2.5 py-1 text-sm font-medium ${open === j ? 'bg-cyan text-on-accent' : 'box-row'}`}><sup>{j}</sup>T<sub>{j + 1}</sub></button>
                    ))}
                </div>
                {open >= 0 && <div className="mt-3 flex items-center gap-3 overflow-x-auto"><span className="text-sm"><sup>{open}</sup>T<sub>{open + 1}</sub> =</span><Matrix M={Ts[open]} lang={lang} /></div>}
            </Box>
            <Box title={<Step n="3">{t('The result: the probe pose', 'Le résultat : la pose de la sonde')}</Step>}>
                <div className="flex flex-wrap items-center gap-3 overflow-x-auto">
                    <span className="text-sm"><sup>w</sup>T<sub>6</sub> =</span>
                    <Matrix M={T6} lang={lang} hl={[[0, 2], [1, 2], [2, 2], [0, 3], [1, 3], [2, 3]]} />
                </div>
                <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                    <p className="box-row px-3 py-2">{t('Probe axis', 'Axe de la sonde')} u = {sym(t('3rd column', '3e colonne'))} = (<span className="num">{u.map(v => fmt(v, 3, lang)).join(' ; ')}</span>)</p>
                    <p className="box-row px-3 py-2">{t('Probe tip', 'Bout de la sonde')} p = {sym(t('4th column', '4e colonne'))} = (<span className="num">{[0, 1, 2].map(i => fmt(T6[i][3], 1, lang)).join(' ; ')}</span>) mm</p>
                </div>
                <Formula>
                    {t('Tilt of the probe (report, closed form):', 'Inclinaison de la sonde (rapport, forme fermée) :')} cos θ = cos²α − sin²α · cos q4
                    <span className="block num text-cyan">θ = {fmt(tiltF, 2, lang)}° &nbsp;·&nbsp; {t('from the matrix', 'depuis la matrice')} : acos(−u<sub>z</sub>) = {fmt(tilt, 2, lang)}°</span>
                </Formula>
                <p className="mt-2 text-xs text-mute">{t('The contact point stays at (q1, q2, 0): the wrist turns around it (remote centre of motion).', 'Le point de contact reste en (q1, q2, 0) : le poignet tourne autour (centre de rotation déporté).')}</p>
            </Box>
        </Section>
    );
}

/* ---------- 3. inverse model ---------- */
function Inverse({ t, lang, q, al, setQ }) {
    const [g, setG] = useState({ x: 10, y: -15, th: 35, ph: 60, ps: 0, push: 5 });
    const T = K.targetPose(g.th * D, g.ph * D, g.ps * D, g.x, g.y, g.push);
    const sols = [1, -1].map(s => K.inverse(T, al, s));
    const Ca = Math.cos(al), Sa = Math.sin(al);
    const M33 = -T[2][2];
    const c4 = (Ca * Ca - M33) / (Sa * Sa);
    const reach = c4 >= -1 - 1e-9 && c4 <= 1 + 1e-9;
    const check = s => { const F = K.frames(s, al)[5]; let e = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) e = Math.max(e, Math.abs(F[i][j] - T[i][j]) * (j === 3 ? 1 : 100)); return e; };
    const fields = [
        ['x', t('Contact point x', 'Point de contact x'), -25, 25, 0.5, 'mm'], ['y', t('Contact point y', 'Point de contact y'), -25, 25, 0.5, 'mm'],
        ['th', t('Tilt θ', 'Inclinaison θ'), 0, 85, 0.5, '°'], ['ph', t('Direction φ', 'Direction φ'), -180, 180, 1, '°'],
        ['ps', t('Image plane ψ', 'Plan de coupe ψ'), -90, 90, 1, '°'], ['push', t('Push q6', 'Appui q6'), -10, 20, 0.5, 'mm']
    ];
    // follow the target live with the closest solution
    useEffect(() => { if (reach) setQ(K.solveDirection(g.th * D, g.ph * D, g.ps * D, g.x, g.y, g.push, q, al)); }, [g, al]); // eslint-disable-line react-hooks/exhaustive-deps
    const a = Sa * Math.sin(sols[0][3]), b = Sa * Ca * (1 + Math.cos(sols[0][3]));
    return (
        <Section id="mgi" n="3" title={t('Inverse geometric model (MGI)', 'Modèle géométrique inverse (MGI)')}
            lead={t('Known: where the expert wants the probe. Wanted: the 6 motor values. This is what the robot solves at every instant during a remote exam.', 'On connaît : où l’expert veut la sonde. On cherche : les 6 valeurs moteurs. C’est ce que le robot résout à chaque instant pendant un examen à distance.')}>
            <Box title={<Step n="1">{t('Choose the probe pose', 'Choisissez la pose de la sonde')}</Step>}>
                <div className="grid gap-3 sm:grid-cols-2">
                    {fields.map(([k, l, lo, hi, st, u]) => (
                        <label key={k} className="block">
                            <span className="mb-1 flex justify-between text-xs"><span className="font-semibold">{l}</span><span className="num text-soft">{fmt(g[k], 1, lang)} {u}</span></span>
                            <input type="range" className="range" min={lo} max={hi} step={st} value={g[k]} style={{ '--p': `${(g[k] - lo) / (hi - lo) * 100}%` }} onChange={e => setG({ ...g, [k]: +e.target.value })} aria-label={l} />
                        </label>
                    ))}
                </div>
                {!reach && <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{t('Out of reach: the probe cannot tilt more than 2α = ', 'Hors d’atteinte : la sonde ne peut pas pencher plus que 2α = ')}{fmt(2 * al / D, 1, lang)}°</p>}
            </Box>
            <Box title={<Step n="2">{t('The equations, step by step (report §5.4)', 'Les équations, pas à pas (rapport §5.4)')}</Step>}>
                <ol className="space-y-2.5 text-sm">
                    <li><Formula><b>q4</b> : cos q4 = (cos²α − M<sub>33</sub>) / sin²α &nbsp;→&nbsp; q4 = ± acos(…) <span className="block num text-cyan">cos q4 = {fmt(c4, 4, lang)} → q4 = ±{fmt(Math.abs(sols[0][3]) / D, 2, lang)}° ({t('2 solutions', '2 solutions')})</span></Formula></li>
                    <li><Formula><b>q3</b> = atan2(M<sub>23</sub>, M<sub>13</sub>) − atan2(−b, a), &nbsp; a = sin α sin q4, &nbsp; b = sin α cos α (1 + cos q4)<span className="block num text-cyan">a = {fmt(a, 4, lang)}, b = {fmt(b, 4, lang)} → q3 = {fmt(K.wrap(sols[0][2]) / D, 2, lang)}°</span></Formula></li>
                    <li><Formula><b>q5</b> = atan2(b, a) − atan2(M<sub>32</sub>, M<sub>31</sub>)<span className="block num text-cyan">q5 = {fmt(K.wrap(sols[0][4]) / D, 2, lang)}°</span></Formula></li>
                    <li><Formula><b>q6</b> = p<sub>z</sub> / u<sub>z</sub>, &nbsp; <b>q1</b> = p<sub>x</sub> − q6 u<sub>x</sub>, &nbsp; <b>q2</b> = p<sub>y</sub> − q6 u<sub>y</sub><span className="block num text-cyan">q6 = {fmt(sols[0][5], 2, lang)} mm, q1 = {fmt(sols[0][0], 2, lang)} mm, q2 = {fmt(sols[0][1], 2, lang)} mm</span></Formula></li>
                </ol>
                <p className="mt-2 text-xs text-mute">{t('M = the rotation of ⁰T₆ with rows 2 and 3 negated (change of frame w → 0).', 'M = la rotation de ⁰T₆ avec les lignes 2 et 3 changées de signe (passage du repère w au repère 0).')}</p>
            </Box>
            <Box title={<Step n="3">{t('The two solutions, checked with the MGD', 'Les deux solutions, vérifiées avec le MGD')}</Step>}>
                <div className="overflow-x-auto rounded-xl border border-line">
                    <table className="w-full text-center text-[0.85rem]">
                        <thead className="bg-fg/[0.04] text-xs text-soft"><tr><th className="px-2 py-2" />{NAMES.map((n, j) => <th key={n} className="px-2 py-2" style={{ color: JOINT_COLORS[j] }}>q{j + 1}</th>)}<th className="px-2 py-2">{t('error', 'erreur')}</th><th /></tr></thead>
                        <tbody className="divide-y divide-line">
                            {sols.map((s, k) => (
                                <tr key={k}>
                                    <td className="px-2 py-2 text-xs font-semibold">{k ? 'q4 < 0' : 'q4 ≥ 0'}</td>
                                    {s.map((v, j) => <td key={j} className="px-2 py-2 num">{fmt(disp(s, j), 1, lang)}</td>)}
                                    <td className={`px-2 py-2 num ${reach && check(s) < 1e-6 ? 'text-teal' : 'text-danger'}`}>{reach ? (check(s) < 1e-6 ? '0' : check(s).toExponential(1)) : '—'}</td>
                                    <td className="px-2 py-2"><button disabled={!reach} onClick={() => setQ(s)} className="chip px-2.5 py-1 text-xs disabled:opacity-40">{t('Apply', 'Appliquer')}</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="mt-2 text-xs text-mute">{t('Both put the probe at the same place with the same orientation: the wrist reaches it “elbow left” or “elbow right”. The robot picks the one closest to where it is.', 'Les deux mettent la sonde au même endroit avec la même orientation : le poignet y arrive « coude à gauche » ou « coude à droite ». Le robot prend la plus proche de sa position.')}</p>
            </Box>
        </Section>
    );
}

/* ---------- 4. try with the robot alone ---------- */
const ROLES = [
    ['moves the whole wrist left / right', 'déplace tout le poignet à gauche / à droite'],
    ['moves the whole wrist forward / back', 'déplace tout le poignet en avant / en arrière'],
    ['turns the wrist around the vertical', 'tourne le poignet autour de la verticale'],
    ['tilts the probe (changes the angle with the vertical)', 'penche la sonde (change l’angle avec la verticale)'],
    ['turns the probe on itself', 'fait tourner la sonde sur elle-même'],
    ['pushes the probe on the skin', 'appuie la sonde sur la peau']
];

function Try({ t, lang, q, al, setQ, setJoint, director, hl, hover, solo, setSolo }) {
    const [target, setTarget] = useState(null);
    const [res, setRes] = useState(null);
    const challenges = [
        { th: 30, ph: 0, en: 'Tilt the probe 30° towards +x', fr: 'Pencher la sonde de 30° vers +x' },
        { th: 60, ph: 90, en: 'Tilt it 60° towards +y', fr: 'La pencher de 60° vers +y' },
        { th: 2, ph: 0, en: 'Probe almost vertical (singularity)', fr: 'Sonde presque verticale (singularité)' }
    ];
    const { theta, phi } = K.probeDirection(q, al);
    const go = (c, k) => { setTarget(k); setRes(null); setQ(K.solveDirection(c.th * D, c.ph * D, 0, 0, 0, 5, q, al)); };
    const demo = a => { setSolo(null); setTarget(null); director.play(a, a === 'cross' ? { dur: 7 } : {}); setRes(a); };
    const ph = ((phi / D) % 360 + 540) % 360 - 180;
    const Val = ({ k, v }) => <span className="rounded-lg bg-fg/[0.05] px-2.5 py-1.5"><span className="text-mute">{k} </span><span className="num font-semibold">{v}</span></span>;
    return (
        <Section id="try" n="5" title={t('Try with the robot alone', 'Essayer avec le robot seul')}
            lead={t('On the right, the robot drawn as its kinematic chain, like in the papers. First watch each motion alone; then move the joints yourself; then let the inverse model (MGI) find them for you.', 'À droite, le robot dessiné comme sa chaîne cinématique, comme dans les articles. D’abord, regardez chaque mouvement seul ; puis bougez les liaisons vous-même ; enfin, laissez le modèle inverse (MGI) les trouver pour vous.')}>
            {/* step 0: see each motion alone, on the simplified schema */}
            <Box title={<Step n="1">{t('See each motion alone', 'Voir chaque mouvement seul')}</Step>}>
                <p className="mb-3 text-sm text-soft">{t('Pick a joint: only this one moves, on the kinematic chain, with the best view. Blue dashes: the start pose. Cyan line: path of the probe.', 'Choisissez une liaison : elle seule bouge, sur la chaîne cinématique, avec la meilleure vue. Tirets bleus : la pose de départ. Trait cyan : le chemin de la sonde.')}</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {NAMES.map((n, j) => (
                        <button key={n} onClick={() => setSolo(solo === j ? null : j)} aria-pressed={solo === j}
                            className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors ${solo === j ? 'text-white' : 'border-line hover:border-fg/30'}`}
                            style={solo === j ? { background: JOINT_COLORS[j], borderColor: JOINT_COLORS[j] } : undefined}>
                            <span style={solo === j ? undefined : { color: JOINT_COLORS[j] }}><Icon name={solo === j ? 'stop' : 'play'} className="h-4 w-4" /></span>{n}
                        </button>
                    ))}
                </div>
                {solo !== null && <p className="mt-3 text-sm"><b style={{ color: JOINT_COLORS[solo] }}>{NAMES[solo]}</b><span className="text-soft"> : {t(...SOLO[solo].say)}</span></p>}
            </Box>

            {/* step 1: the 6 joints */}
            <Box title={<Step n="2">{t('The 6 joints, from the frame to the probe', 'Les 6 liaisons, du cadre à la sonde')}</Step>}>
                <ol className="grid gap-1.5">
                    {NAMES.map((n, j) => (
                        <li key={n} onPointerEnter={() => hover(j)} onPointerLeave={() => hover(-1)}
                            className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors ${hl === j ? 'border-fg/30 bg-fg/[0.05]' : 'border-transparent'}`}>
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: JOINT_COLORS[j] }}>{n}</span>
                            <span className={`shrink-0 ${K.SIGMA[j] ? 'h-3 w-4 rounded-[3px]' : 'h-4 w-3 rounded-full'}`} style={{ background: JOINT_COLORS[j] }} title={K.SIGMA[j] ? t('slide', 'glissière') : t('rotation', 'rotation')} />
                            <span className="min-w-0 flex-1"><span className="font-medium">{K.SIGMA[j] ? t('Slide', 'Glissière') : t('Rotation', 'Rotation')}</span><span className="text-soft"> · {t(...ROLES[j])}</span></span>
                            <span className="num shrink-0 text-xs text-soft">{fmt(disp(q, j), K.SIGMA[j] ? 1 : 0, lang)} {unit(j)}</span>
                        </li>
                    ))}
                </ol>
                <p className="mt-3 text-sm leading-relaxed text-soft">{t('R1, R2 and R3 are on two arcs of α = 42.7°: their axes all cross at the red point (RCM). That is why the probe pivots on the skin without sliding.', 'R1, R2 et R3 sont sur deux arcs de α = 42,7° : leurs axes se croisent tous au point rouge (RCM). C’est pour ça que la sonde pivote sur la peau sans glisser.')}</p>
            </Box>

            {/* step 2: move them */}
            <Box title={<Step n="3">{t('Move each joint (forward model)', 'Bougez chaque liaison (modèle direct)')}</Step>}>
                <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    {[0, 1, 5, 2, 3, 4].map(j => <div key={j} onPointerEnter={() => hover(j)} onPointerLeave={() => hover(-1)}><JointInput j={j} q={q} setJoint={setJoint} lang={lang} /></div>)}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                    <span className="self-center text-soft">{t('The probe now:', 'La sonde maintenant :')}</span>
                    <Val k={t('tilt θ =', 'inclinaison θ =')} v={`${fmt(theta / D, 1, lang)}°`} />
                    <Val k={t('direction φ =', 'direction φ =')} v={`${fmt(ph, 0, lang)}°`} />
                </div>
            </Box>

            {/* step 3: the inverse model */}
            <Box title={<Step n="4">{t('Ask for a direction (inverse model)', 'Demandez une direction (modèle inverse)')}</Step>}>
                <p className="mb-3 text-sm text-soft">{t('Pick a target: the MGI computes R1, R2, R3 and the robot goes there.', 'Choisissez une cible : le MGI calcule R1, R2, R3 et le robot y va.')}</p>
                <div className="grid gap-2">
                    {challenges.map((c, k) => (
                        <button key={k} onClick={() => go(c, k)} className={`box-row flex items-center gap-3 px-4 py-3 text-left text-sm font-medium ${target === k ? '!border-cyan' : ''}`}>
                            <Icon name="target" className="h-4 w-4 shrink-0 text-cyan" /><span className="flex-1">{t(c.en, c.fr)}</span><span className="num text-xs text-mute">θ {c.th}° · φ {c.ph}°</span>
                        </button>
                    ))}
                </div>
                {target !== null && <div className="mt-3 flex flex-wrap gap-2 text-sm">
                    <span className="self-center text-soft">{t('MGI result:', 'Résultat du MGI :')}</span>
                    {[2, 3, 4].map(j => <Val key={j} k={`${NAMES[j]} =`} v={`${fmt(K.wrap(q[j]) / D, 0, lang)}°`} />)}
                </div>}
            </Box>

            <Box title={t('Or watch a demo motion', 'Ou regardez un mouvement de démo')}>
                <div className="flex flex-wrap gap-2">
                    {[['exam', 'play', 'Exam', 'Examen'], ['pivot', 'rotate', 'Fixed point', 'Point fixe'], ['cross', 'alert', 'Singularity', 'Singularité']].map(([a, ic, en, fr]) => (
                        <button key={a} onClick={() => demo(a)} className={`chip ${res === a ? 'on' : ''}`}><Icon name={ic} className="h-3.5 w-3.5" />{t(en, fr)}</button>
                    ))}
                    <button onClick={() => { setSolo(null); director.stop(); setRes(null); setTarget(null); director.goto(PRESETS.report); }} className="chip"><Icon name="reset" className="h-3.5 w-3.5" />{t('Reset', 'Remettre')}</button>
                </div>
            </Box>
            <Link to="/lab" data-rise className="box group flex items-center gap-5 p-6 transition-colors hover:border-cyan">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-cyan text-on-accent"><Icon name="hospital" /></span>
                <span>
                    <span className="block text-lg font-semibold">{t('Next: the application', 'Ensuite : l’application')}</span>
                    <span className="block text-sm text-soft">{t('The same robot in the exam room, with the patient and the nurse.', 'Le même robot dans la salle d’examen, avec le patient et l’infirmière.')}</span>
                </span>
                <Icon name="arrow" className="ml-auto h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
        </Section>
    );
}
