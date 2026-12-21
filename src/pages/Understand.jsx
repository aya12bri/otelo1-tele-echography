import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { lenis } from '../App.jsx';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { createDirector, createTelemetry } from '../three/director.js';
import { SHOW } from '../components/Story.jsx';
import { useTheme } from '../lib/theme.js';
const Stage = lazy(() => import('../three/Stage.jsx'));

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
            ['Experts work in big hospitals. The patient may be on an island, a ship at sea or in the mountains, with no specialist and no ground network.', 'Les experts sont dans les grands hôpitaux. Le patient peut être sur une île, un bateau en mer ou en montagne, sans spécialiste ni réseau terrestre.'],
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
/* the background of each part: a picture (parts 1-4) or the live 3D robot (part 5) */
const BACKS = [
    { img: '/img/understand/village.webp', en: 'An island, a ship, a mountain: far from any hospital', fr: 'Une île, un bateau, une montagne : loin de tout hôpital' },
    { img: '/img/understand/nurse.webp', en: 'The nurse holds OTELO 1 on the patient', fr: 'L’infirmière tient OTELO 1 sur le patient' },
    { img: '/img/understand/expert.webp', en: 'Far away, the expert moves the fake probe and watches the image', fr: 'Au loin, l’expert bouge la sonde fictive et regarde l’image' },
    { img: '/img/understand/network.webp', en: 'Island, satellite and hospital', fr: 'Île, satellite et hôpital' },
    { robot: true, en: 'OTELO 1 in 3D: its 6 motors, one by one', fr: 'OTELO 1 en 3D : ses 6 moteurs, un par un' }
];

/* satellite against the ground network: the same gesture, timed. Slowed down 5 times so it can be seen. */
const RACE = [
    { id: 'sat', icon: 'satellite', en: 'Satellite', fr: 'Satellite', ms: 500, km: '72 000 km', ken: 'up to the satellite and down', kfr: 'jusqu’au satellite et retour au sol', color: 'var(--color-amber)' },
    { id: 'net', icon: 'signal', en: '4G / fibre', fr: '4G / fibre', ms: 20, km: '≈ 500 km', ken: 'on the ground', kfr: 'au sol', color: 'var(--color-cyan)' }
];
const SLOW = 5;
function NetRace({ t, run }) {
    const [now, setNow] = useState(0);
    useEffect(() => {
        if (!run) return;
        let raf; const t0 = performance.now();
        const loop = () => { setNow((performance.now() - t0) / SLOW); raf = requestAnimationFrame(loop); };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, [run]);
    const cycle = 1000;                     // one gesture sent every 1 s (real time)
    const sent = Math.floor(now / cycle), inCycle = now % cycle;
    return (
        <div className="box mt-7 max-w-xl p-5">
            <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">{t('One gesture, two networks', 'Un geste, deux réseaux')}</span>
                <span className="text-mute">{t('slowed down ×5', 'ralenti ×5')}</span>
            </div>
            <div className="mt-4 grid gap-5">
                {RACE.map(r => {
                    const p = Math.min(1, inCycle / r.ms), done = p >= 1;
                    return (
                        <div key={r.id}>
                            <div className="flex items-baseline justify-between gap-3">
                                <span className="flex items-center gap-2 font-semibold"><Icon name={r.icon} className="h-4 w-4" /><span style={{ color: r.color }}>●</span>{t(r.en, r.fr)}</span>
                                <span className="font-display text-xl font-semibold tabular-nums">{Math.round(Math.min(inCycle, r.ms))} ms</span>
                            </div>
                            <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-fg/10">
                                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${p * 100}%`, background: r.color }} />
                            </div>
                            <p className="mt-1.5 flex justify-between text-xs text-soft">
                                <span>{r.km} {t(r.ken, r.kfr)}</span>
                                <span className={done ? 'font-medium text-fg' : ''}>{done ? t('arrived', 'arrivé') : t('travelling…', 'en route…')}</span>
                            </p>
                        </div>
                    );
                })}
            </div>
            <p className="mt-4 border-t border-line pt-3 text-sm text-soft">
                {t('Signals travel at the speed of light, 300 000 km/s. The satellite is 25 times slower only because the road is so long.', 'Les signaux vont à la vitesse de la lumière, 300 000 km/s. Le satellite est 25 fois plus lent seulement parce que la route est très longue.')}
                <span className="sr-only">{sent}</span>
            </p>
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
    const go = useCallback(k => setI(Math.min(SLIDES.length - 1, Math.max(0, k))), []);
    useEffect(() => { setParams({ p: String(i + 1) }, { replace: true }); }, [i, setParams]);
    // on a phone the slide is taller than the screen: a new slide starts at its top
    const firstRun = useRef(true);
    useEffect(() => {
        if (firstRun.current) { firstRun.current = false; return; }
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

    // the live 3D robot (part 5 only, loaded when first needed)
    const ROBOT = { pos: [-12.2, 6.2, 13.2], target: [0, 2.1, 0] };
    const director = useMemo(() => createDirector({ shot: ROBOT, scene: 'studio', show: { ...SHOW }, autoSpin: 0.12, satOn: false, camLerp: 80 }), []); // eslint-disable-line react-hooks/exhaustive-deps
    const telemetry = useMemo(createTelemetry, []);
    const [robotOn, setRobotOn] = useState(false);
    const isRobot = !!BACKS[i].robot;
    useEffect(() => { if (isRobot) setRobotOn(true); }, [isRobot]);
    useEffect(() => {
        const fit = () => { director.shotOffset = innerWidth >= 768 ? [0.2, 0] : [0, 0.22]; };
        fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit);
    }, [director]);
    useEffect(() => {
        if (!isRobot) return;
        const d = director;
        d.show = { ...SHOW, ...(theme === 'light' ? { patient: false, glow: false } : {}) };
        const order = [0, 1, 5, 2, 3, 4]; let k = 0;
        const step = () => { const j = order[k++ % order.length]; d.play('wiggle', { joint: j, from: d.q.slice() }); d.highlight = j; };
        step(); const id = setInterval(step, 3000);
        return () => clearInterval(id);
    }, [isRobot, theme, director]);

    // swipe on touch screens
    const touch = useRef(null);
    const onTouchStart = e => { const p = e.touches[0]; touch.current = [p.clientX, p.clientY]; };
    const onTouchEnd = e => {
        if (!touch.current) return;
        const p = e.changedTouches[0], dx = p.clientX - touch.current[0], dy = p.clientY - touch.current[1];
        touch.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i + (dx < 0 ? 1 : -1));
    };

    const side = 'group absolute top-1/2 z-30 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full border border-line bg-ink/70 shadow-lg backdrop-blur-xl transition-all hover:scale-105 hover:border-cyan disabled:pointer-events-none disabled:opacity-0 max-md:hidden';
    const B = BACKS[i];

    return (
        <main id="main" className="relative isolate min-h-[100svh] overflow-x-clip" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}
            aria-roledescription="carousel" aria-label={t('OTELO 1 in 5 parts', 'OTELO 1 en 5 parties')}>

            {/* backgrounds: one per part, crossfading; phones: in a band at the top */}
            <div className="absolute inset-x-0 top-0 -z-10 h-[46svh] md:inset-0 md:h-auto" aria-hidden="true">
                {BACKS.map((b, k) => b.img && (
                    <img key={b.img} src={b.img} alt="" decoding="async" loading={k === start ? 'eager' : 'lazy'}
                        className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1200ms] ease-out ${k === i ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'}`} />
                ))}
                <div className={`absolute inset-0 transition-opacity duration-700 ${isRobot ? 'opacity-100' : 'opacity-0'}`}
                    style={{ background: 'radial-gradient(ellipse at 68% 45%, color-mix(in srgb, var(--color-cyan) 16%, var(--color-ink)) 0%, var(--color-ink) 70%)' }}>
                    {robotOn && <Suspense fallback={null}>
                        <Stage director={director} telemetry={telemetry} bare floor={false} calm orbit orbitZoom={false} className="absolute inset-0"
                            onFirstFrame={() => setTimeout(() => { director.camLerp = 2.2; }, 300)} />
                    </Suspense>}
                </div>
                {/* keeps the text readable: from the left on computers, from the bottom on phones */}
                <div className="pointer-events-none absolute inset-0 max-md:hidden" style={{ background: 'linear-gradient(90deg, color-mix(in srgb, var(--color-ink) 94%, transparent) 0%, color-mix(in srgb, var(--color-ink) 78%, transparent) 38%, transparent 64%)' }} />
                <div className="pointer-events-none absolute inset-0 md:hidden" style={{ background: 'linear-gradient(180deg, transparent 55%, var(--color-ink) 100%)' }} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 max-md:hidden" style={{ background: 'linear-gradient(0deg, color-mix(in srgb, var(--color-ink) 70%, transparent), transparent)' }} />
                <span key={i} className="pointer-events-none absolute bottom-28 right-8 flex items-center gap-2 rounded-full bg-ink/75 px-3 py-1.5 text-xs font-medium max-md:bottom-auto max-md:right-3 max-md:top-[4.6rem]" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                    <span className="h-2 w-2 animate-pulse rounded-full bg-cyan" />{t(B.en, B.fr)}
                </span>
            </div>

            {/* the text of each part, side by side; the track moves by one width */}
            <div className="mx-auto max-w-[1400px] overflow-hidden px-6 pb-10 pt-[44svh] md:px-28 md:pb-36 md:pt-32">
            <div className="flex transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none" style={{ transform: `translateX(-${i * 100}%)` }}>
                {SLIDES.map((s, k) => (
                    <section key={s.en} aria-roledescription="slide" aria-label={`${k + 1} / ${SLIDES.length}: ${t(s.en, s.fr)}`} aria-hidden={k !== i}
                        inert={k !== i ? '' : undefined} className="w-full flex-none px-1">
                        <div className={`max-w-xl transition-all duration-700 md:min-h-[60svh] md:content-center md:grid ${k === i ? 'translate-y-0 opacity-100 delay-200' : 'translate-y-4 opacity-0'}`}>
                            <div>
                            <div className="flex items-center gap-3">
                                <span className="grid h-11 w-11 place-items-center rounded-full bg-cyan text-sm font-semibold text-on-accent">{k + 1}</span>
                                <span className="text-sm text-soft">{t('of', 'sur')} {SLIDES.length}</span>
                            </div>
                            <h1 className="mt-5 text-[clamp(2rem,4vw,3.3rem)] font-semibold leading-[1.05]">{t(s.en, s.fr)}</h1>
                            <p className="mt-4 text-[1.1rem] leading-relaxed text-soft">{t(s.len, s.lfr)}</p>

                            {s.pts && (
                                <ol className="mt-7 grid gap-3">
                                    {s.pts.map(([en, fr], n) => (
                                        <li key={en} className="flex items-start gap-3">
                                            <span className={`mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full text-xs font-semibold ${s.steps ? 'bg-cyan/15 text-cyan' : 'bg-fg/10 text-soft'}`}>{s.steps ? n + 1 : <Icon name="check" className="h-3.5 w-3.5" />}</span>
                                            <span className="leading-relaxed">{t(en, fr)}</span>
                                        </li>
                                    ))}
                                </ol>
                            )}

                            {s.nets && <NetRace t={t} run={k === i} />}

                            {s.ken && <p className="mt-6 border-l-2 border-cyan pl-4 font-medium">{t(s.ken, s.kfr)}</p>}

                            {s.last && (
                                <div className="mt-8 flex flex-wrap gap-3">
                                    <Link to="/mission" className="btn btn-primary"><Icon name="play" className="h-4 w-4" />{t('Watch the simulation', 'Voir la simulation')}</Link>
                                    <Link to="/build" className="btn btn-ghost">{t('See every part', 'Voir chaque pièce')}</Link>
                                    <Link to="/lab" className="btn btn-ghost">{t('Try it', 'Essayer')}</Link>
                                </div>
                            )}
                            </div>
                        </div>
                    </section>
                ))}
            </div>
            </div>

            {/* arrows on the sides of the page */}
            <button onClick={() => go(i - 1)} disabled={i === 0} className={`${side} left-4 md:left-8`} aria-label={t('Previous part', 'Partie précédente')}>
                <Icon name="arrowL" className="h-5 w-5 transition-transform group-hover:-translate-x-0.5" />
            </button>
            <button onClick={() => go(i + 1)} disabled={i === SLIDES.length - 1} className={`${side} right-4 md:right-8`} aria-label={t('Next part', 'Partie suivante')}>
                <Icon name="arrow" className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </button>

            {/* where you are: the 5 parts, click one to jump */}
            <nav className="absolute inset-x-0 bottom-8 z-20 mx-auto flex max-w-3xl gap-2 px-6 max-md:hidden" aria-label={t('Parts', 'Parties')}>
                {SLIDES.map((s, k) => (
                    <button key={s.en} onClick={() => go(k)} aria-current={k === i ? 'step' : undefined} className="group flex-1 text-left">
                        <span className={`block h-1 rounded-full transition-colors duration-500 ${k <= i ? 'bg-cyan' : 'bg-fg/20 group-hover:bg-fg/40'}`} />
                        <span className={`mt-2 block truncate text-xs font-medium max-md:hidden ${k === i ? 'text-fg' : 'text-soft'}`}>{k + 1}. {t(s.en, s.fr)}</span>
                    </button>
                ))}
            </nav>
            {/* phones: one bar at the bottom, never over the text */}
            <div className="sticky bottom-0 z-30 flex items-center gap-3 border-t border-line bg-ink px-4 py-3 shadow-[0_-8px_24px_-12px_rgb(0_0_0_/0.25)] md:hidden">
                <button onClick={() => go(i - 1)} disabled={i === 0} className="grid h-11 w-11 flex-none place-items-center rounded-full border border-line disabled:opacity-30" aria-label={t('Previous part', 'Partie précédente')}><Icon name="arrowL" className="h-5 w-5" /></button>
                <div className="flex flex-1 gap-1.5" aria-label={t('Parts', 'Parties')}>
                    {SLIDES.map((s, k) => (
                        <button key={s.en} onClick={() => go(k)} aria-label={`${k + 1}. ${t(s.en, s.fr)}`} aria-current={k === i ? 'step' : undefined} className="flex-1 py-3">
                            <span className={`block h-1 rounded-full ${k <= i ? 'bg-cyan' : 'bg-fg/20'}`} />
                        </button>
                    ))}
                </div>
                <button onClick={() => go(i + 1)} disabled={i === SLIDES.length - 1} className="grid h-11 w-11 flex-none place-items-center rounded-full bg-cyan text-on-accent disabled:opacity-30" aria-label={t('Next part', 'Partie suivante')}><Icon name="arrow" className="h-5 w-5" /></button>
            </div>
        </main>
    );
}
