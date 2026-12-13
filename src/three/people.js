/* Procedural people with a real silhouette: shaped torso and limbs, a face (eyes, brows, nose, lips, ears),
   hair or a scrub cap, hands with fingers. Same joint groups as before, so they can be posed and animated. */
import * as THREE from 'three';

const mat = (color, rough = 0.75, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o });
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = sh(new THREE.Mesh(g, m)); o.position.set(x, y, z); return o; };

/** a body part turned from a profile [[radius, y], ...], y going down from the joint */
function lathe(prof, m, seg = 20) {
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    return sh(new THREE.Mesh(g, m));
}
/** a tapered limb with a soft muscle bulge, hanging from its joint */
function limb(r1, r2, len, m, bulge = 0.12) {
    const prof = [[0, 0.02]];
    for (let k = 0; k <= 10; k++) {
        const t = k / 10, r = (r1 + (r2 - r1) * t) * (1 + bulge * Math.sin(Math.PI * Math.min(1, t * 1.4)));
        prof.push([r, -t * len]);
    }
    prof.push([r2 * 0.6, -len - r2 * 0.5], [0, -len - r2 * 0.75]);
    return lathe(prof, m, 16);
}
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

function makeHead(M, { hair, cap, longHair, bun }) {
    const head = new THREE.Group();
    // skull: a sphere pushed into a head shape (narrow jaw, chin, rounder back)
    const g = new THREE.SphereGeometry(0.1, 40, 32), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
        let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        const ny = y / 0.1;
        if (ny < 0) { const k = 1 - 0.3 * (-ny) ** 1.5; x *= k; if (z < 0) z *= 1 - 0.35 * (-ny); }
        if (z < 0) z *= 1.08;
        if (z > 0 && ny > -0.2 && ny < 0.5) z *= 0.96;
        if (ny < -0.6 && z > 0) { z += 0.012 * (-ny - 0.6); y -= 0.006; }   // chin
        P.setXYZ(i, x * 0.86, y * 1.14, z);
    }
    g.computeVertexNormals();
    head.add(mesh(g, M.skin));
    // ears
    [-1, 1].forEach(s => { const e = mesh(new THREE.SphereGeometry(0.02, 12, 10), M.skin, s * 0.084, -0.002, -0.006); e.scale.set(0.38, 1.05, 0.72); head.add(e); });
    // eyes: white, iris, pupil, an upper lid
    const white = mat('#f4f1ec', 0.3), iris = mat('#3b2616', 0.35), lid = M.skin;
    [-1, 1].forEach(s => {
        const eye = new THREE.Group(); eye.position.set(s * 0.032, 0.012, 0.077); head.add(eye);
        eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.0135, 16, 12), white));
        const ir = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 12, 10), iris); ir.position.z = 0.0105; ir.scale.z = 0.45; eye.add(ir);
        const up = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), lid); up.rotation.x = 0.55; eye.add(up);
        const brow = mesh(new THREE.CapsuleGeometry(0.0035, 0.022, 3, 6).rotateZ(Math.PI / 2), M.brow, s * 0.034, 0.037, 0.085);
        brow.rotation.z = -s * 0.12; head.add(brow);
    });
    // nose: bridge + tip + wings
    const bridge = mesh(new THREE.CapsuleGeometry(0.008, 0.028, 4, 8), M.skin, 0, -0.002, 0.094); bridge.rotation.x = -0.35; head.add(bridge);
    const tip = mesh(new THREE.SphereGeometry(0.012, 12, 10), M.skin, 0, -0.022, 0.1); tip.scale.set(1.35, 0.85, 0.9); head.add(tip);
    // lips
    const upper = mesh(new THREE.CapsuleGeometry(0.0048, 0.02, 3, 8).rotateZ(Math.PI / 2), M.lip, 0, -0.045, 0.089); upper.scale.z = 0.6; head.add(upper);
    const lower = mesh(new THREE.CapsuleGeometry(0.0055, 0.016, 3, 8).rotateZ(Math.PI / 2), M.lip, 0, -0.053, 0.087); lower.scale.z = 0.6; head.add(lower);
    // hair or a scrub cap: a shell tilted back so the forehead shows
    const capG = new THREE.SphereGeometry(0.108, 32, 16, 0, Math.PI * 2, 0, Math.PI * (cap ? 0.43 : 0.5));
    const top = mesh(capG, cap ? M.cap : M.hair, 0, 0.012, -0.008); top.scale.set(0.92, 1.1, 1.06); top.rotation.x = -0.42; head.add(top);
    if (cap) {
        const band = mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 32), M.cap, 0, 0.034, -0.014); band.rotation.x = Math.PI / 2 - 0.42; band.scale.set(0.93, 1.07, 1); head.add(band);
    } else {
        // sideburns / nape
        const nape = mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.25), M.hair, 0, 0.0, -0.012); nape.scale.set(0.93, 1.1, 1.08); nape.rotation.x = -0.9; head.add(nape);
        if (longHair) {
            const fall = mesh(new THREE.CapsuleGeometry(0.085, 0.12, 6, 16), M.hair, 0, -0.07, -0.05); fall.scale.set(1.05, 1, 0.55); head.add(fall);
        }
        if (bun) head.add(mesh(new THREE.SphereGeometry(0.04, 16, 12), M.hair, 0, 0.06, -0.1));
    }
    return head;
}

function makeHand(M, side) {
    const hand = new THREE.Group();
    const palm = mesh(new THREE.CapsuleGeometry(0.03, 0.035, 4, 10), M.skin, 0, -0.035, 0); palm.scale.set(1.05, 1, 0.48); hand.add(palm);
    for (let k = 0; k < 4; k++) {
        const len = [0.034, 0.04, 0.038, 0.03][k];
        const f = mesh(new THREE.CapsuleGeometry(0.0075, len, 3, 6), M.skin, (k - 1.5) * 0.0165, -0.075 - len / 2, 0.002);
        f.rotation.x = 0.45; hand.add(f);
    }
    const th = mesh(new THREE.CapsuleGeometry(0.009, 0.03, 3, 6), M.skin, side * 0.032, -0.045, 0.012); th.rotation.set(0.4, 0, side * 0.6); hand.add(th);
    return hand;
}

export function makePerson({ skin = '#c99273', top = '#2f6f8f', bottom = '#2b3440', hair = '#2a1d14', shoes = '#1d1f24', coat = null, sleeves = null, cap = null, longHair = false, bun = false } = {}) {
    const M = {
        skin: new THREE.MeshPhysicalMaterial({ color: skin, roughness: 0.52, sheen: 0.4, sheenColor: new THREE.Color(shade(skin, 1.4)), sheenRoughness: 0.6 }),
        lip: mat(shade(new THREE.Color(skin).lerp(new THREE.Color('#9a3d3d'), 0.35).getStyle(), 0.9), 0.45),
        top: mat(top, 0.92), bottom: mat(bottom, 0.92), hair: mat(hair, 0.7), brow: mat(hair, 0.9), shoes: mat(shoes, 0.45),
        coat: coat ? mat(coat, 0.85) : null, cap: cap ? mat(cap, 0.92) : null
    };
    const armMat = sleeves === 'skin' ? M.skin : (M.coat || M.top);
    const root = new THREE.Group();
    const pelvis = new THREE.Group(); pelvis.position.y = 0.92; root.add(pelvis);
    const hips = lathe([[0, -0.13], [0.1, -0.12], [0.16, -0.06], [0.165, 0.0], [0.152, 0.07], [0.14, 0.11], [0, 0.12]], M.bottom);
    hips.scale.z = 0.68; pelvis.add(hips);

    const spine = new THREE.Group(); spine.position.y = 0.05; pelvis.add(spine);
    // torso: hips -> waist -> chest -> shoulders -> neck
    const torso = lathe([[0, -0.03], [0.15, -0.01], [0.152, 0.08], [0.142, 0.18], [0.155, 0.3], [0.175, 0.4], [0.188, 0.48], [0.17, 0.545], [0.11, 0.585], [0.05, 0.6], [0, 0.605]], M.coat || M.top, 28);
    torso.scale.z = 0.62; spine.add(torso);
    // shoulders (deltoids) so the arms join the body
    [-1, 1].forEach(s => { const d = mesh(new THREE.SphereGeometry(0.062, 16, 12), M.coat || M.top, s * 0.19, 0.5, 0); d.scale.set(1, 0.9, 0.9); spine.add(d); });
    if (!coat && sleeves !== 'skin') {
        // scrubs: V-neck and a chest pocket
        const v = new THREE.Shape(); v.moveTo(-0.045, 0); v.lineTo(0.045, 0); v.lineTo(0, -0.075); v.lineTo(-0.045, 0);
        const vn = mesh(new THREE.ShapeGeometry(v), M.skin, 0, 0.6, 0.1); vn.rotation.x = -0.35; spine.add(vn);
        spine.add(mesh(new THREE.BoxGeometry(0.06, 0.07, 0.006), mat(shade(top, 0.85), 0.95), 0.07, 0.4, 0.112));
    }
    if (coat) {
        const skirt = M.skirt = mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.62, 24, 1, true), M.coat, 0, -0.14, 0);
        skirt.material = M.coat.clone(); skirt.material.side = THREE.DoubleSide; skirt.scale.z = 0.74; spine.add(skirt);
        const shirt = mesh(new THREE.BoxGeometry(0.1, 0.26, 0.01), M.top, 0, 0.44, 0.112); shirt.rotation.x = -0.1; spine.add(shirt);
        [-1, 1].forEach(s => { const lap = mesh(new THREE.BoxGeometry(0.035, 0.24, 0.012), M.coat, s * 0.06, 0.44, 0.116); lap.rotation.set(-0.1, 0, s * 0.18); spine.add(lap); });
    }
    spine.add(mesh(new THREE.CylinderGeometry(0.045, 0.054, 0.12, 14), M.skin, 0, 0.62, 0));
    const head = makeHead(M, { hair, cap, longHair, bun }); head.position.y = 0.725; spine.add(head);

    const arm = side => {
        const s = new THREE.Group(); s.position.set(0.205 * side, 0.5, 0); spine.add(s);
        s.add(limb(0.052, 0.042, 0.27, sleeves === 'short' ? M.skin : armMat));
        if (sleeves === 'short') s.add(mesh(new THREE.CylinderGeometry(0.06, 0.064, 0.14, 16, 1, true), Object.assign(M.top.clone(), { side: THREE.DoubleSide }), 0, -0.05, 0));
        const el = new THREE.Group(); el.position.y = -0.29; s.add(el);
        el.add(limb(0.042, 0.03, 0.24, sleeves === 'short' ? M.skin : armMat, 0.18));
        const hand = makeHand(M, side); hand.position.y = -0.25; el.add(hand);
        s.rotation.z = 0.08 * side;
        return { sh: s, el, hand };
    };
    const leg = side => {
        const hp = new THREE.Group(); hp.position.set(0.09 * side, -0.04, 0); pelvis.add(hp);
        hp.add(limb(0.085, 0.058, 0.4, M.bottom, 0.08));
        const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
        kn.add(limb(0.058, 0.04, 0.4, M.bottom, 0.15));
        const foot = mesh(new THREE.CapsuleGeometry(0.042, 0.13, 6, 12).rotateX(Math.PI / 2), M.shoes, 0, -0.44, 0.045); foot.scale.set(1, 0.72, 1); kn.add(foot);
        const sole = mesh(new THREE.BoxGeometry(0.085, 0.012, 0.21), mat('#e9e9e6', 0.8), 0, -0.468, 0.045); kn.add(sole);
        return { hp, kn };
    };
    const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);
    return { root, pelvis, spine, head, torso, armL: L, armR: R, legL: LL, legR: RL, M };
}

/** person lying on the back, head towards -x; returns a wrapper to position */
export function lyingPerson(opts) {
    const p = makePerson(opts);
    const inner = new THREE.Group(); inner.rotation.x = -Math.PI / 2; inner.add(p.root);
    const wrap = new THREE.Group(); wrap.rotation.y = Math.PI / 2; wrap.add(inner);
    p.armL.sh.rotation.z = 0.18; p.armR.sh.rotation.z = -0.18;
    p.head.rotation.x = -0.15;
    p.wrap = wrap;
    return p;
}

export function sit(p, seat = 0.5) {
    p.root.position.y = seat - 0.92 + 0.05;
    [p.legL, p.legR].forEach(l => { l.hp.rotation.x = -Math.PI / 2; l.kn.rotation.x = Math.PI / 2; });
    if (p.M.skirt) { p.M.skirt.scale.y = 0.4; p.M.skirt.position.y = 0.0; }   // seated: the coat folds on the lap
    return p;
}
