import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import MissionStage, { NETS } from '../three/MissionStage.jsx';
import GestureChain, { ChainCard } from '../components/GestureChain.jsx';
import { createUltrasound } from '../three/ultrasound.js';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { Heading, Reveal, Card } from '../components/fx.jsx';

const STEPS = [
    {
        shot: 'overview', link: false, robot: false, exam: false, labels: ['island', 'hospital', 'satLabel'],
        en: ['A patient, far from any specialist', 'Here he lives on an island. It could be a ship at sea, a mountain village or a desert: anywhere with no specialist and no ground network.'],
        fr: ['Un patient, loin de tout spécialiste', 'Ici, il vit sur une île. Ça pourrait être un bateau en mer, un village de montagne ou un désert : partout où il n’y a ni spécialiste ni réseau terrestre.']
    },
    {
        shot: 'arrive', link: false, robot: false, exam: false, labels: ['island'],
        en: ['He comes to the health post', 'A small clinic with a nurse, but no sonographer.'],
        fr: ['Il vient au poste de santé', 'Un petit centre avec une infirmière, mais pas d’échographiste.']
    },
    {
        shot: 'post', link: false, robot: false, exam: false, labels: ['patient', 'assistant', 'relative'],
        en: ['He lies down on the table', 'His wife stays with him. The nurse gets ready.'],
        fr: ['Il s’allonge sur la table', 'Sa femme reste avec lui. L’infirmière se prépare.']
    },
    {
        shot: 'robot', link: false, robot: true, reveal: true, exam: false, labels: ['robot', 'assistant'],
        en: ['The nurse places OTELO 1', 'She puts gel on the belly and holds the robot’s ring on it.'],
        fr: ['L’infirmière pose OTELO 1', 'Elle met du gel sur le ventre et y tient l’anneau du robot.']
    },
    {
        shot: 'link', link: true, robot: true, exam: false, labels: ['satLabel', 'groundLabel', 'island', 'hospital'],
        en: ['The link opens', 'Satellite: ~1 s delay. 4G / fibre: ~10 ms. Switch at the top.'],
        fr: ['La liaison s’ouvre', 'Satellite : ~1 s de retard. 4G / fibre : ~10 ms. Basculez en haut.']
    },
    {
        shot: 'link', split: true, link: true, robot: true, exam: false, labels: [], active: 1,
        en: ['They see and hear each other', 'Video call: the expert greets the patient and guides the nurse.'],
        fr: ['Ils se voient et s’entendent', 'Appel vidéo : l’expert salue le patient et guide l’infirmière.']
    },
    {
        shot: 'link', split: true, link: true, robot: true, exam: true, labels: [], active: 1,
        en: ['The expert moves a fake probe', 'Each hand movement is sent to the island.'],
        fr: ['L’expert bouge une fausse sonde', 'Chaque mouvement de la main part vers l’île.']
    },
    {
        shot: 'link', split: true, link: true, robot: true, exam: true, labels: [], active: 0,
        en: ['OTELO 1 copies the gesture', 'The real probe moves the same way on the belly.'],
        fr: ['OTELO 1 copie le geste', 'La vraie sonde bouge pareil sur le ventre.']
    },
    {
        shot: 'link', split: true, link: true, robot: true, exam: true, labels: [], active: 1,
        en: ['Images come back', 'The expert watches live and corrects the angle.'],
        fr: ['Les images reviennent', 'L’expert regarde en direct et corrige l’angle.']
    },
    {
        shot: 'screens', link: true, robot: true, exam: true, labels: ['screens', 'doctor'],
        en: ['The expert writes the report', 'Measurements, images saved, diagnosis.'],
        fr: ['L’expert rédige le compte rendu', 'Mesures, images enregistrées, diagnostic.']
    },
    {
        shot: 'post', link: true, robot: true, exam: false, labels: ['patient', 'assistant', 'relative'],
        en: ['The nurse explains the result', 'Treatment can start here, today.'],
        fr: ['L’infirmière explique le résultat', 'Le traitement peut commencer ici, aujourd’hui.']
    },
    {
        shot: 'final', link: true, robot: true, exam: true, labels: ['island', 'hospital', 'satLabel', 'groundLabel'],
        en: ['Diagnosis, no travel', 'Nobody took a boat. Only the data travelled.'],
        fr: ['Diagnostic, sans voyage', 'Personne n’a pris le bateau. Seules les données ont voyagé.']
    }
];

const LABELS = {
    island: ['Island health post', 'Poste de santé insulaire', 'var(--color-teal)'],
    hospital: ['Expert hospital', 'Hôpital expert', 'var(--color-sky)'],
    patient: ['Patient', 'Patient', 'var(--color-amber)'],
    assistant: ['Nurse (not a sonographer)', 'Infirmière (pas échographiste)', 'var(--color-teal)'],
    relative: ['His wife', 'Sa femme', 'var(--color-violet)'],
    robot: ['OTELO 1', 'OTELO 1', 'var(--color-cyan)', 1],
    satLabel: ['Geostationary satellite', 'Satellite géostationnaire', 'var(--color-cyan)'],
    groundLabel: ['4G / fibre network', 'Réseau 4G / fibre', 'var(--color-teal)'],
    doctor: ['Expert sonographer', 'Échographiste expert', 'var(--color-sky)'],
    screens: ['Ultrasound + video', 'Échographie + vidéo', 'var(--color-orange)']
};

const AUTO_MS = 11000;

/* the 12 steps, grouped in 4 phases, and where each one happens */
const PHASES = [
    { en: 'Arrival', fr: 'L’arrivée', steps: [0, 1, 2, 3], ic: 'island' },
    { en: 'The link', fr: 'La liaison', steps: [4, 5], ic: 'satellite' },
    { en: 'The remote exam', fr: 'L’examen à distance', steps: [6, 7, 8], ic: 'hand' },
    { en: 'The result', fr: 'Le résultat', steps: [9, 10, 11], ic: 'check' }
];
const phaseOf = i => PHASES.findIndex(p => p.steps.includes(i));
const WHERE = ['both', 'island', 'island', 'island', 'both', 'both', 'hospital', 'island', 'hospital', 'hospital', 'island', 'both'];
const PLACE = {
    island: ['island', 'teal', 'On the island', 'Sur l’île'],
    hospital: ['hospital', 'sky', 'At the hospital', 'À l’hôpital'],
    both: ['satellite', 'cyan', 'Island + hospital', 'Île + hôpital']
};
const tint = c => ({ color: `var(--color-${c})`, background: `color-mix(in srgb, var(--color-${c}) 12%, transparent)` });

export default function Mission() {
    const { lang, t } = useLang();
    useTitle('Mission: a remote exam', 'Mission : un examen à distance');
    const L = lang === 'fr' ? 'fr' : 'en';
    const ultrasound = useMemo(() => createUltrasound(512, 384), []);
    const sim = useMemo(() => ({ step: 0, shot: 'overview', net: 'sat', linkOn: false, robotOn: false, exam: false, flying: true, revealT0: null, labels: new Map(), labelsOn: [] }), []);
    const [step, setStep] = useState(0);
    const [net, setNet] = useState('sat');
    const [playing, setPlaying] = useState(true);
    const inset = useRef();
    const clock = useRef(0);
    const S = STEPS[step];
    // split screen on/off: a short dip to the background hides the cut (no jump, no freeze)
    const [split, setSplit] = useState(false);
    const [dip, setDip] = useState(false);
    const want = !!S.split;
    useEffect(() => {
        if (want === split) { setDip(false); return; }
        setDip(true);
        const a = setTimeout(() => { sim.snap = true; setSplit(want); }, 260);
        const b = setTimeout(() => setDip(false), 520);
        return () => { clearTimeout(a); clearTimeout(b); };
    }, [want, split, sim]);

    useEffect(() => {
        sim.step = step; sim.shot = S.shot; sim.flying = true;
        sim.linkOn = S.link; sim.robotOn = S.robot; sim.exam = S.exam;
        if (S.reveal) sim.revealT0 = clock.current;
    }, [step, S, sim]);
    useEffect(() => {
        sim.net = net;
        sim.labelsOn = S.labels.filter(n => !(n === 'satLabel' && net !== 'sat') && !(n === 'groundLabel' && net !== 'ground'));
    }, [net, S, sim]);

    useEffect(() => {
        if (!playing) return;
        const id = setTimeout(() => setStep(s => (s + 1) % STEPS.length), AUTO_MS);
        return () => clearTimeout(id);
    }, [playing, step]);

    const go = s => setStep(Math.max(0, Math.min(STEPS.length - 1, s)));
    useEffect(() => {
        const k = e => {
            if (e.target.closest && e.target.closest('input,textarea')) return;
            if (e.key === 'ArrowRight') { setPlaying(false); setStep(s => Math.min(STEPS.length - 1, s + 1)); }
            if (e.key === 'ArrowLeft') { setPlaying(false); setStep(s => Math.max(0, s - 1)); }
        };
        addEventListener('keydown', k);
        return () => removeEventListener('keydown', k);
    }, []);

    const onFrame = time => {
        clock.current = time;
        const c = inset.current;
        if (c && c.offsetParent) c.getContext('2d').drawImage(ultrasound.canvas, 0, 0, c.width, c.height);
    };


    return (
        <main id="main">
            {/* ---------- the simulation ---------- */}
            <section className="relative h-[100svh] min-h-[620px] overflow-hidden" aria-label={t('Simulation', 'Simulation')}>
                <MissionStage sim={sim} ultrasound={ultrasound} onFrame={onFrame} split={split} className="absolute inset-0" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6] bg-ink transition-opacity duration-[260ms] ease-in-out" style={{ opacity: dip ? 1 : 0 }} />
                {split && <SplitOverlay t={t} net={net} active={S.active ?? -1} />}
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                    {Object.entries(LABELS).map(([k, [en, fr, c, flip]]) => (
                        <div key={k} className={flip ? 'callout flip' : 'callout'} style={{ '--c': c, opacity: 0 }} ref={el => { if (el) sim.labels.set(k, el); else sim.labels.delete(k); }}>
                            <span className="dot" /><span className="leader" />
                            <span className="tag glass rounded-lg px-3 py-1.5 text-xs font-medium text-fg">{L === 'fr' ? fr : en}</span>
                        </div>
                    ))}
                </div>

                {/* network choice */}
                <div className="absolute inset-x-0 top-20 z-10 flex justify-center px-4">
                    <div className="glass-strong inline-flex rounded-full p-1" role="group" aria-label={t('Network', 'Réseau')}>
                        {[['sat', 'satellite', 'Remote island · satellite', 'Île isolée · satellite'], ['ground', 'signal', 'Reachable area · 4G / fibre', 'Zone couverte · 4G / fibre']].map(([k, ic, en, fr]) => (
                            <button key={k} onClick={() => setNet(k)} aria-pressed={net === k}
                                className={`flex items-center gap-2 rounded-full px-4 py-2 text-[0.8rem] font-medium transition-colors max-sm:px-3 max-sm:text-[0.7rem] ${net === k ? 'bg-cyan text-on-accent' : 'text-soft hover:text-fg'}`}>
                                <Icon name={ic} className="h-4 w-4 max-sm:hidden" />{t(en, fr)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* step panel */}
                <div className="absolute bottom-4 left-4 z-10 w-[min(440px,calc(100%-2rem))] md:bottom-8 md:left-8">
                    <div key={step + L} className="glass-strong hud rounded-2xl p-5 md:p-6" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                        <div className="flex flex-wrap items-center gap-2 text-[0.78rem] font-medium">
                            <span className="rounded-full bg-cyan px-2.5 py-1 text-on-accent">{t('Step', 'Étape')} {step + 1} / {STEPS.length}</span>
                            <span className="rounded-full px-2.5 py-1" style={tint('cyan')}>{t(PHASES[phaseOf(step)].en, PHASES[phaseOf(step)].fr)}</span>
                            {(() => { const [ic, c, en, fr] = PLACE[WHERE[step]]; return <span className="flex items-center gap-1.5 rounded-full px-2.5 py-1" style={tint(c)}><Icon name={ic} className="h-3.5 w-3.5" />{t(en, fr)}</span>; })()}
                        </div>
                        <h1 className="mt-2 font-display text-[clamp(1.3rem,2.4vw,1.75rem)] font-semibold leading-tight">{S[L][0]}</h1>
                        <p className="mt-2.5 text-[0.92rem] leading-relaxed text-soft max-sm:text-[0.84rem]">{S[L][1]}</p>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <button className="chip h-10 w-10 justify-center p-0 disabled:opacity-40" onClick={() => { setPlaying(false); go(step - 1); }} disabled={step === 0} aria-label={t('Previous step', 'Étape précédente')}><Icon name="arrowL" className="h-4 w-4" /></button>
                        <button className="chip h-10 w-10 justify-center p-0" onClick={() => setPlaying(p => !p)} aria-label={playing ? t('Pause', 'Pause') : t('Play', 'Lecture')}><Icon name={playing ? 'stop' : 'play'} className="h-4 w-4" /></button>
                        <button className="btn btn-primary btn-sm" onClick={() => { setPlaying(false); go(step === STEPS.length - 1 ? 0 : step + 1); }}>
                            {step === STEPS.length - 1 ? t('Restart', 'Recommencer') : t('Next step', 'Étape suivante')}<Icon name="arrow" className="h-4 w-4" />
                        </button>
                        <div className="ml-2 flex gap-3 max-sm:hidden xl:hidden">
                            {PHASES.map(ph => (
                                <span key={ph.en} className="flex gap-1">
                                    {ph.steps.map(i => (
                                        <button key={i} onClick={() => { setPlaying(false); go(i); }} aria-label={`${t('Step', 'Étape')} ${i + 1}`}
                                            className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-cyan' : i < step ? 'w-1.5 bg-cyan/60' : 'w-1.5 bg-fg/25 hover:bg-fg/50'}`} />
                                    ))}
                                </span>
                            ))}
                        </div>
                    </div>
                    {playing && <div className="mt-2 h-0.5 w-full overflow-hidden rounded bg-fg/10"><div key={step} className="h-full bg-cyan" style={{ animation: `grow ${AUTO_MS}ms linear both` }} /></div>}
                </div>

                {/* during the exam: the same gesture drawn as the kinematic chain */}
                {S.exam && split && <div className="absolute bottom-8 right-6 z-10 w-[290px] max-md:hidden xl:bottom-6 xl:w-[270px] xl:right-[calc(290px+2.5rem)]" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                    <ChainCard sim={sim} t={t} />
                </div>}

                {/* all the steps, in order (large screens) */}
                <nav aria-label={t('Steps', 'Étapes')} className="absolute right-6 top-36 z-10 hidden w-[290px] xl:block">
                    <div className="glass-strong rounded-2xl p-3">
                        {PHASES.map((ph, pi) => (
                            <div key={ph.en} className={pi ? 'mt-2 border-t border-line pt-2' : ''}>
                                <p className={`flex items-center gap-2 px-2 py-1 text-[0.78rem] font-semibold ${phaseOf(step) === pi ? 'text-cyan' : 'text-mute'}`}><Icon name={ph.ic} className="h-3.5 w-3.5" />{t(ph.en, ph.fr)}</p>
                                {ph.steps.map(i => (
                                    <button key={i} onClick={() => { setPlaying(false); go(i); }} aria-current={i === step ? 'step' : undefined}
                                        className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[0.82rem] leading-snug transition-colors ${i === step ? 'bg-cyan/15 font-semibold text-fg' : i < step ? 'text-soft hover:bg-fg/5' : 'text-mute hover:bg-fg/5 hover:text-soft'}`}>
                                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.66rem] font-semibold ${i === step ? 'bg-cyan text-on-accent' : i < step ? 'bg-cyan/25 text-cyan' : 'border border-fg/20'}`}>{i < step ? <Icon name="check" className="h-3 w-3" /> : i + 1}</span>
                                        {STEPS[i][L][0]}
                                    </button>
                                ))}
                            </div>
                        ))}
                    </div>
                </nav>

            </section>

            {/* ---------- the exam on the kinematic chain ---------- */}
            <section id="chaine" className="scroll-mt-20 border-t border-line py-24">
                <div className="mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-violet">{t('The exam, simplified', 'L’examen, simplifié')}</p>
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('The expert’s gesture, on the kinematic chain', 'Le geste de l’expert, sur la chaîne cinématique')}</Heading>
                        <div className="glass-strong inline-flex rounded-full p-1" role="group" aria-label={t('Network', 'Réseau')}>
                            {[['sat', 'satellite', 'Satellite', 'Satellite'], ['ground', 'signal', '4G / fibre', '4G / fibre']].map(([k, ic, en, fr]) => (
                                <button key={k} onClick={() => setNet(k)} aria-pressed={net === k}
                                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-[0.8rem] font-medium transition-colors ${net === k ? 'bg-cyan text-on-accent' : 'text-soft hover:text-fg'}`}>
                                    <Icon name={ic} className="h-4 w-4" />{t(en, fr)}
                                </button>
                            ))}
                        </div>
                    </div>
                    <p className="mt-4 max-w-3xl text-soft">{t('No room, no people: only the robot as its chain of joints, to see the motion clearly.', 'Sans la salle ni les personnes : seulement le robot sous forme de chaîne de liaisons, pour bien voir le mouvement.')}</p>
                    <GestureChain t={t} lang={lang} net={net} oneWay={NETS[net].oneWay} />
                </div>
            </section>

            {/* ---------- who it is for ---------- */}
            <section className="relative border-t border-line py-24">
                <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
                <div className="relative mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-teal">{t('Who it is for', 'Pour qui')}</p>
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('Where there is no expert', 'Là où il n’y a pas d’expert')}</Heading>
                    <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            ['island', 'teal', 'Islands and isolated villages', 'Îles et villages isolés', 'Hours from a hospital.', 'À des heures d’un hôpital.'],
                            ['satellite', 'cyan', 'Ships, mountains, deserts', 'Navires, montagnes, déserts', 'Satellite only.', 'Satellite seulement.'],
                            ['hospital', 'sky', 'Small health centres', 'Petits centres de santé', 'A nurse, no sonographer.', 'Une infirmière, pas d’échographiste.'],
                            ['sparkle', 'violet', 'Space', 'Espace', 'TERESA, its ancestor, was for astronauts.', 'TERESA, son ancêtre, était pour les astronautes.']
                        ].map(([ic, c, en, fr, den, dfr]) => (
                            <Card key={en} className="hud rounded-2xl p-6">
                                <span className="grid h-11 w-11 place-items-center rounded-xl" style={tint(c)}><Icon name={ic} /></span>
                                <h3 className="mt-5 text-lg font-semibold">{t(en, fr)}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-soft">{t(den, dfr)}</p>
                            </Card>
                        ))}
                    </Reveal>
                </div>
            </section>

            {/* ---------- two networks ---------- */}
            <section className="border-t border-line py-24">
                <div className="mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-cyan">{t('Two ways to connect', 'Deux façons de se connecter')}</p>
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('Satellite or ground network', 'Satellite ou réseau terrestre')}</Heading>
                    <Reveal className="mt-12 grid gap-4 lg:grid-cols-2">
                        {[
                            { k: 'sat', ic: 'satellite', c: 'cyan', title: ['Satellite', 'Satellite'], rows: [['Works', 'Marche', 'anywhere', 'partout'], ['Delay', 'Retard', '≈ 1 s', '≈ 1 s']] },
                            { k: 'ground', ic: 'signal', c: 'teal', title: ['4G / fibre', '4G / fibre'], rows: [['Works', 'Marche', 'where covered', 'si couvert'], ['Delay', 'Retard', '≈ 10 ms', '≈ 10 ms']] }
                        ].map(card => (
                            <div key={card.k} className={`glass hud rounded-2xl p-7 ${net === card.k ? 'ring-1 ring-cyan/40' : ''}`}>
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                    <h3 className="flex items-center gap-3 text-xl font-semibold"><span className="grid h-10 w-10 place-items-center rounded-xl" style={tint(card.c)}><Icon name={card.ic} /></span>{t(...card.title)}</h3>
                                    <button className="chip" onClick={() => { setNet(card.k); setStep(4); setPlaying(false); scrollTo({ top: 0, behavior: 'smooth' }); }}>{t('Simulate', 'Simuler')}</button>
                                </div>
                                <dl className="mt-6 divide-y divide-line">
                                    {card.rows.map(([a, b, c, d]) => (
                                        <div key={a} className="grid grid-cols-[110px_1fr] gap-4 py-3 text-sm">
                                            <dt className="mono text-[0.68rem] uppercase tracking-[0.12em] text-mute">{t(a, b)}</dt>
                                            <dd className="text-soft">{t(c, d)}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        ))}
                    </Reveal>
                    <p className="mt-6 text-soft">{t('1 s is too slow to catch a fast wrist motion: the robot must do it itself.', '1 s, c’est trop lent pour rattraper un mouvement rapide : le robot doit le gérer seul.')} <Link to="/singularity" className="font-medium text-cyan hover:underline">{t('See why →', 'Voir pourquoi →')}</Link></p>
                </div>
            </section>

        </main>
    );
}

/* captions for the split screen + the link between the two rooms */
function SplitOverlay({ t, net, active }) {
    const sat = net === 'sat';
    const who = [t('Island: the nurse and OTELO 1', 'Île : l’infirmière et OTELO 1'), t('Hospital: the expert', 'Hôpital : l’expert')];
    return (
        <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden="true">
            <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-fg/30 max-md:inset-x-0 max-md:inset-y-auto max-md:top-1/2 max-md:h-px max-md:w-full max-md:translate-x-0" />
            {who.map((w, i) => (
                <span key={i} className={`absolute top-36 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors max-md:top-auto ${i ? 'left-[calc(50%+1rem)] max-md:left-4 max-md:top-[calc(50%+0.75rem)]' : 'left-4 max-md:top-36'} ${active === i ? 'bg-cyan text-on-accent' : 'glass text-fg'}`}>{w}</span>
            ))}
            <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
                <span className="glass-strong flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-fg">
                    <Icon name={sat ? 'satellite' : 'signal'} className="h-4 w-4 text-cyan" />
                    {sat ? t('Satellite · ~1 s', 'Satellite · ~1 s') : t('4G / fibre · ~0.03 s', '4G / fibre · ~0,03 s')}
                </span>
                <span className="flex gap-1.5">{[0, 1, 2, 3, 4].map(k => <span key={k} className="h-1.5 w-1.5 rounded-full bg-cyan" style={{ animation: `linkDot ${sat ? 1.6 : 0.6}s ${k * (sat ? 0.18 : 0.06)}s infinite` }} />)}</span>
            </div>
        </div>
    );
}
