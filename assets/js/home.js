/* Home page: the 3D robot in the hero is loaded only when it is visible and the page is idle */
import { robotTexts, statusHtml, onLang } from './i18n.js';

const stage = document.getElementById('hero-stage');
const host = document.getElementById('hero-canvas');
let started = false;

async function start() {
    if (started) return;
    started = true;
    try {
        const { createRobot, statusFor } = await import('./robot3d.js');
        const status = document.getElementById('hero-status');
        let last = '';
        const robot = createRobot(host, {
            view: 'home',
            labels: false,
            autoRotate: false,
            touchGate: true,
            tooltip: document.getElementById('hero-tip'),
            texts: robotTexts,
            onUpdate: r => {
                const s = statusFor(r.state);
                const key = s ? s.key : '';
                if (key !== last) { last = key; status.className = 'status' + (s && s.level ? ' ' + s.level : ''); status.innerHTML = statusHtml(s); }
            }
        });
        robot.show({ axes: false, beam: true });
        stage.classList.add('ready');
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) robot.play('exam');
        onLang(() => { last = '?'; robot.invalidate(); });
    } catch (e) {
        // WebGL not available: keep the photo poster
        stage.querySelector('.stage-loading').innerHTML = '';
        stage.querySelector('.stage-poster').style.opacity = 1;
        stage.querySelector('.stage-poster').style.filter = 'none';
        console.warn(e);
    }
}

const io = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    const go = () => start();
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 200);
}, { rootMargin: '200px' });
io.observe(stage);
