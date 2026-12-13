import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { useLang } from '../lib/i18n.jsx';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';

export const LINKS = [
    { to: '/', en: 'Story', fr: 'Histoire' },
    { to: '/lab', en: '3D Lab', fr: 'Labo 3D' },
    { to: '/learn', en: 'Learn', fr: 'Comprendre' },
    { to: '/robot', en: 'Real robot', fr: 'Robot réel' },
    { to: '/quiz', en: 'Quiz', fr: 'Quiz' }
];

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
    useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
    const lab = loc.pathname === '/lab';

    return (
        <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || lab || open ? 'bg-ink/70 backdrop-blur-xl border-b border-line' : 'border-b border-transparent'}`}>
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn btn-sm btn-primary">{t('Skip to content', 'Aller au contenu')}</a>
            <nav className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-5 md:px-8">
                <Link to="/" className="group flex items-center gap-3" aria-label="OTELO 1">
                    <Logo className="h-8 w-8 transition-transform duration-500 group-hover:rotate-[-8deg]" />
                    <span className="font-display text-[1.05rem] font-semibold tracking-tight">OTELO<span className="ml-1 text-cyan">1</span></span>
                    <span className="hidden mono text-[0.65rem] tracking-[0.2em] text-mute lg:inline">// TELE-ECHOGRAPHY</span>
                </Link>
                <ul className="ml-auto hidden items-center gap-1 md:flex">
                    {LINKS.map(l => (
                        <li key={l.to}>
                            <NavLink to={l.to} end className={({ isActive }) =>
                                `relative rounded-full px-4 py-2 text-sm transition-colors ${isActive ? 'text-white' : 'text-soft hover:text-white'}`}>
                                {({ isActive }) => (<>
                                    {t(l.en, l.fr)}
                                    {isActive && <span className="absolute inset-x-4 -bottom-0.5 h-px bg-cyan shadow-[0_0_12px_#4de8ff]" />}
                                </>)}
                            </NavLink>
                        </li>
                    ))}
                </ul>
                <div className="ml-auto flex items-center gap-2 md:ml-2">
                    <button onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} className="chip h-9 px-3" aria-label={t('Passer en français', 'Switch to English')}>
                        <Icon name="globe" className="h-4 w-4" />{lang === 'fr' ? 'EN' : 'FR'}
                    </button>
                    {!lab && <Link to="/lab" className="btn btn-primary btn-sm hidden lg:inline-flex">{t('Launch 3D Lab', 'Ouvrir le labo 3D')}<Icon name="arrow" className="h-4 w-4" /></Link>}
                    <button className="chip h-9 w-9 justify-center p-0 md:hidden" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Menu">
                        <Icon name={open ? 'x' : 'menu'} className="h-4 w-4" />
                    </button>
                </div>
            </nav>
            {open && (
                <div className="md:hidden h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-ink/95 px-6 pt-8 backdrop-blur-xl">
                    <ul className="space-y-1">
                        {LINKS.map((l, i) => (
                            <li key={l.to} style={{ animation: `fadeUp .5s ${i * 0.05}s both` }}>
                                <NavLink to={l.to} end className={({ isActive }) => `flex items-center justify-between border-b border-line py-5 font-display text-3xl ${isActive ? 'text-cyan' : 'text-white'}`}>
                                    {t(l.en, l.fr)}<Icon name="arrow" className="h-6 w-6 opacity-50" />
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </header>
    );
}
