import { useEffect } from 'react';

/* Scroll reveal that never leaves text hidden: what is already on screen is shown at once,
   the rest fades in with a CSS transition (it keeps running even while the 3D is loading). */
export function useReveal(rootRef, deps = []) {
    useEffect(() => {
        const root = rootRef.current; if (!root) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const els = [];
        root.querySelectorAll('[data-rise]').forEach(el => els.push([el, 0]));
        root.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((el, i) => els.push([el, i])));
        const show = (el) => {
            if (!el.classList.contains('rv')) return;
            el.classList.add('in');
            setTimeout(() => el.classList.remove('rv', 'in'), 1100 + (+el.style.transitionDelay.replace('ms', '') || 0));
        };
        const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
        els.forEach(([el, i]) => {
            const r = el.getBoundingClientRect();
            if (r.top < innerHeight && r.bottom > 0) return;          // already visible: leave it alone
            el.classList.add('rv'); el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
            io.observe(el);
        });
        // safety net: nothing stays hidden more than 6 s
        const t = setTimeout(() => els.forEach(([el]) => show(el)), 6000);
        return () => { io.disconnect(); clearTimeout(t); els.forEach(([el]) => { el.classList.remove('rv', 'in'); el.style.transitionDelay = ''; }); };
    }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

/* last safety net for the gsap-based effects (titles split in words, cards rising in): if one is
   still invisible some seconds after the page opened, show it. */
export function unhideStuck() {
    document.querySelectorAll('main [style*="opacity: 0"]').forEach(el => {
        if (el.closest('.callout, [aria-hidden="true"], canvas') || el.classList.contains('callout')) return;
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) { el.style.opacity = '1'; el.style.transform = 'none'; el.style.filter = 'none'; }
    });
}
