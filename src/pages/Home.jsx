import { Link } from 'react-router';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { lenis } from '../App.jsx';

/* The home page explains OTELO 1 from start to end, in order:
   the problem, the 3 people, how it works, the connection, the robot, then where to go next. */

const PARTS = [
    ['probleme', 'The problem', 'Le problème'],
    ['personnes', 'Who does what', 'Qui fait quoi'],
    ['fonctionnement', 'How it works', 'Comment ça marche'],
    ['connexion', 'The connection', 'La connexion'],
    ['robot', 'The robot', 'Le robot'],
    ['explorer', 'Explore', 'Explorer']
];

const go = id => { const el = document.getElementById(id); if (!el) return; if (lenis) lenis.scrollTo(el, { offset: -80, duration: 1.2 }); else el.scrollIntoView({ behavior: 'smooth' }); };

function Part({ id, n, title, intro, children }) {
    return (
        <section id={id} className="scroll-mt-24 py-14 md:py-20">
            <div className="mx-auto max-w-[1180px] px-5 md:px-8">
                <div className="flex items-start gap-4 md:gap-5">
                    <span className="mt-1 grid h-9 w-9 flex-none place-items-center rounded-full bg-cyan text-sm font-semibold text-on-accent md:h-10 md:w-10">{n}</span>
                    <div>
                        <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] font-semibold leading-tight">{title}</h2>
                        {intro && <p className="mt-2 max-w-2xl text-[1.05rem] leading-relaxed text-soft">{intro}</p>}
                    </div>
                </div>
                <div className="mt-8 md:mt-10">{children}</div>
            </div>
        </section>
    );
}

const Img = ({ src, alt, className = '' }) => (
    <div className={`box overflow-hidden p-0 ${className}`}>
        <img src={src} alt={alt} loading="lazy" className="block h-full w-full object-cover" />
    </div>
);

export default function Home() {
    const { t } = useLang();
    useTitle('Tele-echography robot, explained', 'Robot de télé-échographie, expliqué');

    return (
        <main id="main" className="pb-10">
            {/* ---------- hero ---------- */}
            <section className="pt-24 md:pt-28">
                <div className="mx-auto grid max-w-[1180px] items-center gap-8 px-5 md:grid-cols-[1.15fr_0.85fr] md:px-8">
                    <div className="box p-7 md:p-10">
                        <p className="text-sm font-medium text-cyan">{t('Tele-echography robot · Polytech Orléans', 'Robot de télé-échographie · Polytech Orléans')}</p>
                        <h1 className="mt-3 text-[clamp(2.1rem,4.2vw,3.5rem)] font-semibold leading-[1.05]">
                            {t('An ultrasound exam, done by an expert who is far away.', 'Une échographie faite par un expert qui est loin.')}
                        </h1>
                        <p className="mt-5 max-w-xl text-[1.08rem] leading-relaxed text-soft">
                            {t('OTELO 1 is a small robot that holds the ultrasound probe on the patient. A specialist in another hospital moves it live, over the internet or by satellite.',
                                'OTELO 1 est un petit robot qui tient la sonde d’échographie sur le patient. Un spécialiste, dans un autre hôpital, la bouge en direct par internet ou par satellite.')}
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <button className="btn btn-primary" onClick={() => go('probleme')}>{t('Understand in 2 minutes', 'Comprendre en 2 minutes')}<Icon name="down" className="h-4 w-4" /></button>
                            <Link to="/mission" className="btn btn-ghost"><Icon name="play" className="h-4 w-4" />{t('Watch the simulation', 'Voir la simulation')}</Link>
                        </div>
                    </div>
                    <Img src="/img/home/robot.webp" alt={t('OTELO 1 in 3D', 'OTELO 1 en 3D')} className="aspect-[4/5] max-md:aspect-[4/3]" />
                </div>

                {/* contents of this page */}
                <nav className="mx-auto mt-8 max-w-[1180px] px-5 md:px-8" aria-label={t('On this page', 'Sur cette page')}>
                    <ol className="box flex flex-wrap gap-2 p-3">
                        {PARTS.map(([id, en, fr], i) => (
                            <li key={id}>
                                <button onClick={() => go(id)} className="box-row flex items-center gap-2 px-3.5 py-2 text-sm font-medium">
                                    <span className="text-cyan">{i + 1}</span>{t(en, fr)}
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>
            </section>

            {/* ---------- 1. the problem ---------- */}
            <Part id="probleme" n={1} title={t('The problem', 'Le problème')}
                intro={t('Ultrasound is the most common imaging exam, but its quality depends on the hand that holds the probe.', 'L’échographie est l’examen d’imagerie le plus courant, mais sa qualité dépend de la main qui tient la sonde.')}>
                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        ['hand', 'It needs an expert', 'Il faut un expert', 'The image is made by moving the probe: the right angle, the right pressure. That takes years to learn.', 'L’image se fait en bougeant la sonde : le bon angle, la bonne pression. Cela demande des années d’apprentissage.'],
                        ['island', 'Experts are far away', 'Les experts sont loin', 'Islands, villages, ships, mountain or desert bases: often a nurse, but no sonographer.', 'Îles, villages, navires, bases en montagne ou dans le désert : souvent une infirmière, mais pas d’échographiste.'],
                        ['clock', 'Travelling costs', 'Le voyage coûte cher', 'Hours or days to reach a hospital, a high cost, and a risk when it is urgent.', 'Des heures ou des jours pour rejoindre un hôpital, un coût élevé, et un risque en cas d’urgence.']
                    ].map(([ic, en, fr, den, dfr]) => (
                        <div key={en} className="box p-6">
                            <span className="grid h-11 w-11 place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={ic} /></span>
                            <h3 className="mt-4 text-lg font-semibold">{t(en, fr)}</h3>
                            <p className="mt-2 leading-relaxed text-soft">{t(den, dfr)}</p>
                        </div>
                    ))}
                </div>
                <p className="box mt-4 p-5 text-[1.05rem]">
                    <strong className="text-cyan">{t('The idea of OTELO 1: ', 'L’idée d’OTELO 1 : ')}</strong>
                    {t('move the expert’s hand, not the patient.', 'faire voyager la main de l’expert, pas le patient.')}
                </p>
            </Part>

            {/* ---------- 2. who does what ---------- */}
            <Part id="personnes" n={2} title={t('Who does what', 'Qui fait quoi')}
                intro={t('Three people take part in the exam. Only one of them is a specialist, and they are not in the room.', 'Trois personnes participent à l’examen. Une seule est spécialiste, et elle n’est pas dans la salle.')}>
                <div className="grid gap-6 md:grid-cols-2">
                    <Img src="/img/home/room.webp" alt={t('The nurse holds OTELO 1 on the patient', 'L’infirmière tient OTELO 1 sur le patient')} className="aspect-[7/5]" />
                    <div className="grid gap-3">
                        {[
                            ['user', 'amber', 'The patient', 'Le patient', 'Lies on the table, in a small health post near home.', 'Allongé sur la table, dans un petit centre de santé près de chez lui.'],
                            ['medical', 'teal', 'The nurse (on site)', 'L’infirmière (sur place)', 'Puts gel, places OTELO 1 on the belly and holds it still. No ultrasound training needed.', 'Met le gel, pose OTELO 1 sur le ventre et le tient immobile. Pas besoin de savoir faire une échographie.'],
                            ['hospital', 'sky', 'The expert (far away)', 'L’expert (à distance)', 'In a big hospital. Moves a fake probe, watches the images live and gives the diagnosis.', 'Dans un grand hôpital. Bouge une sonde fictive, regarde les images en direct et donne le diagnostic.']
                        ].map(([ic, c, en, fr, den, dfr]) => (
                            <div key={en} className="box flex gap-4 p-5">
                                <span className="grid h-11 w-11 flex-none place-items-center rounded-xl" style={{ color: `var(--color-${c})`, background: `color-mix(in srgb, var(--color-${c}) 12%, transparent)` }}><Icon name={ic} /></span>
                                <div>
                                    <h3 className="text-lg font-semibold">{t(en, fr)}</h3>
                                    <p className="mt-1 leading-relaxed text-soft">{t(den, dfr)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Part>

            {/* ---------- 3. how it works ---------- */}
            <Part id="fonctionnement" n={3} title={t('How it works', 'Comment ça marche')}
                intro={t('A loop that repeats many times per second, for the whole exam.', 'Une boucle qui se répète plusieurs fois par seconde, pendant tout l’examen.')}>
                <Img src="/img/home/split.webp" alt={t('Left: the island room. Right: the expert’s room.', 'À gauche : la salle sur l’île. À droite : le bureau de l’expert.')} className="aspect-[2/1]" />
                <ol className="mt-4 grid gap-3 md:grid-cols-4">
                    {[
                        ['hand', 'The expert moves a fake probe', 'L’expert bouge une sonde fictive', 'A sensor measures every angle of their hand.', 'Un capteur mesure chaque angle de sa main.'],
                        ['signal', 'The gesture is sent', 'Le geste est envoyé', 'As small numbers, through the connection.', 'Sous forme de petits nombres, par la connexion.'],
                        ['robot', 'OTELO 1 copies it', 'OTELO 1 le reproduit', 'Its motors move the real probe the same way.', 'Ses moteurs bougent la vraie sonde de la même façon.'],
                        ['eye', 'The images come back', 'Les images reviennent', 'The expert sees them live and corrects the gesture.', 'L’expert les voit en direct et corrige son geste.']
                    ].map(([ic, en, fr, den, dfr], i) => (
                        <li key={en} className="box relative p-5">
                            <div className="flex items-center gap-3">
                                <span className="rounded-full bg-cyan px-2.5 py-1 text-xs font-semibold text-on-accent">{i + 1}</span>
                                <Icon name={ic} className="h-5 w-5 text-cyan" />
                            </div>
                            <h3 className="mt-3 font-semibold leading-snug">{t(en, fr)}</h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-soft">{t(den, dfr)}</p>
                            {i < 3 && <Icon name="arrow" className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 rounded-full bg-ink p-1 text-cyan md:block" />}
                        </li>
                    ))}
                </ol>
                <p className="mt-4 text-soft">{t('At the same time, a video call lets the expert talk to the patient and guide the nurse.', 'En même temps, un appel vidéo permet à l’expert de parler au patient et de guider l’infirmière.')}</p>
            </Part>

            {/* ---------- 4. the connection ---------- */}
            <Part id="connexion" n={4} title={t('The connection', 'La connexion')}
                intro={t('The two rooms are linked by a network. Two kinds of data travel, in opposite directions.', 'Les deux salles sont reliées par un réseau. Deux sortes de données voyagent, dans les deux sens.')}>
                <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
                    <Img src="/img/home/link.webp" alt={t('The island, the satellite and the hospital', 'L’île, le satellite et l’hôpital')} className="aspect-[3/2]" />
                    <div className="grid gap-3">
                        <div className="box p-5">
                            <p className="flex items-center gap-2 font-semibold"><Icon name="arrow" className="h-4 w-4 text-cyan" />{t('Hospital → island', 'Hôpital → île')}</p>
                            <p className="mt-1 text-soft">{t('The expert’s gestures: a few numbers, very light.', 'Les gestes de l’expert : quelques nombres, très léger.')}</p>
                        </div>
                        <div className="box p-5">
                            <p className="flex items-center gap-2 font-semibold"><Icon name="arrowL" className="h-4 w-4 text-orange" />{t('Island → hospital', 'Île → hôpital')}</p>
                            <p className="mt-1 text-soft">{t('The ultrasound images, the video and the sound: much heavier.', 'Les images d’échographie, la vidéo et le son : beaucoup plus lourd.')}</p>
                        </div>
                        <div className="box p-5">
                            <p className="font-semibold">{t('Why the delay matters', 'Pourquoi le délai compte')}</p>
                            <p className="mt-1 text-soft">{t('The expert sees what happened a moment ago. The longer the delay, the more slowly they must move.', 'L’expert voit ce qui s’est passé un instant plus tôt. Plus le délai est long, plus il doit bouger lentement.')}</p>
                        </div>
                    </div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {[
                        ['satellite', 'Satellite', 'Satellite', '≈ 1 s', 'Works everywhere: islands, ships, deserts.', 'Marche partout : îles, navires, déserts.', 'The signal goes up to 36 000 km and back.', 'Le signal monte à 36 000 km et redescend.'],
                        ['signal', '4G / 5G / fibre', '4G / 5G / fibre', '≈ 10 ms', 'Only where there is coverage.', 'Seulement là où il y a du réseau.', 'Almost no delay: the exam feels direct.', 'Presque pas de délai : l’examen semble direct.']
                    ].map(([ic, en, fr, d, wen, wfr, nen, nfr]) => (
                        <div key={en} className="box flex items-start gap-4 p-6">
                            <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={ic} /></span>
                            <div className="flex-1">
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <h3 className="text-lg font-semibold">{t(en, fr)}</h3>
                                    <span className="rounded-full bg-cyan/10 px-3 py-1 text-sm font-semibold text-cyan">{t('delay', 'délai')} {d}</span>
                                </div>
                                <p className="mt-2 text-soft">{t(wen, wfr)}</p>
                                <p className="mt-1 text-sm text-mute">{t(nen, nfr)}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </Part>

            {/* ---------- 5. the robot ---------- */}
            <Part id="robot" n={5} title={t('The robot', 'Le robot')}
                intro={t('OTELO 1 stands on a ring placed on the belly. Inside, 6 motors can move the probe in every direction.', 'OTELO 1 repose sur un anneau posé sur le ventre. À l’intérieur, 6 moteurs peuvent bouger la sonde dans toutes les directions.')}>
                <div className="grid gap-6 md:grid-cols-[0.8fr_1.2fr]">
                    <Img src="/img/home/robot.webp" alt="OTELO 1" className="aspect-[4/5] max-md:aspect-[4/3]" />
                    <div className="grid gap-4">
                        {[
                            ['move', '3 translations (it slides)', '3 translations (elle glisse)', [['P1', 'left / right', 'gauche / droite'], ['P2', 'forward / back', 'avant / arrière'], ['P3', 'presses on the skin', 'appuie sur la peau']]],
                            ['rotate', '3 rotations (it turns)', '3 rotations (elle tourne)', [['R1', 'direction of the tilt', 'direction de l’inclinaison'], ['R2', 'how much it tilts', 'combien elle penche'], ['R3', 'spins the probe on itself', 'fait tourner la sonde sur elle-même']]]
                        ].map(([ic, en, fr, rows]) => (
                            <div key={en} className="box p-6">
                                <h3 className="flex items-center gap-2 text-lg font-semibold"><Icon name={ic} className="h-5 w-5 text-cyan" />{t(en, fr)}</h3>
                                <ul className="mt-3 divide-y divide-line">
                                    {rows.map(([j, a, b]) => (
                                        <li key={j} className="flex items-center gap-4 py-2.5">
                                            <span className="w-10 font-semibold text-cyan">{j}</span>
                                            <span className="text-soft">{t(a, b)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                        <div className="box p-6">
                            <h3 className="flex items-center gap-2 text-lg font-semibold"><Icon name="target" className="h-5 w-5 text-cyan" />{t('One fixed point', 'Un point fixe')}</h3>
                            <p className="mt-2 leading-relaxed text-soft">{t('When the probe tilts, it pivots around the point where it touches the skin. So it never slides off or hurts the patient.', 'Quand la sonde penche, elle pivote autour du point où elle touche la peau. Elle ne glisse donc pas et ne blesse pas le patient.')}</p>
                        </div>
                    </div>
                </div>
            </Part>

            {/* ---------- 6. explore ---------- */}
            <Part id="explorer" n={6} title={t('Explore, in this order', 'Explorer, dans cet ordre')}
                intro={t('Each page goes further on one part. You can also use the menu at the top.', 'Chaque page approfondit une partie. Vous pouvez aussi utiliser le menu en haut.')}>
                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        ['/mission', '/img/home/split.webp', 'Simulation', 'Simulation', 'A full remote exam, in 12 steps.', 'Un examen à distance complet, en 12 étapes.'],
                        ['/build', '/img/home/bench.webp', 'The robot', 'Le robot', 'Every part, built up one by one in 3D, and real photos.', 'Chaque pièce, assemblée une par une en 3D, et de vraies photos.'],
                        ['/lab', '/img/home/room.webp', 'Try it', 'Essayer', 'Move the 6 motors yourself, and find the singularity.', 'Bougez vous-même les 6 moteurs, et trouvez la singularité.']
                    ].map(([to, img, en, fr, den, dfr], i) => (
                        <Link key={to} to={to} className="box group overflow-hidden p-0 transition-colors hover:border-cyan">
                            <div className="aspect-[16/10] overflow-hidden"><img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                            <div className="p-5">
                                <p className="text-sm font-medium text-cyan">{t('Page', 'Page')} {i + 1}</p>
                                <h3 className="mt-1 flex items-center justify-between text-xl font-semibold">{t(en, fr)}<Icon name="arrow" className="h-5 w-5 text-cyan transition-transform group-hover:translate-x-1" /></h3>
                                <p className="mt-1.5 text-soft">{t(den, dfr)}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </Part>
        </main>
    );
}
