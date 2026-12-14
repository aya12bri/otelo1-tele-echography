/* each joint alone: how it moves, the best view of the kinematic chain to see it, and what to notice */
import * as K from './kin.js';
const D = Math.PI / 180;

/* the exam gesture used everywhere (3D scenes and kinematic chains) */
export function examPose(t, prev, alpha = K.ALPHA) {
    const theta = (24 + 14 * Math.sin(t * 0.7)) * D;
    const phi = t * 0.45, psi = 0.5 * Math.sin(t * 0.33);
    const q1 = 12 * Math.sin(t * 0.25), q2 = 9 * Math.sin(t * 0.31 + 1), q6 = 6 + 3 * Math.sin(t * 1.1);
    return K.solveDirection(theta, phi, psi, q1, q2, q6, prev, alpha);
}

export const SOLO_BASE = [0, 0, 30 * D, 100 * D, 0, 5];
export const SOLO = [
    { move: (q, t) => (q[0] = 25 * Math.sin(t * 1.6), q), view: { az: -0.62, el: 0.8 }, say: ['the whole wrist slides along x.', 'tout le poignet glisse selon x.'] },
    { move: (q, t) => (q[1] = 25 * Math.sin(t * 1.6), q), view: { az: -0.62, el: 0.8 }, say: ['the whole wrist slides along y.', 'tout le poignet glisse selon y.'] },
    { move: (q, t) => (q[2] += t * 0.9, q), view: { az: -0.62, el: 1.32 }, say: ['seen from above: the probe turns around the vertical, its tip stays on the red point.', 'vue de dessus : la sonde tourne autour de la verticale, sa pointe reste sur le point rouge.'] },
    { move: (q, t) => (q[3] = (95 + 75 * Math.sin(t * 1.2)) * D, q), view: { az: -1.6, el: 0.14 }, say: ['seen from the side: the probe tilts from vertical to 85°, its tip stays on the red point.', 'vue de côté : la sonde s’incline de la verticale à 85°, sa pointe reste sur le point rouge.'] },
    { move: (q, t) => (q[4] += t * 1.2, q), view: { az: -0.62, el: 0.5 }, say: ['the probe spins on its own axis: watch the blue image plane turn.', 'la sonde tourne sur son axe : regardez le plan d’image bleu tourner.'] },
    { move: (q, t) => (q[5] = 5 + 15 * Math.sin(t * 1.6), q), view: { az: -1.6, el: 0.14 }, say: ['the probe goes in and out along its axis: it presses more or less.', 'la sonde avance et recule sur son axe : elle appuie plus ou moins.'] }
];
