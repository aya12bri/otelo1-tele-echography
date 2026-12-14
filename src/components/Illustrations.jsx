/* Flat illustrations for the "Understand in 2 minutes" slides. Drawn in SVG, they follow the theme
   (colours come from the CSS variables) and stay sharp at any size. viewBox 400 × 300 for all. */

const C = {
    fg: 'var(--color-fg)', soft: 'var(--color-soft)', mute: 'var(--color-mute)', cyan: 'var(--color-cyan)',
    amber: 'var(--color-amber)', teal: 'var(--color-teal)', sky: 'var(--color-sky)'
};
const tint = (c, p) => `color-mix(in srgb, ${c} ${p}%, transparent)`;

function Frame({ children, label }) {
    return (
        <svg viewBox="0 0 400 300" role="img" aria-label={label} className="h-full w-full">
            <defs>
                <pattern id="ill-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill={tint(C.fg, 12)} /></pattern>
            </defs>
            <rect width="400" height="300" fill="url(#ill-dots)" />
            {children}
        </svg>
    );
}

function Person({ x, y, c, s = 1, probe }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <circle cx="0" cy="-30" r="11" fill={c} />
            <path d="M-17 8 Q-17 -14 0 -14 Q17 -14 17 8 Z" fill={c} />
            {probe && <rect x="14" y="-12" width="6" height="16" rx="3" fill={C.fg} transform="rotate(25 17 -4)" />}
        </g>
    );
}

/* 1. the expert is far from the patient */
export function IllProblem({ t }) {
    return (
        <Frame label={t('A hospital with the expert, far from a small village with the patient', 'Un hôpital avec l’expert, loin d’un petit village avec le patient')}>
            {/* road */}
            <path d="M142 196 C180 236 170 120 222 146 S286 232 300 206" fill="none" stroke={tint(C.fg, 18)} strokeWidth="14" strokeLinecap="round" />
            <path d="M142 196 C180 236 170 120 222 146 S286 232 300 206" fill="none" stroke={C.cyan} strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round">
                <animate attributeName="stroke-dashoffset" from="0" to="-56" dur="2s" repeatCount="indefinite" />
            </path>
            {/* hospital */}
            <g transform="translate(40 120)">
                <rect x="0" y="0" width="100" height="92" rx="6" fill={tint(C.sky, 22)} stroke={C.sky} strokeWidth="1.5" />
                {[0, 1, 2].map(r => [0, 1, 2].map(k => <rect key={r + '' + k} x={14 + k * 26} y={34 + r * 18} width="16" height="10" rx="2" fill={tint(C.sky, 45)} />))}
                <rect x="38" y="8" width="24" height="20" rx="4" fill="#fff" />
                <path d="M50 11 v14 M43 18 h14" stroke="#e11d48" strokeWidth="4" />
            </g>
            <Person x={90} y={108} c={C.sky} s={0.9} />
            <text x="90" y="232" textAnchor="middle" fontSize="13" fontWeight="600" fill={C.fg}>{t('Expert', 'Expert')}</text>
            {/* village */}
            <g transform="translate(300 150)">
                <path d="M0 26 L30 0 L60 26 Z" fill={C.amber} />
                <rect x="6" y="26" width="48" height="34" rx="3" fill={tint(C.amber, 25)} stroke={C.amber} strokeWidth="1.5" />
                <rect x="24" y="40" width="12" height="20" rx="2" fill={C.amber} />
            </g>
            <Person x={330} y={140} c={C.amber} s={0.8} />
            <text x="330" y="232" textAnchor="middle" fontSize="13" fontWeight="600" fill={C.fg}>{t('Patient', 'Patient')}</text>
            {/* distance */}
            <g transform="translate(200 58)">
                <rect x="-72" y="-20" width="144" height="40" rx="20" fill={tint(C.cyan, 14)} stroke={C.cyan} />
                <circle cx="-48" cy="0" r="9" fill="none" stroke={C.cyan} strokeWidth="2" />
                <path d="M-48 -5 v5 l4 3" stroke={C.cyan} strokeWidth="2" fill="none" strokeLinecap="round" />
                <text x="-30" y="5" textAnchor="start" fontSize="14" fontWeight="700" fill={C.fg}>{t('hours away', 'à des heures')}</text>
            </g>
        </Frame>
    );
}

/* 2. three people, two places */
export function IllPeople({ t }) {
    const card = (x, w, c, title) => (
        <g>
            <rect x={x} y="56" width={w} height="190" rx="18" fill={tint(c, 10)} stroke={tint(c, 55)} />
            <text x={x + w / 2} y="80" textAnchor="middle" fontSize="12" fontWeight="600" fill={C.soft}>{title}</text>
        </g>
    );
    return (
        <Frame label={t('The patient and the nurse in a health post; the expert in a hospital far away', 'Le patient et l’infirmière dans un centre de santé ; l’expert dans un hôpital loin')}>
            {card(20, 214, C.teal, t('Health post', 'Centre de santé'))}
            {card(268, 112, C.sky, t('Hospital', 'Hôpital'))}
            {/* table + patient lying */}
            <rect x="40" y="190" width="150" height="10" rx="4" fill={tint(C.fg, 35)} />
            <rect x="50" y="200" width="6" height="30" fill={tint(C.fg, 35)} /><rect x="174" y="200" width="6" height="30" fill={tint(C.fg, 35)} />
            <circle cx="62" cy="176" r="11" fill={C.amber} />
            <rect x="74" y="168" width="96" height="20" rx="10" fill={C.amber} />
            {/* robot on the belly */}
            <g transform="translate(118 120)">
                <rect x="-20" y="0" width="40" height="18" rx="4" fill={C.cyan} />
                <path d="M-14 18 L-20 48 M14 18 L20 48" stroke={C.cyan} strokeWidth="3" />
                <path d="M0 18 L0 44" stroke={C.fg} strokeWidth="4" strokeLinecap="round" />
                <ellipse cx="0" cy="48" rx="22" ry="4" fill="none" stroke={C.cyan} strokeWidth="3" />
            </g>
            <Person x={205} y={165} c={C.teal} s={1} />
            {/* expert at a desk */}
            <rect x="282" y="150" width="84" height="8" rx="3" fill={tint(C.fg, 35)} />
            <rect x="300" y="104" width="50" height="34" rx="4" fill={tint(C.fg, 75)} />
            <path d="M310 130 L325 112 L340 130 Z" fill={tint(C.cyan, 70)} />
            <Person x={324} y={200} c={C.sky} s={0.95} probe />
            {/* the link between the two places */}
            <path d="M236 150 H266" stroke={C.cyan} strokeWidth="2" strokeDasharray="4 5" />
            {[[62, t('Patient', 'Patient'), C.amber], [205, t('Nurse', 'Infirmière'), C.teal], [324, t('Expert', 'Expert'), C.sky]].map(([x, l, c]) => (
                <g key={l}><rect x={x - 38} y="258" width="76" height="24" rx="12" fill={tint(c, 18)} /><text x={x} y="274" textAnchor="middle" fontSize="12" fontWeight="600" fill={C.fg}>{l}</text></g>
            ))}
        </Frame>
    );
}

/* 3. the loop: gesture out, image back */
export function IllLoop({ t }) {
    const R = 84, cx = 200, cy = 146;
    const nodes = [
        ['hand', t('Expert moves', 'L’expert bouge'), C.sky, -90],
        ['net', t('Network', 'Réseau'), C.cyan, 0],
        ['robot', t('Robot copies', 'Le robot copie'), C.teal, 90],
        ['image', t('Image\nreturns', 'L’image\nrevient'), C.amber, 180]
    ];
    const P = a => [cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180)];
    const glyph = (k, c) => ({
        hand: <rect x="-4" y="-12" width="8" height="24" rx="4" fill={c} />,
        net: <g fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round"><path d="M-10 4 a14 14 0 0 1 20 0" /><path d="M-5 9 a7 7 0 0 1 10 0" /><circle cx="0" cy="13" r="1.5" fill={c} /></g>,
        robot: <g><rect x="-11" y="-12" width="22" height="11" rx="3" fill={c} /><path d="M0 -1 V12" stroke={C.fg} strokeWidth="3" strokeLinecap="round" /></g>,
        image: <path d="M0 -12 L-12 10 A14 14 0 0 0 12 10 Z" fill={c} />
    })[k];
    return (
        <Frame label={t('A loop: the expert moves, the network carries it, the robot copies, the image comes back', 'Une boucle : l’expert bouge, le réseau transmet, le robot copie, l’image revient')}>
            <circle cx={cx} cy={cy} r={R} fill="none" stroke={tint(C.fg, 15)} strokeWidth="10" />
            <path id="ill-loop" d={`M${cx} ${cy - R} A${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R}`} fill="none" stroke={C.cyan} strokeWidth="2.5" strokeDasharray="4 7" />
            <circle r="6" fill={C.cyan}><animateMotion dur="4s" repeatCount="indefinite" rotate="auto"><mpath href="#ill-loop" /></animateMotion></circle>
            {[45, 135, 225, 315].map(a => { const [x, y] = P(a); return <path key={a} d="M-5 -6 L5 0 L-5 6" transform={`translate(${x} ${y}) rotate(${a + 90})`} fill="none" stroke={C.cyan} strokeWidth="2.5" strokeLinecap="round" />; })}
            {nodes.map(([k, l, c, a]) => {
                const [x, y] = P(a);
                const side = a === 0 ? 1 : a === 180 ? -1 : 0, lx = x + side * 32, ly = a === -90 ? y - 34 : a === 90 ? y + 44 : y - 4;
                return (
                    <g key={k}>
                        <circle cx={x} cy={y} r="24" fill="var(--color-ink)" stroke={c} strokeWidth="2.5" />
                        <g transform={`translate(${x} ${y})`}>{glyph(k, c)}</g>
                        <text x={lx} y={ly} textAnchor={side > 0 ? 'start' : side < 0 ? 'end' : 'middle'} fontSize="13" fontWeight="600" fill={C.fg}>
                            {l.split('\n').map((w, n, all) => <tspan key={n} x={lx} dy={n ? 16 : all.length > 1 ? -4 : 4}>{w}</tspan>)}
                        </text>
                    </g>
                );
            })}
            <text x={cx} y={cy - 2} textAnchor="middle" fontSize="22" fontWeight="700" fill={C.fg}>{t('Live', 'En direct')}</text>
            <text x={cx} y={cy + 17} textAnchor="middle" fontSize="12" fill={C.soft}>{t('many times a second', 'plusieurs fois / s')}</text>
        </Frame>
    );
}

/* 4. two roads for the signal: satellite (far, slow) and 4G (short, fast) */
export function IllNetwork({ t }) {
    return (
        <Frame label={t('The satellite path goes 36 000 km up and down; the 4G path stays on the ground', 'Le chemin satellite monte et descend de 36 000 km ; le chemin 4G reste au sol')}>
            <path d="M-20 300 Q200 190 420 300 Z" fill={tint(C.sky, 20)} stroke={tint(C.sky, 60)} />
            {/* two places */}
            {[[72, 238, C.sky, t('Expert', 'Expert')], [328, 238, C.amber, t('Patient', 'Patient')]].map(([x, y, c, l]) => (
                <g key={l}>
                    <rect x={x - 22} y={y - 26} width="44" height="30" rx="4" fill={tint(c, 30)} stroke={c} strokeWidth="1.5" />
                    <text x={x} y={y + 24} textAnchor="middle" fontSize="12" fontWeight="600" fill={C.fg}>{l}</text>
                </g>
            ))}
            {/* satellite path */}
            <path id="ill-sat" d="M72 210 L200 52 L328 210" fill="none" stroke={C.amber} strokeWidth="2" strokeDasharray="5 6" />
            <circle r="4.5" fill={C.amber}><animateMotion dur="3s" repeatCount="indefinite"><mpath href="#ill-sat" /></animateMotion></circle>
            <g transform="translate(200 46)">
                <rect x="-36" y="-5" width="26" height="10" fill={C.sky} /><rect x="10" y="-5" width="26" height="10" fill={C.sky} />
                <rect x="-9" y="-9" width="18" height="18" rx="2" fill={C.amber} />
            </g>
            <g transform="translate(200 92)">
                <rect x="-50" y="-13" width="100" height="26" rx="13" fill={tint(C.amber, 18)} />
                <text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.fg}>{t('Satellite ≈ 0.5 s', 'Satellite ≈ 0,5 s')}</text>
            </g>
            {/* 4G path, along the ground */}
            <path id="ill-4g" d="M94 222 Q200 196 306 222" fill="none" stroke={C.cyan} strokeWidth="2.5" />
            <circle r="4.5" fill={C.cyan}><animateMotion dur="0.9s" repeatCount="indefinite"><mpath href="#ill-4g" /></animateMotion></circle>
            <g transform="translate(200 186)">
                <path d="M0 22 L-8 -4 M0 22 L8 -4 M-5 6 H5" stroke={C.cyan} strokeWidth="2" />
                <path d="M-12 -10 a14 14 0 0 1 24 0 M-6 -6 a7 7 0 0 1 12 0" stroke={C.cyan} strokeWidth="2" fill="none" />
            </g>
            <g transform="translate(200 160)">
                <rect x="-44" y="-12" width="88" height="24" rx="12" fill={tint(C.cyan, 18)} />
                <text x="0" y="4" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.fg}>{t('4G ≈ 0.02 s', '4G ≈ 0,02 s')}</text>
            </g>
        </Frame>
    );
}
