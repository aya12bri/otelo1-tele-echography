import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
const Stage = lazy(() => import('../three/Stage.jsx'));
import { createDirector, createTelemetry, SHOTS } from '../three/director.js';
import { PRESETS } from '../three/otelo.js';
import { useLang, useTitle, fmt } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { Card as SpotCard, Magnetic, Shine } from '../components/fx.jsx';
import { Callouts, StatusPill, useTelemetry } from '../components/hud.jsx';
import { lenis } from '../App.jsx';

gsap.registerPlugin(ScrollTrigger);

const SHOW = { axes: false, beam: true, cone: false, frames: false, patient: true, housing: true, rcm: false };

/* what the 3D does in each chapter */
const CHAPTERS = {
    hero:   { shot: 'hero', off: 0.2, anim: 'exam', spin: 0.12, parallax: true },
    why:    { shot: 'orbit', off: -0.2, anim: 'exam', spin: 0.1 },
    how:    { shot: 'wide', off: 0.22, anim: 'exam' },
    slides: { shot: 'slides', off: -0.22, anim: 'slides', hl: 0, callouts: ['P1', 'P2'], show: { housing: false } },
    r1:     { shot: 'r1', off: -0.22, anim: 'wiggle', joint: 2, hl: 2, callouts: ['R1'] },
    r2:     { shot: 'wrist', off: -0.22, anim: 'wiggle', joint: 3, hl: 3, callouts: ['R2'], show: { cone: true } },
    r3:     { shot: 'probe', off: -0.22, anim: 'wiggle', joint: 4, hl: 4, callouts: ['R3'], show: { beam: true } },
    p3:     { shot: 'probe', off: -0.22, anim: 'wiggle', joint: 5, hl: 5, callouts: ['P3'] },
    rcm:    { shot: 'rcm', off: 0.2, anim: 'pivot', callouts: ['RCM'], show: { axes: true, rcm: true } },
    alpha:  { shot: 'low', off: -0.2, anim: 'pivot', xray: true, show: { cone: true, axes: true } },
    sing:   { shot: 'wrist', off: 0.22, anim: 'cross', show: { axes: true, rcm: true }, callouts: ['RCM'] },
    specs:  { shot: 'orbit', off: 0, anim: 'exam', spin: 0.15, dim: 0.6 },
    explore:{ shot: 'hero', off: 0, anim: 'exam', spin: 0.2, dim: 0.72 }
};

export default function Home() {
    const { lang, t } = useLang();
    useTitle('Tele-echography robot, in 3D', 'Robot de télé-échographie, en 3D');
    const director = useMemo(() => createDirector({ shot: SHOTS.hero, scene: 'studio', show: { ...SHOW }, parallax: true, autoSpin: 0.12, shotOffset: window.innerWidth < 900 ? [0, 0.27] : [0.2, 0] }), []);
    const telemetry = useMemo(createTelemetry, []);
    const tel = useTelemetry(telemetry);
    const [chapter, setChapter] = useState('hero');
    const [booted, setBooted] = useState(false);
    const [ready, setReady] = useState(false);
    const [alphaDeg, setAlphaDeg] = useState(42.7);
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
        let shot = SHOTS[c.shot];
        if (mobile) {
            const k = 1.45;
            shot = { target: shot.target, pos: shot.pos.map((v, i) => shot.target[i] + (v - shot.target[i]) * k) };
        }
        d.fly(shot);
        d.shotOffset = mobile ? [0, 0.27] : [c.off, 0];
        d.autoSpin = c.spin || 0;
        d.parallax = !!c.parallax;
        d.highlight = c.hl ?? -1;
        d.show = { ...SHOW, ...(c.show || {}) };
        d.xray = !!c.xray;
        d.calloutsOn = !!c.callouts;
        if (name !== 'hero' && d.scanTarget !== null) { d.scanTarget = null; d.scan = -1e6; }
        if (name !== 'alpha' && Math.abs(d.alpha - 42.7 * Math.PI / 180) > 1e-6) { d.alpha = 42.7 * Math.PI / 180; setAlphaDeg(42.7); }
        if (c.anim === 'wiggle') d.play('wiggle', { joint: c.joint, from: PRESETS.report.slice(), loop: true });
        else if (c.anim === 'slides') d.play('slides', { from: PRESETS.report.slice() });
        else if (c.anim === 'cross') d.play('cross', { dur: 6 });
        else if (d.anim !== c.anim) d.play(c.anim);
    };
    const applyRef = useRef(apply);
    applyRef.current = apply;

    /* scroll chapters + text reveals */
    useGSAP(() => {
        gsap.utils.toArray('[data-chapter]').forEach(el => {
            const name = el.dataset.chapter;
            ScrollTrigger.create({
                trigger: el, start: 'top 35%', end: 'bottom 35%',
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
        // hero text drifts up as you leave
        gsap.to('[data-hero-text]', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '[data-chapter="hero"]', start: 'top top', end: 'bottom 30%', scrub: true } });
        // HUD fades when the footer arrives
        gsap.to('[data-hud]', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '[data-chapter="specs"]', start: 'top 75%', end: 'top 35%', scrub: true } });
    }, { scope: root, dependencies: [] });

    useEffect(() => { ScrollTrigger.refresh(); }, [mobile, lang]);
    useEffect(() => { document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh()); }, []);

    /* text shows at once; the scan plays when the 3D is ready */
    useEffect(() => { const id = setTimeout(() => setBooted(true), 60); return () => clearTimeout(id); }, []);
    useEffect(() => {
        if (!ready) return;
        director.scan = 6.4;
        director.scanTarget = -2.6;
    }, [ready, director]);

    const go = (id) => {
        const el = document.getElementById(id);
        if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView({ behavior: 'smooth' });
    };
    const setAlpha = (v) => { setAlphaDeg(v); director.alpha = v * Math.PI / 180; };

    const chapterList = ['hero', 'why', 'how', 'slides', 'rcm', 'alpha', 'sing', 'specs'];
    const chapterIdx = Math.max(0, chapterList.indexOf(['r1', 'r2', 'r3', 'p3'].includes(chapter) ? 'slides' : chapter === 'explore' ? 'specs' : chapter));
    const chapterNames = [t('Overview', 'Aperçu'), t('The need', 'Le besoin'), t('Teleoperation', 'Téléopération'), t('Anatomy', 'Anatomie'),
        t('Remote centre', 'Centre déporté'), t('Design', 'Conception'), t('Singularity', 'Singularité'), t('Spec sheet', 'Fiche technique')];
    const nearSing = tel.tilt < 10;

    return (
        <div ref={root}>
            {/* 3D stage, fixed behind the story */}
            <div className="fixed inset-0 z-0">
                <Suspense fallback={null}>
                    <Stage director={director} telemetry={telemetry} className="h-full w-full" onReady={() => setReady(true)}
                        eventSource={typeof document !== 'undefined' ? document.getElementById('root') : undefined} />
                </Suspense>
                <Callouts director={director} active={CHAPTERS[chapter].callouts || []} subtitles={{
                    P1: t('slide x', 'glissière x'), P2: t('slide y', 'glissière y'), R1: t('direction', 'direction'),
                    R2: t('tilt', 'inclinaison'), R3: t('image plane', 'plan de coupe'), P3: t('push', 'appui'), RCM: t('fixed point', 'point fixe')
                }} />
                <div className="pointer-events-none absolute inset-0 bg-ink transition-opacity duration-1000" style={{ opacity: CHAPTERS[chapter].dim || 0 }} />
                {/* contrast scrim on the text side */}
                <div className={`pointer-events-none absolute inset-0 hidden transition-opacity duration-1000 md:block ${(CHAPTERS[chapter].off || 0) > 0 ? 'opacity-100' : 'opacity-0'} bg-gradient-to-r from-ink/85 via-ink/40 to-transparent`} style={{ maskImage: 'linear-gradient(90deg, #000 0%, #000 35%, transparent 62%)' }} />
                <div className={`pointer-events-none absolute inset-0 hidden transition-opacity duration-1000 md:block ${(CHAPTERS[chapter].off || 0) < 0 ? 'opacity-100' : 'opacity-0'} bg-gradient-to-l from-ink/85 via-ink/40 to-transparent`} style={{ maskImage: 'linear-gradient(270deg, #000 0%, #000 35%, transparent 62%)' }} />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,color-mix(in_srgb,var(--color-ink)_65%,transparent)_100%)]" />
                <div className={`pointer-events-none absolute inset-0 transition-colors duration-700 ${nearSing && chapter === 'sing' ? 'bg-danger/[0.06]' : ''}`} />
            </div>

            {/* fixed HUD frame (desktop) */}
            <div data-hud className="pointer-events-none fixed inset-x-0 bottom-0 z-20 hidden lg:block">
                <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-6 border-t border-fg/15 px-8 pb-7 pt-5" aria-hidden="true">
                    <div className="flex items-center gap-6">
                        <span className="mono text-[0.85rem] tracking-[0.12em] text-cyan">{String(chapterIdx + 1).padStart(2, '0')}<span className="text-mute"> / {String(chapterList.length).padStart(2, '0')}</span></span>
                        <span className="h-[3px] w-32 overflow-hidden rounded-full bg-fg/15"><span className="block h-full rounded-full bg-cyan shadow-[0_0_10px_var(--color-cyan)] transition-all duration-700" style={{ width: `${(chapterIdx + 1) / chapterList.length * 100}%` }} /></span>
                        <span className="text-[0.95rem] text-soft">{chapterNames[chapterIdx]}</span>
                    </div>
                    <HudStatus tel={tel} t={t} />
                </div>
            </div>

            {/* ---------------- story ---------------- */}
            <div className="relative z-10">
                {/* HERO */}
                <section data-chapter="hero" className="relative flex min-h-[100svh] items-end pb-10 pt-28 md:items-center md:pb-0">
                    <div data-hero-text className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-ink via-ink/90 to-transparent md:hidden" />
                        <div className={`relative max-w-3xl transition-all duration-[1400ms] ease-out-expo ${booted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
                            <p className="mono text-[0.7rem] font-medium uppercase tracking-[0.3em] text-cyan md:text-[0.78rem] md:tracking-[0.42em]">{t('Tele-echography robot', 'Robot de télé-échographie')}</p>
                            <h1 className="mt-7 text-[clamp(2.6rem,5.4vw,5.2rem)] font-semibold leading-[1.02] tracking-[-0.03em]">
                                <span className="md:whitespace-nowrap">{t('The expert is far away.', 'L’expert est loin.')}</span><br />
                                <span className="hero-accent hand-ink md:whitespace-nowrap">{t('Their hands are here.', 'Ses mains sont ici.')}
                                    <svg className="squiggle" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d="M3 13 C 40 5, 70 17, 110 10 S 180 4, 220 11 S 275 15, 297 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
                                </span>
                            </h1>
                            <p className="mt-7 max-w-[34rem] text-[clamp(1.05rem,1.4vw,1.3rem)] leading-relaxed text-soft">{t('From afar, the sonographer guides the probe. OTELO 1 copies every gesture in real time, on the patient.', 'À distance, l’échographiste guide la sonde. OTELO 1 reproduit ses gestes en temps réel au contact du patient.')}</p>
                            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                                <Magnetic><button className="btn btn-primary btn-hero" onClick={() => go('why')}>{t('Discover OTELO 1', 'Découvrir OTELO 1')}<Icon name="down" className="h-4 w-4" /></button></Magnetic>
                                <Link to="/mission" className="group inline-flex items-center gap-3.5 font-medium text-fg">
                                    <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-fg/80 transition-all group-hover:scale-105 group-hover:border-cyan group-hover:text-cyan"><Icon name="play" className="ml-0.5 h-4 w-4" /></span>
                                    <span className="text-[1.05rem] transition-colors group-hover:text-cyan">{t('Watch the simulation', 'Voir la simulation')}</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* WHY */}
                <Chapter id="why" name="why" side="right" index="01" kicker={t('The need', 'Le besoin')}
                    title={<>{t('Ultrasound is easy to carry.', 'L’échographe se transporte.')} <span className="text-gradient">{t('The expertise is not.', 'Pas l’expertise.')}</span></>}>
                    <p>{t('No expert on site? The robot brings their hand.', 'Pas d’expert sur place ? Le robot apporte sa main.')}</p>
                    <div className="mt-8 grid grid-cols-3 gap-3">
                        <Stat big="6" label={t('motors copy the gesture', 'moteurs copient le geste')} />
                        <Stat big="85°" label={t('maximum probe tilt', 'inclinaison max de la sonde')} />
                        <Stat big="~1 s" label={t('satellite round trip', 'aller-retour satellite')} />
                    </div>
                </Chapter>

                {/* HOW */}
                <Chapter name="how" side="left" index="02" kicker={t('Teleoperation', 'Téléopération')}
                    title={<>{t('One gesture,', 'Un geste,')} <span className="text-gradient">{t('sent across the network.', 'envoyé à travers le réseau.')}</span></>}>
                    <p>{t('The expert moves a fake probe. The robot copies it.', 'L’expert bouge une fausse sonde. Le robot copie.')}</p>
                    <Pipeline t={t} />
                </Chapter>

                {/* ANATOMY */}
                <section id="anatomy" className="relative">
                    <div className="mx-auto max-w-[1400px] px-5 pt-24 md:px-8">
                        <div data-reveal className="max-w-xl md:ml-auto">
                            <p className="kicker">{t('Anatomy', 'Anatomie')}</p>
                            <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{t('Six motors.', 'Six moteurs.')} <span className="text-gradient">{t('One job each.', 'Un rôle chacun.')}</span></h2>
                        </div>
                    </div>
                    <Joint name="slides" tag="P1 · P2" color="var(--color-cyan)" title={t('Two slides choose where.', 'Deux glissières choisissent où.')}
                        text={t('Place the probe on the skin.', 'Placent la sonde sur la peau.')} />
                    <Joint name="r1" tag="R1" color="var(--color-sky)" title={t('R1 picks the direction.', 'R1 choisit la direction.')}
                        text={t('Chooses the side the probe leans to.', 'Choisit de quel côté penche la sonde.')} />
                    <Joint name="r2" tag="R2" color="var(--color-violet)" title={t('R2 sets the tilt.', 'R2 règle l’inclinaison.')}
                        text={t('Tilts the probe, 0 to 85°.', 'Incline la sonde, de 0 à 85°.')} />
                    <Joint name="r3" tag="R3" color="var(--color-orange)" title={t('R3 turns the image.', 'R3 tourne l’image.')}
                        text={t('Spins the probe to turn the image.', 'Fait tourner la sonde et l’image.')} />
                    <Joint name="p3" tag="P3" color="var(--color-teal)" title={t('P3 presses.', 'P3 appuie.')}
                        text={t('Pushes the probe onto the skin.', 'Appuie la sonde sur la peau.')} />
                </section>

                {/* RCM */}
                <Chapter name="rcm" side="left" index="04" kicker={t('The clever trick', 'L’astuce')}
                    title={<>{t('Three axes.', 'Trois axes.')} <span className="text-gradient">{t('One point on the skin.', 'Un point sur la peau.')}</span></>}>
                    <p>{t('The probe pivots on the skin without sliding.', 'La sonde pivote sur la peau sans glisser.')}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                        {[['R1', 'var(--color-sky)'], ['R2', 'var(--color-violet)'], ['R3', 'var(--color-orange)'], ['RCM', 'var(--color-danger)']].map(([n, c]) => (
                            <span key={n} className="chip"><span className="h-2 w-2 rounded-full" style={{ background: c, boxShadow: `0 0 10px ${c}` }} />{n}</span>
                        ))}
                    </div>
                </Chapter>

                {/* ALPHA */}
                <Chapter name="alpha" side="right" index="05" kicker={t('Design · X-ray view', 'Conception · vue rayons X')}
                    title={<><span className="text-gradient">α = {fmt(alphaDeg, 1, lang)}°</span><br />{t('The angle cast in metal.', 'L’angle coulé dans le métal.')}</>}>
                    <p>{t('A fixed bend in the parts. It sets the max tilt.', 'Un coude fixe dans les pièces. Il fixe l’inclinaison max.')}</p>
                    <div className="mt-6 glass hud rounded-2xl p-5">
                        <div className="flex items-baseline justify-between mono text-xs">
                            <span className="text-mute">{t('TRY IT · α', 'ESSAYEZ · α')}</span>
                            <span className="text-cyan num">{fmt(alphaDeg, 1, lang)}° → {t('max tilt', 'incl. max')} {fmt(2 * alphaDeg, 1, lang)}°</span>
                        </div>
                        <input type="range" className="range mt-4" min="20" max="44" step="0.1" value={alphaDeg}
                            style={{ '--p': `${(alphaDeg - 20) / 24 * 100}%` }} onChange={e => setAlpha(+e.target.value)} aria-label="α" />
                        <div className="mt-2 flex justify-between mono text-[0.65rem] text-mute"><span>22.5° TERESA</span><span>42.7° OTELO 1</span></div>
                    </div>
                </Chapter>

                {/* SINGULARITY */}
                <Chapter name="sing" side="left" index="06" kicker={t('The weak spot', 'Le point faible')} warn
                    title={<>{t('Straight down is', 'Bien droit, c’est')} <span className="text-gradient-warn">{t('the hardest pose.', 'la pose la plus dure.')}</span></>}>
                    <p>{t('Probe vertical: the wrist motors spin up to 65× faster.', 'Sonde verticale : les moteurs du poignet tournent jusqu’à 65× plus vite.')}</p>
                    <div className={`mt-6 rounded-2xl border p-5 transition-colors duration-500 ${nearSing ? 'border-danger/50 bg-danger/10' : 'border-line glass'}`}>
                        <div className="grid grid-cols-2 gap-4">
                            <Gauge label={t('tilt θ', 'inclinaison θ')} value={`${fmt(tel.tilt, 1, lang)}°`} warn={nearSing} />
                            <Gauge label={t('wrist speed', 'vitesse poignet')} value={`${fmt(tel.speed, 1, lang)}`} unit="rad/s" warn={tel.speed > 3} />
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <StatusPill tel={tel} />
                            <button className="btn btn-ghost btn-sm" onClick={() => director.play('cross', { dur: 6 })}><Icon name="reset" className="h-4 w-4" />{t('Replay', 'Rejouer')}</button>
                        </div>
                    </div>
                </Chapter>

                {/* SPECS */}
                <section data-chapter="specs" className="relative py-32">
                    <div className="mx-auto max-w-[1400px] px-5 md:px-8">
                        <div data-reveal className="mx-auto max-w-3xl text-center">
                            <p className="kicker">{t('Numbers', 'Chiffres')}</p>
                            <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{t('In four numbers.', 'En quatre chiffres.')}</h2>
                        </div>
                        <div data-reveal className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                [t('Motors', 'Moteurs'), '6', 'P P R R R P'],
                                [t('Reach', 'Course'), '±25 mm', 'x · y'],
                                [t('Max tilt', 'Inclinaison max'), '85.4°', 'α = 42.7°'],
                                [t('Push', 'Appui'), '30 mm', '−10 → +20 mm']
                            ].map(([k, v, s]) => (
                                <div key={k} className="bg-ink/80 p-7 backdrop-blur-xl transition-colors hover:bg-ink/60">
                                    <p className="mono text-[0.66rem] uppercase tracking-[0.18em] text-mute">{k}</p>
                                    <p className={`mt-3 font-display font-semibold text-fg ${v.length > 14 ? 'text-base leading-snug' : 'text-3xl'}`}>{lang === 'fr' ? v.replace(/(\d)\.(\d)/g, '$1,$2') : v}</p>
                                    <p className="mt-2 text-sm text-mute">{s}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* EXPLORE */}
                <section data-chapter="explore" className="relative pb-32 pt-10">
                    <div className="mx-auto max-w-[1400px] px-5 md:px-8">
                        <div data-reveal className="max-w-2xl">
                            <p className="kicker">{t('Explore', 'Explorer')}</p>
                            <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{t('Now take the controls.', 'À vous les commandes.')}</h2>
                        </div>
                        <div data-reveal className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <Card cta={t('Watch', 'Regarder')} to="/mission" icon="island" title={t('Simulation', 'Simulation')} text={t('A remote exam, in 3D.', 'Un examen à distance, en 3D.')} accent />
                            <Card cta={t('Open', 'Ouvrir')} to="/build" icon="wrench" title={t('The robot', 'Le robot')} text={t('Parts, inside, real photos.', 'Pièces, intérieur, vraies photos.')} />
                            <Card cta={t('Play', 'Jouer')} to="/lab" icon="cube" title={t('Try it', 'Essayer')} text={t('Drive the six motors.', 'Pilotez les six moteurs.')} />
                            <Card cta={t('Open', 'Ouvrir')} to="/learn" icon="book" title={t('Learn', 'Comprendre')} text={t('The full explanation + quiz.', 'L’explication complète + quiz.')} />
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

/* ---------- building blocks ---------- */
function HudStatus({ tel, t }) {
    const warn = tel.tilt < 10 || tel.speed > 3;
    return (
        <span className="flex items-center gap-3 text-[0.95rem] text-fg" role="status" aria-live="polite">
            <span className={`h-2.5 w-2.5 rounded-full ${warn ? 'bg-amber shadow-[0_0_12px_var(--color-amber)]' : 'bg-cyan shadow-[0_0_12px_var(--color-cyan)] animate-pulse'}`} />
            {warn ? t('Near the singularity', 'Proche de la singularité') : t('Simulation running', 'Simulation active')}
        </span>
    );
}

function Chapter({ id, name, side, index, kicker, title, children, warn }) {
    return (
        <section id={id} data-chapter={name} className="relative flex min-h-[110svh] items-end py-16 md:items-center md:py-24">
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div data-reveal className={`max-w-xl ${side === 'right' ? 'md:ml-auto' : ''} rounded-3xl md:rounded-none glass-strong md:bg-transparent md:border-0 md:backdrop-blur-none p-6 md:p-0`}>
                    <p className={`kicker ${warn ? 'text-amber' : ''}`}>{kicker}</p>
                    <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{title}</h2>
                    <div className="prose-otelo mt-6 text-[1.05rem]">{children}</div>
                </div>
            </div>
        </section>
    );
}

function Joint({ name, tag, color, title, text }) {
    return (
        <section data-chapter={name} className="relative flex min-h-[100svh] items-end py-12 md:min-h-[90svh] md:items-center md:py-16">
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div data-reveal className="max-w-md rounded-3xl glass-strong p-6 md:ml-auto md:p-8 hud">
                    <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 mono text-xs font-semibold tracking-widest" style={{ color, background: `color-mix(in srgb, ${color} 10%, transparent)`, boxShadow: `0 0 0 1px color-mix(in srgb, ${color} 25%, transparent) inset` }}>
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />{tag}
                    </span>
                    <h3 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">{title}</h3>
                    <p className="mt-4 leading-relaxed text-soft">{text}</p>
                </div>
            </div>
        </section>
    );
}

function Stat({ big, label }) {
    return (
        <div className="glass rounded-2xl p-4">
            <p className="font-display text-3xl font-semibold text-fg">{big}</p>
            <p className="mt-1 text-xs leading-snug text-mute">{label}</p>
        </div>
    );
}

function Gauge({ label, value, unit, warn }) {
    return (
        <div>
            <p className="mono text-[0.65rem] uppercase tracking-[0.18em] text-mute">{label}</p>
            <p className={`mt-1 font-display text-4xl font-semibold num transition-colors ${warn ? 'text-danger' : 'text-fg'}`}>{value}<span className="ml-1 text-sm text-mute">{unit}</span></p>
        </div>
    );
}

function Pipeline({ t }) {
    const nodes = [
        ['user', t('Expert station', 'Poste expert'), t('fake probe', 'fausse sonde')],
        ['satellite', t('Network', 'Réseau'), t('satellite / 4G', 'satellite / 4G')],
        ['robot', 'OTELO 1', t('6 motors copy', '6 moteurs copient')]
    ];
    return (
        <div className="mt-8 glass hud rounded-2xl p-5">
            <div className="relative grid gap-4">
                {nodes.map(([icon, title, sub], i) => (
                    <div key={title} className="relative flex items-center gap-4">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-cyan/30 bg-cyan/10 text-cyan shadow-[0_0_24px_-6px_#4de8ff]"><Icon name={icon} /></span>
                        <div>
                            <p className="font-medium text-fg">{title}</p>
                            <p className="text-sm text-mute">{sub}</p>
                        </div>
                        {i < nodes.length - 1 && <span className="absolute left-[21px] top-12 h-4 w-px overflow-hidden bg-cyan/20"><span className="absolute inset-x-0 h-2 animate-[flow_1.4s_linear_infinite] bg-cyan" /></span>}
                    </div>
                ))}
            </div>
        </div>
    );
}

function Card({ to, icon, title, text, accent, cta }) {
    return (
        <SpotCard as={Link} to={to} color={accent ? 'var(--color-teal)' : 'var(--color-cyan)'}
            className={`group block h-full rounded-3xl p-7 transition-transform duration-500 hover:-translate-y-1 ${accent ? '!bg-gradient-to-br from-cyan/20 to-teal/5 border border-cyan/30' : ''}`}>
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-fg/10 bg-fg/5 text-cyan transition-transform duration-500 group-hover:scale-110"><Icon name={icon} /></span>
            <h3 className="mt-6 text-2xl font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-mute">{text}</p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-cyan">{cta}<Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
        </SpotCard>
    );
}
