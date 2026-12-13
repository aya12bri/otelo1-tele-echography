import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import Stage from '../three/Stage.jsx';
import { createDirector, createTelemetry } from '../three/director.js';
import { StatusPill, useTelemetry, Callouts } from '../components/hud.jsx';
import { useLang, useTitle, fmt } from '../lib/i18n.jsx';
import { useTheme } from '../lib/theme.js';
import { chart, hover, C } from '../lib/charts.js';
import * as K from '../lib/kin.js';
import Icon from '../components/Icon.jsx';
import { Heading, Reveal, Card } from '../components/fx.jsx';

const D = Math.PI / 180;
const REF = K.wristRate(90 * D);
const poseFor = d => [0, 0, 0.5, (180 - d) * D, 0, 5];        // d = distance to the central singularity, 180° − q4

function Gauge({ label, value, unit, color = 'var(--color-cyan)', bar }) {
    return (
        <div className="min-w-0 rounded-xl border border-line bg-fg/[0.03] p-3 max-sm:p-2">
            <p className="mono truncate text-[0.6rem] uppercase tracking-[0.14em] text-mute max-sm:text-[0.52rem] max-sm:tracking-normal">{label}</p>
            <p className="mono mt-1 text-lg text-fg max-sm:text-sm">{value}<span className="ml-1 text-xs text-mute max-sm:hidden">{unit}</span></p>
            {bar !== undefined && <div className="mt-2 h-1 overflow-hidden rounded bg-fg/10"><div className="h-full rounded transition-[width] duration-200" style={{ width: `${Math.min(100, bar * 100)}%`, background: color }} /></div>}
        </div>
    );
}

export default function Singularity() {
    const { lang, t } = useLang();
    const theme = useTheme();
    useTitle('The singularity', 'La singularité');
    const director = useMemo(() => createDirector({
        shot: { pos: [8.2, 3.9, 9.4], target: [0, 1.9, 0] }, q: poseFor(40), anim: null, telRate: 0.05, scene: 'studio', calloutsOn: true,
        show: { axes: true, beam: true, cone: false, frames: false, patient: true, housing: true, rcm: true }
    }), []);
    const telemetry = useMemo(createTelemetry, []);
    const tel = useTelemetry(telemetry);
    const [d, setD] = useState(40);
    const [crossing, setCrossing] = useState(false);
    const [peak, setPeak] = useState(0);
    const rateCv = useRef(), tip = useRef(), crossT0 = useRef(0);

    useEffect(() => {
        const wide = matchMedia('(min-width: 1024px)').matches;
        director.shotOffset = [wide ? 0.17 : 0, wide ? 0 : 0.2];
        if (innerWidth < 640) director.fly({ pos: [11, 4.2, 12.5], target: [0, 1.7, 0] });
    }, [director]);
    useEffect(() => { if (!crossing) director.goto(poseFor(d)); }, [d, crossing, director]);
    useEffect(() => {
        if (!crossing) return;
        setPeak(p => Math.max(p, tel.speed));
        if (!tel.anim && performance.now() - crossT0.current > 800) setCrossing(false);
    }, [tel, crossing]);

    const cross = () => { crossT0.current = performance.now(); setPeak(0); setCrossing(true); director.play('cross', { dur: 7 }); };
    const setDist = v => { if (crossing) { director.stop(); setCrossing(false); } setD(v); };

    const q4 = (180 - d) * D;
    const rate = K.wristRate(q4), det = K.detFormula(q4), ik = K.invCond(q4), tilt = K.tiltDeg(q4);
    const hot = rate > 3;

    // rate chart
    useEffect(() => {
        const draw = () => chart(rateCv.current, {
            x: [0, 90], y: [0, 13], xt: [0, 10, 20, 30, 45, 60, 75, 90], yt: [0, 3, 6, 9, 12], yd: 0,
            xl: t('distance to the singularity, 180° − q₄ (deg)', 'distance à la singularité, 180° − q₄ (deg)'), yl: t('wrist rate (rad/s)', 'vitesse poignet (rad/s)'),
            hlines: [{ y: 3, color: C.red }],
            series: [{ color: C.cyan, pts: Array.from({ length: 180 }, (_, i) => { const x = 0.5 + i * 0.5; return [x, K.wristRate((180 - x) * D)]; }) }],
            dots: d <= 90 ? [{ x: d, y: Math.min(rate, 13), color: hot ? C.red : C.cyan, r: 6 }] : [],
            labels: [{ x: 55, y: 3.8, text: t('too fast for a calm gesture', 'trop rapide pour un geste calme'), align: 'left' }].concat(d <= 90 ? [{ x: d, y: Math.min(rate, 12.2), text: `${fmt(rate, 2, lang)} rad/s`, dx: 10, dy: -4 }] : [])
        }, lang);
        draw();
        const ro = new ResizeObserver(draw); ro.observe(rateCv.current);
        return () => ro.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [d, lang, theme]);
    useEffect(() => hover(rateCv.current, tip.current, x => {
        const r = K.wristRate((180 - x) * D);
        return { x, y: Math.min(r, 13), html: `<b>${fmt(x, 1, lang)}°</b> · ${fmt(r, 2, lang)} rad/s · ×${fmt(r / REF, 0, lang)}` };
    }), [lang]);

    return (
        <main id="main">
            {/* ---------- interactive wrist ---------- */}
            <section className="relative h-[100svh] min-h-[680px] overflow-hidden" aria-label={t('Interactive singularity', 'Singularité interactive')}>
                <Stage director={director} telemetry={telemetry} orbit orbitZoom={false} className="absolute inset-0" />
                <Callouts director={director} active={['R1', 'R2', 'R3', 'RCM']} />
                <div className="absolute bottom-4 left-4 z-10 w-[min(440px,calc(100%-2rem))] md:bottom-8 md:left-8 lg:bottom-auto lg:top-24">
                    <div className="glass-strong hud rounded-2xl p-5 md:p-6">
                        <p className="kicker text-danger max-sm:hidden">{t('Singularity', 'Singularité')}</p>
                        <h1 className="mt-2 font-display text-[clamp(1.35rem,2.4vw,1.85rem)] font-semibold leading-tight">{t('When two motors do the same job', 'Quand deux moteurs font le même travail')}</h1>
                        <p className="mt-2 text-[0.9rem] leading-relaxed text-soft max-sm:hidden">{t('Bring the probe towards the vertical. When R1 and R3 line up, the robot loses one way of turning, and its wrist has to spin faster and faster for the same gesture.', 'Amenez la sonde vers la verticale. Quand R1 et R3 s’alignent, le robot perd une façon de tourner, et son poignet doit tourner de plus en plus vite pour le même geste.')}</p>
                        <label className="mt-4 block">
                            <span className="flex items-center justify-between text-[0.78rem] text-soft">
                                <span>{t('Distance to the singularity', 'Distance à la singularité')}</span>
                                <span className="mono text-fg">{fmt(d, 1, lang)}°</span>
                            </span>
                            <input type="range" min="0.5" max="180" step="0.5" value={d} onChange={e => setDist(+e.target.value)} className="range mt-2 w-full" aria-label={t('Distance to the singularity (degrees)', 'Distance à la singularité (degrés)')} />
                            <span className="mt-1 flex justify-between text-[0.66rem] text-mute"><span>{t('central (vertical)', 'centrale (verticale)')}</span><span>{t('peripheral (max tilt)', 'périphérique (incl. max)')}</span></span>
                        </label>
                        <div className="mt-4 grid grid-cols-2 gap-2 max-sm:mt-3 max-sm:grid-cols-4 max-sm:gap-1.5">
                            <Gauge label={t('Probe tilt', 'Inclinaison')} value={fmt(tilt, 1, lang)} unit="°" />
                            <Gauge label="det J" value={fmt(det, 3, lang)} unit="" color={Math.abs(det) < 0.05 ? 'var(--color-danger)' : 'var(--color-cyan)'} bar={Math.abs(det) / 0.31} />
                            <Gauge label={t('Dexterity 1/κ', 'Dextérité 1/κ')} value={fmt(ik, 2, lang)} unit="" color={ik < 0.1 ? 'var(--color-danger)' : 'var(--color-teal)'} bar={ik} />
                            <Gauge label={t('Wrist rate', 'Vitesse poignet')} value={crossing ? fmt(tel.speed, 1, lang) : fmt(rate, 2, lang)} unit={crossing ? 'rad/s' : `rad/s · ×${fmt(rate / REF, 0, lang)}`} color={hot || (crossing && tel.speed > 3) ? 'var(--color-danger)' : 'var(--color-cyan)'} bar={(crossing ? tel.speed : rate) / 12} />
                        </div>
                        <p className="mt-2 text-[0.7rem] text-mute max-sm:hidden">{crossing ? t(`Live speed while the probe crosses the vertical · peak ${fmt(peak, 1, lang)} rad/s`, `Vitesse en direct pendant le passage par la verticale · pic ${fmt(peak, 1, lang)} rad/s`) : t('Wrist rate for a calm hand gesture of 0.1 rad/s.', 'Vitesse du poignet pour un geste calme de la main de 0,1 rad/s.')}</p>
                        <div className="mt-4 flex flex-wrap items-center gap-2 max-sm:mt-3">
                            <button className="btn btn-primary btn-sm" onClick={cross} disabled={crossing}><Icon name="play" className="h-4 w-4" />{t('Cross the vertical', 'Passer par la verticale')}</button>
                            <button className="chip" onClick={() => setDist(0.5)}>{t('Central', 'Centrale')}</button>
                            <button className="chip" onClick={() => setDist(180)}>{t('Peripheral', 'Périphérique')}</button>
                        </div>
                    </div>
                </div>
                <div className="absolute right-6 top-24 z-10 max-lg:left-4 max-lg:right-auto max-lg:top-20"><StatusPill tel={tel} /></div>
            </section>

            {/* ---------- in plain words ---------- */}
            <section className="relative border-t border-line py-24">
                <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
                <div className="relative mx-auto grid max-w-[1280px] gap-12 px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
                    <div>
                        <p className="kicker text-amber">{t('In plain words', 'En mots simples')}</p>
                        <Heading className="mt-4 font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('Think of a desk lamp pointing straight down', 'Pensez à une lampe de bureau dirigée vers le bas')}</Heading>
                        <p className="mt-5 text-lg leading-relaxed text-soft">{t('Turning its base or twisting its head gives the same result: one way of moving is lost. OTELO 1 has the same problem when the probe is perpendicular to the skin. The R1 axis and the probe axis (R3) are then aligned, so only their sum q₃ + q₅ matters.', 'Tourner son pied ou tourner sa tête donne le même résultat : une façon de bouger est perdue. OTELO 1 a le même problème quand la sonde est perpendiculaire à la peau. L’axe de R1 et l’axe de la sonde (R3) sont alors alignés, et seule leur somme q₃ + q₅ compte.')}</p>
                        <p className="mt-4 text-lg leading-relaxed text-soft">{t('The catch: perpendicular is the position sonographers use the most.', 'Le piège : la position perpendiculaire est celle que les échographistes utilisent le plus.')}</p>
                    </div>
                    <Reveal className="grid gap-4 sm:grid-cols-2">
                        {[
                            ['danger', 'Central singularity', 'Singularité centrale', 'q₄ = ±180°', 'Probe perpendicular to the skin. R1 and R3 are aligned and one rotation is lost. Right in the most used position.', 'Sonde perpendiculaire à la peau. R1 et R3 sont alignés et une rotation est perdue. En plein dans la position la plus utilisée.', 0.5],
                            ['amber', 'Peripheral singularity', 'Singularité périphérique', 'q₄ = 0', 'Maximum tilt 2α = 85.4°. The three wrist axes are in one plane, at the edge of the workspace. Rarely used (tilts are usually below 25°, up to 60°).', 'Inclinaison maximale 2α = 85,4°. Les trois axes du poignet sont dans un même plan, au bord de l’espace de travail. Peu utilisée (inclinaisons habituellement sous 25°, jusqu’à 60°).', 180]
                        ].map(([c, en, fr, eq, den, dfr, v]) => (
                            <Card key={en} className="hud flex flex-col rounded-2xl p-6">
                                <span className={`mono text-xs ${c === 'danger' ? 'text-danger' : 'text-amber'}`}>{eq}</span>
                                <h3 className="mt-2 text-lg font-semibold">{t(en, fr)}</h3>
                                <p className="mt-2 flex-1 text-sm leading-relaxed text-soft">{t(den, dfr)}</p>
                                <button className="chip mt-5 self-start" onClick={() => { setDist(v); scrollTo({ top: 0, behavior: 'smooth' }); }}><Icon name="cube" className="h-4 w-4" />{t('Show in 3D', 'Voir en 3D')}</button>
                            </Card>
                        ))}
                    </Reveal>
                </div>
            </section>

            {/* ---------- the numbers ---------- */}
            <section className="border-t border-line py-24">
                <div className="mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-cyan">{t('Same gesture, very different motor speeds', 'Même geste, vitesses moteurs très différentes')}</p>
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('About 65 times faster at 1° from the vertical', 'Environ 65 fois plus vite à 1° de la verticale')}</Heading>
                    <p className="mt-4 max-w-2xl text-lg leading-relaxed text-soft">{t('The expert turns the probe at a calm 0.1 rad/s. Solving q̇ = J⁻¹ẋ gives the speed the three wrist motors need: 0.18 rad/s at q₄ = 90°, but 11.95 rad/s at 1° from the singularity.', 'L’expert tourne la sonde à 0,1 rad/s, un geste calme. En résolvant q̇ = J⁻¹ẋ, on obtient la vitesse nécessaire aux trois moteurs du poignet : 0,18 rad/s en q₄ = 90°, mais 11,95 rad/s à 1° de la singularité.')}</p>
                    <Card className="hud relative mt-10 rounded-2xl p-5 md:p-7">
                        <div className="relative">
                            <canvas ref={rateCv} width="900" height="380" className="w-full" role="img" aria-label={t('Wrist rate against the distance to the singularity', 'Vitesse du poignet selon la distance à la singularité')} />
                            <div ref={tip} hidden className="chart-tip" />
                        </div>
                        <p className="mt-3 text-sm text-mute">{t('The dot follows the slider at the top of the page. Hover the curve to read the values.', 'Le point suit le curseur en haut de la page. Survolez la courbe pour lire les valeurs.')}</p>
                    </Card>
                </div>
            </section>

            {/* ---------- why it matters + fixes ---------- */}
            <section className="border-t border-line py-24">
                <div className="mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-danger">{t('Why it matters', 'Pourquoi c’est important')}</p>
                    <Heading className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-tight tracking-tight">{t('A jerk the expert cannot correct in time', 'Un à-coup que l’expert ne peut pas corriger à temps')}</Heading>
                    <p className="mt-4 max-w-3xl text-lg leading-relaxed text-soft">{t('Near the vertical, a small hand motion can cause a fast, jerky rotation of the wrist: the image becomes unstable, the patient may feel discomfort, and the motor limits can be exceeded. With a satellite link the expert sees it about one second later, so the robot itself must handle the singularity.', 'Près de la verticale, un petit mouvement de la main peut provoquer une rotation rapide et saccadée du poignet : l’image devient instable, le patient peut être gêné et les limites des moteurs peuvent être dépassées. Avec une liaison satellite, l’expert le voit environ une seconde plus tard : c’est donc le robot lui-même qui doit gérer la singularité.')}</p>
                    <Reveal as="ol" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            ['Limit the speed', 'Limiter la vitesse', 'Cap the joint rates of the wrist motors.', 'Plafonner les vitesses articulaires des moteurs du poignet.'],
                            ['Use only one motor', 'N’utiliser qu’un moteur', 'Near q₄ = ±180°, use R1 or R3 alone (they are redundant there) and accept a small orientation error: echography is non-invasive.', 'Près de q₄ = ±180°, n’utiliser que R1 ou R3 (redondants à cet endroit) et accepter une petite erreur d’orientation : l’échographie est non invasive.'],
                            ['Step aside', 'S’écarter', 'Turn the probe by less than 5° in the image plane to stay away from the singular point.', 'Tourner la sonde de moins de 5° dans le plan de coupe pour rester loin du point singulier.'],
                            ['Change the mechanics', 'Changer la mécanique', 'Redesign the robot so the singularity leaves the useful workspace, as was done for OTELO 2.', 'Repenser le robot pour sortir la singularité de l’espace utile, comme pour OTELO 2.']
                        ].map(([en, fr, den, dfr], i) => (
                            <Card as="li" key={en} className="hud rounded-2xl p-6">
                                <span className="mono grid h-9 w-9 place-items-center rounded-lg bg-danger/10 text-sm text-danger">{i + 1}</span>
                                <h3 className="mt-4 font-semibold">{t(en, fr)}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-soft">{t(den, dfr)}</p>
                            </Card>
                        ))}
                    </Reveal>
                    <Reveal className="mt-8 grid gap-4 md:grid-cols-3">
                        {[
                            ['/lab?anim=cross', 'cube', 'Watch it in the 3D lab', 'La voir dans le labo 3D'],
                            ['/learn?level=eng#singularity', 'book', 'The maths: det J and 1/κ', 'Les maths : det J et 1/κ'],
                            ['/mission', 'island', 'Why the delay matters', 'Pourquoi le retard compte']
                        ].map(([to, ic, en, fr]) => (
                            <Card as={Link} key={to} to={to} className="hud group flex items-center gap-4 rounded-2xl p-5 transition-colors hover:border-cyan/40">
                                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan"><Icon name={ic} /></span>
                                <span className="flex-1 font-medium">{t(en, fr)}</span>
                                <Icon name="arrow" className="h-4 w-4 text-mute transition-transform group-hover:translate-x-1" />
                            </Card>
                        ))}
                    </Reveal>
                </div>
            </section>
        </main>
    );
}
