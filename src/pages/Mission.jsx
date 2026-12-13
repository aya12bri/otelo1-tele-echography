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
        en: ['A patient, far from any specialist', 'On a small island, a patient has abdominal pain. The health post has a nurse, but the nearest sonographer works in a hospital on the mainland, hundreds of kilometres away. Flying the patient over takes hours and costs a lot.'],
        fr: ['Un patient, loin de tout spécialiste', 'Sur une petite île, un patient a mal au ventre. Le poste de santé a une infirmière, mais l’échographiste le plus proche travaille dans un hôpital sur le continent, à des centaines de kilomètres. Évacuer le patient prend des heures et coûte cher.']
    },
    {
        shot: 'island', link: false, robot: true, reveal: true, exam: false, labels: ['patient', 'assistant', 'robot'],
        en: ['A local assistant sets up OTELO 1', 'No expert is needed on site. The nurse puts gel on the patient’s belly and holds the light robot on it by its rods. The white ring rests on the skin, around the point to examine.'],
        fr: ['Un assistant local installe OTELO 1', 'Aucun expert n’est nécessaire sur place. L’infirmière met du gel sur le ventre du patient et y maintient le robot léger par ses tiges. L’anneau blanc repose sur la peau, autour du point à examiner.']
    },
    {
        shot: 'link', link: true, robot: true, exam: false, labels: ['satLabel', 'groundLabel', 'island', 'hospital'],
        en: ['The link opens', 'With no fast cable, the island talks to the hospital through a geostationary satellite: it works anywhere, but a message needs about half a second each way. If the area is covered by 4G, ADSL or fibre, the terrestrial network is used instead: a few milliseconds. Switch between both at the top.'],
        fr: ['La liaison s’ouvre', 'Sans câble rapide, l’île parle à l’hôpital via un satellite géostationnaire : cela marche partout, mais un message met environ une demi-seconde dans chaque sens. Si la zone est couverte en 4G, ADSL ou fibre, on passe par le réseau terrestre : quelques millisecondes. Basculez entre les deux en haut.']
    },
    {
        shot: 'doctor', link: true, robot: true, exam: true, labels: ['doctor'],
        en: ['The expert takes the fictive probe', 'In the hospital, the sonographer holds a fictive probe: a hand-held position sensor. Every movement of the hand (tilt, rotation, pressure) is sent to the island as small gesture packets.'],
        fr: ['L’expert prend la sonde fictive', 'À l’hôpital, l’échographiste tient une sonde fictive : un capteur de position tenu en main. Chaque mouvement de la main (inclinaison, rotation, appui) est envoyé vers l’île sous forme de petits paquets de gestes.']
    },
    {
        shot: 'robot', link: true, robot: true, exam: true, labels: ['robot'],
        en: ['OTELO 1 copies the gesture', 'On the island, the robot receives the gesture and moves the real probe the same way, one network delay later. Its spherical wrist keeps the probe tip on the same point of the skin while it tilts and turns.'],
        fr: ['OTELO 1 copie le geste', 'Sur l’île, le robot reçoit le geste et bouge la vraie sonde de la même façon, avec un retard réseau. Son poignet sphérique garde la pointe de la sonde sur le même point de la peau pendant qu’elle s’incline et tourne.']
    },
    {
        shot: 'screens', link: true, robot: true, exam: true, labels: ['screens'],
        en: ['Images and video come back', 'The ultrasound images and a video of the patient’s room travel back to the hospital. The expert watches them, corrects the gesture, and talks with the nurse: a closed loop with a human in it.'],
        fr: ['Images et vidéo reviennent', 'Les images échographiques et une vidéo de la salle du patient repartent vers l’hôpital. L’expert les regarde, corrige son geste et parle avec l’infirmière : une boucle fermée avec un humain dedans.']
    },
    {
        shot: 'final', link: true, robot: true, exam: true, labels: ['island', 'hospital', 'satLabel', 'groundLabel'],
        en: ['A diagnosis, without travelling', 'The expert makes the diagnosis from the mainland. Most patients can be treated on the island; only urgent cases are evacuated, and they are prepared in advance. One expert can serve many remote sites.'],
        fr: ['Un diagnostic, sans voyager', 'L’expert pose le diagnostic depuis le continent. La plupart des patients peuvent être soignés sur l’île ; seuls les cas urgents sont évacués, et préparés à l’avance. Un expert peut servir de nombreux sites isolés.']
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
                        <p className="mt-2 text-[0.72rem] leading-snug text-mute">{t('Simulated image: it shows what the robot did, one more delay later.', 'Image simulée : elle montre ce qu’a fait le robot, avec un retard de plus.')}</p>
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
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('Made for places where an expert cannot be', 'Pensé pour les lieux où un expert ne peut pas être')}</Heading>
                    <p className="mt-4 max-w-2xl text-lg leading-relaxed text-soft">{t('Tele-echography brings a specialist’s hand where there is none, with cheap local equipment: a light robot, an ordinary ultrasound scanner, a camera and a network link.', 'La télé-échographie amène la main d’un spécialiste là où il n’y en a pas, avec un matériel local peu coûteux : un robot léger, un échographe ordinaire, une caméra et une liaison réseau.')}</p>
                    <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            ['island', 'teal', 'Islands and isolated villages', 'Îles et villages isolés', 'No sonographer on site; the nearest hospital is hours away by boat or plane.', 'Pas d’échographiste sur place ; l’hôpital le plus proche est à des heures en bateau ou en avion.'],
                            ['satellite', 'cyan', 'Ships, mountains, deserts', 'Navires, montagnes, déserts', 'Only a satellite link is available, so the system must tolerate a long delay.', 'Seule une liaison satellite est disponible : le système doit tolérer un long retard.'],
                            ['hospital', 'sky', 'Small health centres', 'Petits centres de santé', 'A nurse or general practitioner does the set-up; the expert reads the images remotely.', 'Une infirmière ou un généraliste fait l’installation ; l’expert lit les images à distance.'],
                            ['sparkle', 'violet', 'Space', 'Espace', 'The family started with TERESA, a tele-echography robot designed for astronauts.', 'La famille a commencé avec TERESA, un robot de télé-échographie conçu pour les astronautes.']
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
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('Satellite where nothing else reaches, the ground network where it does', 'Le satellite quand rien d’autre n’arrive, le réseau terrestre quand il est là')}</Heading>
                    <Reveal className="mt-12 grid gap-4 lg:grid-cols-2">
                        {[
                            { k: 'sat', ic: 'satellite', c: 'cyan', title: ['Satellite (Inmarsat, VSAT)', 'Satellite (Inmarsat, VSAT)'], rows: [['Works', 'Fonctionne', 'anywhere on Earth, even at sea', 'partout sur Terre, même en mer'], ['Round trip', 'Aller-retour', '≈ 1 s (36 000 km up and down)', '≈ 1 s (36 000 km aller et retour)'], ['Bandwidth', 'Débit', 'low: 256 – 384 kbit/s for OTELO 2', 'faible : 256 – 384 kbit/s pour OTELO 2'], ['Consequence', 'Conséquence', 'the robot must handle fast motions (singularities) locally', 'le robot doit gérer seul les mouvements rapides (singularités)']] },
                            { k: 'ground', ic: 'signal', c: 'teal', title: ['Terrestrial (4G, ADSL, fibre, ISDN)', 'Terrestre (4G, ADSL, fibre, RNIS)'], rows: [['Works', 'Fonctionne', 'where the area is covered', 'là où la zone est couverte'], ['Round trip', 'Aller-retour', '7 – 11 ms measured for OTELO 2 (Bourges – Montpellier)', '7 – 11 ms mesurés pour OTELO 2 (Bourges – Montpellier)'], ['Bandwidth', 'Débit', 'high: smooth video and images', 'élevé : vidéo et images fluides'], ['Consequence', 'Conséquence', 'the expert feels the robot as almost immediate', 'l’expert ressent le robot comme presque immédiat']] }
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
                    <div className="mt-6 glass rounded-2xl p-6 text-sm leading-relaxed text-soft">
                        <b className="text-fg">{t('Why the delay matters. ', 'Pourquoi le retard compte. ')}</b>
                        {t('The expert only sees the effect of a gesture after a full round trip. With one second of delay, a fast, jerky motion of the wrist (near a singularity) would be over before the expert could react, so the robot itself must limit it. ', 'L’expert ne voit l’effet d’un geste qu’après un aller-retour complet. Avec une seconde de retard, un mouvement rapide et saccadé du poignet (près d’une singularité) serait fini avant que l’expert ne réagisse : c’est donc le robot qui doit le limiter. ')}
                        <Link to="/singularity" className="font-medium text-cyan hover:underline">{t('See the singularity →', 'Voir la singularité →')}</Link>
                    </div>
                </div>
            </section>

            {/* ---------- low cost ---------- */}
            <section className="border-t border-line py-24">
                <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 lg:grid-cols-2">
                    <div>
                        <p className="kicker text-amber">{t('Low cost, high impact', 'Peu coûteux, grand impact')}</p>
                        <Heading className="mt-4 font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('Move the gesture, not the people', 'Déplacer le geste, pas les personnes')}</Heading>
                        <p className="mt-4 text-lg leading-relaxed text-soft">{t('Without tele-echography, either the specialist travels or the patient is evacuated. With it, only data travels.', 'Sans télé-échographie, soit le spécialiste se déplace, soit le patient est évacué. Avec elle, seules les données voyagent.')}</p>
                        <ul className="mt-6 space-y-3 text-soft">
                            {[
                                ['No transfer for most patients: they are examined where they live.', 'Pas de transfert pour la plupart des patients : ils sont examinés là où ils vivent.'],
                                ['Light, portable equipment held by a non-specialist: no need for a sonographer on every island.', 'Matériel léger et portable tenu par un non-spécialiste : pas besoin d’un échographiste sur chaque île.'],
                                ['One expert can examine patients on many remote sites in the same day.', 'Un expert peut examiner des patients sur de nombreux sites isolés dans la même journée.'],
                                ['Urgent cases are detected earlier and their evacuation is prepared.', 'Les cas urgents sont détectés plus tôt et leur évacuation est préparée.']
                            ].map(([en, fr]) => <li key={en} className="flex gap-3"><Icon name="check" className="mt-0.5 h-5 w-5 flex-none text-teal" stroke={2.2} />{t(en, fr)}</li>)}
                        </ul>
                    </div>
                    <Card className="hud rounded-3xl p-7">
                        <p className="mono text-[0.7rem] uppercase tracking-[0.18em] text-mute">{t('The loop', 'La boucle')}</p>
                        <ol className="mt-5 space-y-4">
                            {[
                                ['hand', 'cyan', 'Expert moves the fictive probe', 'L’expert bouge la sonde fictive'],
                                ['signal', 'cyan', 'Gesture sent over the network', 'Geste envoyé par le réseau'],
                                ['robot', 'teal', 'OTELO 1 moves the real probe', 'OTELO 1 bouge la vraie sonde'],
                                ['camera', 'orange', 'Images + video sent back', 'Images + vidéo renvoyées'],
                                ['eye', 'sky', 'Expert reads, corrects, diagnoses', 'L’expert lit, corrige, diagnostique']
                            ].map(([ic, c, en, fr], i) => (
                                <li key={en} className="flex items-center gap-4">
                                    <span className="grid h-10 w-10 flex-none place-items-center rounded-xl" style={tint(c)}><Icon name={ic} className="h-5 w-5" /></span>
                                    <span className="mono text-xs text-mute">0{i + 1}</span>
                                    <span className="text-fg">{t(en, fr)}</span>
                                </li>
                            ))}
                        </ol>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <Link to="/lab?scene=clinic&anim=exam" className="btn btn-ghost btn-sm"><Icon name="cube" className="h-4 w-4" />{t('Drive the robot yourself', 'Pilotez le robot vous-même')}</Link>
                            <Link to="/build" className="btn btn-ghost btn-sm"><Icon name="wrench" className="h-4 w-4" />{t('How it is built', 'Comment il est conçu')}</Link>
                        </div>
                    </Card>
                </div>
            </section>
        </main>
    );
}
