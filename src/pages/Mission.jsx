import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import MissionStage, { NETS } from '../three/MissionStage.jsx';
import { createUltrasound } from '../three/ultrasound.js';
import { useLang, useTitle, fmt } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { Heading, Reveal, Card } from '../components/fx.jsx';

const STEPS = [
    {
        shot: 'overview', link: false, robot: false, exam: false, labels: ['island', 'hospital'],
        en: ['A patient, far from any specialist', 'Island patient. Nearest expert: hundreds of km away.'],
        fr: ['Un patient, loin de tout spécialiste', 'Patient sur une île. L’expert le plus proche : à des centaines de km.']
    },
    {
        shot: 'island', link: false, robot: true, reveal: true, exam: false, labels: ['patient', 'assistant', 'robot'],
        en: ['A nurse sets up OTELO 1', 'She holds the robot on the patient’s belly.'],
        fr: ['Une infirmière installe OTELO 1', 'Elle tient le robot sur le ventre du patient.']
    },
    {
        shot: 'link', link: true, robot: true, exam: false, labels: ['satLabel', 'groundLabel', 'island', 'hospital'],
        en: ['The link opens', 'Satellite: ~1 s delay. 4G / fibre: ~10 ms. Switch at the top.'],
        fr: ['La liaison s’ouvre', 'Satellite : ~1 s de retard. 4G / fibre : ~10 ms. Basculez en haut.']
    },
    {
        shot: 'doctor', link: true, robot: true, exam: true, labels: ['doctor'],
        en: ['The expert moves a fake probe', 'Each hand movement is sent to the island.'],
        fr: ['L’expert bouge une fausse sonde', 'Chaque mouvement de la main part vers l’île.']
    },
    {
        shot: 'robot', link: true, robot: true, exam: true, labels: ['robot'],
        en: ['OTELO 1 copies the gesture', 'The real probe moves the same way.'],
        fr: ['OTELO 1 copie le geste', 'La vraie sonde bouge pareil.']
    },
    {
        shot: 'screens', link: true, robot: true, exam: true, labels: ['screens'],
        en: ['Images come back', 'The expert watches and corrects.'],
        fr: ['Les images reviennent', 'L’expert regarde et corrige.']
    },
    {
        shot: 'final', link: true, robot: true, exam: true, labels: ['island', 'hospital', 'satLabel', 'groundLabel'],
        en: ['Diagnosis, no travel', 'Only the data travelled.'],
        fr: ['Diagnostic, sans voyage', 'Seules les données ont voyagé.']
    }
];

const LABELS = {
    island: ['Island health post', 'Poste de santé insulaire', 'var(--color-teal)'],
    hospital: ['Expert hospital', 'Hôpital expert', 'var(--color-sky)'],
    patient: ['Patient', 'Patient', 'var(--color-amber)'],
    assistant: ['Assistant (non-specialist)', 'Assistant (non spécialiste)', 'var(--color-teal)'],
    robot: ['OTELO 1', 'OTELO 1', 'var(--color-cyan)', 1],
    satLabel: ['Geostationary satellite', 'Satellite géostationnaire', 'var(--color-cyan)'],
    groundLabel: ['4G / fibre network', 'Réseau 4G / fibre', 'var(--color-teal)'],
    doctor: ['Expert sonographer', 'Échographiste expert', 'var(--color-sky)'],
    screens: ['Ultrasound + video', 'Échographie + vidéo', 'var(--color-orange)']
};

const AUTO_MS = 11000;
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

    const N = NETS[net];
    const stats = [
        [t('One-way delay', 'Retard aller'), net === 'sat' ? '≈ 500 ms' : '≈ 5 – 25 ms'],
        [t('Round trip', 'Aller-retour'), net === 'sat' ? '≈ 1 s' : '7 – 50 ms'],
        [t('Bandwidth', 'Débit'), net === 'sat' ? '256 – 384 kbit/s' : t('several Mbit/s', 'plusieurs Mbit/s')],
        [t('Robot lag (shown)', 'Retard robot (affiché)'), `${fmt(N.oneWay * 1000, 0, lang)} ms`]
    ];

    return (
        <main id="main">
            {/* ---------- the simulation ---------- */}
            <section className="relative h-[100svh] min-h-[620px] overflow-hidden" aria-label={t('Simulation', 'Simulation')}>
                <MissionStage sim={sim} ultrasound={ultrasound} onFrame={onFrame} className="absolute inset-0" />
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
                        <p className="mono text-[0.7rem] tracking-[0.2em] text-cyan">{t('STEP', 'ÉTAPE')} {String(step + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}</p>
                        <h1 className="mt-2 font-display text-[clamp(1.3rem,2.4vw,1.75rem)] font-semibold leading-tight">{S[L][0]}</h1>
                        <p className="mt-2.5 text-[0.92rem] leading-relaxed text-soft max-sm:text-[0.84rem]">{S[L][1]}</p>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <button className="chip h-10 w-10 justify-center p-0 disabled:opacity-40" onClick={() => { setPlaying(false); go(step - 1); }} disabled={step === 0} aria-label={t('Previous step', 'Étape précédente')}><Icon name="arrowL" className="h-4 w-4" /></button>
                        <button className="chip h-10 w-10 justify-center p-0" onClick={() => setPlaying(p => !p)} aria-label={playing ? t('Pause', 'Pause') : t('Play', 'Lecture')}><Icon name={playing ? 'stop' : 'play'} className="h-4 w-4" /></button>
                        <button className="btn btn-primary btn-sm" onClick={() => { setPlaying(false); go(step === STEPS.length - 1 ? 0 : step + 1); }}>
                            {step === STEPS.length - 1 ? t('Restart', 'Recommencer') : t('Next step', 'Étape suivante')}<Icon name="arrow" className="h-4 w-4" />
                        </button>
                        <div className="ml-2 flex gap-1.5 max-sm:hidden">
                            {STEPS.map((_, i) => (
                                <button key={i} onClick={() => { setPlaying(false); go(i); }} aria-label={`${t('Step', 'Étape')} ${i + 1}`}
                                    className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-cyan' : 'w-1.5 bg-fg/25 hover:bg-fg/50'}`} />
                            ))}
                        </div>
                    </div>
                    {playing && <div className="mt-2 h-0.5 w-full overflow-hidden rounded bg-fg/10"><div key={step} className="h-full bg-cyan" style={{ animation: `grow ${AUTO_MS}ms linear both` }} /></div>}
                </div>

                {/* expert's screen + link stats */}
                <div className={`absolute right-4 top-36 z-10 w-[300px] transition-all duration-700 max-lg:hidden md:right-8 ${S.link ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-6 opacity-0'}`}>
                    <div className="glass-strong hud rounded-2xl p-4">
                        <div className="flex items-center justify-between">
                            <p className="mono text-[0.66rem] tracking-[0.18em] text-mute">{t('EXPERT’S SCREEN', 'ÉCRAN DE L’EXPERT')}</p>
                            <span className="flex items-center gap-1.5 mono text-[0.62rem] text-teal"><span className="h-1.5 w-1.5 rounded-full bg-teal" />{t('LIVE', 'DIRECT')}</span>
                        </div>
                        <canvas ref={inset} width="512" height="384" className="mt-3 w-full rounded-lg bg-black" aria-label={t('Simulated ultrasound image', 'Image échographique simulée')} />
                        <dl className="mt-3 grid grid-cols-2 gap-2">
                            {stats.map(([k, v]) => (
                                <div key={k} className="rounded-lg border border-line bg-fg/[0.03] p-2.5">
                                    <dt className="mono text-[0.6rem] uppercase tracking-[0.12em] text-mute">{k}</dt>
                                    <dd className="mono mt-1 text-sm text-fg">{v}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-3 flex flex-wrap items-center gap-3 text-[0.72rem] text-mute">
                            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-cyan" />{t('gestures', 'gestes')}</span>
                            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-orange" />{t('images + video', 'images + vidéo')}</span>
                            <span>{t('(slowed down)', '(ralenti)')}</span>
                        </p>
                    </div>
                </div>
                <p className="pointer-events-none absolute bottom-5 right-6 z-10 text-xs text-mute max-md:hidden">{t('Drag to look around · ← → to change step', 'Glisser pour regarder · ← → pour changer d’étape')}</p>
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
                                    <button className="chip" onClick={() => { setNet(card.k); setStep(2); setPlaying(false); scrollTo({ top: 0, behavior: 'smooth' }); }}>{t('Simulate', 'Simuler')}</button>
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
