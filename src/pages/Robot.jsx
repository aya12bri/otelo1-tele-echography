import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PHOTOS } from '../data/photos.js';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { Heading, Reveal, Card } from '../components/fx.jsx';

const MAP = [
    [['Slides inside the housing (lead screw, guide shafts, sensor)', 'Glissières dans le boîtier (vis, arbres, capteur)'], 'P1, P2', ['Place the contact point on the skin (5 cm each)', 'Placent le point de contact sur la peau (5 cm chacune)'], 'q₁, q₂ · σ = 1', 0],
    [['Pink motor under the housing', 'Moteur rose sous le boîtier'], 'R1', ['Direction in which the probe leans', 'Direction dans laquelle la sonde penche'], 'q₃ · z₃ = −z_w', 2],
    [['L-bracket + big cylinder', 'Équerre + gros cylindre'], 'R2', ['Probe tilt θ (0° to 85.4°)', 'Inclinaison θ (0° à 85,4°)'], 'q₄ · α = 42.7°', 3],
    [['Pink ring housing, Harmonic Drive motor, brass cup', 'Carter rose, moteur Harmonic Drive, godet en laiton'], 'R3', ['Turns the ultrasound image plane', 'Tourne le plan de coupe'], 'q₅ · α = 42.7°', 4],
    [['Probe sliding in the brass cup', 'Sonde qui coulisse dans le godet'], 'P3', ['Contact force (3 cm stroke)', 'Effort de contact (course 3 cm)'], 'q₆ · σ = 1', 5],
    [['White ring, rods, struts', 'Anneau blanc, tiges, entretoises'], '–', ['Fixed base held by the assistant; ring centre = RCM', 'Base fixe tenue par l’assistant ; centre de l’anneau = RCM'], 'R_w, z_w = 0', null]
];

function PhotoCard({ p, i, onZoom }) {
    const { lang, t } = useLang();
    const [hot, setHot] = useState(-1);
    const [pin, setPin] = useState(-1);
    const cur = hot >= 0 ? hot : pin;
    const toggle = k => setPin(pin === k ? -1 : k);
    const flip = i % 2 === 1;
    return (
        <article id={p.id} className="scroll-mt-28 grid items-start gap-10 lg:grid-cols-2">
            <div className={`relative overflow-hidden rounded-[22px] lg:sticky lg:top-24 border border-fg/10 bg-black shadow-[0_40px_100px_-40px_rgb(0_0_0/0.9)] ${flip ? 'lg:order-2' : ''}`}>
                <img src={p.src + '.webp'} srcSet={`${p.src}-640.webp 640w, ${p.src}.webp ${p.w}w`} sizes="(max-width: 1024px) 100vw, 620px"
                    width={p.w} height={p.h} alt={p.title[lang]} loading={i ? 'lazy' : 'eager'}
                    className="block w-full cursor-zoom-in" onClick={() => onZoom(p)} />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                <span className="mono pointer-events-none absolute left-4 top-4 rounded-full border border-fg/15 bg-ink/60 px-3 py-1 text-[0.66rem] tracking-[0.18em] text-soft backdrop-blur">
                    IMG_{String(i + 1).padStart(2, '0')} · {p.spots.length} {t('PARTS', 'PIÈCES')}
                </span>
                {p.spots.map((s, k) => (
                    <button key={k} type="button" aria-label={`${k + 1}. ${s[lang][0]}`}
                        onMouseEnter={() => setHot(k)} onMouseLeave={() => setHot(-1)} onFocus={() => setHot(k)} onBlur={() => setHot(-1)}
                        onClick={() => { toggle(k); if (innerWidth < 1024) document.getElementById(`${p.id}-${k}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }}
                        className={`spot absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full mono text-[0.72rem] font-semibold transition-all duration-300 ${cur === k ? 'on scale-125 bg-cyan text-on-accent' : 'bg-black/60 text-cyan'}`}
                        style={{ left: s.x + '%', top: s.y + '%' }}>
                        {k + 1}
                    </button>
                ))}
            </div>
            <div className={flip ? 'lg:order-1' : ''}>
                <p className="kicker text-cyan">{t('Photo', 'Photo')} {i + 1} / {PHOTOS.length}</p>
                <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold leading-tight tracking-tight">{p.title[lang]}</h2>
                <p className="mt-4 leading-relaxed text-soft">{p.text[lang]}</p>
                <ol className="mt-6 space-y-2">
                    {p.spots.map((s, k) => (
                        <li key={k} id={`${p.id}-${k}`} tabIndex={0}
                            onMouseEnter={() => setHot(k)} onMouseLeave={() => setHot(-1)}
                            onClick={e => { if (!e.target.closest('a')) toggle(k); }} onKeyDown={e => e.key === 'Enter' && toggle(k)}
                            className={`flex cursor-pointer gap-3.5 rounded-xl border p-3.5 transition-colors ${cur === k ? 'border-cyan/60 bg-cyan/[0.07]' : 'border-fg/[0.07] bg-fg/[0.02] hover:border-fg/15'}`}>
                            <b className={`mono grid h-7 w-7 flex-none place-items-center rounded-lg text-[0.72rem] ${cur === k ? 'bg-cyan text-on-accent' : 'bg-cyan/10 text-cyan'}`}>{k + 1}</b>
                            <div className="min-w-0">
                                <strong className="font-semibold text-fg">{s[lang][0]}</strong>
                                <p className="mt-0.5 text-[0.9rem] leading-relaxed text-soft">
                                    {s[lang][1]}
                                    {s.j !== undefined && <> <Link to={`/lab?joint=${s.j}`} className="whitespace-nowrap font-medium text-cyan hover:underline">{t('See it move in 3D', 'Voir bouger en 3D')} →</Link></>}
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </article>
    );
}

export default function Robot() {
    const { lang, t } = useLang();
    useTitle('The real robot', 'Le vrai robot');
    const [zoom, setZoom] = useState(null);
    useEffect(() => {
        if (!zoom) return;
        const k = e => e.key === 'Escape' && setZoom(null);
        addEventListener('keydown', k);
        return () => removeEventListener('keydown', k);
    }, [zoom]);
    const L = lang === 'fr' ? 1 : 0;

    return (
        <main id="main">
            <header className="relative overflow-hidden border-b border-fg/5 pb-16 pt-36 max-sm:pt-28">
                <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
                <div className="pointer-events-none absolute -top-40 right-0 h-[520px] w-[800px] rounded-full bg-teal/10 blur-[120px]" />
                <div className="relative mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-teal">{t('Polytech Orléans robotics lab', 'Labo de robotique de Polytech Orléans')}</p>
                    <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.6rem)] font-semibold leading-[1.02] tracking-tight">
                        {t('The real robot, ', 'Le vrai robot, ')}<span className="text-gradient">{t('part by part', 'pièce par pièce')}</span>
                    </h1>
                    <p className="mt-6 max-w-2xl text-lg leading-relaxed text-soft">
                        {t('Photos we took in class. ', 'Photos prises en cours. ')}<b className="text-fg">{t('Hover or tap a number', 'Survolez ou touchez un numéro')}</b>
                        {t(' to find a part, and follow “See it move in 3D” to watch the same part in the 3D model, which was rebuilt from these photos.', ' pour trouver une pièce, et suivez « Voir bouger en 3D » pour voir la même pièce dans le modèle 3D, reconstruit à partir de ces photos.')}
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link to="/lab" className="btn btn-primary"><Icon name="cube" className="h-4 w-4" />{t('Open the 3D lab', 'Ouvrir le labo 3D')}</Link>
                        <Link to="/lab?scene=bench" className="btn btn-ghost"><Icon name="layers" className="h-4 w-4" />{t('3D model on a lab bench', 'Modèle 3D sur paillasse')}</Link>
                        <a href="#map" onClick={e => { e.preventDefault(); document.getElementById('map').scrollIntoView({ behavior: 'smooth' }); }} className="btn btn-ghost"><Icon name="arrow" className="h-4 w-4" />{t('Photo → model table', 'Tableau photo → modèle')}</a>
                    </div>
                    <div className="mt-12 flex gap-3 overflow-x-auto pb-2">
                        {PHOTOS.map((p, i) => (
                            <a key={p.id} href={'#' + p.id} onClick={e => { e.preventDefault(); document.getElementById(p.id).scrollIntoView({ behavior: 'smooth' }); }}
                                className="group relative h-20 w-28 flex-none overflow-hidden rounded-xl border border-fg/10 transition-colors hover:border-cyan/60">
                                <img src={p.src + '-640.webp'} alt="" loading="lazy" className="h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-100" />
                                <span className="mono absolute bottom-1 left-2 text-[0.62rem] text-fg/80">{String(i + 1).padStart(2, '0')}</span>
                            </a>
                        ))}
                    </div>
                </div>
            </header>

            <section className="mx-auto max-w-[1280px] space-y-28 px-6 py-20 max-sm:space-y-20">
                {PHOTOS.map((p, i) => <PhotoCard key={p.id} p={p} i={i} onZoom={setZoom} />)}
            </section>

            <section id="map" className="scroll-mt-24 border-t border-fg/5 bg-fg/[0.015] py-20">
                <div className="mx-auto max-w-[1280px] px-6">
                    <p className="kicker text-cyan">{t('Cross-reference', 'Correspondance')}</p>
                    <Heading className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold tracking-tight">{t('From the photo to the 3D model and the maths', 'De la photo au modèle 3D et aux maths')}</Heading>
                    <div className="mt-8 overflow-x-auto rounded-2xl border border-fg/10">
                        <table className="w-full min-w-[720px] border-collapse text-sm">
                            <thead>
                                <tr className="bg-fg/[0.03] text-left">
                                    {[['Real part', 'Pièce réelle'], ['Joint', 'Articulation'], ['What it does', 'Rôle'], ['In the model', 'Dans le modèle'], ['3D', '3D']].map(([en, fr]) => (
                                        <th key={en} className="mono border-b border-fg/10 px-4 py-3 text-[0.68rem] font-medium uppercase tracking-[0.14em] text-mute">{t(en, fr)}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {MAP.map(([part, j, role, model, jj]) => (
                                    <tr key={j} className="border-b border-fg/5 last:border-0 hover:bg-fg/[0.02]">
                                        <td className="px-4 py-3 text-soft">{part[L]}</td>
                                        <td className="mono px-4 py-3 font-semibold text-cyan">{j}</td>
                                        <td className="px-4 py-3 text-soft">{role[L]}</td>
                                        <td className="mono px-4 py-3 text-[0.8rem] text-fg">{model}</td>
                                        <td className="px-4 py-3">{jj !== null && <Link to={`/lab?joint=${jj}`} className="inline-flex items-center gap-1 text-cyan hover:underline"><Icon name="play" className="h-3.5 w-3.5" />{t('Show', 'Voir')}</Link>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-6 max-w-3xl text-sm leading-relaxed text-mute">
                        {t('Photos taken during the Medical Robotics course at Polytech Orléans. Faces of other students are blurred. Part names are our reading of the hardware; the joint values and angles come from the group report.',
                            'Photos prises pendant le cours de Robotique médicale à Polytech Orléans. Les visages des autres étudiants sont floutés. Les noms des pièces sont notre lecture du matériel ; les valeurs articulaires et les angles viennent du rapport de groupe.')}
                    </p>
                </div>
            </section>

            {zoom && (
                <div className="fixed inset-0 z-[100] grid place-items-center bg-black/90 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={zoom.title[lang]} onClick={() => setZoom(null)}>
                    <img src={zoom.src + '.webp'} alt={zoom.title[lang]} className="max-h-[90vh] max-w-full rounded-xl" />
                    <button type="button" className="btn btn-ghost btn-sm absolute right-4 top-4" aria-label={t('Close', 'Fermer')}><Icon name="x" className="h-4 w-4" /></button>
                </div>
            )}
        </main>
    );
}
