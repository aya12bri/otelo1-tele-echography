import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';
import { createDirector, createTelemetry } from '../three/director.js';
import { SHOW } from '../components/Story.jsx';
import { useTheme } from '../lib/theme.js';
import { useReveal } from '../lib/reveal.js';
// start fetching the 3D code as soon as this page's code runs, not after the first render
const loadStage = () => import('../three/Stage.jsx');
loadStage();
const Stage = lazy(loadStage);

/* Home: one screen with the robot live in 3D, then the 4 pages of the site in reading order.
   The full explanation lives on its own page ("In 2 minutes"), so it is not repeated here. */

// the robot is bigger on wide screens; phones keep the wider view so it fits above the title
function heroShot() {
    const wide = typeof window === 'undefined' || innerWidth >= 768;
    return wide ? { pos: [9.0, 4.6, 10.4], target: [0, 2.25, 0] } : { pos: [12.4, 5.7, 14.5], target: [0, 1.55, 0] };
}

const PAGES = [
    ['/understand', '/img/home/people.webp', 'In 2 minutes', 'En 2 minutes', 'The problem, the people, how it works, the network, the robot.', 'Le problème, les personnes, le fonctionnement, le réseau, le robot.'],
    ['/mission', '/img/home/split.webp', 'Simulation', 'Simulation', 'A full remote exam in 12 steps: island, ship or mountain.', 'Un examen à distance complet en 12 étapes : île, bateau ou montagne.'],
    ['/build', '/img/home/bench.webp', 'The robot', 'Le robot', 'Every part, built up in 3D, and real photos.', 'Chaque pièce, assemblée en 3D, et de vraies photos.'],
    ['/model', '/img/home/room.webp', 'Try it', 'Essayer', 'The geometric model, then move the 6 motors yourself.', 'Le modèle géométrique, puis bougez vous-même les 6 moteurs.']
];

export default function Home() {
    const { t, lang } = useLang();
    useTitle('Tele-echography robot, explained', 'Robot de télé-échographie, expliqué');
    const theme = useTheme();
    const director = useMemo(() => createDirector({ shot: heroShot(), scene: 'studio', show: { ...SHOW }, autoSpin: 0, anim: 'exam', satOn: true, camLerp: 80 }), []);
    const telemetry = useMemo(createTelemetry, []);
    const [live, setLive] = useState(false);

    // light theme: no glowing patient behind the robot
    useEffect(() => {
        director.show = { ...SHOW, ...(theme === 'light' ? { patient: false, glow: false } : {}) };
    }, [theme, director]);
    // robot on the right (phones: at the top), satellites behind the title
    useEffect(() => {
        const fit = () => {
            const wide = innerWidth >= 768;
            director.fly(heroShot());
            director.shotOffset = wide ? [0.21, 0.02] : [0, 0.24];
            director.satScreen = wide ? [-0.1, 0.64, 26] : [0.55, 0.8, 26];
            director.satScale = wide ? 0.85 : 0.55;
            director.satExtra = wide ? [[0.84, 0.6, 44, 0.55, 7], [0.92, 0.02, 62, 0.45, 13]] : [[-0.62, 0.9, 46, 0.4, 7]];
        };
        fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit);
    }, [director]);
    const root = useRef();
    useReveal(root, [lang]);

    return (
        <main id="main" ref={root} className="relative isolate pb-10">
            {/* ---------- hero: the live 3D fills the screen behind the text ---------- */}
            <section className="relative min-h-[100svh] overflow-hidden">
                <HomeBackdrop />
                {/* a still picture of the robot shows at once; the live 3D fades in over it when its first frames are drawn */}
                <img src={theme === 'light' ? '/img/home/hero-light.webp?v=2' : '/img/home/hero-dark.webp?v=2'} alt="" aria-hidden="true" decoding="async" fetchpriority="high"
                    className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 max-md:hidden ${live ? 'opacity-0' : 'opacity-100'}`} />
                <div className={`absolute inset-0 transition-opacity duration-700 ${live ? 'opacity-100' : 'opacity-0'}`}>
                    <Suspense fallback={null}>
                        <Stage director={director} telemetry={telemetry} bare floor={false} calm satellite orbit orbitZoom={false}
                            onFirstFrame={() => { setLive(true); setTimeout(() => { if (director.camLerp > 10) director.camLerp = 2.2; }, 400); }} className="absolute inset-0" />
                    </Suspense>
                </div>
                {/* keeps the text readable over the 3D */}
                <div data-ui className="pointer-events-none absolute inset-0 hidden md:block" style={{ background: 'linear-gradient(90deg, color-mix(in srgb, var(--color-ink) 82%, transparent) 0%, color-mix(in srgb, var(--color-ink) 50%, transparent) 34%, transparent 56%)' }} />
                <div data-ui className="pointer-events-none absolute inset-0 md:hidden" style={{ background: 'linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--color-ink) 30%, transparent) 30%, color-mix(in srgb, var(--color-ink) 70%, transparent) 60%)' }} />

                <div className="pointer-events-none relative mx-auto flex min-h-[100svh] max-w-[1320px] items-end px-4 pb-14 pt-[44svh] md:items-center md:px-8 md:pb-20 md:pt-28">
                    <div data-hero className="hero-in pointer-events-auto w-full max-w-[38rem] md:w-[46%]">
                        <p className="text-sm font-medium text-cyan">{t('Tele-echography robot · Polytech Orléans', 'Robot de télé-échographie · Polytech Orléans')}</p>
                        <h1 className="mt-3 text-[clamp(2.2rem,4.4vw,3.8rem)] font-semibold leading-[1.04]">
                            {t('An ultrasound exam, done by an expert ', 'Une échographie faite par un expert ')}<span className="hero-accent">{t('who is far away.', 'qui est loin.')}</span>
                        </h1>
                        <p className="mt-5 max-w-xl text-[1.08rem] leading-relaxed text-soft">
                            {t('OTELO 1 holds the ultrasound probe on the patient. A specialist in another hospital moves it live, over the internet or by satellite.',
                                'OTELO 1 tient la sonde d’échographie sur le patient. Un spécialiste, dans un autre hôpital, la bouge en direct par internet ou par satellite.')}
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link to="/understand" className="btn btn-primary">{t('Understand in 2 minutes', 'Comprendre en 2 minutes')}<Icon name="arrow" className="h-4 w-4" /></Link>
                            <Link to="/mission" className="btn btn-ghost"><Icon name="play" className="h-4 w-4" />{t('Watch the simulation', 'Voir la simulation')}</Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ---------- the site, in reading order ---------- */}
            <section className="mx-auto max-w-[1320px] px-4 py-16 md:px-8 md:py-24">
                <h2 data-rise className="text-[clamp(1.6rem,2.8vw,2.3rem)] font-semibold">{t('The site, in 4 pages', 'Le site, en 4 pages')}</h2>
                <p data-rise className="mt-2 max-w-2xl text-soft">{t('Read them in this order: from the idea to the robot you can move yourself.', 'À lire dans cet ordre : de l’idée jusqu’au robot que vous bougez vous-même.')}</p>
                <div data-stagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {PAGES.map(([to, img, en, fr, den, dfr], i) => (
                        <Link key={to} to={to} className="box group overflow-hidden p-0 transition-[border-color,translate] duration-300 hover:-translate-y-1 hover:border-cyan">
                            <div className="aspect-[16/10] overflow-hidden"><img src={img} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /></div>
                            <div className="p-5">
                                <p className="text-sm font-medium text-cyan">{i + 1}</p>
                                <h3 className="mt-1 flex items-center justify-between text-xl font-semibold">{t(en, fr)}<Icon name="arrow" className="h-5 w-5 text-cyan transition-transform group-hover:translate-x-1" /></h3>
                                <p className="mt-1.5 text-soft">{t(den, dfr)}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        </main>
    );
}

/* Backdrop behind the 3D robot: a dot grid, a soft glow and what the ultrasound screen shows
   (a B-mode fan: speckle, skin line, an organ, a dark vessel), drawn once in a canvas. */
function drawEcho(cv) {
    const W = 900, H = 640; cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const ax = W / 2, ay = 18, R0 = 40, R1 = 610, A = 0.62;  // apex, near/far radius, half-angle
    const fan = () => { g.beginPath(); g.moveTo(ax + R0 * Math.sin(-A), ay + R0 * Math.cos(A)); g.arc(ax, ay, R1, Math.PI / 2 + A, Math.PI / 2 - A, true); g.arc(ax, ay, R0, Math.PI / 2 - A, Math.PI / 2 + A, false); g.closePath(); };
    g.save(); fan(); g.fillStyle = '#050607'; g.fill(); g.clip();
    // tissue map: brightness of the echo at each point (0..1)
    const tissue = (x, y) => {
        const dx = x - ax, dy = y - ay, r = Math.hypot(dx, dy);
        let v = 0.3;
        if (r < 70) v = 0.85;                                                     // skin and fat, bright
        else if (r < 95) v = 0.22;                                                // muscle, darker band
        const ex = (x - (ax + 90)) / 110, ey = (y - 320) / 58;                    // dark vessel / gallbladder
        const e = ex * ex + ey * ey;
        if (e < 1) v = 0.03; else if (e < 1.25) v = 0.9;
        if (y > 320 + 58 && Math.abs(x - (ax + 90)) < 85) v += 0.3;              // bright shadow behind the fluid
        const k = (x - (ax + 210)) / 52, ky = (y - 200) / 34;                     // a small round structure
        if (k * k + ky * ky < 1) v = 0.12 + 0.5 * (k * k + ky * ky);
        const curve = 470 + 40 * Math.sin((x - ax) / 140);                         // diaphragm, a bright curved line
        if (Math.abs(y - curve) < 7) v = 1;
        if (y > curve + 7) v *= 0.55;
        return v * Math.exp(-r / 900);                                            // fades with depth
    };
    const w = W / 3, h = H / 3;
    const out = document.createElement('canvas'); out.width = w; out.height = h; const o = out.getContext('2d');
    const img = o.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = tissue(x * 3, y * 3);
        const sp = -Math.log(Math.random() + 1e-6) * 0.6;                        // speckle (exponential, like real ultrasound)
        const c = Math.min(255, 255 * v * sp + 4), i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = c; d[i + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(out, 0, 0, W, H); g.restore();
    g.globalCompositeOperation = 'destination-in'; fan(); g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
    // depth marks and labels, like on the screen
    g.fillStyle = 'rgba(120,230,255,.75)'; g.font = '14px system-ui, sans-serif';
    for (let k = 1; k <= 5; k++) { const r = R0 + k * (R1 - R0) / 5.4, x = ax + r * Math.sin(A) + 12, y = ay + r * Math.cos(A); g.fillRect(x, y, 10, 2); g.fillText(k * 3 + ' cm', x + 14, y + 5); }
}

function HomeBackdrop() {
    const cv = useRef();
    useEffect(() => { if (cv.current) drawEcho(cv.current); }, []);
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute inset-0 opacity-[0.35]" style={{ backgroundImage: 'radial-gradient(color-mix(in srgb, var(--color-fg) 22%, transparent) 1px, transparent 1.3px)', backgroundSize: '26px 26px', maskImage: 'radial-gradient(ellipse 70% 65% at 60% 50%, #000 30%, transparent 80%)', WebkitMaskImage: 'radial-gradient(ellipse 70% 65% at 60% 50%, #000 30%, transparent 80%)' }} />
            <div className="absolute left-[64%] top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/10 blur-3xl" />
            <canvas ref={cv} className="echo-bg absolute left-[74%] top-[12%] h-[86%] w-auto -translate-x-1/2 max-md:left-1/2 max-md:top-[4%] max-md:h-[52%]"
                style={{ aspectRatio: '900 / 640', maskImage: 'linear-gradient(180deg, #000 55%, transparent 100%)', WebkitMaskImage: 'linear-gradient(180deg, #000 55%, transparent 100%)' }} />
        </div>
    );
}
