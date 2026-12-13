/* Stylised low-poly people (mannequin style) with simple joint groups, so they can be posed and animated. */
import * as THREE from 'three';

const mat = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });

/** a capsule limb hanging down from its joint (origin at the top) */
function limb(r, len, m) {
    const g = new THREE.CapsuleGeometry(r, len, 4, 12);
    g.translate(0, -len / 2, 0);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
}

export function makePerson({ skin = '#c99273', top = '#2f6f8f', bottom = '#2b3440', hair = '#2a1d14', shoes = '#1d1f24', coat = null, sleeves = null, cap = null, longHair = false } = {}) {
    const M = { skin: mat(skin, 0.6), top: mat(top), bottom: mat(bottom), hair: mat(hair, 0.9), shoes: mat(shoes, 0.5), coat: coat ? mat(coat, 0.8) : null };
    const armMat = sleeves === 'skin' ? M.skin : (M.coat || M.top);
    const root = new THREE.Group();
    const pelvis = new THREE.Group(); pelvis.position.y = 0.92; root.add(pelvis);
    const hipMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.12, 4, 12).rotateZ(Math.PI / 2), M.bottom);
    hipMesh.scale.set(1, 1, 0.8); hipMesh.castShadow = true; pelvis.add(hipMesh);

    const spine = new THREE.Group(); spine.position.y = 0.05; pelvis.add(spine);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.36, 6, 16), M.coat || M.top);
    torso.position.y = 0.3; torso.scale.set(1.25, 1, 0.8); torso.castShadow = true; torso.receiveShadow = true;
    spine.add(torso);
    if (coat) {   // white coat skirt
        const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.62, 18, 1, true), M.coat);
        skirt.material.side = THREE.DoubleSide; skirt.position.y = -0.12; skirt.scale.z = 0.82; skirt.castShadow = true;
        spine.add(skirt);
        const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.02), M.top);
        shirt.position.set(0, 0.42, 0.125); spine.add(shirt);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 10), M.skin); neck.position.y = 0.6; spine.add(neck);
    const head = new THREE.Group(); head.position.y = 0.72; spine.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), M.skin); skull.scale.set(0.92, 1.08, 1); skull.castShadow = true; head.add(skull);
    const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.117, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), cap ? mat(cap, 0.8) : M.hair);
    hairMesh.scale.set(0.94, 1.08, 1.04); hairMesh.position.set(0, 0.008, -0.01); head.add(hairMesh);
    if (longHair && !cap) { const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.14, 4, 10), M.hair); h.position.set(0, -0.06, -0.06); h.scale.z = 0.6; head.add(h); }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 8).rotateX(Math.PI / 2), M.skin); nose.position.set(0, -0.005, 0.11); head.add(nose);

    const arm = side => {
        const sh = new THREE.Group(); sh.position.set(0.215 * side, 0.52, 0); spine.add(sh);
        sh.add(limb(0.052, 0.25, armMat));
        const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
        el.add(limb(0.046, 0.22, sleeves === 'short' ? M.skin : armMat));
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), M.skin); hand.position.y = -0.31; hand.scale.set(0.8, 1.1, 0.6); el.add(hand);
        sh.rotation.z = 0.08 * side;
        return { sh, el, hand };
    };
    const leg = side => {
        const hp = new THREE.Group(); hp.position.set(0.095 * side, 0, 0); pelvis.add(hp);
        hp.add(limb(0.072, 0.36, M.bottom));
        const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn);
        kn.add(limb(0.058, 0.36, M.bottom));
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), M.shoes); foot.position.set(0, -0.445, 0.05); foot.castShadow = true; kn.add(foot);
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
    p.wrap = wrap;
    return p;
}

export function sit(p, seat = 0.5) {
    p.root.position.y = seat - 0.92 + 0.05;
    [p.legL, p.legR].forEach(l => { l.hp.rotation.x = -Math.PI / 2; l.kn.rotation.x = Math.PI / 2; });
    return p;
}
