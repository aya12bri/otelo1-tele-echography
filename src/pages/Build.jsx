import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import BuildStage from '../three/BuildStage.jsx';
import { BUILD_STEPS } from '../data/build.js';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { Heading, Reveal, Card } from '../components/fx.jsx';
import Anatomy from '../components/Anatomy.jsx';
import InsideTour from '../components/InsideTour.jsx';
import { lenis } from '../App.jsx';

const LAST = BUILD_STEPS.length - 1;


export default function Build() {
    const { lang, t } = useLang();
    useTitle('The robot in 3D', 'Le robot en 3D');
    const L = lang === 'fr' ? 'fr' : 'en';
    const ctl = useMemo(() => ({ step: 0, explode: 0, cutaway: false, all: false, auto: true, label: null, portrait: false }), []);
    const [step, setStep] = useState(0);
    const [explode, setExplode] = useState(0);
    const [cutaway, setCutaway] = useState(false);
    const [playing, setPlaying] = useState(true);
    const S = BUILD_STEPS[step];

    useEffect(() => { ctl.step = step; ctl.all = false; ctl.auto = true; }, [step, ctl]);
    useEffect(() => { ctl.explode = explode / 100; ctl.auto = true; }, [explode, ctl]);
    useEffect(() => { ctl.cutaway = cutaway; }, [cutaway, ctl]);
    useEffect(() => {
        const f = () => { ctl.portrait = innerWidth < innerHeight; };
        f(); addEventListener('resize', f);
        return () => removeEventListener('resize', f);
    }, [ctl]);
    // the assembly plays once by itself; at the end the cover turns to glass so the inside stays visible
    useEffect(() => {
        if (!playing) return;
        if (step === LAST) { const id = setTimeout(() => { setPlaying(false); setCutaway(true); }, 2600); return () => clearTimeout(id); }
        const id = setTimeout(() => setStep(s => s + 1), 3400);
        return () => clearTimeout(id);
    }, [playing, step]);
    const show = id => {
        const i = BUILD_STEPS.findIndex(b => b.id === id);
        go(i); setCutaway(!!BUILD_STEPS[i].inside); setExplode(BUILD_STEPS[i].inside ? 0 : 35);
        if (lenis) lenis.scrollTo(0, { duration: 1.1 }); else scrollTo({ top: 0, behavior: 'smooth' });
    };
    const go = i => { setPlaying(false); setStep(Math.max(0, Math.min(LAST, i))); };
    useEffect(() => {
        const k = e => {
            if (e.target.closest && e.target.closest('input,textarea')) return;
            if (e.key === 'ArrowRight') go(ctl.step + 1);
            if (e.key === 'ArrowLeft') go(ctl.step - 1);
        };
        addEventListener('keydown', k);
        return () => removeEventListener('keydown', k);
    }, [ctl]);

    return (
        <main id="main">
            <section className="relative h-[100svh] min-h-[640px] overflow-hidden" aria-label={t('Interactive CAD model', 'Modèle CAO interactif')}>
                <BuildStage ctl={ctl} className="absolute inset-0" />
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                    <div className="callout" style={{ '--c': S.color, opacity: 0 }} ref={el => { ctl.label = el; }}>
                        <span className="dot" /><span className="leader" />
                        <span className="tag glass rounded-lg px-3 py-1.5 text-xs font-medium text-fg">{S[L][0]}</span>
                    </div>
                </div>

                {/* layers list */}
                <nav className="absolute left-8 top-24 z-10 w-[270px] max-lg:hidden" aria-label={t('Assembly layers', 'Couches d’assemblage')}>
                    <p className="mono mb-3 text-[0.68rem] tracking-[0.2em] text-mute">{t('ASSEMBLY', 'ASSEMBLAGE')}</p>
                    <ol className="space-y-1">
                        {BUILD_STEPS.map((b, i) => (
                            <li key={b.id}>
                                <button onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}
                                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${i === step ? 'glass-strong text-fg' : i < step ? 'text-soft hover:text-fg' : 'text-mute hover:text-soft'}`}>
                                    <span className="mono w-5 text-[0.7rem]" style={{ color: i <= step ? b.color : undefined }}>{String(i + 1).padStart(2, '0')}</span>
                                    <span className="h-2 w-2 flex-none rounded-full" style={{ background: i <= step ? b.color : 'transparent', border: `1px solid ${b.color}` }} />
                                    <span className="truncate">{b[L][0]}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>

                {/* current layer + controls, in one panel */}
                <div className="absolute bottom-4 left-4 z-10 w-[min(440px,calc(100%-2rem))] md:bottom-8 md:left-auto md:right-8">
                    <div className="glass-strong hud overflow-hidden rounded-2xl">
                        <div key={step + L} className="p-5 md:p-6" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                            <p className="mono text-[0.7rem] tracking-[0.2em]" style={{ color: S.color }}>{t('LAYER', 'COUCHE')} {String(step + 1).padStart(2, '0')} / {String(LAST + 1).padStart(2, '0')}{S.inside ? t(' · INSIDE', ' · INTÉRIEUR') : ''}</p>
                            <h1 className="mt-2 font-display text-[clamp(1.25rem,2.2vw,1.65rem)] font-semibold leading-tight">{S[L][0]}</h1>
                            <p className="mt-2.5 text-[0.9rem] leading-relaxed text-soft max-sm:text-[0.82rem]">{S[L][1]}</p>
                            <ul className="mt-3 flex flex-wrap gap-1.5 max-sm:hidden">
                                {S.parts.map(p => <li key={p[0]} className="rounded-full border border-line px-2.5 py-1 text-[0.72rem] text-soft">{p[L === 'fr' ? 1 : 0]}</li>)}
                            </ul>
                        </div>
                        <div className="flex gap-1 px-5 md:px-6" role="group" aria-label={t('Assembly layers', 'Couches d’assemblage')}>
                            {BUILD_STEPS.map((b, i) => (
                                <button key={b.id} onClick={() => go(i)} aria-label={b[L][0]} aria-current={i === step ? 'step' : undefined}
                                    className="group flex-1 py-2"><span className="block h-1.5 rounded-full transition-all duration-500" style={{ background: i <= step ? b.color : 'color-mix(in srgb, var(--color-fg) 18%, transparent)', opacity: i === step ? 1 : i < step ? 0.55 : 1 }} /></button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 border-t border-line px-3 py-3 md:px-5">
                            <button className="chip h-10 w-10 justify-center p-0 disabled:opacity-40" onClick={() => go(step - 1)} disabled={step === 0} aria-label={t('Previous layer', 'Couche précédente')}><Icon name="arrowL" className="h-4 w-4" /></button>
                            <button className="chip h-10 w-10 justify-center p-0" onClick={() => { if (!playing && step === LAST) { setCutaway(false); setStep(0); } setPlaying(p => !p); }} aria-label={playing ? t('Pause', 'Pause') : t('Play the assembly', 'Lancer l’assemblage')}><Icon name={playing ? 'stop' : 'play'} className="h-4 w-4" /></button>
                            <button className="btn btn-primary btn-sm min-w-0 flex-1 justify-center whitespace-nowrap" onClick={() => go(step === LAST ? 0 : step + 1)}>
                                {step === LAST ? t('Start again', 'Recommencer') : t('Add next part', 'Ajouter la suite')}<Icon name="arrow" className="h-4 w-4" />
                            </button>
                            <button className="chip whitespace-nowrap" onClick={() => { setPlaying(false); setStep(LAST); }}>{t('Show all', 'Tout montrer')}</button>
                        </div>
                    </div>
                    <button className="glass-strong mx-auto mt-3 flex w-fit items-center gap-2 rounded-full px-4 py-2 text-[0.8rem] text-soft transition-colors hover:text-fg max-sm:hidden" onClick={() => (lenis ? lenis.scrollTo('#inside', { duration: 1.2 }) : document.getElementById('inside').scrollIntoView({ behavior: 'smooth' }))}>
                        <Icon name="signal" className="h-3.5 w-3.5 text-cyan" />{t('Open the robot', 'Ouvrir le robot')}<Icon name="arrow" className="h-3.5 w-3.5 rotate-90" />
                    </button>
                </div>

                {/* view controls */}
                <div className="absolute left-1/2 top-20 z-10 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 max-md:w-[calc(100%-2rem)]">
                    <label className="glass-strong flex items-center gap-3 rounded-full px-4 py-2 text-[0.8rem] text-soft">
                        <Icon name="layersOpen" className="h-4 w-4 text-cyan" />
                        <span className="max-sm:hidden">{t('Exploded view', 'Vue éclatée')}</span>
                        <input type="range" min="0" max="100" value={explode} onChange={e => setExplode(+e.target.value)} className="range w-28 sm:w-36" aria-label={t('Exploded view', 'Vue éclatée')} />
                    </label>
                    <button onClick={() => setCutaway(c => !c)} aria-pressed={cutaway}
                        className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-[0.8rem] font-medium transition-colors ${cutaway ? 'bg-cyan text-on-accent' : 'glass-strong text-soft hover:text-fg'}`}>
                        <Icon name="xray" className="h-4 w-4" />{t('See inside', 'Voir l’intérieur')}
                    </button>
                </div>
                <p className="pointer-events-none absolute bottom-5 left-8 z-10 text-xs text-mute max-lg:hidden">{t('Drag to turn · ← → to change layer', 'Glisser pour tourner · ← → pour changer de couche')}</p>
            </section>

            <InsideTour t={t} lang={lang} />

            {/* ---------- key figures ---------- */}
            <section id="chiffres" className="scroll-mt-20 border-t border-line py-20">
                <div className="mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-cyan">{t('What it can do', 'Ce qu’il sait faire')}</p>
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('It moves the probe like a doctor’s hand', 'Il bouge la sonde comme la main d’un médecin')}</Heading>
                    <Reveal as="dl" className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line grid-cols-2 lg:grid-cols-3">
                        {[
                            ['move', '5 cm', 'Left–right and forward–back: two sliders choose where the probe touches.', 'Gauche–droite et avant–arrière : deux glissières choisissent où la sonde touche.', '#4de8ff', 'P1 · P2'],
                            ['rotate', '360°', 'Turns all the way around, to choose which side the probe leans to.', 'Fait un tour complet, pour choisir de quel côté la sonde penche.', '#a78bfa', 'R1'],
                            ['angle', '0° → 85°', 'Tilts the probe, from straight down to almost flat.', 'Incline la sonde, de tout droit à presque à plat.', '#a78bfa', 'R2'],
                            ['hand', '3 cm', 'Presses the probe gently on the skin. A sensor checks the force.', 'Appuie doucement la sonde sur la peau. Un capteur vérifie la force.', '#34d399', 'P3'],
                            ['zap', '6', 'Motors in all. Each one does only one simple move.', 'Moteurs en tout. Chacun fait un seul mouvement simple.', '#fbbf24', 'P1 → P3'],
                            ['target', '1 point', 'The probe tip stays on the same spot of skin while it turns and tilts.', 'La pointe de la sonde reste au même endroit de la peau quand elle tourne et penche.', '#fb7185', 'RCM']
                        ].map(([ic, v, en, fr, c, k]) => (
                            <div key={k} className="bg-ink p-4 sm:p-6 md:p-7">
                                <dt className="flex items-center justify-between gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl" style={{ color: c, background: `color-mix(in srgb, ${c} 14%, transparent)` }}><Icon name={ic} className="h-4 w-4" /></span><span className="mono text-[0.7rem] text-mute">{k}</span></dt>
                                <dd className="mt-3 font-display text-[clamp(1.4rem,3vw,2.4rem)] font-semibold leading-none tracking-tight">{L === 'fr' ? v.replace('.', ',') : v}</dd>
                                <dd className="mt-3 text-[0.8rem] leading-relaxed text-soft sm:text-[0.9rem]">{t(en, fr)}</dd>
                            </div>
                        ))}
                    </Reveal>
                </div>
            </section>

            {/* ---------- anatomy ---------- */}
            <section id="anatomie" className="scroll-mt-20 border-t border-line py-24">
                <div className="mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-violet">{t('Anatomy', 'Anatomie')}</p>
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('Sensors, actuators and every part', 'Capteurs, actionneurs et chaque pièce')}</Heading>
                    <Anatomy t={t} lang={lang} onShow={show} />
                    <Reveal className="mt-14 grid gap-4 md:grid-cols-3">
                        {[
                            ['/lab', 'cube', 'Move each motor yourself', 'Bouger chaque moteur vous-même'],
                            ['/robot', 'camera', 'Compare with the real photos', 'Comparer avec les vraies photos'],
                            ['/singularity', 'alert', 'Why R1 and R3 can line up', 'Pourquoi R1 et R3 peuvent s’aligner']
                        ].map(([to, ic, en, fr]) => (
                            <Card as={Link} key={to} to={to} className="hud group flex items-center gap-4 rounded-2xl p-5 transition-colors hover:border-cyan/40">
                                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={ic} /></span>
                                <span className="flex-1 font-medium">{t(en, fr)}</span>
                                <Icon name="arrow" className="h-4 w-4 text-mute transition-transform group-hover:translate-x-1" />
                            </Card>
                        ))}
                    </Reveal>
                </div>
            </section>
            {/* ---------- how the model was made ---------- */}
            <section className="relative border-t border-line py-24">
                <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
                <div className="relative mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-cyan">{t('From the real robot to the 3D model', 'Du vrai robot au modèle 3D')}</p>
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('How this CAD model was created', 'Comment ce modèle CAO a été créé')}</Heading>
                    <Reveal as="ol" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {[
                            ['camera', 'Photograph and measure', 'Photographier et mesurer', 'Photos of the robot from every side give the shapes; known sizes (ring, rods, probe) give the scale.', 'Des photos sous tous les angles donnent les formes ; des tailles connues (anneau, tiges, sonde) donnent l’échelle.'],
                            ['angle', 'Place the motor axes', 'Placer les axes des moteurs', 'Each motor’s axis is placed exactly where it is on the real robot, with the real angles.', 'L’axe de chaque moteur est placé exactement comme sur le vrai robot, avec les vrais angles.'],
                            ['cube', 'Model each part', 'Modéliser chaque pièce', 'Every part is built from simple shapes (cylinders, boxes, tubes) at its real size, in millimetres.', 'Chaque pièce est faite de formes simples (cylindres, boîtes, tubes) à sa vraie taille, en millimètres.'],
                            ['move', 'Link it to its motor', 'La lier à son moteur', 'Each part is linked to the motor that carries it, so when a motor moves, the right parts move with it.', 'Chaque pièce est liée au moteur qui la porte : quand un moteur bouge, les bonnes pièces bougent avec lui.'],
                            ['eye', 'Compare and correct', 'Comparer et corriger', 'Renders are compared with the photos; sizes and colours are corrected until they match.', 'Les rendus sont comparés aux photos ; tailles et couleurs sont corrigées jusqu’à correspondre.']
                        ].map(([ic, en, fr, den, dfr], i) => (
                            <Card as="li" key={en} className="hud rounded-2xl p-6">
                                <div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={ic} /></span><span className="mono text-xs text-mute">0{i + 1}</span></div>
                                <h3 className="mt-5 font-semibold">{t(en, fr)}</h3>
                                <p className="mt-2 text-[0.88rem] leading-relaxed text-soft">{t(den, dfr)}</p>
                            </Card>
                        ))}
                    </Reveal>
                </div>
            </section>

        </main>
    );
}
