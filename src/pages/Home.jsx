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
                <div className={`relative max-w-3xl transition-all duration-[1400ms] ease-out-expo ${booted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
                    <h1 className="text-[clamp(2.6rem,5.4vw,5.2rem)] font-semibold leading-[1.02] tracking-[-0.01em]">
                        <span className="md:whitespace-nowrap">{t('The expert is far away.', 'L’expert est loin.')}</span><br />
                        <span className="hero-accent md:whitespace-nowrap">{t('Their hands are here.', 'Ses mains sont ici.')}</span>
                    </h1>
                    <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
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
                <div className="max-w-2xl">
                    <h2 className="text-[clamp(2rem,4.2vw,3.4rem)] font-semibold leading-[1.05]">{t('Discover OTELO 1 in 5 steps', 'Découvrez OTELO 1 en 5 étapes')}</h2>
                    <ol className="mt-10 border-t border-fg/15">
                        {PATH.map((p, i) => (
                            <li key={p.to} className="border-b border-fg/15">
                                <Link to={p.to} className="group flex items-center gap-5 py-5 transition-colors">
                                    <span className="w-8 font-display text-xl font-semibold text-cyan">{i + 1}</span>
                                    <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-cyan/10 text-cyan transition-colors group-hover:bg-cyan group-hover:text-ink"><Icon name={p.icon} className="h-5 w-5" /></span>
                                    <span className="flex-1">
                                        <span className="block text-xl font-semibold transition-colors group-hover:text-cyan">{p[L][0]}</span>
                                        <span className="block text-soft">{p[L][1]}</span>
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
