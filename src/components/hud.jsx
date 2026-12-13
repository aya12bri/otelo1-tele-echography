import { useSyncExternalStore } from 'react';
import { useLang, fmt } from '../lib/i18n.jsx';
import { statusFor } from '../three/otelo.js';

export const JOINT_COLORS = ['var(--color-cyan)', 'var(--color-cyan)', 'var(--color-sky)', 'var(--color-violet)', 'var(--color-orange)', 'var(--color-teal)'];
const D = 180 / Math.PI;

export function useTelemetry(store) {
    return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/** joint value with its unit (mm for slides, degrees for rotations) */
export function jointValue(q, j, lang) {
    return j === 0 || j === 1 || j === 5 ? `${fmt(q[j], 1, lang)} mm` : `${fmt(((q[j] * D + 540) % 360) - 180, 1, lang)}°`;
}

export const STATUS_TEXT = {
    nominal: ['Nominal', 'Nominal'],
    exam: ['Exam in progress: the robot copies the expert', 'Examen en cours : le robot copie l’expert'],
    pivot: ['Pivoting about the contact point (RCM)', 'Pivot autour du point de contact (RCM)'],
    crossing: ['Crossing the vertical…', 'Passage par la verticale…'],
    central: ['Central singularity: R1 and R3 aligned', 'Singularité centrale : R1 et R3 alignés'],
    nearCentral: ['Near the central singularity', 'Proche de la singularité centrale'],
    peripheral: ['Peripheral singularity: maximum tilt', 'Singularité périphérique : inclinaison max'],
    overSpeed: ['Wrist over-speed!', 'Survitesse du poignet !'],
    lifted: ['Probe lifted off the skin', 'Sonde décollée de la peau']
};
export const LEVEL_COLOR = { ok: 'var(--color-teal)', info: 'var(--color-cyan)', warn: 'var(--color-amber)', danger: 'var(--color-danger)' };

export function StatusPill({ tel, className = '' }) {
    const { lang } = useLang();
    const s = statusFor(tel.q, tel.alpha, tel.anim, tel.speed);
    const c = LEVEL_COLOR[s.level];
    const txt = STATUS_TEXT[s.key][lang === 'fr' ? 1 : 0];
    return (
        <div className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 mono text-[0.72rem] tracking-wide ${className}`}
            style={{ borderColor: `color-mix(in srgb, ${c} 35%, transparent)`, background: `color-mix(in srgb, ${c} 9%, var(--color-ink))`, color: c }} role="status" aria-live="polite">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: c, boxShadow: `0 0 10px ${c}` }} />
            {txt}
        </div>
    );
}

/** labels anchored to the 3D model; the frame loop writes their position */
const CALLOUTS = [
    ['P1', 'P1', 'var(--color-cyan)'], ['P2', 'P2', 'var(--color-cyan)'], ['R1', 'R1', 'var(--color-sky)'], ['R2', 'R2', 'var(--color-violet)'],
    ['R3', 'R3', 'var(--color-orange)'], ['P3', 'P3', 'var(--color-teal)'], ['RCM', 'RCM', 'var(--color-danger)']
];
export function Callouts({ director, active = [], subtitles = {} }) {
    return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {CALLOUTS.map(([name, label, c]) => (
                <div key={name} className="callout" style={{ '--c': c, opacity: 0 }} data-on={active.includes(name) ? '1' : '0'}
                    ref={el => { if (el) director.callouts.set(name, el); else director.callouts.delete(name); }}>
                    <span className="dot" />
                    <span className="leader" />
                    <span className="tag glass rounded-lg px-3 py-1.5">
                        <span className="mono text-[0.7rem] font-semibold tracking-widest" style={{ color: c }}>{label}</span>
                        {subtitles[name] && <span className="ml-2 text-xs text-soft">{subtitles[name]}</span>}
                    </span>
                </div>
            ))}
        </div>
    );
}

/** compact telemetry block (right side of the hero HUD and the lab) */
export function TelemetryList({ tel, compact = false }) {
    const { lang, t } = useLang();
    const rows = [
        ['θ', t('tilt', 'inclinaison'), `${fmt(tel.tilt, 1, lang)}°`, tel.tilt < 10 ? 'var(--color-amber)' : null],
        ['det J', t('det', 'dét.'), fmt(tel.det, 3, lang), Math.abs(tel.det) < 0.05 ? 'var(--color-danger)' : null],
        ['1/κ', t('cond.', 'cond.'), fmt(tel.invk, 3, lang), null],
        ['ω', t('wrist', 'poignet'), `${fmt(tel.speed, 2, lang)} rad/s`, tel.speed > 3 ? 'var(--color-danger)' : null]
    ];
    return (
        <dl className={`grid ${compact ? 'gap-2' : 'gap-3'}`}>
            {rows.map(([k, label, v, warn]) => (
                <div key={k} className="flex items-baseline justify-between gap-6">
                    <dt className="mono text-[0.68rem] uppercase tracking-[0.14em] text-mute"><span className="text-soft">{k}</span> · {label}</dt>
                    <dd className="mono num text-sm" style={{ color: warn || '#e8eef4' }}>{v}</dd>
                </div>
            ))}
        </dl>
    );
}
