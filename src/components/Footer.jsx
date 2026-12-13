import { Link } from 'react-router';
import { useLang } from '../lib/i18n.jsx';
import Logo from './Logo.jsx';
import { LINKS } from './Nav.jsx';

export default function Footer() {
    const { t } = useLang();
    return (
        <footer className="relative z-10 border-t border-line bg-ink">
            <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
                <div>
                    <div className="flex items-center gap-3">
                        <Logo className="h-9 w-9" />
                        <span className="font-display text-lg font-semibold">OTELO<span className="ml-1 text-cyan">1</span></span>
                    </div>
                    <p className="mt-5 max-w-md text-sm leading-relaxed text-mute">
                        {t('An interactive guide to OTELO 1, a 6-motor tele-echography robot. Student project, Medical Robotics, M2 MARS / EMINENT, Polytech Orléans, Université d’Orléans.',
                           'Un guide interactif d’OTELO 1, un robot de télé-échographie à 6 moteurs. Projet étudiant, robotique médicale, M2 MARS / EMINENT, Polytech Orléans, Université d’Orléans.')}
                    </p>
                </div>
                <div>
                    <p className="kicker text-mute before:hidden">{t('Explore', 'Explorer')}</p>
                    <ul className="mt-5 space-y-3 text-sm">
                        {LINKS.map(l => <li key={l.to}><Link className="text-soft hover:text-cyan" to={l.to}>{t(l.en, l.fr)}</Link></li>)}
                    </ul>
                </div>
                <div>
                    <p className="kicker text-mute before:hidden">{t('Resources', 'Ressources')}</p>
                    <ul className="mt-5 space-y-3 text-sm">
                        <li><a className="text-soft hover:text-cyan" href="/docs/otelo1-report.pdf">{t('Group report (PDF)', 'Rapport du groupe (PDF)')}</a></li>
                        <li><Link className="text-soft hover:text-cyan" to="/learn#resources">{t('MATLAB code & references', 'Code MATLAB et références')}</Link></li>
                        <li><a className="text-soft hover:text-cyan" href="https://ayabriksine.com">Aya Briksine · portfolio</a></li>
                    </ul>
                </div>
            </div>
            <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-2 border-t border-line px-5 py-6 text-xs text-mute md:flex-row md:px-8">
                <span>© {new Date().getFullYear()} Aya Briksine {t('and the OTELO 1 student team', 'et l’équipe étudiante OTELO 1')}</span>
                <span className="mono">React · Three.js · R3F · GSAP · {t('kinematics computed live', 'cinématique calculée en direct')}</span>
            </div>
        </footer>
    );
}
