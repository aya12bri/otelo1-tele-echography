import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { useLang } from '../lib/i18n.jsx';
import { useTheme, setTheme } from '../lib/theme.js';
import { PAGES, GROUPS, groupOf } from '../data/pages.js';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';
import Search from './Search.jsx';

function ThemeButton() {
    const theme = useTheme();
    const { t } = useLang();
    const light = theme === 'light';
    return (
        <button onClick={() => setTheme(light ? 'dark' : 'light')} className="nav-icon w-11"
            aria-label={light ? t('Switch to dark mode', 'Passer en mode sombre') : t('Switch to light mode', 'Passer en mode clair')}
            title={light ? t('Dark mode', 'Mode sombre') : t('Light mode', 'Mode clair')}>
            <Icon name={light ? 'moon' : 'sun'} className="h-[1.15rem] w-[1.15rem]" />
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

    return (
        <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-5">
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn btn-sm btn-primary">{t('Skip to content', 'Aller au contenu')}</a>
            <nav className={`nav-shell relative mx-auto flex h-16 max-w-[1320px] items-center gap-3 rounded-2xl pl-3 pr-2 transition-shadow duration-500 ${scrolled || open ? 'shadow-2xl' : ''}`}>
                <Link to="/" className="group flex flex-none items-center gap-3 rounded-xl pr-2" aria-label="OTELO 1">
                    <Logo className="h-10 w-10 transition-transform duration-500 group-hover:scale-105" />
                    <span className="leading-none">
                        <span className="block font-display text-[1.25rem] font-extrabold tracking-[-0.01em] text-fg">OTELO 1</span>
                        <span className="mt-1 block text-[0.72rem] font-medium text-soft max-sm:hidden">{t('Tele-echography robot', 'Robot de télé-échographie')}</span>
                    </span>
                </Link>
                <ul className="nav-seg absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full p-1 lg:flex">
                    {GROUPS.map(l => {
                        const isActive = groupOf(loc.pathname) === l.to;
                        return (
                            <li key={l.to}>
                                <Link to={l.to} aria-current={isActive ? 'page' : undefined}
                                    className={`block whitespace-nowrap rounded-full px-5 py-2 text-[0.95rem] font-semibold transition-colors ${isActive ? '' : 'text-soft hover:bg-fg/5 hover:text-fg'}`}>
                                    {t(l.en, l.fr)}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                <div className="ml-auto flex items-center gap-0.5">
                    <button onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} className="nav-icon gap-1.5 px-3" aria-label={t('Passer en français', 'Switch to English')}>
                        <Icon name="globe" className="h-[1.1rem] w-[1.1rem]" /><span className="text-[0.9rem] font-semibold">{lang === 'fr' ? 'EN' : 'FR'}</span>
                    </button>
                    <Search />
                    <ThemeButton />
                    <button className={`nav-icon w-11 ${open ? 'text-cyan' : ''}`} onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="site-menu" aria-label={t('All pages', 'Toutes les pages')} title={t('All pages', 'Toutes les pages')}>
                        <Icon name={open ? 'x' : 'grid'} className="h-[1.1rem] w-[1.1rem]" />
                    </button>
                </div>
            </nav>
            {open && (
                <div id="site-menu" className="nav-shell mx-auto mt-2 max-h-[calc(100dvh-6rem)] max-w-[1320px] overflow-y-auto rounded-2xl">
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
