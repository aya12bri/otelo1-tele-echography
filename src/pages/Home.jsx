import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
const Stage = lazy(() => import('../three/Stage.jsx'));
import { createDirector, createTelemetry } from '../three/director.js';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { Card as SpotCard, Magnetic } from '../components/fx.jsx';
import { Callouts, useTelemetry } from '../components/hud.jsx';
import { lenis } from '../App.jsx';

gsap.registerPlugin(ScrollTrigger);

const SHOW = { axes: false, beam: false, cone: false, frames: false, patient: false, housing: true, rcm: false };

/* close camera shots: the robot fills the screen */
const SHOTS = {
    hero:    { pos: [8.4, 4.3, 9.6], target: [0, 1.95, 0] },
    motors:  { pos: [-8.6, 4.8, 8.2], target: [0, 2.0, 0] },
    tilt:    { pos: [7.6, 1.6, 7.2], target: [0, 1.6, 0] },
    delay:   { pos: [10.8, 2.8, 1.0], target: [0, 2.0, 0] },
    point:   { pos: [3.2, 0.9, 3.6], target: [0, 0.35, 0] },
    explore: { pos: [-7.8, 4.2, 9.0], target: [0, 1.7, 0] }
};

/* what the 3D does in each chapter; `big` is the giant word drawn behind the robot */
const CHAPTERS = {
    hero:    { off: 0.2, anim: 'exam', spin: 0.12, parallax: true },
    motors:  { off: -0.12, anim: 'exam', spin: 0.08, big: '6', bigX: '24vw', callouts: ['P1', 'P2', 'R1', 'R2', 'R3', 'P3'] },
    tilt:    { off: 0, anim: 'pivot', big: '85°' },
    delay:   { off: 0, anim: 'exam', spin: 0.1, big: '1 s' },
    point:   { off: 0, anim: 'pivot', big: '0 mm', callouts: ['RCM'], show: { rcm: true } },
    explore: { off: 0, anim: 'exam', spin: 0.15, dim: 0.55 }
};
const ORDER = ['hero', 'motors', 'tilt', 'delay', 'point'];

export default function Home() {
    const { lang, t } = useLang();
    useTitle('Tele-echography robot, in 3D', 'Robot de télé-échographie, en 3D');
    const director = useMemo(() => createDirector({ shot: SHOTS.hero, scene: 'studio', show: { ...SHOW }, parallax: true, autoSpin: 0.12, shotOffset: window.innerWidth < 900 ? [0, 0.27] : [0.2, 0] }), []);
    const telemetry = useMemo(createTelemetry, []);
    const tel = useTelemetry(telemetry);
    const [chapter, setChapter] = useState('hero');
    const [booted, setBooted] = useState(false);
    const root = useRef();
    const [mobile, setMobile] = useState(() => window.innerWidth < 900);
    useEffect(() => {
        const on = () => setMobile(window.innerWidth < 900);
        window.addEventListener('resize', on);
        return () => window.removeEventListener('resize', on);
    }, []);

    /* apply a chapter to the director */
    const apply = (name) => {
        const c = CHAPTERS[name];
        const d = director;
        setChapter(name);
        let shot = SHOTS[name];
        if (mobile) {
            const k = 1.45;
            shot = { target: shot.target, pos: shot.pos.map((v, i) => shot.target[i] + (v - shot.target[i]) * k) };
        }
        d.fly(shot);
        d.shotOffset = mobile ? [0, name === 'hero' ? 0.27 : 0.2] : [c.off, 0];
        d.autoSpin = c.spin || 0;
        d.parallax = !!c.parallax;
        d.show = { ...SHOW, ...(c.show || {}) };
        d.calloutsOn = !!c.callouts;
        if (d.anim !== c.anim) d.play(c.anim);
    };
    const applyRef = useRef(apply);
    applyRef.current = apply;

    /* scroll chapters + text reveals */
    useGSAP(() => {
        gsap.utils.toArray('[data-chapter]').forEach(el => {
            const name = el.dataset.chapter;
            ScrollTrigger.create({
                trigger: el, start: 'top 45%', end: 'bottom 45%',
                onEnter: () => applyRef.current(name),
                onEnterBack: () => applyRef.current(name)
            });
        });
        gsap.utils.toArray('[data-reveal]').forEach(el => {
            gsap.from(el.children, {
                y: 36, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08,
                scrollTrigger: { trigger: el, start: 'top 92%', once: true }
            });
        });
        gsap.to('[data-hero-text]', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '[data-chapter="hero"]', start: 'top top', end: 'bottom 30%', scrub: true } });
        gsap.to('[data-hud]', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '[data-chapter="explore"]', start: 'top 85%', end: 'top 50%', scrub: true } });
    }, { scope: root, dependencies: [] });

    useEffect(() => { ScrollTrigger.refresh(); }, [mobile, lang]);
    useEffect(() => { document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh()); }, []);
    useEffect(() => { const id = setTimeout(() => setBooted(true), 60); return () => clearTimeout(id); }, []);

    const go = (id) => {
        const el = document.getElementById(id);
        if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView({ behavior: 'smooth' });
    };

    const idx = Math.max(0, ORDER.indexOf(chapter === 'explore' ? 'point' : chapter));
    const names = [t('Overview', 'Aperçu'), t('Motors', 'Moteurs'), t('Tilt', 'Inclinaison'), t('Distance', 'Distance'), t('Fixed point', 'Point fixe')];
    const big = CHAPTERS[chapter].big;

    return (
        <div ref={root}>
            {/* 3D stage, fixed behind the story; the giant word sits behind the robot */}
            <div className="fixed inset-0 z-0">
                <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden" aria-hidden="true">
                    {big && <span key={big} className="giant-word" style={{ marginLeft: mobile ? 0 : CHAPTERS[chapter].bigX || 0 }}>{big}</span>}
                </div>
                <Suspense fallback={null}>
                    <Stage director={director} telemetry={telemetry} bare className="absolute inset-0"
                        eventSource={typeof document !== 'undefined' ? document.getElementById('root') : undefined} />
                </Suspense>
                <Callouts director={director} active={mobile ? [] : CHAPTERS[chapter].callouts || []} />
                <div className="pointer-events-none absolute inset-0 bg-ink transition-opacity duration-1000" style={{ opacity: CHAPTERS[chapter].dim || 0 }} />
                <div className={`pointer-events-none absolute inset-0 hidden transition-opacity duration-1000 md:block ${chapter === 'hero' ? 'opacity-100' : 'opacity-0'} bg-gradient-to-r from-ink/80 via-ink/30 to-transparent`} style={{ maskImage: 'linear-gradient(90deg, #000 0%, #000 30%, transparent 58%)' }} />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,color-mix(in_srgb,var(--color-ink)_70%,transparent)_100%)]" />
            </div>

            {/* bottom bar (desktop) */}
            <div data-hud className="pointer-events-none fixed inset-x-0 bottom-0 z-20 hidden lg:block">
                <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-6 border-t border-fg/15 px-8 pb-7 pt-5" aria-hidden="true">
                    <div className="flex items-center gap-6">
                        <span className="mono text-[0.85rem] tracking-[0.12em] text-cyan">{String(idx + 1).padStart(2, '0')}<span className="text-mute"> / {String(ORDER.length).padStart(2, '0')}</span></span>
                        <span className="h-[3px] w-32 overflow-hidden rounded-full bg-fg/15"><span className="block h-full rounded-full bg-cyan shadow-[0_0_10px_var(--color-cyan)] transition-all duration-700" style={{ width: `${(idx + 1) / ORDER.length * 100}%` }} /></span>
                        <span className="text-[0.95rem] text-soft">{names[idx]}</span>
                    </div>
                    <HudStatus tel={tel} t={t} />
                </div>
            </div>

            {/* ---------------- story ---------------- */}
            <div className="relative z-10">
                {/* HERO */}
                <section data-chapter="hero" className="relative flex min-h-[100svh] items-end pb-12 pt-28 md:items-center md:pb-0">
                    <div data-hero-text className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-ink via-ink/85 to-transparent md:hidden" />
                        <div className={`relative max-w-3xl transition-all duration-[1400ms] ease-out-expo ${booted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
                            <p className="mono text-[0.7rem] font-medium uppercase tracking-[0.3em] text-cyan md:text-[0.78rem] md:tracking-[0.42em]">{t('Tele-echography robot', 'Robot de télé-échographie')}</p>
                            <h1 className="mt-7 text-[clamp(2.6rem,5.4vw,5.2rem)] font-semibold leading-[1.02] tracking-[-0.03em]">
                                <span className="md:whitespace-nowrap">{t('The expert is far away.', 'L’expert est loin.')}</span><br />
                                <span className="hero-accent md:whitespace-nowrap">{t('Their hands are here.', 'Ses mains sont ici.')}</span>
                            </h1>
                            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                                <Magnetic><button className="btn btn-primary btn-hero" onClick={() => go('motors')}>{t('Discover OTELO 1', 'Découvrir OTELO 1')}<Icon name="down" className="h-4 w-4" /></button></Magnetic>
                                <Link to="/mission" className="group inline-flex items-center gap-3.5 font-medium text-fg">
                                    <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-fg/80 transition-all group-hover:scale-105 group-hover:border-cyan group-hover:text-cyan"><Icon name="play" className="ml-0.5 h-4 w-4" /></span>
                                    <span className="text-[1.05rem] transition-colors group-hover:text-cyan">{t('Watch the simulation', 'Voir la simulation')}</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                <Moment id="motors" kicker={t('6 motors', '6 moteurs')} line={t('They copy every move of the expert.', 'Ils copient chaque geste de l’expert.')} />
                <Moment id="tilt" kicker={t('Tilt', 'Inclinaison')} line={t('The probe can lean almost flat.', 'La sonde peut presque se coucher.')} right />
                <Moment id="delay" kicker={t('Satellite delay', 'Retard satellite')} line={t('The expert can be thousands of km away.', 'L’expert peut être à des milliers de km.')} />
                <Moment id="point" kicker={t('Fixed point', 'Point fixe')} line={t('The probe pivots without sliding on the skin.', 'La sonde pivote sans glisser sur la peau.')} right />

                {/* EXPLORE */}
                <section data-chapter="explore" className="relative pb-32 pt-24">
                    <div className="mx-auto max-w-[1400px] px-5 md:px-8">
                        <h2 data-reveal className="max-w-2xl text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]"><span>{t('Now take the controls.', 'À vous les commandes.')}</span></h2>
                        <div data-reveal className="mt-12 grid gap-4 md:grid-cols-3">
                            <Card cta={t('Watch', 'Regarder')} to="/mission" icon="island" title={t('Simulation', 'Simulation')} accent />
                            <Card cta={t('Open', 'Ouvrir')} to="/build" icon="wrench" title={t('The robot', 'Le robot')} />
                            <Card cta={t('Play', 'Jouer')} to="/lab" icon="cube" title={t('Try it', 'Essayer')} />
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

/* ---------- building blocks ---------- */
/* one screen: the 3D + the giant word do the talking, one short line here */
function Moment({ id, kicker, line, right }) {
    return (
        <section id={id} data-chapter={id} className="relative flex min-h-[130svh] items-end pb-[16vh] md:pb-[20vh]">
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div data-reveal className={`max-w-sm rounded-3xl glass-strong p-6 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none ${right ? 'md:ml-auto md:text-right' : ''}`}>
                    <p className="mono text-[0.72rem] uppercase tracking-[0.32em] text-cyan">{kicker}</p>
                    <p className="mt-3 font-display text-[clamp(1.5rem,2.4vw,2.1rem)] font-semibold leading-tight">{line}</p>
                </div>
            </div>
        </section>
    );
}

function HudStatus({ tel, t }) {
    const warn = tel.tilt < 10 || tel.speed > 3;
    return (
        <span className="flex items-center gap-3 text-[0.95rem] text-fg" role="status" aria-live="polite">
            <span className={`h-2.5 w-2.5 rounded-full ${warn ? 'bg-amber shadow-[0_0_12px_var(--color-amber)]' : 'bg-cyan shadow-[0_0_12px_var(--color-cyan)] animate-pulse'}`} />
            {warn ? t('Near the singularity', 'Proche de la singularité') : t('Simulation running', 'Simulation active')}
        </span>
    );
}

function Card({ to, icon, title, accent, cta }) {
    return (
        <SpotCard as={Link} to={to} color={accent ? 'var(--color-teal)' : 'var(--color-cyan)'}
            className={`group flex h-full items-center gap-5 rounded-3xl p-6 transition-transform duration-500 hover:-translate-y-1 ${accent ? '!bg-gradient-to-br from-cyan/20 to-teal/5 border border-cyan/30' : ''}`}>
            <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl border border-fg/10 bg-fg/5 text-cyan transition-transform duration-500 group-hover:scale-110"><Icon name={icon} /></span>
            <h3 className="flex-1 text-2xl font-semibold">{title}</h3>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-cyan">{cta}<Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
        </SpotCard>
    );
}
