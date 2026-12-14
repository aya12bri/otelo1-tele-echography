import { useEffect, useMemo, useRef, useState } from 'react';
import * as K from '../lib/kin.js';

/* The kinematic chain of OTELO 1, drawn like the textbook figure (Al Bassit 2003, Vieyres 2006):
   slides as boxes (P1, P2, P3), rotations as cylinders (R1, R2, R3) on two arcs of angle α,
   every wrist axis passing through the fixed point (RCM). It follows the joint values live.
   A tiny flat-shaded renderer in SVG: light, sharp at any size, works without WebGL. */

export const CHAIN_COLORS = ['#ef4444', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#f59e0b'];
const NUM = [1, 1, 2, 3, 4, 5];               // badge number per joint, as in the figure
const S = 1.6, L = 100, HB = 175, YR = -78;   // YR: where the fixed rail of P1 is               // translation scale, arc radius, height of the slides

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => sc(a, 1 / Math.hypot(...a));
const perp = u => nrm(Math.abs(u[2]) < 0.9 ? crs(u, [0, 0, 1]) : crs(u, [1, 0, 0]));

// a box centred at c, with its long side along u
function box(c, u, len, w, h, j) {
    u = nrm(u); const v = perp(u), n = crs(u, v);
    const P = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) P.push(add(c, add(sc(u, a * len / 2), add(sc(v, b * w / 2), sc(n, d * h / 2)))));
    const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
    return F.map(f => ({ pts: f.map(i => P[i]), j, o: c }));
}
// a cylinder centred at c along u
function cyl(c, u, len, r, j, seg = 16) {
    u = nrm(u); const v = perp(u), n = crs(u, v);
    const ring = s => Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2; return add(add(c, sc(u, s * len / 2)), add(sc(v, Math.cos(a) * r), sc(n, Math.sin(a) * r))); });
    const A = ring(-1), B = ring(1);
    const faces = A.map((_, i) => ({ pts: [A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]], j, o: c }));
    faces.push({ pts: A, j, o: c }, { pts: B, j, o: c });
    return faces;
}
// points on the great circle from direction a to direction b, around centre c, radius r
function arc(c, a, b, r, n = 24) {
    const ang = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    return Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n, s = Math.sin(ang) || 1;
        const k1 = Math.sin((1 - t) * ang) / s, k2 = Math.sin(t * ang) / s;
        return add(c, sc(add(sc(a, k1), sc(b, k2)), r));
    });
}

function buildScene(q, al) {
    const T = K.frames(q, al);
    const z = T.map(M => [M[0][2], M[1][2], M[2][2]]);
    const c = [q[0] * S, q[1] * S, 0];                     // the fixed point (RCM), on the skin
    const J = [2, 3, 4].map(i => sub(c, sc(z[i], L)));     // R1, R2, R3 on a sphere around the RCM
    const u6 = z[5];
    const p3 = add(c, sc(u6, -38 + q[5] * 1.4));           // P3 carriage slides along the probe
    const faces = [
        ...box([q[0] * S, YR, HB], [1, 0, 0], 34, 24, 24, 0),
        ...box([q[0] * S, q[1] * S, HB], [0, 1, 0], 34, 24, 24, 1),
        ...cyl(J[0], z[2], 36, 12, 2),
        ...cyl(J[1], z[3], 36, 12, 3),
        ...cyl(J[2], z[4], 36, 12, 4),
        ...box(p3, u6, 34, 18, 18, 5)
    ];
    const links = [
        { pts: [[q[0] * S, YR, HB], [q[0] * S, q[1] * S, HB]] },                       // P1 -> P2
        { pts: [[q[0] * S, q[1] * S, HB - 12], add(J[0], sc(z[2], -18))] },              // P2 -> R1 (column)
        { pts: arc(c, sc(z[2], -1), sc(z[3], -1), L) },                                   // R1 -> R2 (arc α)
        { pts: arc(c, sc(z[3], -1), sc(z[4], -1), L) },                                   // R2 -> R3 (arc α)
        { pts: [add(J[2], sc(u6, 18)), add(p3, sc(u6, -15))] },                           // R3 -> P3
        { pts: [add(p3, sc(u6, 15)), add(c, sc(u6, q[5]))], probe: true }                 // probe
    ];
    const axes = J.map((p, k) => ({ pts: [add(p, sc(z[k + 2], -34)), add(c, sc(z[k + 2], 18))], k }));
    const alphaAt = [arc(c, sc(z[2], -1), sc(z[3], -1), L * 0.42, 1)[1], arc(c, sc(z[3], -1), sc(z[4], -1), L * 0.42, 1)[1]];
    const alphaArcs = [arc(c, sc(z[2], -1), sc(z[3], -1), L * 0.34, 12), arc(c, sc(z[3], -1), sc(z[4], -1), L * 0.34, 12)];
    const anchors = [[q[0] * S, YR, HB], [q[0] * S, q[1] * S, HB], ...J, p3];
    // modified DH frames (Khalil): z_j on the axis of joint j, x_j along the common normal
    const xs = T.map(M => [M[0][0], M[1][0], M[2][0]]);
    const dh = anchors.map((p, j) => ({ p, z: z[j], x: xs[j] }));
    return { faces, links, axes, c, anchors, alphaAt, alphaArcs, z, J, dh };
}

export default function KinChain({ q, al = K.ALPHA, hl = -1, onHover, labels = true, compact = false, frames = false, t = (e, f) => f, ghost = null, trail = null, fan = false, viewTo = null, workspace = false }) {
    const [view, setView] = useState({ az: -0.62, el: 0.42 });
    // glide to a requested view (top, side...) so a single motion is easy to see
    useEffect(() => {
        if (!viewTo) return;
        let raf, k = 0; const from = { ...viewRef.current };
        const step = () => { k = Math.min(1, k + 0.05); const e = 1 - (1 - k) ** 3;
            setView({ az: from.az + (viewTo.az - from.az) * e, el: from.el + (viewTo.el - from.el) * e }); if (k < 1) raf = requestAnimationFrame(step); };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [viewTo]);
    const viewRef = useRef(view); viewRef.current = view;
    const drag = useRef(null);
    const scene = useMemo(() => buildScene(q, al), [q, al]);
    const ghostScene = useMemo(() => (ghost ? buildScene(ghost, al) : null), [ghost, al]);

    // camera: turn around the vertical axis (az), then tilt (el)
    const { az, el } = view;
    const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
    const P = p => {
        const x = p[0] * ca - p[1] * sa, y = p[0] * sa + p[1] * ca;
        return [x, -(p[2] - 80) * ce + y * se, y * ce + p[2] * se];   // screen x, screen y, depth (bigger = closer)
    };
    const toViewer = [sa * ce, ca * ce, se];          // depth = p · toViewer
    const light = nrm([0.4, -0.5, 0.9]);

    const polys = scene.faces.map(f => {
        const e1 = sub(f.pts[1], f.pts[0]), e2 = sub(f.pts[2], f.pts[0]);
        let n = nrm(crs(e1, e2));
        const mid = f.pts.reduce((m, p) => add(m, sc(p, 1 / f.pts.length)), [0, 0, 0]);
        if (dot(n, sub(mid, f.o)) < 0) n = sc(n, -1);           // outward
        const pr = f.pts.map(P);
        const depth = pr.reduce((s, p) => s + p[2], 0) / pr.length;
        const shade = 0.42 + 0.58 * Math.max(0, dot(n, light));
        return { ...f, pr, front: dot(n, toViewer) > 0, depth, shade, n };
    }).filter(f => f.front).sort((a, b) => a.depth - b.depth);

    const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') ;
    const line = pts => path(pts.map(P));
    const c2 = P(scene.c);
    // skin patch around the fixed point
    const skin = [[-70, -55, 0], [70, -55, 0], [70, 55, 0], [-70, 55, 0]].map(p => add(p, [scene.c[0], scene.c[1], 0]));
    // world frame, bottom left
    const W0 = [-110, 80, 0];
    const wAx = [[[1, 0, 0], 'x0'], [[0, 1, 0], 'y0'], [[0, 0, 1], 'z0']];

    const pts = [];
    // while one joint moves alone (ghost shown) the frame must hold every pose of the wrist
    const BX = ghost ? 125 : 72, BY = ghost ? 125 : 55;
    for (const x of [-BX, BX]) for (const y of [Math.min(YR - 6, -BY), BY]) for (const zz of [-35, HB + 30]) pts.push(P([x, y, zz]));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const pad = 8, vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
    const onDown = e => { drag.current = { x: e.clientX, y: e.clientY, ...view }; e.currentTarget.setPointerCapture(e.pointerId); };
    const onMove = e => {
        if (!drag.current) return;
        const d = drag.current;
        setView({ az: d.az - (e.clientX - d.x) * 0.008, el: Math.max(0.05, Math.min(1.35, d.el + (e.clientY - d.y) * 0.006)) });
    };
    const onUp = () => { drag.current = null; };

    const names = K.JOINT_NAMES;
    const off = [[-14, -20], [14, -22], [22, -6], [22, 4], [22, 8], [22, 10]];
    return (
        <svg viewBox={vb.map(v => v.toFixed(1)).join(" ")} className="h-full w-full touch-none select-none" style={{ cursor: drag.current ? 'grabbing' : 'grab' }}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} role="img"
            aria-label={t('Kinematic chain of OTELO 1: P1, P2, R1, R2, R3, P3', 'Chaîne cinématique d’OTELO 1 : P1, P2, R1, R2, R3, P3')}>
            <defs>
                <marker id="kc-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke" /></marker>
            </defs>
            {/* skin */}
            <path d={line(skin) + 'Z'} fill="color-mix(in srgb, var(--color-fg) 4%, transparent)" stroke="var(--color-line)" strokeDasharray="3 4" />
            {/* fixed rail of P1 */}
            <path d={line([[-80, YR, HB + 13], [80, YR, HB + 13]])} stroke="var(--color-mute)" strokeWidth="3" strokeLinecap="round" />
            {[-80, 80].map(x => <path key={x} d={line([[x, YR, HB + 13], [x, YR, HB + 30]])} stroke="var(--color-mute)" strokeWidth="2" />)}
            <path d={line([[-90, YR, HB + 30], [90, YR, HB + 30]])} stroke="var(--color-mute)" strokeWidth="1.5" strokeDasharray="2 3" />
            {/* joint axes: they all meet at the fixed point */}
            {scene.axes.map(a => <path key={a.k} d={line(a.pts)} stroke={CHAIN_COLORS[a.k + 2]} strokeOpacity=".55" strokeWidth="1.2" strokeDasharray="4 3" />)}
            {/* links */}
            {scene.links.map((l, i) => <path key={i} d={line(l.pts)} fill="none" stroke={l.probe ? 'var(--color-fg)' : 'color-mix(in srgb, var(--color-fg) 62%, transparent)'} strokeWidth={l.probe ? 3 : 4.5} strokeLinecap="round" strokeLinejoin="round" />)}
            {/* workspace: the square the contact point can reach (P1, P2) and the bowl of probe directions (R1, R2) */}
            {workspace && <g>
                <path d={line([[-25 * S, -25 * S, 0], [25 * S, -25 * S, 0], [25 * S, 25 * S, 0], [-25 * S, 25 * S, 0]]) + 'Z'} fill="color-mix(in srgb, var(--color-cyan) 16%, transparent)" stroke="var(--color-cyan)" strokeWidth="1.4" />
                {(() => { const th = 2 * al, R = 95, rim = Array.from({ length: 49 }, (_, i) => { const a = i / 48 * Math.PI * 2; return add(scene.c, [Math.sin(th) * Math.cos(a) * R, Math.sin(th) * Math.sin(a) * R, Math.cos(th) * R]); });
                    return <>
                        {[0, 6, 12, 18, 24, 30, 36, 42].map(i => <path key={i} d={line([scene.c, rim[i]])} stroke="#10b981" strokeOpacity=".45" strokeWidth="1" />)}
                        <path d={line(rim)} fill="color-mix(in srgb, #10b981 10%, transparent)" stroke="#10b981" strokeWidth="1.6" />
                    </>; })()}
            </g>}
            {/* ghost of the starting pose */}
            {ghostScene && ghostScene.links.map((l, i) => <path key={'g' + i} d={line(l.pts)} fill="none" stroke="var(--color-fg)" strokeOpacity=".22" strokeWidth={l.probe ? 2 : 3} strokeDasharray="5 4" strokeLinecap="round" />)}
            {ghostScene && ghostScene.anchors.map((p, j) => { const s = P(p); return <circle key={'ga' + j} cx={s[0]} cy={s[1]} r="5" fill="none" stroke={CHAIN_COLORS[j]} strokeOpacity=".5" strokeDasharray="2 2" />; })}
            {/* path followed by the top of the probe */}
            {trail && trail.length > 1 && <path d={line(trail)} fill="none" stroke="var(--color-cyan)" strokeWidth="2" strokeOpacity=".8" strokeLinecap="round" strokeLinejoin="round" />}
            {/* the ultrasound image plane: shows the spin of R3 */}
            {fan && (() => { const tip = add(scene.c, sc(scene.z[5], q[5])), x6 = scene.dh[5].x, z6 = scene.z[5];
                const pts = [tip, ...Array.from({ length: 13 }, (_, i) => { const a = (-35 + i * 70 / 12) * Math.PI / 180; return add(tip, add(sc(z6, Math.cos(a) * 52), sc(x6, Math.sin(a) * 52))); })];
                return <path d={line(pts) + 'Z'} fill="color-mix(in srgb, var(--color-cyan) 22%, transparent)" stroke="var(--color-cyan)" strokeWidth="1" />; })()}
            {/* α between the wrist axes */}
            {scene.alphaArcs.map((a, i) => <path key={i} d={line(a)} fill="none" stroke="var(--color-fg)" strokeOpacity=".5" strokeWidth="1" />)}
            {scene.alphaAt.map((p, i) => { const s = P(p); return <text key={i} x={s[0]} y={s[1]} className="fill-[var(--color-soft)]" fontSize="10" fontStyle="italic" textAnchor="middle" dominantBaseline="middle">α</text>; })}
            {/* joints */}
            {polys.map((f, i) => (
                <path key={i} d={path(f.pr) + 'Z'} fill={`color-mix(in srgb, ${CHAIN_COLORS[f.j]} ${Math.round(f.shade * 100)}%, #05080b)`}
                    stroke={hl === f.j ? 'var(--color-fg)' : 'rgb(0 0 0 / .35)'} strokeWidth={hl === f.j ? 1.2 : 0.5} strokeLinejoin="round"
                    onPointerEnter={onHover ? () => onHover(f.j) : undefined} onPointerLeave={onHover ? () => onHover(-1) : undefined} />
            ))}
            {/* the fixed point */}
            <circle cx={c2[0]} cy={c2[1]} r="4" fill="#ef4444" stroke="#fff" strokeWidth="1" />
            <text x={c2[0] - 8} y={c2[1] + 15} fontSize="10" fontWeight="700" fill="#ef4444" textAnchor="end">RCM</text>
            {/* world frame */}
            {wAx.map(([d, n]) => { const a = P(W0), b = P(add(W0, sc(d, 26))); return (
                <g key={n} className="text-[var(--color-soft)]">
                    <path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke="currentColor" strokeWidth="1.2" markerEnd="url(#kc-ar)" />
                    <text x={b[0] + (b[0] - a[0]) * 0.25} y={b[1] + (b[1] - a[1]) * 0.25 + 3} fontSize="8.5" fill="currentColor" textAnchor="middle">{n}</text>
                </g>); })}
            {/* labels: numbered badges like the figure */}
            {/* DH frames: z_j (colour of the joint) and x_j (grey) */}
            {frames && scene.dh.map(({ p, z, x }, j) => {
                const o = P(p), zt = P(add(p, sc(z, 44))), xt = P(add(p, sc(x, 34)));
                const on = hl < 0 || hl === j;
                return (
                    <g key={'f' + j} opacity={on ? 1 : 0.3} style={{ color: CHAIN_COLORS[j] }}>
                        <path d={`M${o[0]} ${o[1]}L${xt[0]} ${xt[1]}`} stroke="var(--color-soft)" strokeWidth="1.6" markerEnd="url(#kc-ar)" className="text-[var(--color-soft)]" />
                        <text x={xt[0] + (xt[0] - o[0]) * 0.18} y={xt[1] + (xt[1] - o[1]) * 0.18 + 3} fontSize="9.5" fontWeight="600" fill="var(--color-soft)" textAnchor="middle" paintOrder="stroke" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">x{j + 1}</text>
                        <path d={`M${o[0]} ${o[1]}L${zt[0]} ${zt[1]}`} stroke="currentColor" strokeWidth="2.2" markerEnd="url(#kc-ar)" />
                        <text x={zt[0] + (zt[0] - o[0]) * 0.15} y={zt[1] + (zt[1] - o[1]) * 0.15 + 3} fontSize="10.5" fontWeight="700" fill="currentColor" textAnchor="middle" paintOrder="stroke" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">z{j + 1}</text>
                    </g>
                );
            })}
            {labels && scene.anchors.map((p, j) => {
                const s = P(p), o = frames ? [off[j][0] * 1.9, off[j][1] * 1.4 + 6] : off[j], x = s[0] + o[0], y = s[1] + o[1];
                return (
                    <g key={j} opacity={hl < 0 || hl === j ? 1 : 0.45}>
                        <path d={`M${s[0]} ${s[1]}L${x} ${y}`} stroke={CHAIN_COLORS[j]} strokeWidth="1" />
                        <circle cx={x} cy={y} r="8" fill={CHAIN_COLORS[j]} stroke="#fff" strokeWidth="1.2" />
                        <text x={x} y={y + 0.5} fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle" dominantBaseline="middle">{NUM[j]}</text>
                        {!compact && <text x={x + (o[0] < 0 ? -12 : 12)} y={y + 0.5} fontSize="10.5" fontWeight="700" fill="var(--color-fg)" textAnchor={o[0] < 0 ? 'end' : 'start'} dominantBaseline="middle" paintOrder="stroke" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">{names[j]}</text>}
                    </g>
                );
            })}
        </svg>
    );
}
