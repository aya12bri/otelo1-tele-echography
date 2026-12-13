import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams, Link } from 'react-router';
import html from '../content/learn.html?raw';
import Stage from '../three/Stage.jsx';
import { createDirector, createTelemetry, SHOTS } from '../three/director.js';
import { PRESETS } from '../three/otelo.js';
import { mountLearn } from '../lib/learnMount.js';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { StatusPill, useTelemetry, Callouts } from '../components/hud.jsx';
import { lenis } from '../App.jsx';
import { useTheme } from '../lib/theme.js';
import './learn.css';

const TOC = [
    ['why', 'The need', 'Le besoin'],
    ['history', 'History', 'Historique'],
    ['anatomy', 'Anatomy', 'Anatomie'],
    ['model', 'Geometric model', 'Modèle géométrique'],
    ['jacobian', 'Jacobian', 'Jacobienne'],
    ['singularity', 'Singularities', 'Singularités'],
    ['limits', 'Pros & limits', 'Atouts & limites'],
    ['glossary', 'Glossary', 'Lexique'],
    ['resources', 'Resources', 'Ressources']
];
const NAMES = ['P1', 'P2', 'R1', 'R2', 'R3', 'P3'];
const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

function readLevel(p) {
    const u = p.get('level');
    if (u === 'eng' || u === 'simple') return u;
    try { return localStorage.getItem('otelo-level') || 'simple'; } catch (e) { return 'simple'; }
}

export default function Learn() {
    const { lang, t } = useLang();
    useTitle('Understand OTELO 1', 'Comprendre OTELO 1');
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const [level, setLevelState] = useState(() => readLevel(params));
    const [active, setActive] = useState('why');
    const [slot, setSlot] = useState(null);
    const [near, setNear] = useState(false);
    const rootRef = useRef(null);
    const api = useRef(null);
    const levelRef = useRef(level);
    const poseRef = useRef(PRESETS.report.slice());

    const director = useMemo(() => createDirector({
        shot: SHOTS.wide, scene: 'studio', q: PRESETS.rest.slice(), anim: null, telRate: 0.1, calloutsOn: true,
        show: { axes: true, beam: true, cone: false, frames: false, patient: true, housing: true, rcm: true }
    }), []);
    const telemetry = useMemo(createTelemetry, []);
    const tel = useTelemetry(telemetry);
    const [hl, setHl] = useState(-1);
    const hlTimer = useRef();

    const setLevel = l => {
        setLevelState(l); levelRef.current = l;
        try { localStorage.setItem('otelo-level', l); } catch (e) { /* */ }
        director.goto(l === 'eng' ? poseRef.current : PRESETS.rest);
    };

    // mount the imperative article logic once
    useEffect(() => {
        const root = rootRef.current;
        const scrollToStage = () => {
            const st = root.querySelector('#learn-stage');
            if (!st) return;
            const r = st.getBoundingClientRect();
            if (r.top > 70 && r.bottom < innerHeight) return;
            if (lenis) lenis.scrollTo(st, { offset: -(innerHeight - st.offsetHeight) / 2 }); else st.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
        api.current = mountLearn(root, {
            lang,
            onPose(q, tween) {
                poseRef.current = q;
                if (levelRef.current !== 'eng') return;
                if (tween) director.goto(q); else { director.stop(); director.qTarget = null; director.q = q; }
            },
            onJoint(j) {
                scrollToStage();
                setNear(true);
                director.play('wiggle', { joint: j, from: director.q.slice() });
                director.highlight = j; setHl(j);
                clearTimeout(hlTimer.current);
                hlTimer.current = setTimeout(() => { director.highlight = -1; setHl(-1); api.current && api.current.clearJoint(); }, 4200);
            },
            onAnim(a) {
                scrollToStage();
                setNear(true);
                director.show = { ...director.show, axes: true, rcm: true };
                director.fly('rcm');
                director.play(a);
                setTimeout(() => director.fly('wide'), 6000);
            },
            onNavigate: href => navigate(href)
        });
        setSlot(root.querySelector('#learn-stage'));
        return () => { api.current && api.current.destroy(); api.current = null; clearTimeout(hlTimer.current); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const theme = useTheme();
    useEffect(() => { api.current && api.current.setLang(lang); }, [lang]);
    useEffect(() => { api.current && api.current.redraw(); }, [theme]);
    useEffect(() => { requestAnimationFrame(() => api.current && api.current.redraw()); }, [level]);

    // load the 3D viewer only when the reader gets close to it
    useEffect(() => {
        if (!slot || near) return;
        const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '600px' });
        io.observe(slot);
        return () => io.disconnect();
    }, [slot, near]);

    // contents: highlight the current chapter
    useEffect(() => {
        const els = TOC.map(([id]) => document.getElementById(id)).filter(Boolean);
        const onScroll = () => {
            let cur = els[0];
            els.forEach(c => { if (c.getBoundingClientRect().top < innerHeight * 0.35) cur = c; });
            if (cur) setActive(cur.id);
        };
        onScroll();
        addEventListener('scroll', onScroll, { passive: true });
        return () => removeEventListener('scroll', onScroll);
    }, []);

    const go = (e, id) => {
        e.preventDefault();
        const el = document.getElementById(id);
        if (!el) return;
        history.replaceState(null, '', '#' + id);
        if (lenis) lenis.scrollTo(el, { offset: -90 }); else el.scrollIntoView({ behavior: 'smooth' });
    };

    const LevelSwitch = ({ className = '' }) => (
        <div className={`inline-flex rounded-full border border-fg/10 bg-fg/[0.03] p-1 ${className}`} role="group" aria-label={t('Level', 'Niveau')}>
            {[['simple', 'bulb', 'Beginner', 'Débutant'], ['eng', 'code', 'Engineer', 'Ingénieur']].map(([k, ic, en, fr]) => (
                <button key={k} type="button" onClick={() => setLevel(k)} aria-pressed={level === k}
                    className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8rem] font-medium transition-colors ${level === k ? 'bg-cyan text-on-accent shadow-[0_0_24px_-4px_rgb(77_232_255/0.7)]' : 'text-soft hover:text-fg'}`}>
                    <Icon name={ic} className="h-3.5 w-3.5" stroke={2} />{t(en, fr)}
                </button>
            ))}
        </div>
    );

    return (
        <main id="main" className="relative">
            {/* header */}
            <header className="relative overflow-hidden border-b border-fg/5 pb-14 pt-36 max-sm:pt-28">
                <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
                <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-cyan/10 blur-[120px]" />
                <div className="relative mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-cyan">{t('Understand everything', 'Tout comprendre')}</p>
                    <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.6rem)] font-semibold leading-[1.02] tracking-tight">
                        {t('How ', 'Comment fonctionne ')}<span className="text-gradient">OTELO 1</span>{t(' works', '')}
                    </h1>
                    <p className="mt-6 max-w-2xl text-lg leading-relaxed text-soft">
                        {t('From the medical need to the equations. ', 'Du besoin médical jusqu’aux équations. ')}
                        {t('In ', 'En mode ')}<b className="text-fg">{t('Beginner', 'Débutant')}</b>{t(' mode you get the ideas in plain words; switch to ', ', les idées en mots simples ; passez en mode ')}
                        <b className="text-fg">{t('Engineer', 'Ingénieur')}</b>{t(' to see the full model, live matrices and checks against our MATLAB results.', ' pour voir le modèle complet, les matrices en direct et les vérifications avec nos résultats MATLAB.')}
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-4">
                        <LevelSwitch />
                        <a href="/docs/otelo1-report.pdf" target="_blank" rel="noopener" className="btn btn-ghost btn-sm"><Icon name="file" className="h-4 w-4" />{t('Read the report (PDF)', 'Lire le rapport (PDF)')}</a>
                    </div>
                </div>
            </header>

            <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-14 lg:grid-cols-[230px_minmax(0,1fr)]">
                {/* contents */}
                <aside className="max-lg:hidden" aria-label={t('Contents', 'Sommaire')}>
                    <div className="sticky top-28">
                        <p className="mono text-[0.68rem] uppercase tracking-[0.2em] text-mute">{t('Level', 'Niveau')}</p>
                        <LevelSwitch className="mt-3" />
                        <p className="mt-2 text-xs leading-relaxed text-mute">{t('Engineer mode adds the equations, live tables and checks.', 'Le mode Ingénieur ajoute les équations, tableaux en direct et vérifications.')}</p>
                        <p className="mono mt-8 text-[0.68rem] uppercase tracking-[0.2em] text-mute">{t('Contents', 'Sommaire')}</p>
                        <ol className="mt-3 space-y-0.5 border-l border-fg/10">
                            {TOC.map(([id, en, fr], i) => (
                                <li key={id}>
                                    <a href={'#' + id} onClick={e => go(e, id)}
                                        className={`-ml-px flex items-center gap-3 border-l py-1.5 pl-4 text-sm transition-colors ${active === id ? 'border-cyan text-fg' : 'border-transparent text-mute hover:text-soft'}`}>
                                        <span className={`mono text-[0.68rem] ${active === id ? 'text-cyan' : 'text-mute/60'}`}>{String(i + 1).padStart(2, '0')}</span>{t(en, fr)}
                                    </a>
                                </li>
                            ))}
                        </ol>
                        <Link to="/quiz" className="glass hud mt-8 flex items-center gap-3 rounded-xl p-4 text-sm text-soft transition-colors hover:text-fg">
                            <Icon name="trophy" className="h-5 w-5 text-amber" />{t('Test yourself: 10-question quiz', 'Testez-vous : quiz de 10 questions')}
                        </Link>
                    </div>
                </aside>

                <article className="min-w-0">
                    <div className="sticky top-[76px] z-20 mb-6 flex justify-center lg:hidden">
                        <LevelSwitch className="glass-strong" />
                    </div>
                    <div className={`legacy ${level === 'simple' ? 'simple' : 'eng-on'}`}>
                        <div ref={rootRef} dangerouslySetInnerHTML={{ __html: html }} />
                    </div>
                </article>
            </div>

            {slot && createPortal(
                <>
                    {near ? <Stage director={director} telemetry={telemetry} orbit={!coarse} orbitZoom={false} className="absolute inset-0" />
                        : <div className="absolute inset-0 grid place-items-center text-sm text-mute">{t('The 3D robot loads when you get here…', 'Le robot 3D se charge quand vous arrivez ici…')}</div>}
                    <Callouts director={director} active={hl >= 0 ? [NAMES[hl], 'RCM'] : ['RCM']} />
                    <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
                        <span className="mono rounded-full border border-fg/10 bg-ink/40 px-3 py-1 text-[0.68rem] tracking-[0.18em] text-mute">LIVE · 3D</span>
                        <StatusPill tel={tel} className="bg-ink/40" />
                    </div>
                    <div className="absolute bottom-4 right-4 flex gap-2">
                        <Link to="/lab" className="btn btn-ghost btn-sm bg-ink/40"><Icon name="cube" className="h-4 w-4" />{t('Open the 3D lab', 'Ouvrir le labo 3D')}</Link>
                    </div>
                    <p className="pointer-events-none absolute bottom-5 left-4 text-xs text-mute max-sm:hidden">{t('Drag to orbit the robot', 'Glisser pour tourner autour du robot')}</p>
                </>, slot)}
        </main>
    );
}
