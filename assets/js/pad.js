/* "Be the doctor" pad: drag the probe direction (seen from above).
   The colour is the wrist dexterity 1/κ for that tilt; red = close to a singularity. */
import * as K from './kin.js';
import { css } from './i18n.js';

const D = Math.PI / 180;
const hexRgb = h => {
    h = (h || '#888888').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

export function createPad(pad, robot) {
    const g = pad.getContext('2d');
    const tele = { psi: 0, q6: 5 };
    let map = null, mapAlpha = null, drag = false;

    function buildMap() {
        const W = pad.width, R = W / 2 - 6, al = robot.state.alpha, maxT = 2 * al;
        const img = g.createImageData(W, W);
        const ics = [];
        for (let k = 0; k <= 200; k++) ics.push(K.invCond(K.tiltToQ4(maxT * k / 200, al), al));
        const icMax = Math.max(...ics);
        const blue = hexRgb(css('--c-blue')), red = hexRgb(css('--c-red')), surf = hexRgb(css('--surface'));
        for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
            const r = Math.hypot(x - W / 2, y - W / 2), i = (y * W + x) * 4;
            if (r > R) { img.data[i + 3] = 0; continue; }
            const ic = ics[Math.min(200, Math.round(r / R * 200))];
            const c = ic < 0.1 ? mix(surf, red, 0.35 + 0.65 * (1 - ic / 0.1)) : mix(surf, blue, 0.15 + 0.75 * Math.min(1, ic / icMax));
            img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
        }
        map = img; mapAlpha = al;
    }

    function draw() {
        if (!pad.offsetParent) return;
        const al = robot.state.alpha;
        if (!map || mapAlpha !== al) buildMap();
        const W = pad.width, R = W / 2 - 6;
        g.putImageData(map, 0, 0);
        g.save();
        g.translate(W / 2, W / 2);
        g.strokeStyle = css('--muted'); g.globalAlpha = 0.55; g.lineWidth = 1.5;
        g.font = '600 20px Inter, sans-serif'; g.fillStyle = css('--heading');
        [20, 40, 60, 80].forEach(t => {
            if (t * D > 2 * al - 6 * D) return;
            const r = t * D / (2 * al) * R;
            g.beginPath(); g.arc(0, 0, r, 0, 2 * Math.PI); g.stroke();
            g.fillText(`${t}°`, r * 0.71 + 4, -r * 0.71 - 4);
        });
        g.globalAlpha = 1;
        g.beginPath(); g.arc(0, 0, R, 0, 2 * Math.PI); g.lineWidth = 2; g.stroke();
        g.fillText('x', R - 22, -8); g.fillText('y', 8, -R + 26);
        const { theta, phi } = K.probeDirection(robot.state.q, al);
        const r = theta / (2 * al) * R, px = r * Math.cos(phi), py = -r * Math.sin(phi);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(px, py); g.strokeStyle = css('--heading'); g.lineWidth = 2.5; g.stroke();
        g.beginPath(); g.arc(px, py, 15, 0, 2 * Math.PI);
        g.fillStyle = css('--heading'); g.fill();
        g.lineWidth = 4; g.strokeStyle = css('--surface'); g.stroke();
        g.restore();
    }

    function fromEvent(ev) {
        const rc = pad.getBoundingClientRect();
        const W = rc.width, R = W / 2 * (pad.width / 2 - 6) / (pad.width / 2);
        let dx = ev.clientX - rc.left - W / 2, dy = -(ev.clientY - rc.top - W / 2);
        let rr = Math.hypot(dx, dy);
        if (rr > R) { dx *= R / rr; dy *= R / rr; rr = R; }
        const st = robot.state;
        const th = Math.min(rr / R, 0.999) * 2 * st.alpha;
        robot.stop();
        robot.setQ(K.solveDirection(th, Math.atan2(dy, dx), tele.psi, st.q[0], st.q[1], tele.q6, st.q, st.alpha));
    }
    pad.addEventListener('pointerdown', ev => { drag = true; pad.setPointerCapture(ev.pointerId); fromEvent(ev); });
    pad.addEventListener('pointermove', ev => { if (drag) fromEvent(ev); });
    pad.addEventListener('pointerup', () => { drag = false; });
    pad.addEventListener('pointercancel', () => { drag = false; });

    return {
        draw,
        invalidate() { map = null; draw(); },
        setSpin(deg) {
            tele.psi = deg * D;
            const st = robot.state, { theta, phi } = K.probeDirection(st.q, st.alpha);
            robot.stop();
            robot.setQ(K.solveDirection(theta, phi, tele.psi, st.q[0], st.q[1], tele.q6, st.q, st.alpha));
        },
        setPush(mm) {
            tele.q6 = mm;
            robot.stop();
            const q = robot.state.q.slice(); q[5] = mm;
            robot.setQ(q);
        }
    };
}
