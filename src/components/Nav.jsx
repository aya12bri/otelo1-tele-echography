import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { useLang } from '../lib/i18n.jsx';
import { useTheme, setTheme } from '../lib/theme.js';
import { PAGES, GROUPS, groupOf } from '../data/pages.js';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';

function ThemeButton() {
    const theme = useTheme();
    const { t } = useLang();
    const light = theme === 'light';
    return (
        <button onClick={() => setTheme(light ? 'dark' : 'light')} className="chip h-9 w-9 justify-center p-0"
            aria-label={light ? t('Switch to dark mode', 'Passer en mode sombre') : t('Switch to light mode', 'Passer en mode clair')}
            title={light ? t('Dark mode', 'Mode sombre') : t('Light mode', 'Mode clair')}>
            <Icon name={light ? 'moon' : 'sun'} className="h-4 w-4" />
        </button>
    );
}

export default function Nav() {
    const { lang, setLang, t } = useLang();
    const [scrolled, setScrolled] = useState(false);
    const [open, setOpen] = useState(false);
    const loc = useLocation();
    useEffect(() => setOpen(false), [loc.pathname]);
    useEffect(() => {
        const on = () => setScrolled(window.scrollY > 24);
        on();
        window.addEventListener('scroll', on, { passive: true });
        return () => window.removeEventListener('scroll', on);
    }, []);
    useEffect(() => {
        document.body.style.overflow = open ? 'hidden' : '';
        const k = e => e.key === 'Escape' && setOpen(false);
        if (open) addEventListener('keydown', k);
        return () => removeEventListener('keydown', k);
    }, [open]);
    const solid = scrolled || open || ['/lab', '/mission', '/build', '/singularity'].includes(loc.pathname);

    return (
        <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid ? 'bg-ink/75 backdrop-blur-xl border-b border-line' : 'border-b border-transparent'}`}>
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn btn-sm btn-primary">{t('Skip to content', 'Aller au contenu')}</a>
            <nav className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-5 md:px-8">
                <Link to="/" className="group flex flex-none items-center gap-3" aria-label="OTELO 1">
                    <Logo className="h-8 w-8 transition-transform duration-500 group-hover:rotate-[-8deg]" />
                    <span className="font-display text-[1.05rem] font-semibold tracking-tight">OTELO<span className="ml-1 text-cyan">1</span></span>
                </Link>
                <ul className="ml-auto hidden items-center gap-0.5 lg:flex">
                    {GROUPS.map(l => {
                        const isActive = groupOf(loc.pathname) === l.to;
                        return (
                            <li key={l.to}>
                                <Link to={l.to} aria-current={isActive ? 'page' : undefined}
                                    className={`relative rounded-full px-3.5 py-2 text-sm transition-colors ${isActive ? 'text-fg' : 'text-soft hover:text-fg'}`}>
                                    {t(l.en, l.fr)}
                                    {isActive && <span className="absolute inset-x-3.5 -bottom-0.5 h-px bg-cyan shadow-[0_0_12px_var(--color-cyan)]" />}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                <div className="ml-auto flex items-center gap-2 lg:ml-3">
                    <button onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} className="chip h-9 px-3" aria-label={t('Passer en français', 'Switch to English')}>
                        <Icon name="globe" className="h-4 w-4" />{lang === 'fr' ? 'EN' : 'FR'}
                    </button>
                    <ThemeButton />
                    <button className={`chip h-9 px-3 ${open ? 'on' : ''}`} onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="site-menu">
                        <Icon name={open ? 'x' : 'grid'} className="h-4 w-4" /><span className="max-sm:hidden">{t('Explore', 'Explorer')}</span>
                    </button>
                </div>
            </nav>
            {open && (
                <div id="site-menu" className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-ink/95 backdrop-blur-xl">
                    <div className="mx-auto max-w-[1200px] px-5 py-8 md:px-8 md:py-12">
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {GROUPS.map((g, i) => (
                                <li key={g.to} style={{ animation: `fadeUp .45s ${i * 0.05}s both` }}>
                                    <p className="flex items-center gap-2 font-display text-lg font-semibold text-fg">
                                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={g.icon} className="h-5 w-5" /></span>{t(g.en, g.fr)}
                                    </p>
                                    <ul className="mt-3 grid gap-2">
                                        {PAGES.filter(p => p.group === g.to).map(l => (
                                            <li key={l.to}>
                                                <NavLink to={l.to} end className={({ isActive }) => `group flex items-center justify-between rounded-xl border px-4 py-3 transition-colors ${isActive ? 'border-cyan/60 bg-cyan/[0.07]' : 'border-line bg-fg/[0.025] hover:border-cyan/40'}`}>
                                                    <span><span className="block font-medium text-fg">{t(l.en, l.fr)}</span><span className="block text-xs text-mute">{t(l.den, l.dfr)}</span></span>
                                                    <Icon name={l.icon} className="h-4 w-4 text-mute group-hover:text-cyan" />
                                                </NavLink>
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
        </header>
    );
}
