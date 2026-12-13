import { useState } from 'react';
import { Link } from 'react-router';
import { Q } from '../data/quiz.js';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';

const KEYS = ['A', 'B', 'C', 'D'];

function Ring({ score }) {
    const r = 64, c = 2 * Math.PI * r, f = score / Q.length;
    const col = f >= 0.8 ? '#2ee6a6' : f >= 0.5 ? '#4de8ff' : '#ffc04d';
    return (
        <svg viewBox="0 0 160 160" className="h-44 w-44" aria-hidden="true">
            <circle cx="80" cy="80" r={r} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="10" />
            <circle cx="80" cy="80" r={r} fill="none" stroke={col} strokeWidth="10" strokeLinecap="round"
                strokeDasharray={`${c * f} ${c}`} transform="rotate(-90 80 80)" style={{ filter: `drop-shadow(0 0 10px ${col})`, transition: 'stroke-dasharray 1s cubic-bezier(.16,1,.3,1)' }} />
            <text x="80" y="82" textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize="40" fontWeight="600" fontFamily="Space Grotesk Variable, sans-serif">{score}</text>
            <text x="80" y="112" textAnchor="middle" fill="#8a98a8" fontSize="12" fontFamily="JetBrains Mono Variable, monospace">/ {Q.length}</text>
        </svg>
    );
}

export default function Quiz() {
    const { lang, t } = useLang();
    useTitle('Quiz', 'Quiz');
    const [i, setI] = useState(0);
    const [answers, setAnswers] = useState([]);
    const done = i >= Q.length;
    const score = answers.filter((a, k) => a === Q[k].a).length;
    const q = Q[Math.min(i, Q.length - 1)];
    const picked = answers[i];
    const answered = picked !== undefined;

    const choose = k => { if (answered) return; const a = answers.slice(); a[i] = k; setAnswers(a); };
    const restart = () => { setI(0); setAnswers([]); };

    return (
        <main id="main" className="relative min-h-screen overflow-hidden pb-24 pt-32 max-sm:pt-24">
            <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
            <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-violet/10 blur-[120px]" />
            <div className="relative mx-auto max-w-3xl px-6">
                <p className="kicker text-violet">{t('Test yourself', 'Testez-vous')}</p>
                <h1 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-tight tracking-tight">
                    {t('Did you get ', 'Avez-vous compris ')}<span className="text-gradient">OTELO 1</span>{t('?', ' ?')}
                </h1>
                <p className="mt-4 text-soft">{t('10 questions, from the idea to the singularity. Every answer comes with a short explanation.', '10 questions, de l’idée à la singularité. Chaque réponse est suivie d’une courte explication.')}</p>

                {/* progress */}
                <div className="mt-10 flex items-center gap-4">
                    <div className="flex flex-1 gap-1.5">
                        {Q.map((qq, k) => {
                            const a = answers[k];
                            const c = a === undefined ? (k === i ? 'bg-white/40' : 'bg-white/10') : a === qq.a ? 'bg-teal shadow-[0_0_10px_#2ee6a6]' : 'bg-danger shadow-[0_0_10px_#ff4d5e]';
                            return <span key={k} className={`h-1.5 flex-1 rounded-full transition-colors ${c}`} />;
                        })}
                    </div>
                    <span className="mono text-xs text-mute">{String(Math.min(i + 1, Q.length)).padStart(2, '0')}/{Q.length}</span>
                </div>

                {!done ? (
                    <section key={i} className="glass hud mt-6 rounded-[22px] p-8 max-sm:p-5" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                        <p className="mono text-[0.7rem] uppercase tracking-[0.2em] text-cyan">{q.topic[lang]}</p>
                        <h2 className="mt-3 font-display text-[clamp(1.3rem,2.6vw,1.7rem)] font-semibold leading-snug">{q.q[lang]}</h2>
                        <div className="mt-6 grid gap-2.5" role="radiogroup">
                            {q.opts.map((o, k) => {
                                const right = answered && k === q.a, wrong = answered && k === picked && k !== q.a;
                                return (
                                    <button key={k} type="button" role="radio" aria-checked={picked === k} disabled={answered} onClick={() => choose(k)}
                                        className={`group flex items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition-all duration-300
                                            ${right ? 'border-teal/70 bg-teal/10' : wrong ? 'border-danger/70 bg-danger/10' : answered ? 'border-white/5 opacity-50' : 'border-white/10 bg-white/[0.02] hover:-translate-y-0.5 hover:border-cyan/60 hover:bg-cyan/[0.06]'}`}>
                                        <span className={`mono grid h-8 w-8 flex-none place-items-center rounded-lg text-xs font-semibold
                                            ${right ? 'bg-teal text-[#02161a]' : wrong ? 'bg-danger text-white' : 'bg-white/[0.06] text-soft group-hover:text-cyan'}`}>
                                            {right ? <Icon name="check" className="h-4 w-4" stroke={2.4} /> : wrong ? <Icon name="x" className="h-4 w-4" stroke={2.4} /> : KEYS[k]}
                                        </span>
                                        <span className={right || wrong ? 'text-white' : 'text-soft'}>{o[lang]}</span>
                                    </button>
                                );
                            })}
                        </div>
                        {answered && (
                            <div className="mt-6" style={{ animation: 'fadeUp .4s var(--ease-out-expo) both' }}>
                                <div className={`rounded-xl border p-4 text-[0.95rem] leading-relaxed ${picked === q.a ? 'border-teal/30 bg-teal/[0.06]' : 'border-amber/30 bg-amber/[0.06]'}`}>
                                    <b className={picked === q.a ? 'text-teal' : 'text-amber'}>{picked === q.a ? t('Correct. ', 'Bonne réponse. ') : t('Not quite. ', 'Pas tout à fait. ')}</b>
                                    <span className="text-soft">{q.why[lang]}</span>
                                </div>
                                <div className="mt-5 flex justify-end">
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setI(i + 1)}>
                                        {i === Q.length - 1 ? t('See my score', 'Voir mon score') : t('Next question', 'Question suivante')}<Icon name="arrow" className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>
                ) : (
                    <section className="glass hud mt-6 rounded-[22px] p-8 max-sm:p-5" style={{ animation: 'fadeUp .5s var(--ease-out-expo) both' }}>
                        <div className="flex flex-wrap items-center gap-8">
                            <Ring score={score} />
                            <div className="min-w-[220px] flex-1">
                                <h2 className="font-display text-3xl font-semibold">
                                    {score === Q.length ? t('Perfect score!', 'Score parfait !') : score >= 7 ? t('Great job!', 'Très bien !') : score >= 4 ? t('Good start', 'Bon début') : t('Keep exploring', 'Continuez à explorer')}
                                </h2>
                                <p className="mt-2 text-soft">{score >= 7 ? t('You understand how OTELO 1 works and why its singularity matters.', 'Vous comprenez comment fonctionne OTELO 1 et pourquoi sa singularité compte.') : t('The Learn page explains every answer step by step, and the 3D lab lets you try it.', 'La page Comprendre explique chaque réponse pas à pas, et le labo 3D permet d’essayer.')}</p>
                                <div className="mt-5 flex flex-wrap gap-3">
                                    <button type="button" className="btn btn-primary btn-sm" onClick={restart}><Icon name="reset" className="h-4 w-4" />{t('Try again', 'Recommencer')}</button>
                                    <Link to="/learn" className="btn btn-ghost btn-sm"><Icon name="book" className="h-4 w-4" />{t('Learn', 'Comprendre')}</Link>
                                    <Link to="/lab" className="btn btn-ghost btn-sm"><Icon name="cube" className="h-4 w-4" />{t('3D lab', 'Labo 3D')}</Link>
                                </div>
                            </div>
                        </div>
                        <h3 className="mono mt-10 text-[0.7rem] uppercase tracking-[0.2em] text-mute">{t('Review', 'Récapitulatif')}</h3>
                        <ol className="mt-3 space-y-2">
                            {Q.map((qq, k) => {
                                const ok = answers[k] === qq.a;
                                return (
                                    <li key={k} className="flex gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-sm">
                                        <span className={`grid h-6 w-6 flex-none place-items-center rounded-md ${ok ? 'bg-teal/15 text-teal' : 'bg-danger/15 text-danger'}`}><Icon name={ok ? 'check' : 'x'} className="h-3.5 w-3.5" stroke={2.4} /></span>
                                        <div><p className="text-white">{qq.q[lang]}</p><p className="mt-0.5 text-mute">{qq.opts[qq.a][lang]}</p></div>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                )}
            </div>
        </main>
    );
}
