/* Real human avatars (Microsoft Rocketbox, MIT), loaded as skinned glTF and posed with simple IK.
   Each one starts as the procedural stand-in and is swapped for the real model once it has loaded. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const cache = {};
const load = url => (cache[url] ||= new GLTFLoader().loadAsync(url));
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const wp = o => { o.updateWorldMatrix(true, false); return o.getWorldPosition(V()); };

/** turn `bone` so that the point `tip` (world) moves onto the line towards `target` (world) */
export function aimAt(bone, tip, target) {
    const o = wp(bone);
    const cur = tip.clone().sub(o).normalize(), want = target.clone().sub(o).normalize();
    if (cur.lengthSq() < 1e-8 || want.lengthSq() < 1e-8) return;
    const dq = Q().setFromUnitVectors(cur, want);
    const wq = bone.getWorldQuaternion(Q()), pq = bone.parent.getWorldQuaternion(Q()).invert();
    bone.quaternion.copy(pq.multiply(dq.multiply(wq)));
    bone.updateMatrixWorld(true);
}
/** point a bone (towards its child) along a world direction */
export const aimDir = (bone, child, dir) => aimAt(bone, wp(child), wp(bone).add(dir.clone().normalize()));

/** two-bone IK: upper -> lower -> end reaches `target`, elbow/knee bends towards `pole` */
export function ik(upper, lower, end, target, pole) {
    const S = wp(upper), a = wp(lower).distanceTo(S), b = wp(end).distanceTo(wp(lower));
    const toT = target.clone().sub(S), d = Math.min(Math.max(toT.length(), Math.abs(a - b) + 1e-4), a + b - 1e-4);
    const n = toT.normalize();
    const cos = (a * a + d * d - b * b) / (2 * a * d), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    const p = pole.clone().sub(S); p.sub(n.clone().multiplyScalar(p.dot(n))).normalize();
    const E = S.clone().add(n.clone().multiplyScalar(a * cos)).add(p.multiplyScalar(a * sin));
    aimAt(upper, wp(lower), E);
    aimAt(lower, wp(end), target);
}

const key = n => n.replace(/^Bip01[_ ]?/, '').replace(/[_ ]/g, '');

/** arms down by the sides, in the model's own frame (y up, facing +z) */
export function relaxArms(h, out = 0.16) {
    const B = h.bones;
    [['L', 1], ['R', -1]].forEach(([s, k]) => {
        aimDir(B[s + 'UpperArm'], B[s + 'Forearm'], new THREE.Vector3(k * out, -1, 0.02));
        aimDir(B[s + 'Forearm'], B[s + 'Hand'], new THREE.Vector3(k * 0.06, -1, 0.18));
    });
}

/**
 * @param url    glb path
 * @param o.fallback  an Object3D shown until the model is ready
 * @param o.rest(h)   pose in the model's own frame, before it joins the scene
 * @param o.pose(h)   pose in the scene (world targets), after it joined
 */
export function human(url, { fallback = null, rest = relaxArms, pose = null } = {}) {
    const root = new THREE.Group();
    const h = { root, ready: false, bones: {}, model: null };
    if (fallback) root.add(fallback);
    load(url).then(g => {
        const model = clone(g.scene);
        model.traverse(o => {
            if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
            if (o.isBone) h.bones[key(o.name)] = o;
        });
        const holder = new THREE.Group(); holder.add(model);
        holder.updateMatrixWorld(true);
        // face +z, whatever the export did
        const B = h.bones;
        if (B.LEye && B.REye && B.Head) {
            const f = wp(B.LEye).add(wp(B.REye)).multiplyScalar(0.5).sub(wp(B.Head)); f.y = 0;
            model.rotation.y = -Math.atan2(f.x, f.z);
            holder.updateMatrixWorld(true);
        }
        h.holder = holder; h.model = model;
        rest && rest(h);
        h.restQ = Object.values(h.bones).map(b => b.quaternion.clone());
        if (fallback) root.remove(fallback);
        root.add(holder);
        root.updateMatrixWorld(true);
        pose && pose(h);
        h.poseQ = Object.values(h.bones).map(b => b.quaternion.clone());
        h.ready = true;
    }).catch(e => console.warn('avatar', url, e));
    return h;
}

/** lying on the back, head towards -x, face up; feet at the origin of `root` */
export function lieDown(h) {
    relaxArms(h, 0.12);
    h.holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)));
    h.holder.updateMatrixWorld(true);
}

/** seated: thighs forward, shins down; seat height in metres above the root */
export function sitDown(h, seat = 0.5) {
    const B = h.bones;
    ['L', 'R'].forEach(s => {
        aimDir(B[s + 'Thigh'], B[s + 'Calf'], new THREE.Vector3(0, -0.08, 1));
        aimDir(B[s + 'Calf'], B[s + 'Foot'], new THREE.Vector3(0, -1, 0.12));
    });
    h.holder.updateMatrixWorld(true);
    const thighY = wp(B.LThigh).y, hipZ = wp(B.LThigh).z;
    h.model.position.y += seat + 0.07 - thighY;
    h.model.position.z -= hipZ - 0.05;
    h.holder.updateMatrixWorld(true);
}

/** nurse: leans in, both hands on the robot's frame, elbows out */
export function holdRobot(h, slot, grip = [[0.13, 0.2, -0.1], [-0.13, 0.2, -0.1]]) {
    const B = h.bones, R = h.root;
    const dir = v => v.applyQuaternion(R.getWorldQuaternion(new THREE.Quaternion()));
    aimDir(B.Spine1, B.Spine2, dir(new THREE.Vector3(0, 1, 0.22)));
    aimDir(B.Neck, B.Head, dir(new THREE.Vector3(0, 1, 0.45)));
    [['L', 0], ['R', 1]].forEach(([s, i]) => {
        const t = slot.localToWorld(new THREE.Vector3(...grip[i]));
        const pole = R.localToWorld(new THREE.Vector3(s === 'L' ? 0.7 : -0.7, 0.6, -0.4));
        ik(B[s + 'UpperArm'], B[s + 'Forearm'], B[s + 'Hand'], t, pole);
        aimDir(B[s + 'Hand'], B[s + 'Finger2'], dir(new THREE.Vector3(s === 'L' ? -0.4 : 0.4, -0.6, 0.6)));
    });
}

