import { useEffect, useMemo, useRef, useState } from 'react';
import InsideStage from '../three/InsideStage.jsx';
import { STOPS, FAM } from '../data/inside.js';
import Icon from './Icon.jsx';
import { lenis } from '../App.jsx';

const N = STOPS.length;
const PER = 80;           // svh of scroll per stop

/* "Open the robot": a pinned 3D scene. Scrolling lifts the cover, then the camera flies to each
   motor, sensor and part in turn; the part stays solid while the rest of the robot turns to glass. */
export default function InsideTour({ t, lang }) {
    const L = lang === 'fr' ? 'fr' : 'en';
    const sec = useRef();
    const tour = useMemo(() => ({ p: 0, label: null, name: i => '' }), []);
    tour.name = i => STOPS[i][L][0];
    const [idx, setIdx] = useState(0);

    useEffect(() => {
        let raf;
        const loop = () => {
            const r = sec.current.getBoundingClientRect(), span = r.height - innerHeight;
            const p = Math.max(0, Math.min(1, -r.top / span)) * (N - 1);
            tour.p = p;
            const i = Math.min(N - 1, Math.floor(p) + (p % 1 >= 0.75 ? 1 : 0));
            setIdx(v => v === i ? v : i);
            raf = requestAnimationFrame(loop);
        };
        loop();
        return () => cancelAnimationFrame(raf);
    }, [tour]);

    const goTo = i => {
        const r = sec.current.getBoundingClientRect(), span = r.height - innerHeight;
        const y = scrollY + r.top + span * (i / (N - 1)) + 2;
        if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: 'smooth' });
    };
    const S = STOPS[idx], fam = S.fam && FAM[S.fam];

    return (
        <section ref={sec} id="inside" className="relative scroll-mt-0 border-t border-line" style={{ height: `${(N - 1) * PER + 100}svh` }}
            aria-label={t('Inside the robot', 'L’intérieur du robot')}>
            <div className="sticky top-0 h-[100svh] overflow-hidden">
                <InsideStage tour={tour} stops={STOPS} className="absolute inset-0" />
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                    <div className="callout" style={{ opacity: 0 }} ref={el => { tour.label = el; }}>
                        <span className="dot" /><span className="leader" />
                        <span className="tag glass rounded-lg px-3 py-1.5 text-xs font-medium text-fg" />
                    </div>
                </div>

                {/* caption */}
                <div className="absolute bottom-4 left-4 right-4 z-10 md:bottom-auto md:left-10 md:right-auto md:top-1/2 md:w-[400px] md:-translate-y-1/2">
                    <div key={idx + L} className="glass-strong hud rounded-2xl p-5 md:p-7" style={{ animation: 'fadeUp .6s var(--ease-out-expo) both' }}>
                        <div className="flex items-center justify-between gap-3">
                            {fam
                                ? <span className="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[0.75rem] font-semibold" style={{ color: fam.c, background: `color-mix(in srgb, ${fam.c} 14%, transparent)` }}>
                                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: fam.c }} />{fam[L]}</span>
                                : <span className="inline-flex items-center gap-2 text-[0.75rem] font-semibold text-cyan"><Icon name="eye" className="h-3.5 w-3.5" />{t('Inside the robot', 'L’intérieur du robot')}</span>}
                            <span className="mono text-[0.72rem] text-mute">{String(idx + 1).padStart(2, '0')} / {N}</span>
                        </div>
                        <h2 className="mt-3 font-display text-[clamp(1.35rem,2.6vw,2rem)] font-semibold leading-tight">{S[L][0]}</h2>
                        <p className="mt-2.5 text-[0.92rem] leading-relaxed text-soft max-sm:text-[0.85rem]">{S[L][1]}</p>
                        {idx === 0 && <p className="mt-4 inline-flex items-center gap-2 text-[0.8rem] text-mute"><Icon name="down" className="h-4 w-4 animate-bounce" />{t('Scroll', 'Défiler')}</p>}
                    </div>
                </div>

                {/* stops rail */}
                <nav className="absolute right-4 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2 md:right-8 max-md:top-24 max-md:translate-y-0" aria-label={t('Parts of the tour', 'Étapes de la visite')}>
                    {STOPS.map((s, i) => (
                        <button key={i} onClick={() => goTo(i)} aria-label={s[L][0]} aria-current={i === idx ? 'step' : undefined}
                            className="group flex items-center justify-end gap-3 py-0.5">
                            <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[0.75rem] transition-opacity max-lg:hidden glass-strong text-soft opacity-0 group-hover:opacity-100`}>{s[L][0]}</span>
                            <span className="block rounded-full transition-all duration-300" style={{ width: i === idx ? 10 : 7, height: i === idx ? 10 : 7, background: i <= idx ? s.c : 'color-mix(in srgb, var(--color-fg) 22%, transparent)' }} />
                        </button>
                    ))}
                </nav>
            </div>
        </section>
    );
}
