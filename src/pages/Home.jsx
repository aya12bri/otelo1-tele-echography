import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { lenis } from '../App.jsx';
import { createDirector, createTelemetry } from '../three/director.js';
import { SHOTS, SHOW } from '../components/Story.jsx';
import { useTheme } from '../lib/theme.js';
import { useReveal } from '../lib/reveal.js';
import KinChain, { CHAIN_COLORS } from '../components/KinChain.jsx';
import { useGesture } from '../components/GestureChain.jsx';
import { SOLO, SOLO_BASE } from '../lib/solo.js';
// start fetching the 3D code as soon as this page's code runs, not after the first render
const loadStage = () => import('../three/Stage.jsx');
loadStage();
const Stage = lazy(loadStage);

gsap.registerPlugin(ScrollTrigger);

/* The home page explains OTELO 1 in order (problem, people, how it works, connection, robot),
   with a live 3D view on the side that changes with each part. */

// the robot is bigger on wide screens; phones keep the wider view so it fits above the title
function heroShot() {
    const wide = typeof window === 'undefined' || innerWidth >= 768;
    return wide ? { pos: [10.4, 4.8, 12.1], target: [0, 1.8, 0] } : { pos: [13.2, 6.0, 15.4], target: [0, 1.7, 0] };
}

// what the 3D panel shows for each part
const VIEW = {
    hero:           { scene: 'studio', shot: heroShot(), anim: 'exam', sat: true, en: 'OTELO 1, live in 3D', fr: 'OTELO 1, en 3D' },
    probleme:       { scene: 'studio', shot: { pos: [8.4, 3.8, 9.8], target: [0, 1.7, 0] }, anim: 'exam', en: 'The probe on the skin', fr: 'La sonde sur la peau' },
    personnes:      { scene: 'ward', shot: 'room', anim: 'exam', en: 'The exam room', fr: 'La salle d’examen' },
    fonctionnement: { scene: 'ward', shot: 'roomHand', anim: 'exam', en: 'OTELO 1 copies the gesture', fr: 'OTELO 1 reproduit le geste' },
    connexion:      { scene: 'ward', shot: 'room', anim: 'pivot', en: 'Each gesture arrives by network', fr: 'Chaque geste arrive par le réseau' },
    robot:          { scene: 'studio', shot: { pos: [-11.0, 5.4, 11.6], target: [0, 2.0, 0] }, cycle: [0, 1, 5, 2, 3, 4], en: 'The 6 motors, one by one', fr: 'Les 6 moteurs, un par un' }
};

const PARTS = [
    ['probleme', 'The problem', 'Le problème'],
    ['personnes', 'Who does what', 'Qui fait quoi'],
    ['fonctionnement', 'How it works', 'Comment ça marche'],
    ['connexion', 'The connection', 'La connexion'],
    ['robot', 'The robot', 'Le robot']
];

const shotOf = v => (typeof v.shot === 'string' ? SHOTS[v.shot] : v.shot);
const go = id => { const el = document.getElementById(id); if (!el) return; if (lenis) lenis.scrollTo(el, { offset: -80, duration: 1.3 }); else el.scrollIntoView({ behavior: 'smooth' }); };

function Part({ id, n, title, intro, children }) {
    return (
        <section id={id} data-part={id} className="flex scroll-mt-24 flex-col justify-center py-14 md:min-h-[88svh] md:py-20">
            <div data-rise className="flex items-start gap-4">
                <span className="mt-1 grid h-10 w-10 flex-none place-items-center rounded-full bg-cyan text-sm font-semibold text-on-accent shadow-[0_8px_24px_-8px_var(--color-cyan)]">{n}</span>
                <div>
                    <h2 className="text-[clamp(1.6rem,2.8vw,2.3rem)] font-semibold leading-tight">{title}</h2>
                    {intro && <p className="mt-2 text-[1.05rem] leading-relaxed text-soft">{intro}</p>}
                </div>
            </div>
            <div className="mt-7">{children}</div>
        </section>
    );
}

export default function Home() {
    const { t, lang } = useLang();
    useTitle('Tele-echography robot, explained', 'Robot de télé-échographie, expliqué');
    const theme = useTheme();
    const director = useMemo(() => createDirector({ shot: VIEW.hero.shot, scene: 'studio', show: { ...SHOW }, autoSpin: 0, anim: 'exam', satOn: true, camLerp: 80 }), []);
    const telemetry = useMemo(createTelemetry, []);
    const [view, setView] = useState('hero');
    const [net, setNet] = useState('sat');
    const [live, setLive] = useState(false);
    const cycle = useRef();
    const root = useRef();
    const stageWrap = useRef();

    const apply = (id) => {
        const v = VIEW[id]; if (!v) return;
        const d = director;
        setView(id);
        const wrap = stageWrap.current;
        if (v.scene !== d.scene && wrap) {
            // change of place: quick fade, cut the camera, fade back (no flight through walls)
            gsap.killTweensOf(wrap);
            gsap.to(wrap, { opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: () => {
                d.scene = v.scene; d.camLerp = 80; d.fly(shotOf(v));
                setTimeout(() => { d.camLerp = 2.2; gsap.to(wrap, { opacity: 1, duration: 0.6, ease: 'power2.out' }); }, 220);
            } });
        } else { d.scene = v.scene; d.fly(shotOf(v)); }
        d.satOn = !!v.sat;
        d.autoSpin = v.spin || 0;
        const light = document.documentElement.classList.contains('light');
        d.show = { ...SHOW, ...(v.scene === 'ward' ? { glow: false } : light ? { patient: false, glow: false } : {}) };
        clearInterval(cycle.current); d.highlight = -1;
        if (v.cycle) {
            let k = 0;
            const step = () => { const j = v.cycle[k++ % v.cycle.length]; d.play('wiggle', { joint: j, from: d.q.slice() }); d.highlight = j; };
            step(); cycle.current = setInterval(step, 3200);
        } else if (d.anim !== v.anim) d.play(v.anim);
    };
    // the 3D fills the screen behind the text: robot on the right (phones: robot at the top), satellite behind the title
    useEffect(() => {
        const fit = () => {
            const wide = innerWidth >= 768;
            const hs = heroShot();
            if (VIEW.hero.shot.pos[0] !== hs.pos[0]) { const was = director.shot === VIEW.hero.shot; VIEW.hero.shot = hs; if (was) director.fly(hs); }
            director.shotOffset = wide ? [0.21, 0.02] : [0, 0.24];
            director.satScreen = wide ? [-0.1, 0.64, 26] : [0.55, 0.8, 26];
            director.satScale = wide ? 0.85 : 0.55;
            // two more satellites, smaller and farther away (x, y on screen, depth, scale, phase)
            director.satExtra = wide ? [[0.84, 0.6, 44, 0.55, 7], [0.92, 0.02, 62, 0.45, 13]] : [[-0.62, 0.9, 46, 0.4, 7]];
        };
        fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit);
    }, [director]);
    const applyRef = useRef(apply); applyRef.current = apply;
    useEffect(() => () => clearInterval(cycle.current), []);
    useEffect(() => { applyRef.current(view); }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

    // hover a motor in the list: the 3D robot moves only that one
    const [solo, setSolo] = useState(-1);
    const wiggle = j => { setSolo(j); clearInterval(cycle.current); director.play('wiggle', { joint: j, from: director.q.slice() }); director.highlight = j; };

    useGSAP(() => {
        // which part is on screen -> what the 3D shows
        gsap.utils.toArray('[data-part]').forEach(el => ScrollTrigger.create({
            trigger: el, start: 'top 55%', end: 'bottom 55%',
            onEnter: () => applyRef.current(el.dataset.part), onEnterBack: () => applyRef.current(el.dataset.part)
        }));
    }, { scope: root });
    useEffect(() => { ScrollTrigger.refresh(); }, [lang]);
    useReveal(root, [lang]);

    const V = VIEW[view];
    return (
        <main id="main" ref={root} className="relative isolate pb-10">
            <div className="glass-bg" aria-hidden="true"><i /><i /><i /></div>
            <div className="relative">
                {/* ---------- the live 3D, full screen behind the text (stays while the parts scroll) ---------- */}
                {/* the sticky layer lives in an absolute box the size of this block, so it stops exactly at its end */}
                <div className="absolute inset-0">
                <div className="sticky top-0 h-[100svh] overflow-hidden">
                    <HomeBackdrop />
                    {/* a still picture of the robot shows at once; the live 3D fades in over it when its first frames are drawn */}
                    <img src={theme === 'light' ? '/img/home/hero-light.webp' : '/img/home/hero-dark.webp'} alt="" aria-hidden="true" decoding="async" fetchpriority="high"
                        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 max-md:hidden ${live ? 'opacity-0' : 'opacity-100'}`} />
                    <div data-panel className={`absolute inset-0 transition-opacity duration-700 ${live ? 'opacity-100' : 'opacity-0'}`}>
                        <Suspense fallback={null}>
                            <div ref={stageWrap} className="absolute inset-0"><Stage director={director} telemetry={telemetry} bare floor={false} calm satellite orbit orbitZoom={false} onFirstFrame={() => { setLive(true); setTimeout(() => { if (director.camLerp > 10) director.camLerp = 2.2; }, 400); }} className="absolute inset-0" /></div>
                        </Suspense>
                    </div>
                    {/* keeps the text readable over the 3D */}
                    <div data-ui className="pointer-events-none absolute inset-0 hidden md:block" style={{ background: 'linear-gradient(90deg, color-mix(in srgb, var(--color-ink) 82%, transparent) 0%, color-mix(in srgb, var(--color-ink) 50%, transparent) 34%, transparent 56%)' }} />
                    <div data-ui className="pointer-events-none absolute inset-0 md:hidden" style={{ background: 'linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--color-ink) 30%, transparent) 30%, color-mix(in srgb, var(--color-ink) 70%, transparent) 60%)' }} />
                    {/* what the 3D shows + progress through the parts */}
                    <div data-ui className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-end gap-2 md:inset-x-auto md:bottom-6 md:right-6 md:w-[min(560px,44vw)]">
                        <div className="flex items-center gap-2">
                            <span key={view + lang} className="glass-strong flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan" />{t(V.en, V.fr)}
                            </span>
                            <span className="glass-strong rounded-full px-3 py-1.5 text-xs font-medium text-soft max-md:hidden">{t('Drag to turn', 'Glissez pour tourner')}</span>
                        </div>
                        <div className="glass-strong pointer-events-auto flex w-full gap-1.5 rounded-2xl px-3 py-2.5 max-md:hidden">
                            {PARTS.map(([id, en, fr], i) => (
                                <button key={id} onClick={() => go(id)} className="group flex-1 text-left" aria-label={t(en, fr)}>
                                    <span className={`block h-1 rounded-full transition-colors duration-500 ${PARTS.findIndex(p => p[0] === view) >= i ? 'bg-cyan' : 'bg-fg/15 group-hover:bg-fg/30'}`} />
                                    <span className="mt-1.5 block truncate text-[0.72rem] font-medium text-soft">{i + 1}. {t(en, fr)}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                </div>

                <div className="pointer-events-none relative mx-auto max-w-[1320px] px-4 md:px-8">
                {/* ---------- hero ---------- */}
                <section data-part="hero" className="pointer-events-auto flex min-h-[100svh] items-end pb-14 pt-[44svh] md:w-[46%] md:pt-28 md:items-center md:pb-20">
                    <div className="w-full max-w-[38rem]">
                        <div data-hero className="hero-in">
                            <p className="text-sm font-medium text-cyan">{t('Tele-echography robot · Polytech Orléans', 'Robot de télé-échographie · Polytech Orléans')}</p>
                            <h1 className="mt-3 text-[clamp(2.2rem,4.4vw,3.8rem)] font-semibold leading-[1.04]">
                                {t('An ultrasound exam, done by an expert ', 'Une échographie faite par un expert ')}<span className="hero-accent">{t('who is far away.', 'qui est loin.')}</span>
                            </h1>
                            <p className="mt-5 max-w-xl text-[1.08rem] leading-relaxed text-soft">
                                {t('OTELO 1 holds the ultrasound probe on the patient. A specialist in another hospital moves it live, over the internet or by satellite.',
                                    'OTELO 1 tient la sonde d’échographie sur le patient. Un spécialiste, dans un autre hôpital, la bouge en direct par internet ou par satellite.')}
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <button className="btn btn-primary" onClick={() => go('resume')}>{t('Understand in 2 minutes', 'Comprendre en 2 minutes')}<Icon name="down" className="h-4 w-4" /></button>
                                <Link to="/mission" className="btn btn-ghost"><Icon name="play" className="h-4 w-4" />{t('Watch the simulation', 'Voir la simulation')}</Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ---------- the 5 parts as a carousel: the whole story at a glance ---------- */}
                <Overview t={t} />

                {/* ---------- the explanation, in order ---------- */}
                <div className="pointer-events-auto md:w-[46%]">
                    {/* 1. problem */}
                    <Part id="probleme" n={1} title={t('The problem', 'Le problème')}
                        intro={t('Ultrasound is the most common imaging exam, but its quality depends on the hand that holds the probe.', 'L’échographie est l’examen d’imagerie le plus courant, mais sa qualité dépend de la main qui tient la sonde.')}>
                        <div data-stagger className="grid gap-3">
                            {[
                                ['hand', 'It needs an expert', 'Il faut un expert', 'The right angle, the right pressure: years of practice.', 'Le bon angle, la bonne pression : des années de pratique.'],
                                ['island', 'Experts are far away', 'Les experts sont loin', 'Islands, villages, ships: often a nurse, but no sonographer.', 'Îles, villages, navires : souvent une infirmière, mais pas d’échographiste.'],
                                ['clock', 'Travelling costs', 'Le voyage coûte cher', 'Hours or days to reach a hospital, and a risk when it is urgent.', 'Des heures ou des jours jusqu’à l’hôpital, et un risque en cas d’urgence.']
                            ].map(([ic, en, fr, den, dfr]) => (
                                <div key={en} className="box flex items-start gap-4 p-5">
                                    <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={ic} /></span>
                                    <div><h3 className="text-lg font-semibold">{t(en, fr)}</h3><p className="mt-1 text-soft">{t(den, dfr)}</p></div>
                                </div>
                            ))}
                            <p className="box border-cyan/40 p-5 text-[1.05rem]"><strong className="text-cyan">{t('The idea: ', 'L’idée : ')}</strong>{t('move the expert’s hand, not the patient.', 'faire voyager la main de l’expert, pas le patient.')}</p>
                        </div>
                    </Part>

                    {/* 2. people */}
                    <Part id="personnes" n={2} title={t('Who does what', 'Qui fait quoi')}
                        intro={t('Three people. Only one is a specialist, and they are not in the room.', 'Trois personnes. Une seule est spécialiste, et elle n’est pas dans la salle.')}>
                        <div data-stagger className="grid gap-3">
                            {[
                                ['user', 'amber', 'The patient', 'Le patient', 'Lies on the table, in a small health post near home.', 'Allongé sur la table, dans un petit centre de santé près de chez lui.'],
                                ['medical', 'teal', 'The nurse, on site', 'L’infirmière, sur place', 'Puts gel, places OTELO 1 on the belly and holds it still.', 'Met le gel, pose OTELO 1 sur le ventre et le tient immobile.'],
                                ['hospital', 'sky', 'The expert, far away', 'L’expert, à distance', 'Moves a fake probe, watches the images live, gives the diagnosis.', 'Bouge une sonde fictive, regarde les images en direct, donne le diagnostic.']
                            ].map(([ic, c, en, fr, den, dfr]) => (
                                <div key={en} className="box flex items-start gap-4 p-5">
                                    <span className="grid h-11 w-11 flex-none place-items-center rounded-xl" style={{ color: `var(--color-${c})`, background: `color-mix(in srgb, var(--color-${c}) 14%, transparent)` }}><Icon name={ic} /></span>
                                    <div><h3 className="text-lg font-semibold">{t(en, fr)}</h3><p className="mt-1 text-soft">{t(den, dfr)}</p></div>
                                </div>
                            ))}
                        </div>
                    </Part>

                    {/* 3. how it works */}
                    <Part id="fonctionnement" n={3} title={t('How it works', 'Comment ça marche')}
                        intro={t('A loop that repeats many times per second, for the whole exam.', 'Une boucle qui se répète plusieurs fois par seconde, pendant tout l’examen.')}>
                        <Loop t={t} />
                        <p data-rise className="mt-4 text-soft">{t('At the same time, a video call lets the expert talk to the patient and guide the nurse.', 'En même temps, un appel vidéo permet à l’expert de parler au patient et de guider l’infirmière.')}</p>
                    </Part>

                    {/* 4. connection */}
                    <Part id="connexion" n={4} title={t('The connection', 'La connexion')}
                        intro={t('The two rooms are linked by a network. Gestures go one way, images come back the other way.', 'Les deux salles sont reliées par un réseau. Les gestes partent dans un sens, les images reviennent dans l’autre.')}>
                        <div data-rise className="box p-2">
                            <div className="flex gap-1 rounded-xl bg-fg/[0.04] p-1" role="group" aria-label={t('Network', 'Réseau')}>
                                {[['sat', 'satellite', 'Satellite', 'Satellite'], ['ground', 'signal', '4G / fibre', '4G / fibre']].map(([k, ic, en, fr]) => (
                                    <button key={k} onClick={() => setNet(k)} aria-pressed={net === k} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${net === k ? 'bg-cyan text-on-accent' : 'text-soft hover:text-fg'}`}>
                                        <Icon name={ic} className="h-4 w-4" />{t(en, fr)}
                                    </button>
                                ))}
                            </div>
                            <LinkDiagram net={net} t={t} />
                        </div>
                        <NetChain net={net} t={t} />
                        <div data-stagger className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div className="box p-5">
                                <p className="text-sm text-mute">{t('Delay', 'Délai')}</p>
                                <p className="mt-1 text-3xl font-semibold text-cyan">{net === 'sat' ? '≈ 1 s' : '≈ 10 ms'}</p>
                                <p className="mt-1 text-sm text-soft">{net === 'sat' ? t('Up to 36 000 km and back.', 'Jusqu’à 36 000 km et retour.') : t('Almost instant.', 'Presque instantané.')}</p>
                            </div>
                            <div className="box p-5">
                                <p className="text-sm text-mute">{t('Works', 'Marche')}</p>
                                <p className="mt-1 text-lg font-semibold">{net === 'sat' ? t('Everywhere', 'Partout') : t('Where there is coverage', 'Là où il y a du réseau')}</p>
                                <p className="mt-1 text-sm text-soft">{t('The longer the delay, the more slowly the expert moves.', 'Plus le délai est long, plus l’expert bouge lentement.')}</p>
                            </div>
                        </div>
                    </Part>

                    {/* 5. robot */}
                    <Part id="robot" n={5} title={t('The robot', 'Le robot')}
                        intro={t('6 motors move the probe. Point at one: it moves in 3D and on the kinematic chain.', '6 moteurs bougent la sonde. Pointez-en un : il bouge en 3D et sur la chaîne cinématique.')}>
                        <div data-stagger className="grid gap-3">
                            <SoloChain j={solo} t={t} />
                            {[
                                ['move', '3 translations (it slides)', '3 translations (elle glisse)', [[0, 'P1', 'left / right', 'gauche / droite'], [1, 'P2', 'forward / back', 'avant / arrière'], [5, 'P3', 'presses on the skin', 'appuie sur la peau']]],
                                ['rotate', '3 rotations (it turns)', '3 rotations (elle tourne)', [[2, 'R1', 'direction of the tilt', 'direction de l’inclinaison'], [3, 'R2', 'how much it tilts', 'combien elle penche'], [4, 'R3', 'spins the probe on itself', 'fait tourner la sonde sur elle-même']]]
                            ].map(([ic, en, fr, rows]) => (
                                <div key={en} className="box p-5">
                                    <h3 className="flex items-center gap-2 text-lg font-semibold"><Icon name={ic} className="h-5 w-5 text-cyan" />{t(en, fr)}</h3>
                                    <ul className="mt-2 grid gap-1.5">
                                        {rows.map(([j, n, a, b]) => (
                                            <li key={n}>
                                                <button onMouseEnter={() => wiggle(j)} onFocus={() => wiggle(j)} onClick={() => wiggle(j)} className="box-row flex w-full items-center gap-4 px-3 py-2 text-left">
                                                    <span className="w-8 font-semibold" style={{ color: CHAIN_COLORS[j] }}>{n}</span><span className="flex-1 text-soft">{t(a, b)}</span><Icon name="play" className="h-3.5 w-3.5 text-mute" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                            <div className="box p-5">
                                <h3 className="flex items-center gap-2 text-lg font-semibold"><Icon name="target" className="h-5 w-5 text-cyan" />{t('One fixed point', 'Un point fixe')}</h3>
                                <p className="mt-1.5 text-soft">{t('The probe pivots around the point where it touches the skin, so it never slides off.', 'La sonde pivote autour du point où elle touche la peau : elle ne glisse jamais.')}</p>
                            </div>
                        </div>
                    </Part>
                </div>
                </div>
            </div>

            {/* ---------- explore ---------- */}
            <section className="mx-auto max-w-[1320px] px-4 py-16 md:px-8">
                <h2 data-rise className="text-[clamp(1.6rem,2.8vw,2.3rem)] font-semibold">{t('Go further, in this order', 'Aller plus loin, dans cet ordre')}</h2>
                <div data-stagger className="mt-7 grid gap-4 md:grid-cols-3">
                    {[
                        ['/mission', '/img/home/split.webp', 'Simulation', 'Simulation', 'A full remote exam, in 12 steps.', 'Un examen à distance complet, en 12 étapes.'],
                        ['/build', '/img/home/bench.webp', 'The robot', 'Le robot', 'Every part, built up in 3D, and real photos.', 'Chaque pièce, assemblée en 3D, et de vraies photos.'],
                        ['/lab', '/img/home/room.webp', 'Try it', 'Essayer', 'Move the 6 motors yourself.', 'Bougez vous-même les 6 moteurs.']
                    ].map(([to, img, en, fr, den, dfr], i) => (
                        <Link key={to} to={to} className="box group overflow-hidden p-0 transition-[border-color,translate,box-shadow] duration-500 hover:-translate-y-1 hover:border-cyan">
                            <div className="aspect-[16/10] overflow-hidden"><img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                            <div className="p-5">
                                <p className="text-sm font-medium text-cyan">{t('Page', 'Page')} {i + 1}</p>
                                <h3 className="mt-1 flex items-center justify-between text-xl font-semibold">{t(en, fr)}<Icon name="arrow" className="h-5 w-5 text-cyan transition-transform group-hover:translate-x-1" /></h3>
                                <p className="mt-1.5 text-soft">{t(den, dfr)}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        </main>
    );
}

/* the exam gesture on the kinematic chain: blue dashes = the expert's hand, solid = OTELO 1, one network delay later */
function NetChain({ net, t }) {
    const wrap = useRef();
    const [vis, setVis] = useState(false);
    useEffect(() => { const io = new IntersectionObserver(e => setVis(e[0].isIntersecting)); io.observe(wrap.current); return () => io.disconnect(); }, []);
    const { gq, rq } = useGesture({ oneWay: net === 'sat' ? 0.5 : 0.02, run: vis });
    return (
        <div ref={wrap} data-rise className="box mt-3 p-4">
            <h3 className="font-semibold">{t('The same gesture, on the kinematic chain', 'Le même geste, sur la chaîne cinématique')}</h3>
            <div className="mt-2 aspect-[4/3]"><KinChain q={rq} ghost={gq} compact t={t} /></div>
            <p className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-soft">
                <span className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-[#0ea5e9]" />{t('expert’s hand', 'main de l’expert')}</span>
                <span className="flex items-center gap-2"><span className="h-1 w-6 rounded bg-fg/70" />OTELO 1 ({net === 'sat' ? t('0.5 s later', '0,5 s après') : t('20 ms later', '20 ms après')})</span>
            </p>
        </div>
    );
}

/* the chain with one joint moving alone (the one the reader points at) */
function SoloChain({ j, t }) {
    const [q, setQ] = useState(SOLO_BASE);
    useEffect(() => {
        if (j < 0) { setQ(SOLO_BASE); return; }
        let raf; const t0 = performance.now();
        const loop = () => { setQ(SOLO[j].move(SOLO_BASE.slice(), (performance.now() - t0) / 1000)); raf = requestAnimationFrame(loop); };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, [j]);
    return (
        <div className="box p-4">
            <div className="aspect-[4/3]"><KinChain q={q} hl={j} ghost={j >= 0 ? SOLO_BASE : null} wide={j >= 0} viewTo={j >= 0 ? SOLO[j].view : { az: -0.62, el: 0.42 }} t={t} /></div>
            <p className="mt-1 text-center text-sm text-soft">{j >= 0
                ? <><b style={{ color: CHAIN_COLORS[j] }}>{['P1', 'P2', 'R1', 'R2', 'R3', 'P3'][j]}</b> : {t(...SOLO[j].say)}</>
                : t('The kinematic chain of OTELO 1. Point at a motor below.', 'La chaîne cinématique d’OTELO 1. Pointez un moteur ci-dessous.')}</p>
        </div>
    );
}

/* the 4-step loop; the active step moves around on its own */
function Loop({ t }) {
    const [k, setK] = useState(0);
    useEffect(() => { const id = setInterval(() => setK(x => (x + 1) % 4), 1800); return () => clearInterval(id); }, []);
    const steps = [
        ['hand', 'The expert moves a fake probe', 'L’expert bouge une sonde fictive', 'A sensor measures every angle of the hand.', 'Un capteur mesure chaque angle de la main.'],
        ['signal', 'The gesture is sent', 'Le geste est envoyé', 'As a few numbers, through the network.', 'En quelques nombres, par le réseau.'],
        ['robot', 'OTELO 1 copies it', 'OTELO 1 le reproduit', 'Its motors move the real probe the same way.', 'Ses moteurs bougent la vraie sonde pareil.'],
        ['eye', 'The images come back', 'Les images reviennent', 'The expert watches and corrects.', 'L’expert regarde et corrige.']
    ];
    return (
        <ol data-stagger className="relative grid gap-3">
            <span className="absolute bottom-6 left-[1.9rem] top-6 w-px bg-fg/15" aria-hidden="true" />
            {steps.map(([ic, en, fr, den, dfr], i) => (
                <li key={en} className={`box relative flex items-start gap-4 p-4 transition-[border-color,box-shadow,translate] duration-500 ${k === i ? 'border-cyan shadow-[0_12px_40px_-18px_var(--color-cyan)] md:translate-x-2' : ''}`}>
                    <span className={`relative z-10 grid h-8 w-8 flex-none place-items-center rounded-full text-sm font-semibold transition-colors duration-500 ${k === i ? 'bg-cyan text-on-accent' : 'bg-fg/10 text-soft'}`}>{i + 1}</span>
                    <div className="flex-1">
                        <h3 className="flex items-center gap-2 font-semibold"><Icon name={ic} className={`h-4 w-4 transition-colors ${k === i ? 'text-cyan' : 'text-mute'}`} />{t(en, fr)}</h3>
                        <p className="mt-0.5 text-sm text-soft">{t(den, dfr)}</p>
                    </div>
                </li>
            ))}
        </ol>
    );
}

/* animated link: hospital -> island (gestures, blue) and island -> hospital (images, orange) */
function LinkDiagram({ net, t }) {
    const sat = net === 'sat';
    const path = sat ? 'M60 150 Q 60 40 200 30 Q 340 40 340 150' : 'M60 150 C 140 110 260 110 340 150';
    const back = sat ? 'M340 150 Q 340 40 200 30 Q 60 40 60 150' : 'M340 150 C 260 110 140 110 60 150';
    const dur = sat ? 2.6 : 0.9;
    return (
        <svg viewBox="0 0 400 200" className="mt-2 block w-full" role="img" aria-label={t('Island, network and hospital', 'Île, réseau et hôpital')}>
            <path d={path} fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="4 6" className="text-fg" />
            {sat && <g transform="translate(200 30)">
                <rect x="-9" y="-7" width="18" height="14" rx="2" fill="var(--color-amber)" />
                <rect x="-38" y="-3" width="24" height="6" fill="var(--color-cyan)" opacity="0.8" /><rect x="14" y="-3" width="24" height="6" fill="var(--color-cyan)" opacity="0.8" />
            </g>}
            {!sat && <g transform="translate(200 120)" className="text-fg"><path d="M0 -16 L-8 12 M0 -16 L8 12 M-5 0 L5 0" stroke="currentColor" strokeOpacity="0.5" strokeWidth="2" fill="none" /></g>}
            {[0, 1, 2].map(i => (
                <circle key={'g' + net + i} r="4.5" fill="var(--color-cyan)">
                    <animateMotion dur={`${dur}s`} begin={`${i * dur / 3}s`} repeatCount="indefinite" path={back} />
                </circle>
            ))}
            {[0, 1, 2].map(i => (
                <rect key={'i' + net + i} x="-5" y="-5" width="10" height="10" rx="2" fill="var(--color-orange)">
                    <animateMotion dur={`${dur}s`} begin={`${i * dur / 3 + dur / 6}s`} repeatCount="indefinite" path={path} />
                </rect>
            ))}
            <g transform="translate(60 160)">
                <ellipse rx="44" ry="10" fill="var(--color-teal)" opacity="0.25" />
                <rect x="-16" y="-22" width="32" height="20" rx="2" fill="var(--color-teal)" />
                <text y="26" textAnchor="middle" className="fill-current text-fg" fontSize="12" fontWeight="600">{t('Island', 'Île')}</text>
            </g>
            <g transform="translate(340 160)">
                <rect x="-20" y="-40" width="40" height="38" rx="2" fill="var(--color-sky)" />
                <path d="M-4 -26 h8 M0 -30 v8" stroke="#fff" strokeWidth="2.5" />
                <text y="26" textAnchor="middle" className="fill-current text-fg" fontSize="12" fontWeight="600">{t('Hospital', 'Hôpital')}</text>
            </g>
            <g fontSize="11" className="fill-current text-soft">
                <circle cx="120" cy="192" r="4" fill="var(--color-cyan)" /><text x="128" y="196">{t('gestures', 'gestes')}</text>
                <rect x="216" y="188" width="8" height="8" rx="2" fill="var(--color-orange)" /><text x="230" y="196">{t('images + video', 'images + vidéo')}</text>
            </g>
        </svg>
    );
}

/* Backdrop behind the 3D robot: a dot grid, a soft glow and what the ultrasound screen shows
   (a B-mode fan: speckle, skin line, an organ, a dark vessel), drawn once in a canvas. */
function drawEcho(cv) {
    const W = 900, H = 640; cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const ax = W / 2, ay = 18, R0 = 40, R1 = 610, A = 0.62;  // apex, near/far radius, half-angle
    const fan = () => { g.beginPath(); g.moveTo(ax + R0 * Math.sin(-A), ay + R0 * Math.cos(A)); g.arc(ax, ay, R1, Math.PI / 2 + A, Math.PI / 2 - A, true); g.arc(ax, ay, R0, Math.PI / 2 - A, Math.PI / 2 + A, false); g.closePath(); };
    g.save(); fan(); g.fillStyle = '#050607'; g.fill(); g.clip();
    // tissue map: brightness of the echo at each point (0..1)
    const tissue = (x, y) => {
        const dx = x - ax, dy = y - ay, r = Math.hypot(dx, dy);
        let v = 0.3;
        if (r < 70) v = 0.85;                                                     // skin and fat, bright
        else if (r < 95) v = 0.22;                                                // muscle, darker band
        const ex = (x - (ax + 90)) / 110, ey = (y - 320) / 58;                    // dark vessel / gallbladder
        const e = ex * ex + ey * ey;
        if (e < 1) v = 0.03; else if (e < 1.25) v = 0.9;
        if (y > 320 + 58 && Math.abs(x - (ax + 90)) < 85) v += 0.3;              // bright shadow behind the fluid
        const k = (x - (ax + 210)) / 52, ky = (y - 200) / 34;                     // a small round structure
        if (k * k + ky * ky < 1) v = 0.12 + 0.5 * (k * k + ky * ky);
        const curve = 470 + 40 * Math.sin((x - ax) / 140);                         // diaphragm, a bright curved line
        if (Math.abs(y - curve) < 7) v = 1;
        if (y > curve + 7) v *= 0.55;
        return v * Math.exp(-r / 900);                                            // fades with depth
    };
    const w = W / 3, h = H / 3;
    const out = document.createElement('canvas'); out.width = w; out.height = h; const o = out.getContext('2d');
    const img = o.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = tissue(x * 3, y * 3);
        const sp = -Math.log(Math.random() + 1e-6) * 0.6;                        // speckle (exponential, like real ultrasound)
        const c = Math.min(255, 255 * v * sp + 4), i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = c; d[i + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(out, 0, 0, W, H); g.restore();
    g.globalCompositeOperation = 'destination-in'; fan(); g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
    // depth marks and labels, like on the screen
    g.fillStyle = 'rgba(120,230,255,.75)'; g.font = '14px system-ui, sans-serif';
    for (let k = 1; k <= 5; k++) { const r = R0 + k * (R1 - R0) / 5.4, x = ax + r * Math.sin(A) + 12, y = ay + r * Math.cos(A); g.fillRect(x, y, 10, 2); g.fillText(k * 3 + ' cm', x + 14, y + 5); }
}

function HomeBackdrop() {
    const cv = useRef();
    useEffect(() => { if (cv.current) drawEcho(cv.current); }, []);
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute inset-0 opacity-[0.35]" style={{ backgroundImage: 'radial-gradient(color-mix(in srgb, var(--color-fg) 22%, transparent) 1px, transparent 1.3px)', backgroundSize: '26px 26px', maskImage: 'radial-gradient(ellipse 70% 65% at 60% 50%, #000 30%, transparent 80%)', WebkitMaskImage: 'radial-gradient(ellipse 70% 65% at 60% 50%, #000 30%, transparent 80%)' }} />
            <div className="absolute left-[64%] top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/10 blur-3xl" />
            <canvas ref={cv} className="echo-bg absolute left-[74%] top-[12%] h-[86%] w-auto -translate-x-1/2 max-md:left-1/2 max-md:top-[4%] max-md:h-[52%]"
                style={{ aspectRatio: '900 / 640', maskImage: 'linear-gradient(180deg, #000 55%, transparent 100%)', WebkitMaskImage: 'linear-gradient(180deg, #000 55%, transparent 100%)' }} />
        </div>
    );
}

/* "Understand in 2 minutes": one card per part, swipe or use the arrows; each card opens its part */
const OVERVIEW = [
    ['probleme', 'alert', 'The problem', 'Le problème', 'An ultrasound exam needs an expert hand, and experts are far from many patients.', 'Une échographie demande une main experte, et les experts sont loin de beaucoup de patients.'],
    ['personnes', 'users', 'Who does what', 'Qui fait quoi', 'The expert moves a dummy probe in their hospital. Next to the patient, a nurse places OTELO 1.', 'L’expert bouge une sonde factice dans son hôpital. Près du patient, une infirmière pose OTELO 1.'],
    ['fonctionnement', 'hand', 'How it works', 'Comment ça marche', 'Six motors copy the expert’s gesture on the real probe, in real time.', 'Six moteurs reproduisent le geste de l’expert sur la vraie sonde, en temps réel.'],
    ['connexion', 'satellite', 'The connection', 'La connexion', 'Each gesture travels by internet or by satellite. The delay changes how the exam feels.', 'Chaque geste voyage par internet ou par satellite. Le délai change la façon de faire l’examen.'],
    ['robot', 'robot', 'The robot', 'Le robot', 'A ring on the belly, rods and six joints that tilt, turn and press the probe.', 'Un anneau sur le ventre, des tiges et six articulations qui inclinent, tournent et appuient la sonde.']
];

function Overview({ t }) {
    const track = useRef();
    const [i, setI] = useState(0);
    const to = k => {
        const el = track.current; if (!el) return;
        const n = Math.max(0, Math.min(OVERVIEW.length - 1, k));
        el.scrollTo({ left: el.children[n].offsetLeft - el.children[0].offsetLeft, behavior: 'smooth' });
    };
    const onScroll = () => {
        const el = track.current; if (!el) return;
        const w = el.children[0].offsetWidth + 16;
        setI(Math.round(el.scrollLeft / w));
    };
    return (
        <section id="resume" className="pointer-events-auto scroll-mt-24 py-14 md:w-[46%] md:py-20" aria-roledescription="carousel" aria-label={t('The story in 5 parts', 'L’histoire en 5 parties')}>
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h2 className="text-[clamp(1.6rem,2.8vw,2.3rem)] font-semibold leading-tight">{t('Understand it in 2 minutes', 'Comprendre en 2 minutes')}</h2>
                    <p className="mt-2 text-[1.05rem] text-soft">{t('Five short parts. Swipe, or pick one to read it.', 'Cinq parties courtes. Faites défiler, ou choisissez-en une.')}</p>
                </div>
                <div className="flex flex-none gap-2">
                    <button onClick={() => to(i - 1)} disabled={i === 0} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-ink/60 backdrop-blur transition-colors hover:border-cyan disabled:opacity-35" aria-label={t('Previous part', 'Partie précédente')}><Icon name="arrowL" className="h-4 w-4" /></button>
                    <button onClick={() => to(i + 1)} disabled={i === OVERVIEW.length - 1} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-ink/60 backdrop-blur transition-colors hover:border-cyan disabled:opacity-35" aria-label={t('Next part', 'Partie suivante')}><Icon name="arrow" className="h-4 w-4" /></button>
                </div>
            </div>
            <div ref={track} onScroll={onScroll} className="no-scrollbar -mx-1 mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2">
                {OVERVIEW.map(([id, icon, en, fr, den, dfr], k) => (
                    <article key={id} aria-roledescription="slide" aria-label={`${k + 1} / ${OVERVIEW.length}`}
                        className={`box flex w-[82%] flex-none snap-start flex-col p-6 sm:w-[64%] md:w-[calc(50%-0.5rem)]`}>
                        <div className="flex items-center justify-between">
                            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-cyan/12 text-cyan"><Icon name={icon} className="h-5 w-5" /></span>
                            <span className="font-display text-4xl font-semibold text-fg/15">{k + 1}</span>
                        </div>
                        <h3 className="mt-5 text-xl font-semibold">{t(en, fr)}</h3>
                        <p className="mt-2 flex-1 leading-relaxed text-soft">{t(den, dfr)}</p>
                        <button onClick={() => go(id)} className="mt-5 inline-flex items-center gap-2 self-start text-sm font-medium text-cyan hover:underline">
                            {t('Read this part', 'Lire cette partie')}<Icon name="down" className="h-4 w-4" />
                        </button>
                    </article>
                ))}
            </div>
            <div className="mt-4 flex gap-2" role="tablist">
                {OVERVIEW.map(([id, , en, fr], k) => (
                    <button key={id} role="tab" aria-selected={k === i} aria-label={t(en, fr)} onClick={() => to(k)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${k === i ? 'w-8 bg-cyan' : 'w-3 bg-fg/20 hover:bg-fg/40'}`} />
                ))}
            </div>
        </section>
    );
}

