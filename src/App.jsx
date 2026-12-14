import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Nav from './components/Nav.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import { PageBoundary } from './components/Safe3D.jsx';
import { unhideStuck } from './lib/reveal.js';

gsap.registerPlugin(ScrollTrigger);
const Otelo = lazy(() => import('./pages/Otelo.jsx'));
const How = lazy(() => import('./pages/How.jsx'));
const Lab = lazy(() => import('./pages/Lab.jsx'));
const Model = lazy(() => import('./pages/Model.jsx'));
const Mission = lazy(() => import('./pages/Mission.jsx'));
const Build = lazy(() => import('./pages/Build.jsx'));
const Singularity = lazy(() => import('./pages/Singularity.jsx'));
const Robot = lazy(() => import('./pages/Robot.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Understand = lazy(() => import('./pages/Understand.jsx'));

export let lenis = null;

function useSmoothScroll(enabled) {
    useEffect(() => {
        if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        lenis = new Lenis({ duration: 1.15, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        const raf = t => lenis.raf(t * 1000);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);
        return () => { gsap.ticker.remove(raf); lenis.destroy(); lenis = null; };
    }, [enabled]);
}

export default function App() {
    const { pathname, hash } = useLocation();
    const isLab = pathname === '/lab';
    useSmoothScroll(!isLab);
    // if an entrance animation got stuck (slow computer busy with the 3D), show the content anyway
    useEffect(() => {
        const ts = [4000, 8000].map(ms => setTimeout(unhideStuck, ms));
        let raf = 0; const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setTimeout(unhideStuck, 2500)); };
        addEventListener('scroll', onScroll, { passive: true });
        return () => { ts.forEach(clearTimeout); removeEventListener('scroll', onScroll); };
    }, [pathname]);
    // the page always opens at the top (no jump back to where it was before a reload)
    useEffect(() => { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; }, []);
    // clicking the logo or a menu link of the page already open brings you back to its top
    useEffect(() => {
        const onClick = e => {
            const a = e.target.closest && e.target.closest('a[href]');
            if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
            const u = new URL(a.href, location.href);
            if (u.origin !== location.origin || u.pathname !== location.pathname || u.hash) return;
            if (lenis) lenis.scrollTo(0, { duration: 1.2 }); else scrollTo({ top: 0, behavior: 'smooth' });
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, []);
    useEffect(() => {
        if (hash) {
            const el = document.querySelector(hash);
            if (el) { setTimeout(() => (lenis ? lenis.scrollTo(el, { offset: -90 }) : el.scrollIntoView()), 60); return; }
        }
        window.scrollTo(0, 0);
        if (lenis) lenis.scrollTo(0, { immediate: true });
        setTimeout(() => ScrollTrigger.refresh(), 100);
    }, [pathname, hash]);

    return (
        <>
            <Nav />
            <div id="page">
                <PageBoundary key={pathname}><Suspense fallback={<div className="grid min-h-screen place-items-center mono text-xs tracking-[0.3em] text-cyan">LOADING<span className="blink">_</span></div>}>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/otelo" element={<Otelo />} />
                        <Route path="/how" element={<How />} />
                        <Route path="/lab" element={<Lab />} />
                        <Route path="/model" element={<Model />} />
                        <Route path="/mission" element={<Mission />} />
                        <Route path="/build" element={<Build />} />
                        <Route path="/singularity" element={<Singularity />} />
                        <Route path="/learn" element={<Navigate to="/" replace />} />
                        <Route path="/robot" element={<Robot />} />
                        <Route path="/understand" element={<Understand />} />
                        <Route path="/quiz" element={<Navigate to="/" replace />} />
                        <Route path="/tour" element={<Navigate to="/" replace />} />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </Suspense></PageBoundary>
            </div>
            {!isLab && <Footer />}
        </>
    );
}
