/* Life-size exam room around the big robot: a patient lying on an exam couch, a nurse holding OTELO 1,
   an ultrasound machine, a cabinet, walls and floor.
   Built in metres, then scaled to the stage (1 m = 10 units) and shifted so the robot's
   contact point on the belly sits at the origin. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makePerson, lyingPerson } from './people.js';
import { human, lieDown, holdRobot } from './humans.js';
import { createUltrasound } from './ultrasound.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.8, metalness: 0, ...o });
const shadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const place = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
const boxM = (w, h, d, m, x, y, z) => place(shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), x, y, z);
const rbox = (w, h, d, r, m, x, y, z) => place(shadow(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m)), x, y, z);

export const WARD_FLOOR = -11.15;   // stage units

function canvasTexture(w, h, paint, repeat = [1, 1]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
    t.anisotropy = 8;
    return t;
}

export function buildWard() {
    const TABLE_TOP = 0.86;
    const SLOT = new THREE.Vector3(-0.42, TABLE_TOP + 0.255, 0);   // where the robot touches the belly
    const ward = new THREE.Group();
    ward.scale.setScalar(10);
    ward.position.copy(SLOT).multiplyScalar(-10);
    const room = new THREE.Group(); ward.add(room);

    /* ---------- floor: hospital vinyl tiles ---------- */
    const floorTex = canvasTexture(512, 512, (g, w, h) => {
        g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,86,78' : '245,243,236'},${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g.strokeStyle = 'rgba(120,116,106,0.35)'; g.lineWidth = 2;
        for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(k * w / 2, 0); g.lineTo(k * w / 2, h); g.stroke(); g.beginPath(); g.moveTo(0, k * h / 2); g.lineTo(w, k * h / 2); g.stroke(); }
    }, [8, 8]);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), std('#ffffff', { map: floorTex, roughness: 0.42 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0.5, 0, 2.5); floor.receiveShadow = true; room.add(floor);

    /* ---------- walls: painted plaster, pale wainscot, skirting ---------- */
    const wallMat = std('#e6e4dc', { roughness: 0.92 });
    const lowMat = std('#b9d3cf', { roughness: 0.6 });
    const skirt = std('#8d9a98', { roughness: 0.5 });
    const backZ = -1.75, leftX = -2.7, H = 3;
    room.add(boxM(12, H, 0.1, wallMat, 0.5, H / 2, backZ - 0.05));
    room.add(boxM(12, 1.1, 0.02, lowMat, 0.5, 0.55, backZ + 0.01));
    room.add(boxM(12, 0.1, 0.03, skirt, 0.5, 0.05, backZ + 0.02));
    room.add(boxM(12, 0.03, 0.04, std('#d5d9d6'), 0.5, 1.11, backZ + 0.02));
    room.add(boxM(0.1, H, 8, wallMat, leftX - 0.05, H / 2, 2.2));
    room.add(boxM(0.02, 1.1, 8, lowMat, leftX + 0.01, 0.55, 2.2));
    room.add(boxM(0.03, 0.1, 8, skirt, leftX + 0.02, 0.05, 2.2));
    room.add(boxM(0.04, 0.03, 8, std('#d5d9d6'), leftX + 0.02, 1.11, 2.2));
    // wall panel with gas outlets above the bed head
    const panel = new THREE.Group(); panel.position.set(leftX + 0.03, 1.45, -0.2); room.add(panel);
    panel.add(rbox(0.06, 0.18, 1.6, 0.02, std('#f2f2ef', { roughness: 0.4 }), 0, 0, 0));
    [-0.55, -0.3, 0.3, 0.55].forEach((z, i) => panel.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 16).rotateZ(Math.PI / 2), std(i < 2 ? '#2e7d32' : '#e9e9e9', { roughness: 0.4 })), 0.035, 0, z)));
    // framed poster on the back wall
    const poster = canvasTexture(512, 360, (g, w) => {
        g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, w, 360);
        g.fillStyle = '#3d7d8a'; g.fillRect(28, 28, w - 56, 54);
        g.fillStyle = '#ffffff'; g.font = '600 30px sans-serif'; g.fillText('Abdominal ultrasound', 48, 66);
        g.strokeStyle = '#9ab4b8'; g.lineWidth = 6;
        g.beginPath(); g.ellipse(w / 2, 220, 120, 95, 0, 0, Math.PI * 2); g.stroke();
        g.fillStyle = '#c98f7a'; g.beginPath(); g.ellipse(w / 2 - 40, 205, 55, 35, 0.3, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#7aa36d'; g.beginPath(); g.ellipse(w / 2 + 55, 235, 30, 22, 0, 0, Math.PI * 2); g.fill();
    });
    room.add(boxM(0.82, 0.6, 0.03, std('#3a3f44', { roughness: 0.5 }), 0.9, 1.75, backZ + 0.02));
    room.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.54), std('#ffffff', { map: poster, roughness: 0.6 })), 0.9, 1.75, backZ + 0.04));

    /* ---------- cabinet with worktop + gel bottles ---------- */
    const cab = new THREE.Group(); cab.position.set(2.0, 0, backZ + 0.3); room.add(cab);
    cab.add(rbox(1.4, 0.86, 0.56, 0.02, std('#f1f0ec', { roughness: 0.45 }), 0, 0.45, 0));
    cab.add(boxM(1.44, 0.04, 0.6, std('#4c5a60', { roughness: 0.35 }), 0, 0.9, 0));
    [-0.35, 0.35].forEach(x => cab.add(boxM(0.18, 0.015, 0.015, std('#9aa3a8', { metalness: 0.8, roughness: 0.3 }), x, 0.78, 0.29)));
    cab.add(boxM(0.005, 0.8, 0.005, std('#d0cec8'), 0, 0.45, 0.285));
    [[-0.45, '#1e88e5'], [-0.32, '#43a047'], [0.4, '#f5f5f5']].forEach(([x, c]) => {
        cab.add(place(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 18), phys(c, { roughness: 0.25, clearcoat: 0.6 }))), x, 1.02, 0.05));
        cab.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.05, 12), std('#f4f4f4')), x, 1.14, 0.05));
    });
    cab.add(rbox(0.32, 0.12, 0.22, 0.02, std('#f4f4f4', { roughness: 0.5 }), 0.05, 0.98, 0.02));

    /* ---------- exam couch ---------- */
    const couch = new THREE.Group(); couch.position.set(-0.1, 0, 0); room.add(couch);
    const vinyl = phys('#3f6e78', { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const chrome = std('#c8cdd1', { metalness: 0.9, roughness: 0.22 });
    couch.add(rbox(1.95, 0.12, 0.7, 0.05, vinyl, 0, TABLE_TOP - 0.05, 0));
    couch.add(rbox(1.7, 0.06, 0.5, 0.02, std('#d9dde0', { roughness: 0.6 }), 0, TABLE_TOP - 0.15, 0));
    couch.add(place(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, TABLE_TOP - 0.2, 24), chrome)), 0, (TABLE_TOP - 0.2) / 2, 0));
    couch.add(rbox(1.3, 0.06, 0.55, 0.02, std('#5c6469', { roughness: 0.5 }), 0, 0.03, 0));
    const paper = place(new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.56), std('#fbfbf8', { roughness: 0.95 })), 0, TABLE_TOP + 0.012, 0);
    paper.rotation.x = -Math.PI / 2; paper.receiveShadow = true; couch.add(paper);
    couch.add(place(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.58, 24).rotateX(Math.PI / 2), std('#fbfbf8', { roughness: 0.95 }))), 1.0, TABLE_TOP - 0.02, 0));
    couch.add(rbox(0.36, 0.1, 0.5, 0.05, phys('#f3f5f7', { roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), -0.78, TABLE_TOP + 0.06, 0));

    /* ---------- patient: gown rolled up, sheet over the legs ---------- */
    const patient = lyingPerson({ skin: '#b98262', top: '#b98262', bottom: '#5b7fa6', hair: '#1c140f', sleeves: 'skin' });
    const realPatient = human('/models/people/patient.glb', { fallback: patient.wrap, rest: lieDown });
    realPatient.root.position.set(0.7, TABLE_TOP + 0.13, 0); couch.add(realPatient.root);
    patient.torso.material = patient.M.skin;
    patient.M.skin.roughness = 0.55;
    const gownMat = phys('#8fb7d6', { roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#dfefff') });
    const gown = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.12, 6, 20), gownMat));
    gown.scale.set(1.3, 0.9, 0.86); gown.position.y = 0.52; patient.spine.add(gown);
    const roll = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 12, 32), gownMat));
    roll.rotation.x = Math.PI / 2; roll.scale.set(1.25, 0.82, 1); roll.position.y = 0.4; patient.spine.add(roll);
    const sheetMat = phys('#eef2f4', { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide });
    const sheetGeo = new THREE.PlaneGeometry(1.15, 0.74, 44, 20);
    { const P = sheetGeo.attributes.position; for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i);
        const legs = Math.exp(-(((y - 0.09) / 0.09) ** 2)) + Math.exp(-(((y + 0.09) / 0.09) ** 2));
        const drop = Math.max(0, Math.abs(y) - 0.24) * 1.6;
        P.setZ(i, 0.13 * Math.min(1, legs) - drop * drop * 2.2 + 0.01 * Math.sin(x * 22 + y * 9));
    } sheetGeo.computeVertexNormals(); }
    const sheet = shadow(new THREE.Mesh(sheetGeo, sheetMat));
    sheet.rotation.x = -Math.PI / 2; sheet.position.set(0.4, TABLE_TOP + 0.16, 0); couch.add(sheet);

    /* ---------- nurse in scrubs, both hands on the robot ---------- */
    const nurse = makePerson({ skin: '#8d5a3f', top: '#2b8a7e', bottom: '#2b8a7e', hair: '#120c08', cap: '#2b8a7e', sleeves: 'short', shoes: '#f1f1f1' });
    nurse.M.top.roughness = 0.95; nurse.M.bottom.roughness = 0.95; nurse.M.skin.roughness = 0.55;
    const slot = new THREE.Object3D(); slot.position.copy(SLOT); room.add(slot);
    const realNurse = human('/models/people/nurse.glb', { fallback: nurse.root, pose: h => holdRobot(h, slot) });
    realNurse.root.position.set(-0.36, 0, -0.68); room.add(realNurse.root);
    [nurse.armL, nurse.armR].forEach((a, i) => { a.sh.rotation.set(-1.05, 0, (i ? -1 : 1) * 0.28); a.el.rotation.x = -0.75; });
    nurse.spine.rotation.x = 0.12;
    nurse.head.rotation.x = 0.35;

    /* ---------- ultrasound machine by the bed head, live image ---------- */
    const us = createUltrasound(512, 384);
    const usTex = new THREE.CanvasTexture(us.canvas); usTex.colorSpace = THREE.SRGBColorSpace;
    const cart = new THREE.Group(); cart.position.set(-1.75, 0, -0.85); cart.rotation.y = 0.55; room.add(cart);
    const shell = std('#eceef0', { roughness: 0.38 });
    cart.add(rbox(0.56, 0.1, 0.62, 0.03, std('#7f878c', { roughness: 0.4 }), 0, 0.1, 0));
    [[-0.22, -0.25], [0.22, -0.25], [-0.22, 0.25], [0.22, 0.25]].forEach(([x, z]) => cart.add(place(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16).rotateZ(Math.PI / 2), std('#2a2d30'))), x, 0.04, z)));
    cart.add(rbox(0.46, 0.6, 0.5, 0.04, shell, 0, 0.45, 0));
    cart.add(rbox(0.6, 0.06, 0.5, 0.03, shell, 0, 0.8, 0.04));
    cart.add(rbox(0.52, 0.02, 0.34, 0.01, std('#2f3439', { roughness: 0.3 }), 0, 0.84, 0.08));
    cart.add(boxM(0.05, 0.4, 0.05, std('#a6adb2', { metalness: 0.6, roughness: 0.3 }), 0, 1.05, -0.12));
    const mon = new THREE.Group(); mon.position.set(0, 1.35, -0.1); mon.rotation.x = -0.12; cart.add(mon);
    mon.add(rbox(0.56, 0.42, 0.05, 0.015, std('#24282c', { roughness: 0.35 }), 0, 0, 0));
    mon.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshBasicMaterial({ map: usTex, toneMapped: false })), 0, 0, 0.027));
    cart.add(place(shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.08, 4, 10), std('#e8e8e8'))), 0.26, 0.86, 0.2));

    /* ---------- ceiling light panel (visual) ---------- */
    room.add(place(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.6), new THREE.MeshBasicMaterial({ color: '#fffdf5', toneMapped: false })), 0, H - 0.01, 0));

    let lastDraw = 0;
    const tick = (t) => {
        nurse.head.rotation.y = Math.sin(t * 0.3) * 0.12;
        if (t - lastDraw > 0.08) { lastDraw = t; us.draw(t, { theta: 0.35 + 0.15 * Math.sin(t * 0.6), phi: t * 0.3 }, true, 'OTELO 1 · LIVE'); usTex.needsUpdate = true; }
    };
    return { group: ward, tick };
}
