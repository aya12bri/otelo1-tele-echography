import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useLang } from '../lib/i18n.jsx';
import { PAGES, GROUPS } from '../data/pages.js';
import Icon from './Icon.jsx';

const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* quick page search: button in the nav, Ctrl/⌘+K or "/" to open */
export default function Search() {
    const { t } = useLang();
    const nav = useNavigate();
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState('');
    const [sel, setSel] = useState(0);
    const input = useRef(null);

    useEffect(() => {
        const k = e => {
            const typing = /input|textarea|select/i.test(e.target.tagName);
            if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setOpen(true); }
            else if (e.key === 'Escape') setOpen(false);
        };
        addEventListener('keydown', k);
        return () => removeEventListener('keydown', k);
    }, []);
    useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);

    const items = useMemo(() => PAGES.map(p => {
        const g = GROUPS.find(x => x.to === p.group);
        return { to: p.to, title: t(p.en, p.fr), desc: t(p.den, p.dfr), group: g ? t(g.en, g.fr) : '', icon: p.icon,
            hay: norm([p.en, p.fr, p.den, p.dfr, g?.en, g?.fr].join(' ')) };
    }), [t]);
    const res = useMemo(() => { const w = norm(q).split(/\s+/).filter(Boolean); return items.filter(i => w.every(x => i.hay.includes(x))); }, [q, items]);
    const go = i => { if (!i) return; setOpen(false); nav(i.to); };

    return <>
        <button className="nav-icon w-11" onClick={() => setOpen(true)} aria-label={t('Search', 'Rechercher')} title={t('Search (Ctrl K)', 'Rechercher (Ctrl K)')}>
            <Icon name="search" className="h-[1.15rem] w-[1.15rem]" />
        </button>
        {open && (
            <div className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/70 px-4 pt-[14vh] backdrop-blur-md" onMouseDown={e => e.target === e.currentTarget && setOpen(false)}>
                <div role="dialog" aria-modal="true" aria-label={t('Search', 'Rechercher')} className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-ink shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)]" style={{ animation: 'fadeUp .25s both' }}>
                    <div className="flex items-center gap-3 border-b border-line px-5">
                        <Icon name="search" className="h-5 w-5 flex-none text-cyan" />
                        <input ref={input} value={q} onChange={e => { setQ(e.target.value); setSel(0); }}
                            onKeyDown={e => {
                                if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, res.length - 1)); }
                                else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
                                else if (e.key === 'Enter') go(res[sel]);
                            }}
                            placeholder={t('Search a page…', 'Chercher une page…')} aria-label={t('Search a page', 'Chercher une page')}
                            className="h-16 w-full bg-transparent text-lg text-fg outline-none placeholder:text-soft" />
                        <kbd className="hidden rounded-md border border-line px-2 py-0.5 text-xs text-soft sm:block">Esc</kbd>
                    </div>
                    <ul className="max-h-[50vh] overflow-y-auto p-2">
                        {res.length === 0 && <li className="px-4 py-6 text-center text-soft">{t('No page matches. Try “robot” or “3D”.', 'Aucune page trouvée. Essayez « robot » ou « 3D ».')}</li>}
                        {res.map((i, k) => (
                            <li key={i.to}>
                                <button onMouseEnter={() => setSel(k)} onClick={() => go(i)}
                                    className={`flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition-colors ${k === sel ? 'bg-cyan/10' : ''}`}>
                                    <span className={`grid h-10 w-10 flex-none place-items-center rounded-lg ${k === sel ? 'bg-cyan/20 text-cyan' : 'bg-fg/5 text-soft'}`}><Icon name={i.icon} className="h-5 w-5" /></span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium text-fg">{i.title}</span>
                                        <span className="block truncate text-sm text-soft">{i.desc}</span>
                                    </span>
                                    <span className="hidden text-xs text-soft sm:block">{i.group}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        )}
    </>;
}
