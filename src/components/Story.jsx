import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
const Stage = lazy(() => import('../three/Stage.jsx'));
import { createDirector, createTelemetry } from '../three/director.js';
import { useLang } from '../lib/i18n.jsx';
import Icon from './Icon.jsx';
import { Callouts } from './hud.jsx';
import { lenis } from '../App.jsx';
import { useTheme } from '../lib/theme.js';

gsap.registerPlugin(ScrollTrigger);

export const SHOW = { axes: false, beam: false, glow: true, cone: false, frames: false, patient: true, housing: true, rcm: false };

/* camera shots shared by every story page (robot centred at the origin) */
export const SHOTS = {
    hero:    { pos: [10.6, 4.6, 12.2], target: [0, 2.05, 0] },
    wide:    { pos: [-9.6, 5.2, 11.4], target: [0, 1.9, 0] },
    front:   { pos: [0.6, 3.4, 11.5], target: [0, 1.9, 0] },
    motors:  { pos: [-8.6, 4.8, 8.2], target: [0, 2.0, 0] },
    top:     { pos: [2.2, 11.5, 5.2], target: [0, 1.2, 0] },
    wrist:   { pos: [6.8, 3.0, 7.8], target: [0, 1.5, 0] },
    tilt:    { pos: [7.6, 1.6, 7.2], target: [0, 1.6, 0] },
    delay:   { pos: [10.8, 2.8, 1.0], target: [0, 2.0, 0] },
    point:   { pos: [4.2, 1.3, 4.8], target: [0, 0.45, 0] },
    end:     { pos: [-7.8, 4.2, 9.0], target: [0, 1.7, 0] },
    // exam room (scene 'ward'): patient on the table, nurse behind
    room:    { pos: [9.5, 9.5, 21], target: [-2.2, -1.2, -2.5] },
    roomTop: { pos: [2.5, 8.5, 11], target: [-0.6, 0.6, -1.5] },
    roomHand:{ pos: [7.8, 5.2, 10.6], target: [0, 1.2, -0.8] },
    roomSide:{ pos: [-9.5, 6.5, 12], target: [-0.5, 0.8, -1.5] }
};

/**
 * A scroll story: the robot stays fixed in 3D behind the page, each chapter moves the camera,
 * plays an animation and shows one short, plain sentence.
 * chapter: { id, shot, off, anim, spin, cycle: [joint indices to move one by one], callouts, subtitles, show, big, kicker, title, text, right }
 */
export default function Story({ chapters, intro, outro, heroDim = false, scene = 'studio', show = {}, panel = false }) {
    const { lang } = useLang();
    const byId = useMemo(() => Object.fromEntries(chapters.map(c => [c.id, c])), [chapters]);
    const first = chapters[0];
    const director = useMemo(() => createDirector({ shot: SHOTS[first.shot], scene, show: { ...SHOW, ...show }, parallax: !!first.parallax, autoSpin: first.spin || 0, shotOffset: window.innerWidth < 900 ? [0, 0.27] : [first.off || 0, 0] }), []); // eslint-disable-line react-hooks/exhaustive-deps
    const telemetry = useMemo(createTelemetry, []);
    // light theme: the robot alone on a white studio floor (no glowing skin)
    const theme = useTheme();
    const themeShow = theme === 'light' && scene === 'studio' ? { patient: false, glow: false } : {};
    const themeRef = useRef(themeShow); themeRef.current = themeShow;
    const [chapter, setChapter] = useState(first.id);
    const root = useRef();
    const cycleTimer = useRef();
    const [mobile, setMobile] = useState(() => window.innerWidth < 900);
    useEffect(() => {
        const on = () => setMobile(window.innerWidth < 900);
        window.addEventListener('resize', on);
        return () => window.removeEventListener('resize', on);
    }, []);
    useEffect(() => () => { clearInterval(cycleTimer.current); }, []);
    useEffect(() => { director.show = { ...director.show, patient: SHOW.patient, glow: show.glow ?? SHOW.glow, ...themeShow }; }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

    const apply = (id) => {
        const c = byId[id];
        const d = director;
        setChapter(id);
        let shot = SHOTS[c.shot];
        if (mobile) {
            const k = 1.45;
            shot = { target: shot.target, pos: shot.pos.map((v, i) => shot.target[i] + (v - shot.target[i]) * k) };
        }
        d.fly(shot);
        d.shotOffset = mobile ? [0, 0.22] : [c.off || 0, 0];
        d.autoSpin = c.spin || 0;
        d.parallax = !!c.parallax;
        d.show = { ...SHOW, ...show, ...(c.show || {}), ...themeRef.current };
        d.calloutsOn = !!c.callouts;
        clearInterval(cycleTimer.current);
        d.highlight = -1;
        if (c.cycle) {
            // move the listed motors one after the other, each one lit up while it moves
            let k = 0;
            const step = () => {
                const j = c.cycle[k++ % c.cycle.length];
                d.play('wiggle', { joint: j, from: d.q.slice() });
                d.highlight = j;
            };
            step();
            cycleTimer.current = setInterval(step, 3600);
        } else if (c.anim && d.anim !== c.anim) d.play(c.anim, c.anim === 'cross' ? { dur: 7 } : {});
        else if (!c.anim) { d.stop && d.stop(); d.goto && c.pose && d.goto(c.pose); }
    };
    const applyRef = useRef(apply);
    applyRef.current = apply;

    useGSAP(() => {
        gsap.utils.toArray('[data-chapter]').forEach(el => {
            const id = el.dataset.chapter;
            ScrollTrigger.create({
                trigger: el, start: 'top 45%', end: 'bottom 45%',
                onEnter: () => applyRef.current(id),
                onEnterBack: () => applyRef.current(id)
            });
        });
        gsap.utils.toArray('[data-reveal]').forEach(el => {
            gsap.from(el.children, { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
        });
    }, { scope: root, dependencies: [] });
    useEffect(() => { ScrollTrigger.refresh(); }, [mobile, lang]);
    useEffect(() => { document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh()); }, []);

    const c = byId[chapter] || first;
    const idx = chapters.findIndex(x => x.id === c.id);
    const numbered = chapters.filter(x => x.title);

    return (
        <div ref={root}>
            <div className="fixed inset-0 z-0">
                <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden" aria-hidden="true">
                    {c.big && <span key={c.big} className="giant-word">{c.big}</span>}
                </div>
                <Suspense fallback={null}>
                    <Stage director={director} telemetry={telemetry} bare floor={false} className="absolute inset-0"
                        eventSource={typeof document !== 'undefined' ? document.getElementById('root') : undefined} />
                </Suspense>
                <Callouts director={director} active={mobile ? [] : c.callouts || []} subtitles={c.subtitles || {}} />
                <div className="pointer-events-none absolute inset-0 bg-ink transition-opacity duration-1000" style={{ opacity: c.dim || 0 }} />
                {heroDim && <div className={`pointer-events-none absolute inset-0 hidden transition-opacity duration-1000 md:block ${idx === 0 ? 'opacity-100' : 'opacity-0'} bg-gradient-to-r from-ink/80 via-ink/30 to-transparent`} style={{ maskImage: 'linear-gradient(90deg, #000 0%, #000 30%, transparent 58%)' }} />}
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,color-mix(in_srgb,var(--color-ink)_70%,transparent)_100%)]" />
            </div>

            {/* progress: which step of this page you are on */}
            {numbered.length > 1 && (
                <nav className="fixed right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 lg:flex" aria-label="Steps">
                    {numbered.map(x => (
                        <button key={x.id} onClick={() => { const el = document.getElementById(x.id); lenis ? lenis.scrollTo(el, { duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' }); }}
                            className="group flex items-center justify-end gap-3" aria-label={x.kicker || x.title}>
                            <span className={`text-sm transition-opacity ${x.id === c.id ? 'text-fg opacity-100' : 'text-soft opacity-0 group-hover:opacity-100'}`}>{x.kicker}</span>
                            <span className={`h-2.5 rounded-full transition-all ${x.id === c.id ? 'w-7 bg-cyan shadow-[0_0_10px_var(--color-cyan)]' : 'w-2.5 bg-fg/30'}`} />
                        </button>
                    ))}
                </nav>
            )}

            <div className="relative z-10">
                {chapters.map((ch, i) => ch.render
                    ? <section key={ch.id} id={ch.id} data-chapter={ch.id} className="relative">{ch.render}</section>
                    : <Moment key={ch.id} ch={ch} first={i === 0} intro={i === 0 ? intro : null} panel={panel} />)}
                {outro}
            </div>
        </div>
    );
}

function Moment({ ch, first, intro, panel }) {
    return (
        <section id={ch.id} data-chapter={ch.id} className={`relative flex ${first ? 'min-h-[110svh] items-center pt-24' : 'min-h-[120svh] items-end pb-[14vh] md:pb-[18vh]'}`}>
            <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8">
                <div data-reveal className={`max-w-md rounded-3xl glass-strong p-6 md:max-w-lg ${panel ? 'md:p-8' : 'md:rounded-none md:border-0 md:!bg-transparent md:p-0 md:!shadow-none md:backdrop-blur-none'} ${ch.right ? 'md:ml-auto' : ''}`}>
                    {intro}
                    {ch.kicker && <p className="text-[0.95rem] font-medium text-cyan">{ch.kicker}</p>}
                    {first
                        ? <h1 className="mt-3 text-[clamp(2.3rem,4.6vw,4.2rem)] font-semibold leading-[1.04] tracking-[-0.01em]">{ch.title}</h1>
                        : <h2 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.3rem)] font-semibold leading-tight">{ch.title}</h2>}
                    {ch.text && <p className="mt-4 max-w-md text-[1.05rem] leading-relaxed text-soft">{ch.text}</p>}
                    {ch.extra}
                </div>
            </div>
        </section>
    );
}

/* "next page" block at the end of a story page */
export function NextPage({ to, label, title }) {
    return (
        <section className="relative pb-32 pt-10">
            <div className="mx-auto max-w-[1400px] px-5 md:px-8">
                <Link to={to} className="group glass-strong flex max-w-xl items-center gap-5 rounded-3xl p-6 transition-colors hover:border-cyan/50">
                    <span className="flex-1">
                        <span className="block text-sm text-soft">{label}</span>
                        <span className="mt-1 block text-2xl font-semibold">{title}</span>
                    </span>
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-cyan text-ink transition-transform group-hover:translate-x-1"><Icon name="arrow" className="h-5 w-5" /></span>
                </Link>
            </div>
        </section>
    );
}
