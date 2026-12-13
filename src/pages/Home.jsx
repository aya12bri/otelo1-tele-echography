import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { Magnetic } from '../components/fx.jsx';
import Story from '../components/Story.jsx';
import { lenis } from '../App.jsx';

/* the visit, in order */
const PATH = [
    { to: '/otelo', icon: 'robot', en: ['What is OTELO 1?', 'The idea, for whom, who does what.'], fr: ['C’est quoi OTELO 1 ?', 'L’idée, pour qui, qui fait quoi.'] },
    { to: '/how', icon: 'sliders', en: ['How it works', '3 translations, 3 rotations, one fixed point.'], fr: ['Comment ça marche', '3 translations, 3 rotations, un point fixe.'] },
    { to: '/mission', icon: 'island', en: ['Simulation', 'A full remote exam, step by step.'], fr: ['Simulation', 'Un examen à distance complet, pas à pas.'] },
    { to: '/build', icon: 'wrench', en: ['Inside the robot', 'Every part, taken apart in 3D.'], fr: ['À l’intérieur', 'Chaque pièce, démontée en 3D.'] },
    { to: '/lab', icon: 'move', en: ['Try it', 'Move it in every direction, find the singularity.'], fr: ['Essayer', 'Bougez-le dans tous les sens, trouvez la singularité.'] }
];

export default function Home() {
    const { lang, t } = useLang();
    useTitle('Tele-echography robot, in 3D', 'Robot de télé-échographie, en 3D');
    const [booted, setBooted] = useState(false);
    useEffect(() => { const id = setTimeout(() => setBooted(true), 60); return () => clearTimeout(id); }, []);
    const go = (id) => { const el = document.getElementById(id); if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView({ behavior: 'smooth' }); };

    const hero = (
        <div className="flex min-h-[100svh] items-end pb-12 pt-28 md:items-center md:pb-0">
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-ink via-ink/85 to-transparent md:hidden" />
                <div className={`box relative max-w-[44rem] p-7 md:p-10 transition-all duration-[1400ms] ease-out-expo ${booted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
                    <h1 className="text-[clamp(2.1rem,3.7vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.01em]">
                        <span>{t('The expert is far away.', 'L’expert est loin.')}</span><br />
                        <span className="hero-accent">{t('Their hands are here.', 'Ses mains sont ici.')}</span>
                    </h1>
                    <p className="mt-5 max-w-lg text-[1.08rem] leading-relaxed text-soft">{t('OTELO 1 is a small robot that holds an ultrasound probe on the patient. A doctor in another city moves it, live.', 'OTELO 1 est un petit robot qui tient une sonde d’échographie sur le patient. Un médecin dans une autre ville le bouge, en direct.')}</p>
                    <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                        <Magnetic><button className="btn btn-primary btn-hero" onClick={() => go('path')}>{t('Discover', 'Découvrir')}<Icon name="down" className="h-4 w-4" /></button></Magnetic>
                        <Link to="/mission" className="group inline-flex items-center gap-3.5 font-medium text-fg">
                            <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-fg/80 transition-all group-hover:scale-105 group-hover:border-cyan group-hover:text-cyan"><Icon name="play" className="ml-0.5 h-4 w-4" /></span>
                            <span className="text-[1.05rem] transition-colors group-hover:text-cyan">{t('Simulation', 'Simulation')}</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );

    const L = lang === 'fr' ? 'fr' : 'en';
    const path = (
        <div className="flex min-h-[100svh] items-center py-28">
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div className="box max-w-2xl p-7 md:p-9">
                    <h2 className="text-[clamp(1.8rem,3.2vw,2.6rem)] font-semibold leading-[1.08]">{t('Discover OTELO 1 in 5 steps', 'Découvrez OTELO 1 en 5 étapes')}</h2>
                    <p className="mt-3 text-soft">{t('Follow them in order. Each one takes a minute.', 'Suivez-les dans l’ordre. Chacune prend une minute.')}</p>
                    <ol className="mt-7 grid gap-3">
                        {PATH.map((p, i) => (
                            <li key={p.to}>
                                <Link to={p.to} className="box-row group flex items-center gap-4 px-4 py-3.5">
                                    <span className="rounded-full bg-cyan px-2.5 py-1 text-xs font-semibold text-on-accent">{t('Step', 'Étape')} {i + 1}</span>
                                    <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={p.icon} className="h-5 w-5" /></span>
                                    <span className="flex-1">
                                        <span className="block text-lg font-semibold leading-tight transition-colors group-hover:text-cyan">{p[L][0]}</span>
                                        <span className="block text-sm text-soft">{p[L][1]}</span>
                                    </span>
                                    <Icon name="arrow" className="h-5 w-5 text-soft transition-all group-hover:translate-x-1 group-hover:text-cyan" />
                                </Link>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </div>
    );

    const chapters = [
        { id: 'hero', shot: 'hero', off: 0.25, spin: 0.12, parallax: true, anim: 'exam', render: hero },
        { id: 'path', shot: 'end', off: 0.28, spin: 0.15, anim: 'exam', dim: 0.35, render: path }
    ];
    return <Story chapters={chapters} heroDim />;
}
