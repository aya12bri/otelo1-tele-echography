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
import { Callouts, StatusPill, useTelemetry, jointValue, JOINT_COLORS } from '../components/hud.jsx';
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
    const director = useMemo(() => createDirector({ shot: SHOTS.hero, scene: 'studio', show: { ...SHOW }, parallax: true, autoSpin: 0.12, shotOffset: window.innerWidth < 900 ? [0, 0.2] : [0.2, 0] }), []);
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
            const k = 1.25;
            shot = { target: shot.target, pos: shot.pos.map((v, i) => shot.target[i] + (v - shot.target[i]) * k) };
        }
        d.fly(shot);
        d.shotOffset = mobile ? [0, 0.2] : [c.off, 0];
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
                trigger: el, start: 'top 55%', end: 'bottom 55%',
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

    /* boot sequence then the scan reveal */
    useEffect(() => {
        if (!ready) return;
        const id = setTimeout(() => {
            setBooted(true);
            director.scan = 6.4;
            director.scanTarget = -2.6;
        }, 900);
        return () => clearTimeout(id);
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

            {/* boot screen */}
            <div className={`fixed inset-0 z-[60] grid place-items-center bg-ink transition-opacity duration-1000 ${booted ? 'pointer-events-none opacity-0' : 'opacity-100'}`} aria-hidden={booted}>
                <div className="w-[min(420px,86vw)] mono text-xs leading-7 text-soft">
                    <p><span className="text-cyan">›</span> OTELO-1 kinematics · modified DH <span className="text-teal">OK</span></p>
                    <p><span className="text-cyan">›</span> {t('building 3D model', 'construction du modèle 3D')} <span className={ready ? 'text-teal' : 'blink'}>{ready ? 'OK' : '…'}</span></p>
                    <p><span className="text-cyan">›</span> {t('opening teleoperation link', 'ouverture du lien de téléopération')} <span className="blink">_</span></p>
                    <div className="mt-4 h-px w-full overflow-hidden bg-line"><div className={`h-full bg-cyan shadow-[0_0_12px_#4de8ff] transition-[width] duration-[1200ms] ${ready ? 'w-full' : 'w-1/3'}`} /></div>
                </div>
            </div>

            {/* fixed HUD frame (desktop) */}
            <div data-hud className="pointer-events-none fixed inset-0 z-20 hidden lg:block" aria-hidden="true">
                <div className="absolute left-8 top-24 mono text-[0.65rem] leading-5 tracking-[0.18em] text-mute">
                    <p>SYS · OTELO-1 · P P R R R P</p>
                    <p className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-teal shadow-[0_0_8px_#2ee6a6]" />{t('LINK · SIMULATED', 'LIEN · SIMULÉ')}</p>
                </div>
                <div className="absolute bottom-9 left-8 flex items-center gap-4">
                    <span className="mono text-[0.7rem] tracking-[0.2em] text-cyan">{String(chapterIdx + 1).padStart(2, '0')}<span className="text-mute"> / {String(chapterList.length).padStart(2, '0')}</span></span>
                    <span className="h-px w-24 bg-line"><span className="block h-px bg-cyan transition-all duration-700" style={{ width: `${(chapterIdx + 1) / chapterList.length * 100}%` }} /></span>
                    <span className="mono text-[0.7rem] uppercase tracking-[0.2em] text-soft">{chapterNames[chapterIdx]}</span>
                </div>
                <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-5 rounded-full glass px-5 py-2.5 mono num text-[0.68rem] text-soft">
                    {['P1', 'P2', 'R1', 'R2', 'R3', 'P3'].map((n, j) => (
                        <span key={n} className="hidden whitespace-nowrap 2xl:inline"><span style={{ color: JOINT_COLORS[j] }}>{n}</span> {jointValue(tel.q, j, lang)}</span>
                    ))}
                    <span className="hidden h-3 w-px bg-line 2xl:inline-block" />
                    <span className="whitespace-nowrap"><span className="text-mute">θ</span> <span className={tel.tilt < 10 ? 'text-amber' : 'text-fg'}>{fmt(tel.tilt, 1, lang)}°</span></span>
                    <span className="whitespace-nowrap"><span className="text-mute">det J</span> <span className={Math.abs(tel.det) < 0.05 ? 'text-danger' : 'text-fg'}>{fmt(tel.det, 3, lang)}</span></span>
                    <span className="whitespace-nowrap"><span className="text-mute">ω</span> <span className={tel.speed > 3 ? 'text-danger' : 'text-fg'}>{fmt(tel.speed, 2, lang)}</span></span>
                </div>
                <div className="absolute bottom-7 right-8"><StatusPill tel={tel} /></div>
            </div>

            {/* ---------------- story ---------------- */}
            <div className="relative z-10">
                {/* HERO */}
                <section data-chapter="hero" className="relative flex min-h-[100svh] items-end pb-10 pt-28 md:items-center md:pb-0">
                    <div data-hero-text className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-ink via-ink/85 to-transparent md:hidden" />
                        <div className={`relative max-w-2xl transition-all duration-[1400ms] ease-out-expo ${booted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
                            <p className="kicker"><Shine key={lang}>{t('Tele-echography robot · 6 DOF', 'Robot de télé-échographie · 6 DDL')}</Shine></p>
                            <h1 className="mt-6 text-[clamp(2.5rem,5.6vw,5rem)] font-semibold leading-[0.98] text-balance">
                                {t('The expert is far away.', 'L’expert est loin.')}<br />
                                <span className="text-gradient">{t('Their hands are here.', 'Ses mains sont ici.')}</span>
                            </h1>
                            <p className="mt-7 max-w-xl text-lg leading-relaxed text-soft">
                                {t('OTELO 1 holds an ultrasound probe on the patient and copies, in real time, the gestures of a sonographer hundreds of kilometres away. Scroll to take it apart.',
                                   'OTELO 1 tient une sonde d’échographie sur le patient et reproduit en temps réel les gestes d’un échographiste situé à des centaines de kilomètres. Faites défiler pour le décortiquer.')}
                            </p>
                            <div className="mt-9 flex flex-wrap gap-3">
                                <Magnetic><button className="btn btn-primary" onClick={() => go('why')}>{t('Start the story', 'Commencer l’histoire')}<Icon name="down" className="h-4 w-4" /></button></Magnetic>
                                <Magnetic strength={5}><Link to="/mission" className="btn btn-ghost"><Icon name="island" className="h-4 w-4" />{t('Watch the simulation', 'Voir la simulation')}</Link></Magnetic>
                            </div>
                        </div>
                    </div>
                    <div className={`absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 transition-opacity duration-1000 md:flex ${booted ? 'opacity-100' : 'opacity-0'}`}>
                        <span className="mono text-[0.62rem] tracking-[0.3em] text-mute">SCROLL</span>
                        <span className="relative h-10 w-px overflow-hidden bg-line"><span className="absolute inset-x-0 top-0 h-4 animate-[scrollcue_1.8s_ease-in-out_infinite] bg-cyan" /></span>
                    </div>
                </section>

                {/* WHY */}
                <Chapter id="why" name="why" side="right" index="01" kicker={t('The need', 'Le besoin')}
                    title={<>{t('Ultrasound is easy to carry.', 'L’échographe se transporte.')} <span className="text-gradient">{t('The expertise is not.', 'Pas l’expertise.')}</span></>}>
                    <p>{t('An ultrasound scan is safe, cheap and portable, but its quality depends on the hand that moves the probe. In remote regions, on ships or in disaster areas, that expert hand is missing.',
                          'L’échographie est sûre, peu coûteuse et portable, mais sa qualité dépend de la main qui guide la sonde. Dans les régions isolées, sur un navire ou en zone sinistrée, cette main experte manque.')}</p>
                    <p>{t('Tele-echography keeps the expert at the hospital and puts a robot on the patient instead.', 'La télé-échographie laisse l’expert à l’hôpital et place un robot sur le patient.')}</p>
                    <div className="mt-8 grid grid-cols-3 gap-3">
                        <Stat big="6" label={t('motors copy the gesture', 'moteurs copient le geste')} />
                        <Stat big="85°" label={t('maximum probe tilt', 'inclinaison max de la sonde')} />
                        <Stat big="~1 s" label={t('satellite round trip', 'aller-retour satellite')} />
                    </div>
                </Chapter>

                {/* HOW */}
                <Chapter name="how" side="left" index="02" kicker={t('Teleoperation', 'Téléopération')}
                    title={<>{t('One gesture,', 'Un geste,')} <span className="text-gradient">{t('sent across the network.', 'envoyé à travers le réseau.')}</span></>}>
                    <p>{t('An assistant with no ultrasound training places OTELO 1 on the patient’s belly and holds its handles. The expert moves a dummy probe; the robot reproduces the movement with the real one, and the images travel back.',
                          'Un assistant sans formation en échographie pose OTELO 1 sur le ventre du patient et le tient par ses poignées. L’expert bouge une sonde fictive ; le robot reproduit le mouvement avec la vraie, et les images reviennent.')}</p>
                    <Pipeline t={t} />
                </Chapter>

                {/* ANATOMY */}
                <section id="anatomy" className="relative">
                    <div className="mx-auto max-w-[1400px] px-5 pt-24 md:px-8">
                        <div data-reveal className="max-w-xl md:ml-auto">
                            <p className="kicker">03 · {t('Anatomy', 'Anatomie')}</p>
                            <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{t('Six motors.', 'Six moteurs.')} <span className="text-gradient">{t('One job each.', 'Un rôle chacun.')}</span></h2>
                        </div>
                    </div>
                    <Joint name="slides" tag="P1 · P2" color="var(--color-cyan)" title={t('Two slides choose where.', 'Deux glissières choisissent où.')}
                        text={t('Hidden under the housing, two perpendicular slides move the whole wrist by ±25 mm along x and y. They place the contact point on the skin.',
                                'Cachées sous le boîtier, deux glissières perpendiculaires déplacent tout le poignet de ±25 mm selon x et y. Elles placent le point de contact sur la peau.')} meta={t('prismatic · ±25 mm', 'prismatique · ±25 mm')} />
                    <Joint name="r1" tag="R1" color="var(--color-sky)" title={t('R1 picks the direction.', 'R1 choisit la direction.')}
                        text={t('The first rotation turns the whole wrist about the vertical axis: it decides towards which side the probe will lean.',
                                'La première rotation fait tourner tout le poignet autour de l’axe vertical : elle décide de quel côté la sonde va pencher.')} meta={t('revolute · vertical axis', 'rotoïde · axe vertical')} />
                    <Joint name="r2" tag="R2" color="var(--color-violet)" title={t('R2 sets the tilt.', 'R2 règle l’inclinaison.')}
                        text={t('The big pink cylinder. On its own it fixes how much the probe tilts, from 0 to 85.4°. The green cone shows everything the probe can reach.',
                                'Le gros cylindre rose. À lui seul, il fixe l’inclinaison de la sonde, de 0 à 85,4°. Le cône vert montre tout ce que la sonde peut atteindre.')} meta="cos θ = cos²α − sin²α · cos q₄" />
                    <Joint name="r3" tag="R3" color="var(--color-orange)" title={t('R3 turns the image.', 'R3 tourne l’image.')}
                        text={t('The brass holder spins the probe about its own axis. Sonographers do this constantly to see an organ lengthwise, then crosswise: watch the blue ultrasound fan rotate.',
                                'Le support en laiton fait tourner la sonde sur elle-même. Les échographistes le font sans arrêt pour voir un organe en long puis en travers : regardez l’éventail bleu tourner.')} meta={t('revolute · probe axis', 'rotoïde · axe de la sonde')} />
                    <Joint name="p3" tag="P3" color="var(--color-teal)" title={t('P3 presses.', 'P3 appuie.')}
                        text={t('The last slide pushes the probe along its axis to keep good contact with the skin, through a force sensor ring.',
                                'La dernière glissière pousse la sonde le long de son axe pour garder un bon contact avec la peau, à travers un capteur d’effort.')} meta={t('prismatic · −10 → +20 mm', 'prismatique · −10 → +20 mm')} />
                </section>

                {/* RCM */}
                <Chapter name="rcm" side="left" index="04" kicker={t('The clever trick', 'L’astuce')}
                    title={<>{t('Three axes.', 'Trois axes.')} <span className="text-gradient">{t('One point on the skin.', 'Un point sur la peau.')}</span></>}>
                    <p>{t('The axes of R1, R2 and R3 all cross at the contact point: the remote centre of motion. The probe pivots around it without sliding on the skin, exactly like a sonographer’s wrist.',
                          'Les axes de R1, R2 et R3 se croisent tous au point de contact : le centre de rotation déporté. La sonde pivote autour sans glisser sur la peau, exactement comme le poignet d’un échographiste.')}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                        {[['R1', 'var(--color-sky)'], ['R2', 'var(--color-violet)'], ['R3', 'var(--color-orange)'], ['RCM', 'var(--color-danger)']].map(([n, c]) => (
                            <span key={n} className="chip"><span className="h-2 w-2 rounded-full" style={{ background: c, boxShadow: `0 0 10px ${c}` }} />{n}</span>
                        ))}
                    </div>
                    <p className="mt-6 text-sm">{t('Watch the red point: the wrist circles, the contact never moves.', 'Regardez le point rouge : le poignet tourne, le contact ne bouge pas.')}</p>
                </Chapter>

                {/* ALPHA */}
                <Chapter name="alpha" side="right" index="05" kicker={t('Design · X-ray view', 'Conception · vue rayons X')}
                    title={<><span className="text-gradient">α = {fmt(alphaDeg, 1, lang)}°</span><br />{t('The angle cast in metal.', 'L’angle coulé dans le métal.')}</>}>
                    <p>{t('The wrist links are bent at a fixed angle α. It is not a motor: it is the shape of the parts, and it decides the reachable cone, up to 2α of tilt. The report chose 42.7° after a dexterity optimisation.',
                          'Les bras du poignet sont coudés d’un angle fixe α. Ce n’est pas un moteur : c’est la forme des pièces, et elle fixe le cône atteignable, jusqu’à 2α d’inclinaison. Le rapport a retenu 42,7° après une optimisation de la dextérité.')}</p>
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
                    <p>{t('When the probe is perpendicular to the skin, R1 and R3 line up and do the same rotation: one degree of freedom is lost. Crossing that point, a calm gesture asks the wrist motors to spin up to 65× faster.',
                          'Quand la sonde est perpendiculaire à la peau, R1 et R3 s’alignent et font la même rotation : un degré de liberté est perdu. En passant ce point, un geste calme demande aux moteurs du poignet de tourner jusqu’à 65× plus vite.')}</p>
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
                    <p className="mt-6 text-sm">{t('With about a second of network delay, the expert cannot react in time: the robot has to handle it locally.', 'Avec environ une seconde de retard réseau, l’expert ne peut pas réagir à temps : le robot doit le gérer localement.')}</p>
                </Chapter>

                {/* SPECS */}
                <section data-chapter="specs" className="relative py-32">
                    <div className="mx-auto max-w-[1400px] px-5 md:px-8">
                        <div data-reveal className="mx-auto max-w-3xl text-center">
                            <p className="kicker">07 · {t('Spec sheet', 'Fiche technique')}</p>
                            <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{t('The numbers', 'Les chiffres')} <span className="text-gradient">{t('behind the motion.', 'derrière le mouvement.')}</span></h2>
                        </div>
                        <div data-reveal className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                [t('Architecture', 'Architecture'), 'P P R R R P', t('3 slides, 3 rotations', '3 glissières, 3 rotations')],
                                [t('Degrees of freedom', 'Degrés de liberté'), '6', t('position + orientation + push', 'position + orientation + appui')],
                                [t('Positioning', 'Positionnement'), '±25 mm', t('per axis, P1 and P2', 'par axe, P1 et P2')],
                                [t('Maximum tilt', 'Inclinaison max'), '85.4°', '= 2α'],
                                [t('Wrist angle', 'Angle du poignet'), 'α = 42.7°', t('optimised for dexterity', 'optimisé pour la dextérité')],
                                [t('Probe stroke', 'Course de la sonde'), '−10 → +20 mm', 'P3'],
                                [t('Model', 'Modèle'), 'MDH', 'Khalil–Kleinfinger'],
                                ['det J', 'sin²α·sin q₄·(cos²α − sin²α·cos q₄)', t('zero at the singularities', 'nul aux singularités')]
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
                            <p className="kicker">{t('Go further', 'Aller plus loin')}</p>
                            <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{t('Now take the controls.', 'À vous les commandes.')}</h2>
                        </div>
                        <div data-reveal className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <Card cta={t('Watch', 'Regarder')} to="/mission" icon="island" title={t('Mission', 'Mission')} text={t('A doctor examines a patient on a remote island, by satellite or 4G, in a live 3D simulation.', 'Un médecin examine un patient sur une île isolée, par satellite ou 4G, dans une simulation 3D.')} accent />
                            <Card cta={t('Open', 'Ouvrir')} to="/build" icon="wrench" title={t('Build & inside', 'Conception')} text={t('The CAD model assembled part by part, exploded view and what is inside.', 'Le modèle CAO assemblé pièce par pièce, vue éclatée et intérieur.')} />
                            <Card cta={t('Open', 'Ouvrir')} to="/singularity" icon="alert" title={t('Singularity', 'Singularité')} text={t('Bring the probe to the vertical and watch the wrist speed explode.', 'Amenez la sonde à la verticale et regardez la vitesse du poignet exploser.')} />
                            <Card cta={t('Launch', 'Lancer')} to="/lab" icon="cube" title={t('3D Lab', 'Labo 3D')} text={t('Drive all six joints, play the doctor, watch the kinematics update live.', 'Pilotez les six articulations, jouez le médecin, suivez la cinématique en direct.')} />
                            <Card cta={t('Open', 'Ouvrir')} to="/learn" icon="book" title={t('Learn', 'Comprendre')} text={t('From plain words to DH parameters, Jacobian and singularities, with live charts.', 'Des mots simples aux paramètres DH, Jacobienne et singularités, avec graphiques live.')} />
                            <Card cta={t('Open', 'Ouvrir')} to="/robot" icon="camera" title={t('Real robot', 'Robot réel')} text={t('Annotated photos of the real OTELO 1 from the lab, linked to the 3D parts.', 'Photos annotées du vrai OTELO 1 au labo, reliées aux pièces 3D.')} />
                            <Card cta={t('Open', 'Ouvrir')} to="/quiz" icon="trophy" title={t('Quiz', 'Quiz')} text={t('Ten questions to check you could explain OTELO 1 to anyone.', 'Dix questions pour vérifier que vous pourriez expliquer OTELO 1 à tous.')} />
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

/* ---------- building blocks ---------- */
function Chapter({ id, name, side, index, kicker, title, children, warn }) {
    return (
        <section id={id} data-chapter={name} className="relative flex min-h-[110svh] items-end py-16 md:items-center md:py-24">
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div data-reveal className={`max-w-xl ${side === 'right' ? 'md:ml-auto' : ''} rounded-3xl md:rounded-none glass-strong md:bg-transparent md:border-0 md:backdrop-blur-none p-6 md:p-0`}>
                    <p className={`kicker ${warn ? 'text-amber' : ''}`}>{index} · {kicker}</p>
                    <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02]">{title}</h2>
                    <div className="prose-otelo mt-6 text-[1.05rem]">{children}</div>
                </div>
            </div>
        </section>
    );
}

function Joint({ name, tag, color, title, text, meta }) {
    return (
        <section data-chapter={name} className="relative flex min-h-[100svh] items-end py-12 md:min-h-[90svh] md:items-center md:py-16">
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div data-reveal className="max-w-md rounded-3xl glass-strong p-6 md:ml-auto md:p-8 hud">
                    <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 mono text-xs font-semibold tracking-widest" style={{ color, background: `color-mix(in srgb, ${color} 10%, transparent)`, boxShadow: `0 0 0 1px color-mix(in srgb, ${color} 25%, transparent) inset` }}>
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />{tag}
                    </span>
                    <h3 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">{title}</h3>
                    <p className="mt-4 leading-relaxed text-soft">{text}</p>
                    <p className="mt-5 border-t border-line pt-4 mono text-xs text-mute">{meta}</p>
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
        ['user', t('Expert station', 'Poste expert'), t('dummy probe + position sensor', 'sonde fictive + capteur de position')],
        ['satellite', t('Network', 'Réseau'), t('satellite / 4G · video + commands', 'satellite / 4G · vidéo + consignes')],
        ['robot', 'OTELO 1', t('6 motors reproduce the gesture', '6 moteurs reproduisent le geste')]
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
            <p className="mt-4 border-t border-line pt-3 mono text-[0.68rem] text-mute">{t('images and contact force flow back to the expert', 'images et effort de contact reviennent vers l’expert')} ↺</p>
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
