/* =========================================================
   OTELO 1 – kinematics (pure maths, no 3D)
   ---------------------------------------------------------
   Same model as the group report and the MATLAB files
   otelo1_jacobian.m / otelo1_kinematics.m:
   - modified Denavit-Hartenberg table (Khalil-Kleinfinger)
   - world frame Rw: origin at the contact point (RCM) for q1 = q2 = 0,
     xw along P1, yw along P2, zw up, skin = plane zw = 0
   - q = [q1 q2 q3 q4 q5 q6]: q1, q2, q6 in mm, q3, q4, q5 in rad
   ========================================================= */

export const ALPHA_DEG = 42.7;
export const ALPHA = ALPHA_DEG * Math.PI / 180;
export const SIGMA = [1, 1, 0, 0, 0, 1];          // 1 = prismatic, 0 = revolute
export const JOINT_NAMES = ['P1', 'P2', 'R1', 'R2', 'R3', 'P3'];

// classic (distal) DH, same chain: rows [theta_i, d_i, a_i, alpha_i], T = Rz(θ) Tz(d) Tx(a) Rx(α)
// obtained from the modified table: θ_i = θ_j, d_i = r_j, a_i = d_(j+1) = 0, α_i = α_(j+1)
export function dhClassic(q, al = ALPHA) {
    return [
        [0,            q[0], 0, -Math.PI / 2],   // P1
        [-Math.PI / 2, q[1], 0, -Math.PI / 2],   // P2
        [q[2],         0,    0, al],             // R1
        [q[3],         0,    0, al],             // R2
        [q[4],         0,    0, 0],              // R3
        [0,            q[5], 0, 0]               // P3
    ];
}
export function dhClassicMatrix(th, d, a, al) {
    const ca = Math.cos(al), sa = Math.sin(al), ct = Math.cos(th), st = Math.sin(th);
    return [
        [ct, -st * ca,  st * sa, a * ct],
        [st,  ct * ca, -ct * sa, a * st],
        [0,   sa,       ca,      d],
        [0,   0,        0,       1]
    ];
}
export function framesClassic(q, al = ALPHA) {
    let M = Z0C(); const T = [];
    for (const row of dhClassic(q, al)) { M = mul(M, dhClassicMatrix(...row)); T.push(M); }
    return T;
}
const Z0C = () => [[0, 0, 1, 0], [0, 1, 0, 0], [-1, 0, 0, 0], [0, 0, 0, 1]];

// DH rows: [alpha_j, d_j, theta_j, r_j]
export function dhTable(q, al = ALPHA) {
    return [
        [0,             0, 0,            q[0]],   // P1
        [-Math.PI / 2,  0, -Math.PI / 2, q[1]],   // P2
        [-Math.PI / 2,  0, q[2],         0   ],   // R1
        [al,            0, q[3],         0   ],   // R2
        [al,            0, q[4],         0   ],   // R3
        [0,             0, 0,            q[5]]    // P3
    ];
}

// 4x4 matrices stored as arrays of rows
const I4 = () => [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
export function mul(A, B) {
    const n = A.length, m = B[0].length, k = B.length;
    const C = [];
    for (let i = 0; i < n; i++) {
        C.push([]);
        for (let j = 0; j < m; j++) {
            let s = 0;
            for (let t = 0; t < k; t++) s += A[i][t] * B[t][j];
            C[i].push(s);
        }
    }
    return C;
}

export function dhMatrix(a, d, th, r) {
    const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(th), st = Math.sin(th);
    return [
        [ct,      -st,      0,   d],
        [ca * st,  ca * ct, -sa, -r * sa],
        [sa * st,  sa * ct,  ca,  r * ca],
        [0,        0,        0,   1]
    ];
}

// world frame -> frame 0 (x0 = -zw, y0 = yw, z0 = xw)
export const Z0 = [[0, 0, 1, 0], [0, 1, 0, 0], [-1, 0, 0, 0], [0, 0, 0, 1]];

// returns the pose of R1..R6 in the world frame
export function frames(q, al = ALPHA) {
    const DH = dhTable(q, al);
    let M = Z0;
    const T = [];
    for (const row of DH) {
        M = mul(M, dhMatrix(...row));
        T.push(M);
    }
    return T;
}

const col = (T, c) => [T[0][c], T[1][c], T[2][c]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// 6x6 Jacobian, xdot = J qdot with xdot = [v; w]
export function jacobian(q, al = ALPHA) {
    const T = frames(q, al);
    const p = col(T[5], 3);
    const J = Array.from({ length: 6 }, () => Array(6).fill(0));
    for (let j = 0; j < 6; j++) {
        const z = col(T[j], 2), o = col(T[j], 3);
        const c = SIGMA[j] ? [...z, 0, 0, 0] : [...cross(z, sub(p, o)), ...z];
        for (let i = 0; i < 6; i++) J[i][j] = c[i];
    }
    return { J, T };
}

// determinant / solve with partial pivoting
export function det(A) {
    const M = A.map(r => r.slice());
    const n = M.length;
    let d = 1;
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
        if (Math.abs(M[p][c]) < 1e-14) return 0;
        if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; d = -d; }
        d *= M[c][c];
        for (let r = c + 1; r < n; r++) {
            const f = M[r][c] / M[c][c];
            for (let k = c; k < n; k++) M[r][k] -= f * M[c][k];
        }
    }
    return d;
}

export function solve(A, b) {
    const n = A.length;
    const M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
        if (Math.abs(M[p][c]) < 1e-12) return null;
        [M[p], M[c]] = [M[c], M[p]];
        for (let r = 0; r < n; r++) {
            if (r === c) continue;
            const f = M[r][c] / M[c][c];
            for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
        }
    }
    return M.map((r, i) => r[n] / r[i]);
}

// closed forms from the report
export const detFormula = (q4, al = ALPHA) =>
    Math.sin(al) ** 2 * Math.sin(q4) * (Math.cos(al) ** 2 - Math.sin(al) ** 2 * Math.cos(q4));
export const tiltDeg = (q4, al = ALPHA) =>
    Math.acos(Math.max(-1, Math.min(1, Math.cos(al) ** 2 - Math.sin(al) ** 2 * Math.cos(q4)))) * 180 / Math.PI;

// inverse condition number of the orientation block Jw = [z3 z4 z5]
export function invCond(q4, al = ALPHA) {
    const { J } = jacobian([0, 0, 0, q4, 0, 0], al);
    const Jw = [3, 4, 5].map(i => [2, 3, 4].map(j => J[i][j]));
    // singular values from the eigenvalues of Jw^T Jw (3x3 symmetric, Jacobi)
    const A = [0, 1, 2].map(i => [0, 1, 2].map(j => Jw[0][i] * Jw[0][j] + Jw[1][i] * Jw[1][j] + Jw[2][i] * Jw[2][j]));
    for (let sweep = 0; sweep < 30; sweep++) {
        for (let p = 0; p < 2; p++) for (let r = p + 1; r < 3; r++) {
            if (Math.abs(A[p][r]) < 1e-15) continue;
            const th = (A[r][r] - A[p][p]) / (2 * A[p][r]);
            const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
            const c = 1 / Math.sqrt(t * t + 1), s = t * c;
            for (let k = 0; k < 3; k++) {
                const akp = A[k][p], akr = A[k][r];
                A[k][p] = c * akp - s * akr; A[k][r] = s * akp + c * akr;
            }
            for (let k = 0; k < 3; k++) {
                const apk = A[p][k], ark = A[r][k];
                A[p][k] = c * apk - s * ark; A[r][k] = s * apk + c * ark;
            }
        }
    }
    const ev = [A[0][0], A[1][1], A[2][2]].map(v => Math.sqrt(Math.max(0, v))).sort((a, b) => a - b);
    return ev[2] > 0 ? ev[0] / ev[2] : 0;
}

// speed of the three wrist motors for a doctor's gesture of 0.1 rad/s about xw
export function wristRate(q4, al = ALPHA) {
    const { J } = jacobian([0, 0, 0, q4, 0, 0], al);
    const qd = solve(J, [0, 0, 0, 0.1, 0, 0]);
    if (!qd) return Infinity;
    return Math.hypot(qd[2], qd[3], qd[4]);
}

// inverse geometric model (report section 5.4), solution with q4 >= 0 by default
export function inverse(T6, al = ALPHA, sign = 1) {
    const Ca = Math.cos(al), Sa = Math.sin(al);
    const R = [0, 1, 2].map(i => [0, 1, 2].map(j => T6[i][j]));
    const M = [R[0], R[1].map(v => -v), R[2].map(v => -v)];
    const c4 = Math.max(-1, Math.min(1, (Ca * Ca - M[2][2]) / (Sa * Sa)));
    const q4 = sign * Math.acos(c4);
    const s4 = Math.sin(q4);
    const a = Sa * s4, b = Sa * Ca * (1 + Math.cos(q4));
    const q3 = Math.atan2(M[1][2], M[0][2]) - Math.atan2(-b, a);
    const q5 = Math.atan2(b, a) - Math.atan2(M[2][1], M[2][0]);
    const u = [T6[0][2], T6[1][2], T6[2][2]];
    const q6 = T6[2][3] / u[2];
    const q1 = T6[0][3] - q6 * u[0];
    const q2 = T6[1][3] - q6 * u[1];
    const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
    return [q1, q2, wrap(q3), q4, wrap(q5), q6];
}

/* ---------------------------------------------------------
   Helpers shared by the pages
   --------------------------------------------------------- */
export const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));

// q4 giving a probe tilt th (the "elbow" with q4 >= 0)
export const tiltToQ4 = (th, al = ALPHA) =>
    Math.acos(Math.max(-1, Math.min(1, (Math.cos(al) ** 2 - Math.cos(th)) / Math.sin(al) ** 2)));

// rotation matrix (rows) taking unit vector a to unit vector b (Rodrigues)
function rotBetween(a, b) {
    const v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const s = Math.hypot(...v), c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (s < 1e-9) return c > 0 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[1, 0, 0], [0, -1, 0], [0, 0, -1]];
    const k = v.map(x => x / s), th = Math.atan2(s, c), C = Math.cos(th), S = Math.sin(th), t = 1 - C;
    const [x, y, z] = k;
    return [
        [t * x * x + C, t * x * y - S * z, t * x * z + S * y],
        [t * x * y + S * z, t * y * y + C, t * y * z - S * x],
        [t * x * z - S * y, t * y * z + S * x, t * z * z + C]
    ];
}

// Probe direction → joints with the inverse model.
// theta: tilt from the vertical, phi: azimuth of the probe BODY seen from above,
// psi: rotation of the image plane, q1, q2, q6: translations. prev: previous q, to
// pick the closest aspect (sign of q4) and keep q3, q5 continuous.
export function targetPose(theta, phi, psi, q1, q2, q6) {
    const u = [-Math.sin(theta) * Math.cos(phi), -Math.sin(theta) * Math.sin(phi), -Math.cos(theta)];
    const R = rotBetween([0, 0, -1], u);
    const a = [Math.cos(psi), Math.sin(psi), 0];
    let x6 = [0, 1, 2].map(i => R[i][0] * a[0] + R[i][1] * a[1] + R[i][2] * a[2]);
    const n = Math.hypot(...x6); x6 = x6.map(v => v / n);
    const y6 = [u[1] * x6[2] - u[2] * x6[1], u[2] * x6[0] - u[0] * x6[2], u[0] * x6[1] - u[1] * x6[0]];
    const T6 = [
        [x6[0], y6[0], u[0], q1 + q6 * u[0]],
        [x6[1], y6[1], u[1], q2 + q6 * u[1]],
        [x6[2], y6[2], u[2], q6 * u[2]],
        [0, 0, 0, 1]
    ];
    return T6;
}
export function solveDirection(theta, phi, psi, q1, q2, q6, prev, al = ALPHA) {
    const T6 = targetPose(theta, phi, psi, q1, q2, q6);
    const cands = [1, -1].map(s => inverse(T6, al, s));
    const dist = c => [2, 3, 4].reduce((s, j) => s + Math.abs(wrap(c[j] - prev[j])), 0);
    const best = dist(cands[0]) <= dist(cands[1]) ? cands[0] : cands[1];
    [2, 4].forEach(j => { best[j] = prev[j] + wrap(best[j] - prev[j]); });
    return best;
}

// probe direction (tilt, azimuth of the body) from q
export function probeDirection(q, al = ALPHA) {
    const T6 = frames(q, al)[5];
    const u = [T6[0][2], T6[1][2], T6[2][2]];
    return { theta: Math.acos(Math.max(-1, Math.min(1, -u[2]))), phi: Math.atan2(-u[1], -u[0]), T6 };
}
