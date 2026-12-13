import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const Ctx = createContext({ lang: 'en', setLang: () => {}, t: (en) => en });

export function LangProvider({ children }) {
    const [lang, setLangState] = useState(() => document.documentElement.lang === 'fr' ? 'fr' : 'en');
    const setLang = useCallback(l => {
        setLangState(l);
        document.documentElement.lang = l;
        try { localStorage.setItem('otelo-lang', l); } catch (e) { /* private mode */ }
    }, []);
    const t = useCallback((en, fr) => (lang === 'fr' && fr !== undefined ? fr : en), [lang]);
    return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** pick a value from { en, fr } */
export const pick = (o, lang) => (o && typeof o === 'object' && 'en' in o ? (lang === 'fr' ? o.fr : o.en) : o);

export function useTitle(en, fr) {
    const { lang } = useLang();
    useEffect(() => {
        document.title = (lang === 'fr' ? fr : en) + ' · OTELO 1';
    }, [lang, en, fr]);
}

/** number formatting with the right decimal separator */
export function fmt(v, d = 1, lang = 'en') {
    const s = Number(v).toFixed(d);
    return lang === 'fr' ? s.replace('.', ',') : s;
}
