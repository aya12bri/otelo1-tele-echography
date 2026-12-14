import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { lenis } from '../App.jsx';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { createDirector, createTelemetry } from '../three/director.js';
import { SHOW } from '../components/Story.jsx';
import { useTheme } from '../lib/theme.js';
const Stage = lazy(() => import('../three/Stage.jsx'));
import { createUltrasound } from '../three/ultrasound.js';

/* "Understand in 2 minutes": the 5 parts of the story as full-screen slides.
   Change slide with the arrows on the sides of the page, the keyboard (← →) or a swipe. */

const SLIDES = [
    {
        icon: 'alert',
        en: 'The problem', fr: 'Le problème',
        len: 'Ultrasound is the most common imaging exam, but its quality depends on the hand that holds the probe.',
        lfr: 'L’échographie est l’examen d’imagerie le plus courant, mais sa qualité dépend de la main qui tient la sonde.',
        pts: [
            ['It needs an expert: the right angle and pressure take years of practice.', 'Il faut un expert : le bon angle et la bonne pression demandent des années de pratique.'],
            ['Experts work in big hospitals, often far from the patient.', 'Les experts sont dans les grands hôpitaux, souvent loin du patient.'],
            ['So patients travel for hours, or wait.', 'Alors les patients font des heures de route, ou attendent.']
        ],
        ken: 'The idea: move the expert’s hand, not the patient.', kfr: 'L’idée : faire voyager la main de l’expert, pas le patient.'
    },
    {
        icon: 'users',
        en: 'Who does what', fr: 'Qui fait quoi',
        len: 'Three people. Only one is a specialist, and they are not in the room.',
        lfr: 'Trois personnes. Une seule est spécialiste, et elle n’est pas dans la salle.',
        pts: [
            ['The patient lies on the table, in a small health post near home.', 'Le patient est allongé sur la table, dans un petit centre de santé près de chez lui.'],
            ['The nurse, on site, puts gel, places OTELO 1 on the belly and holds it still.', 'L’infirmière, sur place, met le gel, pose OTELO 1 sur le ventre et le tient immobile.'],
            ['The expert, far away, moves a fake probe, watches the images live and gives the diagnosis.', 'L’expert, à distance, bouge une sonde fictive, regarde les images en direct et donne le diagnostic.']
        ]
    },
    {
        icon: 'hand',
        en: 'How it works', fr: 'Comment ça marche',
        len: 'A loop that repeats many times per second, for the whole exam.',
        lfr: 'Une boucle qui se répète plusieurs fois par seconde, pendant tout l’examen.',
        steps: true,
        pts: [
            ['The expert moves the fake probe.', 'L’expert bouge la sonde fictive.'],
            ['The gesture is sent over the network.', 'Le geste part par le réseau.'],
            ['OTELO 1’s 6 motors copy it on the real probe.', 'Les 6 moteurs d’OTELO 1 le reproduisent sur la vraie sonde.'],
            ['The ultrasound image comes back to the expert.', 'L’image d’échographie revient chez l’expert.']
        ],
        ken: 'At the same time, a video call lets the expert talk to the patient and guide the nurse.',
        kfr: 'En même temps, un appel vidéo permet à l’expert de parler au patient et de guider l’infirmière.'
    },
    {
        icon: 'satellite',
        en: 'The connection', fr: 'La connexion',
        len: 'The two rooms are linked by a network. Gestures go one way, images come back the other way.',
        lfr: 'Les deux salles sont reliées par un réseau. Les gestes partent dans un sens, les images reviennent dans l’autre.',
        nets: true,
        ken: 'The longer the delay, the more slowly the expert moves.', kfr: 'Plus le délai est long, plus l’expert bouge lentement.'
    },
    {
        icon: 'robot',
        en: 'The robot', fr: 'Le robot',
        len: 'OTELO 1 sits on the patient’s belly. Six motors tilt, turn and press the probe.',
        lfr: 'OTELO 1 est posé sur le ventre du patient. Six moteurs inclinent, tournent et appuient la sonde.',
        pts: [
            ['A ring rests on the belly and holds the whole robot.', 'Un anneau repose sur le ventre et porte tout le robot.'],
            ['3 motors place the probe, 3 motors orient it.', '3 moteurs placent la sonde, 3 moteurs l’orientent.'],
            ['The probe pivots around the point where it touches the skin, so it never slides off.', 'La sonde pivote autour du point où elle touche la peau : elle ne glisse jamais.']
        ],
        last: true
    }
];

/* what the live 3D view shows for each part: its own camera angle and movement (not the simulation's) */
const SCENES = [
    // none of these is the simulation's island world: an ultrasound image, the exam room, the robot, real photos
    { kind: 'echo', en: 'What the expert must read: a live ultrasound image', fr: 'Ce que l’expert doit lire : une image d’échographie en direct' },
    { kind: 'stage', scene: 'ward', shot: { pos: [6.5, 11.5, 6.5], target: [-1.2, 0.2, -1.8] }, anim: 'exam', en: 'On site: the patient and the nurse. The expert is not in the room', fr: 'Sur place : le patient et l’infirmière. L’expert n’est pas dans la salle' },
    { kind: 'stage', scene: 'studio', shot: { pos: [3.4, 1.1, 4.2], target: [0, 0.7, 0] }, anim: 'exam', en: 'The motors copy the gesture on the real probe', fr: 'Les moteurs reproduisent le geste sur la vraie sonde' },
    { kind: 'stage', scene: 'studio', shot: { pos: [7.2, 2.6, 7.6], target: [0, 2.6, 0] }, anim: 'pivot', sat: [0.5, 0.58, 20], en: 'Each gesture comes down from the satellite', fr: 'Chaque geste redescend du satellite' },
    { kind: 'photos', en: 'The real OTELO 1, in the lab', fr: 'Le vrai OTELO 1, au labo' }
];
const PHOTOS = ['photo-front', 'photo-side', 'photo-label', 'photo-motor', 'photo-inside'];

/* the ultrasound screen, drawn live on a canvas (the probe sweeps slowly) */
function EchoView({ t }) {
    const box = useRef();
    useEffect(() => {
        const us = createUltrasound(768, 576);
        us.canvas.className = 'h-full w-full object-contain';
        box.current.appendChild(us.canvas);
        let raf; const t0 = performance.now();
        const loop = () => {
            const s = (performance.now() - t0) / 1000;
            us.draw(s, { theta: 0.35 + 0.18 * Math.sin(s * 0.5), phi: 0.6 * Math.sin(s * 0.23) }, true, 'OTELO 1 · LIVE');
            raf = requestAnimationFrame(loop);
        };
        loop();
        return () => { cancelAnimationFrame(raf); us.canvas.remove(); };
    }, []);
    return <div ref={box} className="absolute inset-0 grid place-items-center bg-black p-4" role="img" aria-label={t('A live ultrasound image', 'Une image d’échographie en direct')} />;
}

/* the real robot: its photos, one after the other */
function PhotoView({ t }) {
    const [k, setK] = useState(0);
    useEffect(() => { const id = setInterval(() => setK(x => (x + 1) % PHOTOS.length), 3200); return () => clearInterval(id); }, []);
    return (
        <div className="absolute inset-0 bg-black">
            {PHOTOS.map((p, n) => (
                <img key={p} src={`/img/${p}.webp`} alt={n === k ? t('The real OTELO 1 robot', 'Le vrai robot OTELO 1') : ''} decoding="async"
                    className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1400ms] ${n === k ? 'scale-105 opacity-100' : 'scale-100 opacity-0'}`} />
            ))}
        </div>
    );
}

export default function Understand() {
    const { t } = useLang();
    useTitle('Understand OTELO 1 in 2 minutes', 'Comprendre OTELO 1 en 2 minutes');
    const [params, setParams] = useSearchParams();
    const start = Math.min(SLIDES.length - 1, Math.max(0, (Number(params.get('p')) || 1) - 1));
    const [i, setI] = useState(start);
    const theme = useTheme();

    // the 3D view (parts 2-4): the exam room, then the robot alone; its own angles, not the simulation's
    const s3d = SCENES.find(x => x.kind === 'stage');
    const director = useMemo(() => createDirector({ shot: s3d.shot, scene: s3d.scene, show: { ...SHOW }, autoSpin: 0, satOn: false, camLerp: 80 }), []); // eslint-disable-line react-hooks/exhaustive-deps
    const telemetry = useMemo(createTelemetry, []);
    const v = SCENES[i];
    useEffect(() => {
        if (v.kind !== 'stage') return;
        const d = director, light = theme === 'light';
        if (d.scene !== v.scene) d.camLerp = 80;        // another place: cut, do not fly through walls
        d.scene = v.scene; d.fly(v.shot);
        d.show = { ...SHOW, ...(v.scene === 'ward' ? { glow: false } : light ? { patient: false, glow: false } : {}) };
        d.satOn = !!v.sat; if (v.sat) { d.satScreen = v.sat; d.satScale = 1.05; d.satExtra = []; }
        d.play(v.anim);
        const id = setTimeout(() => { d.camLerp = 2.2; }, 400);
        return () => clearTimeout(id);
    }, [v, theme, director]);
    const go = useCallback(k => setI(Math.min(SLIDES.length - 1, Math.max(0, k))), []);
    useEffect(() => { setParams({ p: String(i + 1) }, { replace: true }); }, [i, setParams]);
    // on a phone the slide is taller than the screen: a new slide starts at its top
    const first = useRef(true);
    useEffect(() => {
        if (first.current) { first.current = false; return; }
        if (scrollY > 0) { if (lenis) lenis.scrollTo(0, { duration: 0.6 }); else scrollTo({ top: 0, behavior: 'smooth' }); }
    }, [i]);
    useEffect(() => {
        const onKey = e => {
            if (e.target.closest && e.target.closest('input,textarea')) return;
            if (e.key === 'ArrowRight') go(i + 1);
            if (e.key === 'ArrowLeft') go(i - 1);
        };
        addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
    }, [i, go]);

    // swipe on touch screens
    const touch = useRef(null);
    const onTouchStart = e => { const p = e.touches[0]; touch.current = [p.clientX, p.clientY]; };
    const onTouchEnd = e => {
        if (!touch.current) return;
        const p = e.changedTouches[0], dx = p.clientX - touch.current[0], dy = p.clientY - touch.current[1];
        touch.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i + (dx < 0 ? 1 : -1));
    };

    const side = 'group absolute top-1/2 z-30 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full border border-line bg-ink/70 shadow-lg backdrop-blur-xl transition-all hover:scale-105 hover:border-cyan disabled:pointer-events-none disabled:opacity-0 max-md:fixed max-md:top-auto max-md:bottom-4 max-md:translate-y-0 max-md:h-12 max-md:w-12';

    return (
        <main id="main" className="relative isolate min-h-[100svh] overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}
            aria-roledescription="carousel" aria-label={t('OTELO 1 in 5 parts', 'OTELO 1 en 5 parties')}>
            <div className="glass-bg" aria-hidden="true"><i /><i /><i /></div>

            <div className="grid min-h-[100svh] content-center gap-8 px-6 pb-32 pt-24 md:grid-cols-[1fr_1.05fr] md:items-center md:gap-14 md:px-28 md:pb-28 md:pt-28">
            {/* the text of each part, side by side; the track moves by one column width */}
            <div className="overflow-hidden">
            <div className="flex transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none" style={{ transform: `translateX(-${i * 100}%)` }}>
                {SLIDES.map((s, k) => (
                    <section key={s.en} aria-roledescription="slide" aria-label={`${k + 1} / ${SLIDES.length}: ${t(s.en, s.fr)}`} aria-hidden={k !== i}
                        inert={k !== i ? '' : undefined}
                        className="w-full flex-none px-1">
                        <div className={`transition-all duration-700 ${k === i ? 'translate-y-0 opacity-100 delay-200' : 'translate-y-4 opacity-0'}`}>
                            <div className="flex items-center gap-3">
                                <span className="grid h-11 w-11 place-items-center rounded-full bg-cyan text-sm font-semibold text-on-accent">{k + 1}</span>
                                <span className="text-sm text-mute">{t('of', 'sur')} {SLIDES.length}</span>
                            </div>
                            <h1 className="mt-5 text-[clamp(2rem,4vw,3.3rem)] font-semibold leading-[1.05]">{t(s.en, s.fr)}</h1>
                            <p className="mt-4 max-w-xl text-[1.1rem] leading-relaxed text-soft">{t(s.len, s.lfr)}</p>

                            {s.pts && (
                                <ol className="mt-7 grid max-w-xl gap-3">
                                    {s.pts.map(([en, fr], n) => (
                                        <li key={en} className="flex items-start gap-3">
                                            <span className={`mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full text-xs font-semibold ${s.steps ? 'bg-cyan/15 text-cyan' : 'bg-fg/8 text-soft'}`}>{s.steps ? n + 1 : <Icon name="check" className="h-3.5 w-3.5" />}</span>
                                            <span className="leading-relaxed">{t(en, fr)}</span>
                                        </li>
                                    ))}
                                </ol>
                            )}

                            {s.nets && (
                                <div className="mt-7 grid max-w-xl grid-cols-2 gap-3">
                                    {[['satellite', 'Satellite', 'Satellite', '≈ 0.5 s', 'Up to 36 000 km and back.', 'Jusqu’à 36 000 km et retour.', 'Works everywhere', 'Marche partout'],
                                      ['signal', '4G', '4G', '≈ 0.02 s', 'Almost instant.', 'Presque instantané.', 'Where there is coverage', 'Là où il y a du réseau']].map(([ic, en, fr, d, den, dfr, wen, wfr]) => (
                                        <div key={en} className="box p-5">
                                            <div className="flex items-center gap-2 text-cyan"><Icon name={ic} className="h-5 w-5" /><span className="font-semibold text-fg">{t(en, fr)}</span></div>
                                            <p className="mt-3 font-display text-2xl font-semibold">{d}</p>
                                            <p className="mt-1 text-sm text-soft">{t(den, dfr)}</p>
                                            <p className="mt-2 text-sm text-mute">{t(wen, wfr)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {s.ken && <p className="mt-6 max-w-xl border-l-2 border-cyan pl-4 font-medium">{t(s.ken, s.kfr)}</p>}

                            {s.last && (
                                <div className="mt-8 flex flex-wrap gap-3">
                                    <Link to="/mission" className="btn btn-primary"><Icon name="play" className="h-4 w-4" />{t('Watch the simulation', 'Voir la simulation')}</Link>
                                    <Link to="/build" className="btn btn-ghost">{t('See every part', 'Voir chaque pièce')}</Link>
                                    <Link to="/lab" className="btn btn-ghost">{t('Try it', 'Essayer')}</Link>
                                </div>
                            )}
                        </div>

                    </section>
                ))}
            </div>
            </div>

            {/* the live 3D view: it stays, only its scene changes with the part */}
            <figure className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-line shadow-2xl max-md:order-first max-md:aspect-[16/12]"
                style={{ background: 'radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--color-cyan) 14%, var(--color-ink)) 0%, var(--color-ink) 75%)' }}>
                <div key={v.kind} className="absolute inset-0" style={{ animation: 'fadeIn .6s ease both' }}>
                    {v.kind === 'echo' && <EchoView t={t} />}
                    {v.kind === 'photos' && <PhotoView t={t} />}
                    {v.kind === 'stage' && <Suspense fallback={null}>
                        <Stage director={director} telemetry={telemetry} bare floor={false} calm satellite orbit orbitZoom={false} className="absolute inset-0" />
                    </Suspense>}
                </div>
                <figcaption key={i} className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-ink/75 px-3 py-1.5 text-xs font-medium backdrop-blur" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                    <span className="h-2 w-2 animate-pulse rounded-full bg-cyan" />{t(v.en, v.fr)}
                </figcaption>
                {v.kind === 'stage' && <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-ink/60 px-2.5 py-1 text-[0.7rem] text-soft backdrop-blur max-md:hidden">{t('Drag to turn', 'Glissez pour tourner')}</span>}
            </figure>
            </div>

            {/* arrows on the sides of the page */}
            <button onClick={() => go(i - 1)} disabled={i === 0} className={`${side} left-4 md:left-8`} aria-label={t('Previous part', 'Partie précédente')}>
                <Icon name="arrowL" className="h-5 w-5 transition-transform group-hover:-translate-x-0.5" />
            </button>
            <button onClick={() => go(i + 1)} disabled={i === SLIDES.length - 1} className={`${side} right-4 md:right-8`} aria-label={t('Next part', 'Partie suivante')}>
                <Icon name="arrow" className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </button>

            {/* where you are: the 5 parts, click one to jump */}
            <nav className="absolute inset-x-0 bottom-5 z-20 mx-auto flex max-w-3xl gap-2 px-20 max-md:fixed max-md:bottom-[2.15rem] md:bottom-8 md:px-6" aria-label={t('Parts', 'Parties')}>
                {SLIDES.map((s, k) => (
                    <button key={s.en} onClick={() => go(k)} aria-current={k === i ? 'step' : undefined} className="group flex-1 text-left">
                        <span className={`block h-1 rounded-full transition-colors duration-500 ${k <= i ? 'bg-cyan' : 'bg-fg/15 group-hover:bg-fg/30'}`} />
                        <span className={`mt-2 block truncate text-xs font-medium max-md:hidden ${k === i ? 'text-fg' : 'text-mute'}`}>{k + 1}. {t(s.en, s.fr)}</span>
                    </button>
                ))}
            </nav>
        </main>
    );
}
