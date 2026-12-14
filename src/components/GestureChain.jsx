import { useEffect, useRef, useState } from 'react';
import KinChain, { CHAIN_COLORS } from './KinChain.jsx';
import { animStep } from '../three/otelo.js';
import { fmt } from '../lib/i18n.jsx';
import * as K from '../lib/kin.js';

const D = Math.PI / 180;
const NAMES = K.JOINT_NAMES;
const val = (q, j) => (K.SIGMA[j] ? q[j] : K.wrap(q[j]) / D);

/* The remote exam drawn as the kinematic chain: dashed = the expert's gesture now,
   solid = OTELO 1, which does the same gesture one network delay later.
   live: read the poses from the 3D simulation (sim.gq / sim.rq); otherwise run its own clock. */
export function useGesture({ sim, oneWay, run = true }) {
    const [p, setP] = useState(() => {
        const q = animStep('exam', 0, [0, 0, 0, Math.PI, 0, 5]);
        return { gq: q, rq: q };
    });
    useEffect(() => {
        if (!run) return;
        let raf, last = 0, prevG = p.gq, prevR = p.rq;
        const t0 = performance.now();
        const loop = now => {
            raf = requestAnimationFrame(loop);
            if (now - last < 40) return;              // 25 images / s is enough for a drawing
            last = now;
            if (sim) { if (sim.gq) setP({ gq: sim.gq, rq: sim.rq }); return; }
            const t = (now - t0) / 1000;
            prevG = animStep('exam', t, prevG);
            prevR = animStep('exam', Math.max(0, t - oneWay), prevR);
            setP({ gq: prevG, rq: prevR });
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, [sim, oneWay, run]); // eslint-disable-line react-hooks/exhaustive-deps
    return p;
}

/* small card shown over the 3D simulation during the exam */
export function ChainCard({ sim, t }) {
    const { gq, rq } = useGesture({ sim });
    return (
        <div className="glass-strong rounded-2xl p-3">
            <div className="h-[250px]"><KinChain q={rq} ghost={gq} labels compact t={t} /></div>
            <p className="mt-1 text-center text-[0.74rem] leading-snug text-soft">
                <span className="font-semibold text-fg">{t('Kinematic chain', 'Chaîne cinématique')}</span> · {t('blue dashes: the expert’s hand, solid: OTELO 1', 'tirets bleus : la main de l’expert, plein : OTELO 1')}
            </p>
        </div>
    );
}

/* the full section below the simulation */
export default function GestureChain({ t, lang, net, oneWay }) {
    const wrap = useRef();
    const [vis, setVis] = useState(false);
    useEffect(() => {
        const io = new IntersectionObserver(e => setVis(e[0].isIntersecting), { threshold: 0 });
        io.observe(wrap.current);
        return () => io.disconnect();
    }, []);
    const { gq, rq } = useGesture({ oneWay, run: vis });
    const ms = Math.round(oneWay * 1000);
    return (
        <div ref={wrap} className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
            <div className="box relative p-4">
                <div className="aspect-[4/3.3]"><KinChain q={rq} ghost={gq} fan t={t} /></div>
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[0.82rem] text-soft">
                    <span className="flex items-center gap-2"><span className="h-0 w-6 border-t-2 border-dashed border-[#0ea5e9]" />{t('Expert’s gesture (now)', 'Geste de l’expert (maintenant)')}</span>
                    <span className="flex items-center gap-2"><span className="h-1 w-6 rounded bg-fg/70" />{t('OTELO 1', 'OTELO 1')} ({t('after', 'après')} {ms} ms)</span>
                </div>
            </div>
            <div className="space-y-5">
                <ol className="space-y-3">
                    {[
                        [t('The expert moves a fake probe', 'L’expert bouge une fausse sonde'), t('Its sensors give the wanted direction of the probe. The inverse model (MGI) turns it into q1 … q6.', 'Ses capteurs donnent la direction voulue de la sonde. Le modèle inverse (MGI) la transforme en q1 … q6.')],
                        [t('The values travel to the robot', 'Les valeurs voyagent jusqu’au robot'), net === 'sat' ? t('By satellite: about 0.5 s one way.', 'Par satellite : environ 0,5 s à l’aller.') : t('By 4G / fibre: about 20 ms one way.', 'Par 4G / fibre : environ 20 ms à l’aller.')],
                        [t('The 6 motors copy the gesture', 'Les 6 moteurs copient le geste'), t('Same joint values, a little later. The image comes back after one more delay.', 'Mêmes valeurs articulaires, un peu plus tard. L’image revient après un retard de plus.')]
                    ].map(([h, p], i) => (
                        <li key={i} className="flex gap-3">
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cyan text-xs font-semibold text-on-accent">{i + 1}</span>
                            <span><b className="block font-semibold">{h}</b><span className="text-sm text-soft">{p}</span></span>
                        </li>
                    ))}
                </ol>
                <div className="box overflow-x-auto p-0">
                    <table className="w-full min-w-[360px] text-sm">
                        <thead className="text-left text-mute"><tr>
                            <th className="px-4 py-2.5 font-medium">{t('Joint', 'Liaison')}</th>
                            <th className="px-4 py-2.5 text-right font-medium">{t('Expert', 'Expert')}</th>
                            <th className="px-4 py-2.5 text-right font-medium">OTELO 1</th>
                            <th className="px-4 py-2.5 text-right font-medium">{t('Gap', 'Écart')}</th>
                        </tr></thead>
                        <tbody className="divide-y divide-line">
                            {NAMES.map((n, j) => {
                                const a = val(gq, j), b = val(rq, j), u = K.SIGMA[j] ? ' mm' : '°';
                                const gap = K.SIGMA[j] ? a - b : K.wrap((a - b) * D) / D;
                                return (
                                    <tr key={n}>
                                        <td className="px-4 py-2"><span className="mono rounded-md px-2 py-0.5 text-xs font-semibold text-white" style={{ background: CHAIN_COLORS[j] }}>{n}</span></td>
                                        <td className="num px-4 py-2 text-right">{fmt(a, K.SIGMA[j] ? 1 : 0, lang)}{u}</td>
                                        <td className="num px-4 py-2 text-right">{fmt(b, K.SIGMA[j] ? 1 : 0, lang)}{u}</td>
                                        <td className={`num px-4 py-2 text-right ${Math.abs(gap) > (K.SIGMA[j] ? 1 : 5) ? 'font-semibold text-[#f59e0b]' : 'text-mute'}`}>{fmt(gap, K.SIGMA[j] ? 1 : 0, lang)}{u}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="text-sm text-soft">{t('Switch the network above: by satellite the gap is large, by 4G / fibre the two drawings almost overlap.', 'Changez de réseau plus haut : par satellite l’écart est grand, par 4G / fibre les deux dessins se superposent presque.')}</p>
            </div>
        </div>
    );
}
