import { Link, useLocation } from 'react-router';
import Icon from './Icon.jsx';
import { PAGES, GROUPS } from '../data/pages.js';
import { useLang } from '../lib/i18n.jsx';
import Logo from './Logo.jsx';

export default function Footer() {
    const { t } = useLang();
    const loc = useLocation();
    const i = PAGES.findIndex(p => p.to === loc.pathname);
    const prev = i > 0 ? PAGES[i - 1] : null;
    const next = i >= 0 ? PAGES[(i + 1) % PAGES.length] : PAGES[0];
    return (
        <footer className="relative z-10 border-t border-line bg-ink">
            <div className="mx-auto grid max-w-[1400px] gap-3 px-5 pt-10 md:grid-cols-2 md:px-8">
                {prev ? (
                    <Link to={prev.to} className="group flex items-center gap-4 rounded-2xl border border-line bg-fg/[0.02] p-5 transition-colors hover:border-cyan/40">
                        <Icon name="arrowL" className="h-5 w-5 text-mute transition-transform group-hover:-translate-x-1" />
                        <span><span className="mono block text-[0.68rem] uppercase tracking-[0.18em] text-mute">{t('Previous', 'Précédent')}</span><span className="font-display text-lg font-semibold">{t(prev.en, prev.fr)}</span></span>
                    </Link>
                ) : <span className="max-md:hidden" />}
                <Link to={next.to} className="group flex items-center justify-end gap-4 rounded-2xl border border-cyan/30 bg-cyan/[0.05] p-5 text-right transition-colors hover:border-cyan/60">
                    <span><span className="mono block text-[0.68rem] uppercase tracking-[0.18em] text-cyan">{t('Next', 'Suivant')}</span><span className="font-display text-lg font-semibold">{t(next.en, next.fr)}</span><span className="block text-sm text-mute">{t(next.den, next.dfr)}</span></span>
                    <Icon name="arrow" className="h-5 w-5 text-cyan transition-transform group-hover:translate-x-1" />
                </Link>
            </div>
            <div className="mx-auto max-w-[1400px] px-5 pt-12 md:px-8">
                <a href="https://ayabriksine.com" target="_blank" rel="noopener" className="group relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-line bg-fg/[0.03] p-6 transition-colors hover:border-cyan/50 md:flex-row md:items-center md:p-8">
                    <svg aria-hidden="true" viewBox="0 0 200 200" className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 text-cyan/15">
                        {[30, 55, 80, 105].map(r => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="1.2" />)}
                    </svg>
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-cyan/15 font-display text-xl font-semibold text-cyan">AB</span>
                    <span className="relative flex-1">
                        <span className="block text-sm text-mute">{t('This website was designed and built by', 'Ce site a été conçu et développé par')}</span>
                        <span className="mt-1 block font-display text-2xl font-semibold md:text-3xl">Aya Briksine</span>
                        <span className="mt-2 block max-w-2xl text-sm leading-relaxed text-soft">{t('Solo work: design, 3D model, simulations and code. The robot study itself is a group project.', 'Travail personnel : design, modèle 3D, simulations et code. L’étude du robot reste un projet de groupe.')}</span>
                    </span>
                    <span className="relative inline-flex items-center gap-2 self-start rounded-full border border-cyan/40 px-5 py-2.5 text-sm font-medium text-cyan transition-colors group-hover:bg-cyan group-hover:text-ink md:self-center">
                        {t('See my portfolio', 'Voir mon portfolio')}
                        <Icon name="arrow" className="h-4 w-4" />
                    </span>
                </a>
            </div>
            <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
                <div>
                    <div className="flex items-center gap-3">
                        <Logo className="h-9 w-9" />
                        <span className="font-display text-lg font-semibold">OTELO<span className="ml-1 text-cyan">1</span></span>
                    </div>
                    <p className="mt-5 max-w-md text-sm leading-relaxed text-mute">
                        {t('Student project · Polytech Orléans', 'Projet étudiant · Polytech Orléans')}
                    </p>
                </div>
                <div>
                    <p className="kicker text-mute before:hidden">{t('Explore', 'Explorer')}</p>
                    <ul className="mt-5 space-y-3 text-sm">
                        {GROUPS.map(l => <li key={l.to}><Link className="text-soft hover:text-cyan" to={l.to}>{t(l.en, l.fr)}</Link></li>)}
                    </ul>
                </div>
                <div>
                    <p className="kicker text-mute before:hidden">{t('Resources', 'Ressources')}</p>
                    <ul className="mt-5 space-y-3 text-sm">
                        <li><a className="text-soft hover:text-cyan" href="/docs/otelo1-report.pdf">{t('Group report (PDF)', 'Rapport du groupe (PDF)')}</a></li>
                        <li><a className="text-soft hover:text-cyan" href="https://ayabriksine.com">Aya Briksine · portfolio</a></li>
                    </ul>
                </div>
            </div>
            <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-2 border-t border-line px-5 py-6 text-xs text-mute md:flex-row md:px-8">
                <span>© {new Date().getFullYear()} Aya Briksine {t('and the OTELO 1 student team', 'et l’équipe étudiante OTELO 1')}</span>
                <span>{t('Website by', 'Site réalisé par')} <a className="text-soft hover:text-cyan" href="https://ayabriksine.com">Aya Briksine</a></span>
                
            </div>
        </footer>
    );
}
