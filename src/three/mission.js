/* The tele-echography mission world (1 unit = 1 m, y up):
   an island health post (patient, assistant, OTELO 1), a hospital on the mainland (expert),
   and the two ways to link them: a geostationary satellite, or a terrestrial network (4G / cable). */
import * as THREE from 'three';
import { makePerson, lyingPerson, sit } from './people.js';
import { human, ik, lieDown, sitDown, relaxArms, holdRobot } from './humans.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FINGER_CURL = -0.95;
const at = (o, p) => { for (const k in p) o[k].copy(p[k]); return o; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
const shadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const boxM = (w, h, d, m) => shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));

export const ISLAND = V(-12, 1.25, 0);     // health post floor centre
export const HOSP = V(13, 1.0, 0);         // telemedicine room floor centre

export function buildMission({ low = false, ultrasound } = {}) {
    const group = new THREE.Group();
    const anchors = {};
    const themed = [];   // { mat, dark, light } colour pairs

    const themedMat = (dark, light, o = {}) => { const m = std(dark, o); themed.push({ m, dark, light }); return m; };

    /* ---------- sea ---------- */
    const nTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d'), img = g.createImageData(256, 256);
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
            const i = (y * 256 + x) * 4;
            const a = Math.sin(x / 256 * Math.PI * 8 + Math.sin(y / 256 * Math.PI * 6) * 2), b = Math.cos(y / 256 * Math.PI * 10 + Math.sin(x / 256 * Math.PI * 4) * 1.5);
            img.data[i] = 128 + a * 40; img.data[i + 1] = 128 + b * 40; img.data[i + 2] = 255; img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30);
        return t;
    })();
    const seaMat = new THREE.MeshPhysicalMaterial({ color: '#0a3447', roughness: 0.08, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.12, normalMap: nTex, normalScale: new THREE.Vector2(0.5, 0.5) });
    themed.push({ m: seaMat, dark: '#0a3447', light: '#1f6f93' });
    const sea = new THREE.Mesh(new THREE.CircleGeometry(160, 64).rotateX(-Math.PI / 2), seaMat);
    sea.receiveShadow = true;
    group.add(sea);
    // shallow turquoise water: a soft radial gradient laid on the sea
    const glowTex = (inner, outer) => {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        r.addColorStop(0, inner); r.addColorStop(0.55, inner); r.addColorStop(1, outer);
        g.fillStyle = r; g.fillRect(0, 0, 256, 256);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const lagoonMat = new THREE.MeshStandardMaterial({ map: glowTex('rgba(80,214,206,0.85)', 'rgba(80,214,206,0)'), transparent: true, depthWrite: false, roughness: 0.1, normalMap: nTex, normalScale: new THREE.Vector2(0.3, 0.3) });
    const lagoon = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), lagoonMat);
    lagoon.position.set(ISLAND.x, 0.02, ISLAND.z); lagoon.renderOrder = 1; group.add(lagoon);
    // white foam where waves break on the sand
    const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false });
    const foam = new THREE.Mesh(new THREE.RingGeometry(8.75, 9.15, 96).rotateX(-Math.PI / 2), foamMat);
    foam.position.set(ISLAND.x, 0.06, ISLAND.z); foam.renderOrder = 2; group.add(foam);
    const foam2 = new THREE.Mesh(new THREE.RingGeometry(9.4, 9.55, 96).rotateX(-Math.PI / 2), foamMat.clone());
    foam2.material.opacity = 0.35; foam2.position.copy(foam.position); foam2.renderOrder = 2; group.add(foam2);

    const noiseTex = (base, spots, n = 2600) => {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.25 + Math.random() * 0.35; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t;
    };
    /* ---------- island ---------- */
    const island = new THREE.Group(); island.position.set(ISLAND.x, 0, ISLAND.z); group.add(island);
    const prof = [V(0, 1.2), V(5.4, 1.2), V(6.6, 1.05), V(7.8, 0.6), V(8.8, 0.05), V(9.8, -0.6)].map(v => new THREE.Vector2(v.x, v.y));
    const sand = shadow(new THREE.Mesh(new THREE.LatheGeometry(prof, low ? 32 : 64), std('#ffffff', { map: noiseTex('#e2cc97', ['#c9b07a', '#efdcb0', '#b89d68'], 4000), roughness: 1 })));
    island.add(sand);
    const grass = shadow(new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.08, low ? 32 : 64), themedMat('#3f6b3a', '#ffffff', { map: noiseTex('#6ea65a', ['#4f8a42', '#86b86a', '#3e7536', '#a3c77d']) })));
    grass.position.y = 1.22; island.add(grass);
    const frondTex = (() => {
        const c = document.createElement('canvas'); c.width = 128; c.height = 512;
        const g = c.getContext('2d');
        g.strokeStyle = '#fff'; g.lineCap = 'round';
        for (let y = 20; y < 500; y += 9) {          // leaflets on both sides of the rib
            const u = y / 512, len = 58 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05));
            g.lineWidth = 5 - u * 2;
            g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 - len * 0.6, y + 6, 64 - len, y + 22); g.stroke();
            g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + len * 0.6, y + 6, 64 + len, y + 22); g.stroke();
        }
        g.lineWidth = 4; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
        const t = new THREE.CanvasTexture(c); return t;
    })();
    const barkTex = (() => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 256;
        const g = c.getContext('2d'); g.fillStyle = '#8a6a48'; g.fillRect(0, 0, 64, 256);
        for (let y = 0; y < 256; y += 10) { g.fillStyle = `rgba(60,40,22,${0.35 + Math.random() * 0.3})`; g.fillRect(0, y, 64, 3); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); return t;
    })();
    const leafMat = themedMat('#2f6b35', '#4a9a3e', { side: THREE.DoubleSide, alphaMap: frondTex, alphaTest: 0.45, roughness: 0.65 });
    const trunkMat = std('#ffffff', { map: barkTex, roughness: 0.95 });
    const nutMat = std('#5b4a22', { roughness: 0.7 });
    const palm = (x, z, h, lean) => {
        const p = new THREE.Group(); p.position.set(x, 1.2, z); island.add(p);
        const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(V(Math.sin(u * 1.4) * lean, u * h, 0)); }
        const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.12, 10);
        const pos0 = tube.attributes.position, uv0 = tube.attributes.uv;   // taper towards the top
        const curve = new THREE.CatmullRomCurve3(pts), cp = new THREE.Vector3();
        for (let i = 0; i < pos0.count; i++) { const u = uv0.getX(i); curve.getPoint(u, cp); const k = 1 - u * 0.45; pos0.setXYZ(i, cp.x + (pos0.getX(i) - cp.x) * k, cp.y + (pos0.getY(i) - cp.y) * k, cp.z + (pos0.getZ(i) - cp.z) * k); }
        tube.computeVertexNormals();
        p.add(shadow(new THREE.Mesh(tube, trunkMat)));
        const top = pts[8];
        const n = 11;
        for (let k = 0; k < n; k++) {
            const len = 2.3 + Math.random() * 0.6;
            const leaf = shadow(new THREE.Mesh(new THREE.PlaneGeometry(1.1, len, 2, 10), leafMat));
            const pos = leaf.geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), xx = pos.getX(i), v = (y + len / 2) / len; pos.setZ(i, -(v * v) * len * 0.45 + Math.abs(xx) * 0.25); }
            leaf.geometry.translate(0, len / 2, 0);
            leaf.geometry.computeVertexNormals();
            leaf.position.copy(top);
            leaf.rotation.set(0.75 + (k % 2) * 0.35 + Math.random() * 0.15, k / n * Math.PI * 2 + Math.random() * 0.2, 0, 'YXZ');
            p.add(leaf);
        }
        for (let k = 0; k < 3; k++) {
            const nut = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), nutMat));
            nut.position.copy(top).add(V(Math.cos(k * 2.1) * 0.14, -0.12, Math.sin(k * 2.1) * 0.14)); p.add(nut);
        }
        p.rotation.y = Math.random() * Math.PI * 2;
    };
    // rocks on the shore
    const rockMat = std('#8d8a83', { roughness: 0.95, flatShading: true });
    for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2 + 0.3, r = 7.4 + (k % 3) * 0.5;
        const rk = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + (k % 4) * 0.15, 0), rockMat));
        rk.position.set(Math.cos(a) * r, 0.55 - (r - 7.4) * 0.6, Math.sin(a) * r); rk.rotation.set(k, k * 2, 0); rk.scale.y = 0.6;
        island.add(rk);
    }
    palm(4.2, -3.2, 4.2, 0.8); palm(-4.6, -2.6, 3.6, 0.6); palm(-3.8, 3.6, 4.4, 1.0); palm(5.0, 3.0, 3.4, 0.5); palm(0.8, -4.8, 3.9, 0.7); palm(-1.6, -4.4, 3.2, 0.4); palm(5.4, -0.6, 3.0, 0.6);

    /* ---------- health post ---------- */
    const post = new THREE.Group(); post.position.copy(ISLAND); group.add(post);
    const wallMat = themedMat('#cfc7b8', '#f1ece2');
    post.add(at(boxM(5.2, 0.12, 3.8, std('#9c8f7c')), { position: V(0, 0.06, 0) }));
    post.add(at(boxM(5.2, 2.7, 0.14, wallMat), { position: V(0, 1.35, -1.85) }));
    post.add(at(boxM(0.14, 2.7, 3.8, wallMat), { position: V(-2.55, 1.35, 0) }));
    post.add(at(boxM(0.14, 2.7, 3.8, wallMat), { position: V(2.55, 1.35, 0) }));
    const roof = boxM(5.8, 0.16, 4.4, std('#a5513a'));
    roof.position.set(0, 2.78, -0.1); roof.rotation.x = 0.06; post.add(roof);
    const sign = new THREE.Group(); sign.position.set(0, 2.25, -1.76); post.add(sign);
    sign.add(boxM(0.7, 0.7, 0.04, std('#ffffff')));
    const cross = std('#16a34a', { emissive: '#16a34a', emissiveIntensity: 0.4 });
    sign.add(at(boxM(0.46, 0.14, 0.06, cross), { position: V(0, 0, 0.02) }));
    sign.add(at(boxM(0.14, 0.46, 0.06, cross), { position: V(0, 0, 0.02) }));
    // exam table
    const TABLE_TOP = 0.86, TZ = -0.25;
    const table = new THREE.Group(); table.position.set(-0.1, 0, TZ); post.add(table);
    table.add(at(boxM(1.95, 0.1, 0.72, std('#2c5f66', { roughness: 0.5 })), { position: V(0, TABLE_TOP - 0.05, 0) }));
    table.add(at(boxM(1.9, 0.02, 0.6, std('#efefe8')), { position: V(0, TABLE_TOP + 0.005, 0) }));
    [[-0.85, -0.28], [-0.85, 0.28], [0.85, -0.28], [0.85, 0.28]].forEach(([x, z]) => table.add(at(boxM(0.05, TABLE_TOP - 0.1, 0.05, std('#b9bec4', { metalness: 0.7, roughness: 0.3 })), { position: V(x, (TABLE_TOP - 0.1) / 2, z) })));
    // patient
    const patient = lyingPerson({ skin: '#b07656', top: '#b07656', bottom: '#3b4a6b', hair: '#1c140f', sleeves: 'skin' });
    const realPatient = human('/models/people/patient.glb', { fallback: patient.wrap, rest: lieDown });
    realPatient.root.position.set(0.7, TABLE_TOP + 0.13, 0); table.add(realPatient.root);
    patient.torso.material = patient.M.skin;
    // OTELO slot: the robot's RCM sits on the abdomen
    const robotSlot = new THREE.Group();
    robotSlot.position.set(-0.32, TABLE_TOP + 0.255, 0); table.add(robotSlot);
    // assistant (non-specialist) holding the robot
    const assistant = makePerson({ skin: '#8d5a3f', top: '#1f8a78', bottom: '#1f8a78', hair: '#120c08', cap: '#1f8a78', sleeves: 'short' });
    const nurse = human('/models/people/nurse.glb', { fallback: assistant.root, pose: h => holdRobot(h, robotSlot) });
    nurse.root.position.set(-0.36, 0, TZ - 0.68); post.add(nurse.root);
    [assistant.armL, assistant.armR].forEach((a, i) => { a.sh.rotation.set(-1.05, 0, (i ? -1 : 1) * 0.28); a.el.rotation.x = -0.75; });
    assistant.spine.rotation.x = 0.12;
    assistant.head.rotation.x = 0.35;
    // a relative, standing at the back of the room, hands together
    const relative = human('/models/people/relative.glb', { pose: h => {
        const B = h.bones, R = h.root;
        ['L', 'R'].forEach((sd, i) => ik(B[sd + 'UpperArm'], B[sd + 'Forearm'], B[sd + 'Hand'], R.localToWorld(new THREE.Vector3(i ? -0.02 : 0.02, 0.98, 0.2)), R.localToWorld(new THREE.Vector3(i ? -0.6 : 0.6, 0.8, -0.3))));
    } });
    relative.root.position.set(1.0, 0, -1.25); relative.root.rotation.y = -0.6; post.add(relative.root);
    anchors.relative = new THREE.Object3D(); anchors.relative.position.set(0, 1.78, 0); relative.root.add(anchors.relative);
    // ultrasound cart + its screen
    const cart = new THREE.Group(); cart.position.set(-1.75, 0, -1.05); cart.rotation.y = 0.5; post.add(cart);
    cart.add(at(boxM(0.55, 0.85, 0.5, std('#e8eaec')), { position: V(0, 0.55, 0) }));
    cart.add(at(boxM(0.6, 0.06, 0.45, std('#c9ced3')), { position: V(0, 1.0, 0.05) }));
    const usTex = new THREE.CanvasTexture(ultrasound.canvas); usTex.colorSpace = THREE.SRGBColorSpace;
    const screenMat = new THREE.MeshBasicMaterial({ map: usTex, toneMapped: false });
    const cartScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.375), screenMat);
    cartScreen.position.set(0, 1.35, 0.03); cartScreen.rotation.x = -0.15; cart.add(cartScreen);
    cart.add(at(boxM(0.56, 0.42, 0.04, std('#2a2d31')), { position: V(0, 1.35, 0.0), rotation: new THREE.Euler(-0.15, 0, 0) }));
    // satellite dish (VSAT) and a 4G mast on the island
    const dish = (parent, pos, aim) => {
        const d = new THREE.Group(); d.position.copy(pos); parent.add(d);
        d.add(at(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.4, 10), std('#9aa3ab', { metalness: 0.6 }))), { position: V(0, 0.7, 0) }));
        const head = new THREE.Group(); head.position.y = 1.45; d.add(head);
        const bowl = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 10, 0, Math.PI * 2, 0, 0.55), std('#eef1f3', { side: THREE.DoubleSide, roughness: 0.4 })));
        bowl.rotation.x = Math.PI; head.add(bowl);
        const arm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6), std('#9aa3ab'))); arm.position.y = -0.1; head.add(arm);
        head.lookAt(aim); head.rotateX(Math.PI / 2);
        const tip = new THREE.Object3D(); tip.position.y = 0.3; head.add(tip);
        return tip;
    };
    const SAT = V(0, 17, -8);
    anchors.islandDish = dish(group, V(ISLAND.x + 3.4, 1.25, ISLAND.z - 1.6), SAT);
    const mast = (x, z, h) => {
        const m = new THREE.Group(); m.position.set(x, 0, z); group.add(m);
        const steel = std('#b9c0c7', { metalness: 0.6, roughness: 0.4 });
        for (let k = 0; k < 3; k++) {
            const a = k / 3 * Math.PI * 2;
            const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, h, 6), steel));
            leg.position.set(Math.cos(a) * 0.25, h / 2, Math.sin(a) * 0.25); m.add(leg);
        }
        for (let y = 1; y < h; y += 1.2) m.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.015, 4, 12).rotateX(Math.PI / 2), steel), { position: V(0, y, 0) }));
        [0, 2.1, 4.2].forEach(a => { const p = boxM(0.12, 0.55, 0.06, std('#e8ecef')); p.position.set(Math.cos(a) * 0.32, h - 0.4, Math.sin(a) * 0.32); p.rotation.y = -a; m.add(p); });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff4d5e', toneMapped: false }));
        lamp.position.y = h + 0.08; m.add(lamp);
        const tip = new THREE.Object3D(); tip.position.y = h; m.add(tip);
        return tip;
    };
    anchors.islandMast = mast(ISLAND.x - 4.4, ISLAND.z - 2.2, 7.5);

    /* ---------- satellite (geostationary, drawn much closer than 36 000 km!) ---------- */
    const sat = new THREE.Group(); sat.position.copy(SAT); sat.scale.setScalar(1.7); group.add(sat);
    const gold = std('#d8b04f', { metalness: 0.6, roughness: 0.35, emissive: '#6a4a10', emissiveIntensity: 0.6 });
    sat.add(boxM(1.1, 1.1, 1.6, gold));
    const panelMat = std('#2a5bc0', { metalness: 0.4, roughness: 0.3, emissive: '#1f4fb8', emissiveIntensity: 1.1 });
    [-1, 1].forEach(s => {
        const arm = boxM(1.2, 0.06, 0.06, std('#c0c6cc', { metalness: 0.8 })); arm.position.x = s * 1.15; sat.add(arm);
        const panel = boxM(2.6, 0.04, 1.2, panelMat); panel.position.x = s * 3.0; sat.add(panel);
    });
    const sdish = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 8, 0, Math.PI * 2, 0, 0.6), std('#eef1f3', { side: THREE.DoubleSide })));
    sdish.position.y = -0.7; sat.add(sdish);
    sat.add(new THREE.PointLight('#dfe9ff', 30, 14, 1.5));
    anchors.sat = sat;

    /* ---------- mainland + hospital ---------- */
    const land = shadow(new THREE.Mesh(new THREE.BoxGeometry(26, 2, 22), themedMat('#2b3138', '#d9dbd6')));
    land.position.set(HOSP.x + 9, 0, -3); group.add(land);
    const lawn = shadow(new THREE.Mesh(new THREE.BoxGeometry(5, 0.06, 20), themedMat('#2f4f33', '#ffffff', { map: noiseTex('#6ea65a', ['#4f8a42', '#86b86a', '#3e7536', '#a3c77d']) })));
    lawn.position.set(HOSP.x - 2.6, 1.03, -3); group.add(lawn);
    // hospital building with lit windows
    const winTex = (() => {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
            const on = Math.random() > 0.35;
            g.fillStyle = on ? `rgba(255,${210 + Math.random() * 40 | 0},150,${0.6 + Math.random() * 0.4})` : 'rgba(40,60,80,0.5)';
            g.fillRect(x * 32 + 6, y * 32 + 8, 20, 16);
        }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const facade = (() => {   // daytime look: white panels, blue glass, window frames
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#f3f4f2'; g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 8; y++) {
            g.fillStyle = '#d9dcd8'; g.fillRect(0, y * 32 + 28, 256, 3);
            for (let x = 0; x < 8; x++) {
                const gr = g.createLinearGradient(0, y * 32 + 8, 0, y * 32 + 24);
                gr.addColorStop(0, '#8fb4cc'); gr.addColorStop(1, '#4f7790');
                g.fillStyle = '#6b7178'; g.fillRect(x * 32 + 5, y * 32 + 7, 22, 18);
                g.fillStyle = gr; g.fillRect(x * 32 + 6, y * 32 + 8, 20, 16);
                g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x * 32 + 6, y * 32 + 8, 8, 16);
                g.fillStyle = '#6b7178'; g.fillRect(x * 32 + 15, y * 32 + 8, 1.5, 16);
            }
        }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const hospMat = new THREE.MeshStandardMaterial({ color: '#dfe3e6', map: facade, roughness: 0.55, metalness: 0.05, emissiveMap: winTex, emissive: '#ffffff', emissiveIntensity: 1.2 });
    const roofMat = std('#b9bdc0', { roughness: 0.9 });
    const hosp = shadow(new THREE.Mesh(new THREE.BoxGeometry(9, 9, 5), hospMat));
    hosp.position.set(HOSP.x + 5, 1 + 4.5, -6); group.add(hosp);
    const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(6, 5, 5), hospMat));
    wing.position.set(HOSP.x + 12, 1 + 2.5, -5); group.add(wing);
    // roof parapets + plant boxes, entrance canopy
    [[hosp, 9, 5], [wing, 6, 5]].forEach(([b, w, d]) => {
        const top = boxM(w + 0.2, 0.35, d + 0.2, roofMat); top.position.copy(b.position); top.position.y += b.geometry.parameters.height / 2 + 0.17; group.add(top);
        const hv = boxM(1.4, 0.7, 1.0, std('#9aa1a7', { metalness: 0.4, roughness: 0.5 })); hv.position.copy(top.position).add(V(-w / 4, 0.5, 0)); group.add(hv);
    });
    const canopy = boxM(4, 0.2, 1.6, std('#ffffff', { roughness: 0.4 })); canopy.position.set(HOSP.x + 5, 3.6, -2.7); group.add(canopy);
    [-1.8, 1.8].forEach(x => group.add(at(boxM(0.12, 2.6, 0.12, std('#c0c6cc', { metalness: 0.7, roughness: 0.3 })), { position: V(HOSP.x + 5 + x, 2.3, -2.05) })));
    // coastline in front of the mainland: sloping beach, foam, shallow water
    const beach = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.25, 22), std('#ffffff', { map: noiseTex('#e2cc97', ['#c9b07a', '#efdcb0', '#b89d68'], 4000), roughness: 1 })));
    beach.position.set(HOSP.x - 5.85, 0.3, -3); beach.rotation.z = 0.33; group.add(beach);
    const sfoam = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 22).rotateX(-Math.PI / 2), foamMat); sfoam.position.set(HOSP.x - 7.2, 0.06, -3); sfoam.renderOrder = 2; group.add(sfoam);
    const shallow = new THREE.Mesh(new THREE.PlaneGeometry(6, 22).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: (() => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0);
        gr.addColorStop(0, 'rgba(80,214,206,0)'); gr.addColorStop(1, 'rgba(80,214,206,0.8)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 4);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, depthWrite: false, roughness: 0.1 }));
    shallow.position.set(HOSP.x - 9.7, 0.02, -3); shallow.renderOrder = 1; group.add(shallow);
    // street trees on the mainland
    const leafy = themedMat('#2f5a31', '#5e9a4b', { roughness: 0.85, flatShading: true });
    const tree = (x, z, sc = 1) => {
        const t = new THREE.Group(); t.position.set(x, 1, z); t.scale.setScalar(sc); group.add(t);
        t.add(at(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.6, 8), std('#6b5136'))), { position: V(0, 0.8, 0) }));
        [[0, 2.1, 0, 0.95], [0.45, 1.8, 0.2, 0.7], [-0.4, 1.85, -0.15, 0.72], [0.05, 2.6, 0.1, 0.6]].forEach(([a, b, c, r]) => {
            const g = new THREE.IcosahedronGeometry(r, 1); const ps = g.attributes.position;
            for (let i = 0; i < ps.count; i++) { const k = 1 + (Math.sin(ps.getX(i) * 9 + ps.getY(i) * 7) * 0.08); ps.setXYZ(i, ps.getX(i) * k, ps.getY(i) * k, ps.getZ(i) * k); }
            g.computeVertexNormals();
            t.add(at(shadow(new THREE.Mesh(g, leafy)), { position: V(a, b, c) }));
        });
    };
    [[HOSP.x - 2.4, -12.5, 1.1], [HOSP.x - 2.6, 4.5, 0.9], [HOSP.x + 0.8, -11, 1.2], [HOSP.x + 17, 3.5, 1.1], [HOSP.x + 19, -1, 1], [HOSP.x + 9.5, 4.8, 0.9]].forEach(a => tree(...a));
    const hsign = new THREE.Group(); hsign.position.set(HOSP.x + 5, 8.2, -3.45); group.add(hsign);
    const red = std('#e11d48', { emissive: '#e11d48', emissiveIntensity: 1.2 });
    hsign.add(boxM(1.3, 0.38, 0.1, red)); hsign.add(boxM(0.38, 1.3, 0.1, red));
    anchors.hospDish = dish(group, V(HOSP.x + 7.5, 10, -6.5), SAT);
    anchors.landMast = mast(HOSP.x - 3.8, -6.5, 8);
    // telemedicine room (cut away towards the camera)
    const room = new THREE.Group(); room.position.copy(HOSP); group.add(room);
    const roomWall = themedMat('#a9b4bd', '#eef2f5');
    room.add(at(boxM(4.6, 0.1, 3.6, std('#6b7680')), { position: V(0, 0.05, 0) }));
    room.add(at(boxM(4.6, 2.8, 0.12, roomWall), { position: V(0, 1.4, -1.8) }));
    room.add(at(boxM(0.12, 2.8, 3.6, roomWall), { position: V(2.3, 1.4, 0) }));
    const desk = new THREE.Group(); desk.position.set(0, 0, -1.2); room.add(desk);
    desk.add(at(boxM(2.0, 0.05, 0.75, std('#3b3f45', { roughness: 0.4 })), { position: V(0, 0.75, 0) }));
    [[-0.95, -0.3], [-0.95, 0.3], [0.95, -0.3], [0.95, 0.3]].forEach(([x, z]) => desk.add(at(boxM(0.04, 0.73, 0.04, std('#9aa3ab')), { position: V(x, 0.37, z) })));
    const monitor = (x, tex, w = 0.7) => {
        const m = new THREE.Group(); m.position.set(x, 0.78, -0.22); desk.add(m);
        m.add(at(boxM(0.04, 0.32, 0.04, std('#2a2d31')), { position: V(0, 0.16, 0) }));
        m.add(at(boxM(w + 0.04, w * 0.6 + 0.04, 0.04, std('#1b1d20')), { position: V(0, 0.55, 0) }));
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        scr.position.set(0, 0.55, 0.022); m.add(scr);
        return scr;
    };
    const usTex2 = usTex;
    monitor(-0.42, usTex2, 0.72);
    // video screen: the patient's room seen by the camera (drawn as a stylised feed)
    const vid = document.createElement('canvas'); vid.width = 256; vid.height = 160;
    const vtex = new THREE.CanvasTexture(vid); vtex.colorSpace = THREE.SRGBColorSpace;
    monitor(0.45, vtex, 0.66);
    const drawVideo = (t, live) => {
        const g = vid.getContext('2d');
        g.fillStyle = live ? '#203039' : '#050505'; g.fillRect(0, 0, 256, 160);
        if (live) {
            g.fillStyle = '#e8dcc8'; g.fillRect(0, 100, 256, 60);
            g.fillStyle = '#2c5f66'; g.fillRect(40, 90, 170, 14);
            g.fillStyle = '#b07656'; g.beginPath(); g.ellipse(120, 84, 70, 12, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#1f8a78'; g.fillRect(150 + Math.sin(t) * 2, 30, 34, 62);
            g.fillStyle = '#8d5a3f'; g.beginPath(); g.arc(167, 22, 11, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#a8d9a0'; g.fillRect(112, 52, 34, 18);
            g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = '11px monospace'; g.fillText('● PATIENT ROOM · LIVE', 8, 16);
        } else { g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = '12px monospace'; g.fillText('NO VIDEO', 90, 84); }
        vtex.needsUpdate = true;
    };
    // haptic / fictive probe on the desk
    const chair = new THREE.Group(); chair.position.set(0, 0, -0.1); room.add(chair);
    chair.add(at(boxM(0.5, 0.08, 0.5, std('#22262b')), { position: V(0, 0.48, 0) }));
    chair.add(at(boxM(0.5, 0.6, 0.06, std('#22262b')), { position: V(0, 0.85, 0.25) }));
    chair.add(at(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), std('#9aa3ab'))), { position: V(0, 0.22, 0) }));
    const doctor = sit(makePerson({ skin: '#e2b190', top: '#3d6fb6', bottom: '#2b3440', hair: '#5a3a22', coat: '#f4f6f8', longHair: true }), 0.52);
    const expert = human('/models/people/doctor.glb', { fallback: doctor.root, rest: h => { relaxArms(h); sitDown(h, 0.5); } });
    expert.root.position.z = -0.1; expert.root.rotation.y = Math.PI; chair.add(expert.root);
    doctor.armR.sh.rotation.set(-1.15, 0, -0.15); doctor.armR.el.rotation.x = -0.55;
    doctor.armL.sh.rotation.set(-1.0, 0, 0.2); doctor.armL.el.rotation.x = -0.7;
    // the fake probe: shaped like a real one, held in the expert's fist (origin = middle of the grip)
    const fictive = new THREE.Group(); group.add(fictive);
    const fpGrip = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.09, 4, 12), std('#e9ecef', { roughness: 0.45 })));
    fictive.add(fpGrip);
    const fpHead = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.028), std('#3a4048', { roughness: 0.5 })));
    fpHead.position.y = -0.085; fictive.add(fpHead);
    const fpTip = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.008, 0.024), new THREE.MeshBasicMaterial({ color: '#4de8ff', toneMapped: false }));
    fpTip.position.y = -0.112; fictive.add(fpTip);
    const fpCable = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6), std('#2a2d31'));
    fpCable.position.y = 0.075; fpCable.scale.y = 0.4; fictive.add(fpCable);
    const fpBase = boxM(0.2, 0.04, 0.16, std('#2a2d31'));
    room.add(fpBase); fpBase.position.set(0.2, 0.8, -0.76);

    /* ---------- other places with no specialist and no ground network: a ship at sea, a mountain post ---------- */
    const islandParts = [island, lagoon, foam, foam2];
    const coastParts = [beach, sfoam, shallow];
    const ship = new THREE.Group(); ship.position.set(ISLAND.x, 0, ISLAND.z); group.add(ship);
    {
        const hullShape = new THREE.Shape();
        hullShape.moveTo(-8.2, -3.1); hullShape.lineTo(4.6, -3.1);
        hullShape.quadraticCurveTo(8.4, -3.0, 10.2, 0); hullShape.quadraticCurveTo(8.4, 3.0, 4.6, 3.1);
        hullShape.lineTo(-8.2, 3.1); hullShape.quadraticCurveTo(-8.9, 0, -8.2, -3.1);
        const ext = (depth, sc = 1) => {
            const g = new THREE.ExtrudeGeometry(hullShape, { depth, bevelEnabled: false, curveSegments: low ? 10 : 20 });
            g.rotateX(-Math.PI / 2); g.scale(sc, 1, sc); return g;
        };
        const deckMat = themedMat('#6f6a61', '#b9a588', { roughness: 0.9 });
        const hullMat = std('#eef1f2', { roughness: 0.5 });
        const hull = shadow(new THREE.Mesh(ext(2.6), [deckMat, hullMat])); hull.position.y = -1.4; ship.add(hull);
        const stripe = new THREE.Mesh(ext(0.16, 1.004), std('#1f4f8f', { roughness: 0.5 })); stripe.position.y = 0.72; ship.add(stripe);
        const bottom = new THREE.Mesh(ext(0.45, 1.004), std('#9a2f28', { roughness: 0.7 })); bottom.position.y = -0.3; ship.add(bottom);
        // railing along the deck edge
        const steel = std('#c7ccd1', { metalness: 0.6, roughness: 0.35 });
        const edge = hullShape.getSpacedPoints(low ? 48 : 72).map(p => V(p.x * 0.985, 2.05, -p.y * 0.985));
        edge.forEach((p, i) => { if (i % 2) return; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 5), steel); post.position.set(p.x, 1.62, p.z); ship.add(post); });
        ship.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), low ? 120 : 200, 0.03, 5, true), steel));
        // wheelhouse at the stern, with dark windows, radar and a funnel
        const house = new THREE.Group(); house.position.set(-6.7, 1.2, 0); ship.add(house);
        house.add(at(boxM(2.6, 2.3, 4.6, std('#f4f6f7', { roughness: 0.5 })), { position: V(0, 1.15, 0) }));
        house.add(at(boxM(2.0, 1.2, 3.6, std('#f4f6f7', { roughness: 0.5 })), { position: V(-0.1, 2.9, 0) }));
        house.add(at(boxM(0.04, 0.5, 3.3, std('#1c2a36', { roughness: 0.15, metalness: 0.3 })), { position: V(0.92, 3.0, 0) }));
        house.add(at(boxM(0.04, 0.55, 4.2, std('#1c2a36', { roughness: 0.15, metalness: 0.3 })), { position: V(1.32, 1.6, 0) }));
        house.add(at(boxM(2.3, 0.1, 4.0, std('#8f969c')), { position: V(-0.1, 3.55, 0) }));
        const radar = boxM(1.1, 0.08, 0.14, std('#2a2d31')); radar.position.set(-0.3, 3.95, 0); house.add(radar);
        house.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), steel), { position: V(-0.3, 3.75, 0) }));
        const funnel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.6, 16), std('#1f4f8f', { roughness: 0.5 })));
        funnel.position.set(-1.0, 4.3, 1.2); house.add(funnel);
        house.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.25, 16), std('#2a2d31')), { position: V(-1.0, 5.15, 1.2) }));
        // lifeboat, bollards, a winch at the bow, a red cross on the deck
        const lb = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 2.2, 4, 12).rotateZ(Math.PI / 2), std('#ff7a1a', { roughness: 0.5 })));
        lb.scale.set(1, 0.7, 1); lb.position.set(-3.6, 2.0, -2.45); ship.add(lb);
        [[-3.0, -2.45], [-4.2, -2.45]].forEach(([x, z]) => ship.add(at(boxM(0.08, 0.8, 0.08, steel), { position: V(x, 1.6, z) })));
        [[6.2, -1.9], [6.2, 1.9], [-7.9, 2.4], [-7.9, -2.4]].forEach(([x, z]) => ship.add(at(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.35, 10), std('#2a2d31'))), { position: V(x, 1.38, z) })));
        ship.add(at(boxM(0.9, 0.55, 1.2, std('#3d7a4f')), { position: V(7.3, 1.48, 0) }));
        const deckCross = std('#e11d48', { roughness: 0.6 });
        ship.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5).rotateX(-Math.PI / 2), deckCross), { position: V(4.6, 1.21, 0) }));
        ship.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6).rotateX(-Math.PI / 2), deckCross), { position: V(4.6, 1.211, 0) }));
        // white water along the hull
        const wake = new THREE.Mesh(new THREE.RingGeometry(1, 1.07, 96).rotateX(-Math.PI / 2), foamMat);
        wake.scale.set(10.1, 1, 3.6); wake.position.set(0.6, 0.05, 0); wake.renderOrder = 2; ship.add(wake);
    }

    const mountain = new THREE.Group(); group.add(mountain);
    const valleyMat = themedMat('#24402a', '#ffffff', { map: noiseTex('#7aa463', ['#5f8f4c', '#8db571', '#4c7a3e', '#a4c47f'], 5000), roughness: 1 });
    valleyMat.map.repeat.set(40, 40);
    {
        const base = new THREE.Group(); base.position.set(ISLAND.x, 0, ISLAND.z); mountain.add(base);
        const prof2 = [V(0, 1.2), V(6.2, 1.2), V(7.6, 0.95), V(9.6, 0.45), V(12.5, 0.05), V(14, -0.2)].map(v => new THREE.Vector2(v.x, v.y));
        base.add(shadow(new THREE.Mesh(new THREE.LatheGeometry(prof2, low ? 32 : 64), std('#ffffff', { map: noiseTex('#8c8a80', ['#6f6d66', '#a3a198', '#7c8a64', '#6a7d55'], 4000), roughness: 1 }))));
        const g2 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.7, 0.08, low ? 32 : 64), themedMat('#3f6b3a', '#ffffff', { map: noiseTex('#79a85e', ['#5c8f49', '#8fbd72', '#4b7c3d', '#a8c886']) })));
        g2.position.y = 1.22; base.add(g2);
        // pine trees
        const pineMat = themedMat('#1f4a2c', '#2f6b3c', { roughness: 0.85, flatShading: true });
        const pine = (x, z, h) => {
            const p = new THREE.Group(); p.position.set(x, 1.2, z); base.add(p);
            p.add(at(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, h * 0.3, 6), std('#5a4430'))), { position: V(0, h * 0.15, 0) }));
            for (let k = 0; k < 3; k++) p.add(at(shadow(new THREE.Mesh(new THREE.ConeGeometry(h * (0.3 - k * 0.07), h * 0.42, 8), pineMat)), { position: V(0, h * (0.38 + k * 0.2), 0) }));
        };
        [[4.4, -3.4, 4.2], [-4.8, -2.6, 3.6], [-4.4, 3.4, 4.0], [5.4, 2.8, 3.3], [0.8, -5.2, 3.9], [-1.8, -4.8, 3.4], [5.8, -0.9, 3.0], [-5.9, 0.6, 3.2], [3.0, -5.4, 4.4]].forEach(a => pine(...a));
        // peaks with snow on top
        const rockC = new THREE.Color('#77736b'), grassC = new THREE.Color('#5e7d4a'), snowC = new THREE.Color('#f4f7fa');
        const peakMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
        const peak = (x, z, r, h, seed) => {
            const g = new THREE.ConeGeometry(r, h, low ? 18 : 30, low ? 6 : 10, true);
            const ps = g.attributes.position, col = [], c = new THREE.Color();
            for (let i = 0; i < ps.count; i++) {
                const px = ps.getX(i), py = ps.getY(i), pz = ps.getZ(i), u = (py + h / 2) / h;
                const n = Math.sin(px * 0.9 + seed) * Math.cos(pz * 0.8 + seed * 2) + Math.sin((px + pz) * 0.37 + seed);
                const k = 1 + n * 0.12 * (1 - u * 0.6);
                ps.setXYZ(i, px * k, py + n * 0.5 * (u < 0.98 ? 1 : 0), pz * k);
                const sn = u + n * 0.06;
                if (sn > 0.68) c.copy(snowC); else if (u < 0.22) c.copy(grassC).lerp(rockC, u / 0.22); else c.copy(rockC);
                col.push(c.r, c.g, c.b);
            }
            g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
            g.computeVertexNormals();
            const m = shadow(new THREE.Mesh(g, peakMat)); m.position.set(x, h / 2 - 0.3, z); m.rotation.y = seed; mountain.add(m);
        };
        [[-30, -26, 15, 24, 1], [-14, -30, 13, 18, 2], [-40, -6, 12, 15, 3], [-24, -10, 9, 12, 4], [-50, -30, 16, 26, 5], [-6, -46, 14, 17, 6], [-46, 16, 11, 11, 7]].forEach(a => peak(...a));
    }
    const seaMats = { sea: seaMat, valley: valleyMat };
    let place = null;
    function setPlace(pl) {
        if (pl === place) return;
        place = pl;
        const all = pl === 'all';
        islandParts.forEach(o => { o.visible = all || pl === 'island'; });
        ship.visible = all || pl === 'ship';
        mountain.visible = all || pl === 'mountain';
        coastParts.forEach(o => { o.visible = pl !== 'mountain'; });
        sea.material = pl === 'mountain' ? seaMats.valley : seaMats.sea;
    }
    setPlace('island');

    /* ---------- links: paths, glow lines and packets ---------- */
    const wp = o => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); };
    group.updateMatrixWorld(true);
    const satPos = SAT.clone().add(V(0, -0.7, 0));
    const P = {
        sat: [new THREE.CatmullRomCurve3([wp(anchors.islandDish), satPos]), new THREE.CatmullRomCurve3([satPos, wp(anchors.hospDish)])],
        ground: [new THREE.CatmullRomCurve3([wp(anchors.islandMast), V(-6, 6.5, -3.5), V(2, 6.2, -4.5), wp(anchors.landMast)])]
    };
    const REV = {};
    Object.keys(P).forEach(k => { REV[k] = P[k].map(c => new THREE.CatmullRomCurve3(c.points.slice().reverse())).reverse(); });
    const lineMat = c => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.8, toneMapped: false });
    const lines = {
        sat: P.sat.map(c => new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(60)), lineMat('#4de8ff'))),
        ground: P.ground.map(c => new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(80)), lineMat('#2ee6a6')))
    };
    [...lines.sat, ...lines.ground].forEach(l => group.add(l));
    // a beam cone from the dishes up to the satellite
    const N = low ? 24 : 48;
    const pkGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const pkFwd = new THREE.InstancedMesh(pkGeo, new THREE.MeshBasicMaterial({ color: '#4de8ff', toneMapped: false }), N);
    const pkBack = new THREE.InstancedMesh(pkGeo, new THREE.MeshBasicMaterial({ color: '#ff9f43', toneMapped: false }), N);
    group.add(pkFwd, pkBack);
    const dummy = new THREE.Object3D();
    const along = (curves, u, out) => {   // u in [0,1] across several curves
        const n = curves.length, k = Math.min(n - 1, Math.floor(u * n));
        return curves[k].getPoint(Math.min(1, u * n - k), out);
    };

    /* ---------- anchors for HTML labels ---------- */
    anchors.patient = new THREE.Object3D(); anchors.patient.position.set(-0.75, TABLE_TOP + 0.3, 0); table.add(anchors.patient);
    anchors.assistant = new THREE.Object3D(); anchors.assistant.position.set(0, 1.6, 0); nurse.root.add(anchors.assistant);
    anchors.robot = new THREE.Object3D(); anchors.robot.position.set(0, 0.45, 0); robotSlot.add(anchors.robot);
    anchors.doctor = new THREE.Object3D(); anchors.doctor.position.set(0.4, 1.75, 0.4); room.add(anchors.doctor);
    anchors.screens = new THREE.Object3D(); anchors.screens.position.set(0, 1.75, -1.4); room.add(anchors.screens);
    anchors.hospital = new THREE.Object3D(); anchors.hospital.position.set(HOSP.x + 5, 11, -6); group.add(anchors.hospital);
    anchors.island = new THREE.Object3D(); anchors.island.position.set(ISLAND.x, 4.2, ISLAND.z - 1); group.add(anchors.island);
    anchors.satLabel = new THREE.Object3D(); anchors.satLabel.position.set(0, -1.4, 0); sat.add(anchors.satLabel);
    anchors.groundLabel = new THREE.Object3D(); anchors.groundLabel.position.set(-2, 7.3, -4); group.add(anchors.groundLabel);

    /* ---------- per-frame update ---------- */
    // the expert's right hand closes around the probe (biped finger bones bend around their local z)
    let fingerRest = null;
    const qz = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
    function curlFingers(B) {
        const names = [1, 2, 3, 4].flatMap(f => ['', '1', '2'].map(k => `RFinger${f}${k}`)).filter(n => B[n]);
        const thumb = ['RFinger0', 'RFinger01', 'RFinger02'].filter(n => B[n]);
        if (!fingerRest) fingerRest = new Map([...names, ...thumb].map(n => [n, B[n].quaternion.clone()]));
        names.forEach((n, i) => B[n].quaternion.copy(fingerRest.get(n)).multiply(qz.setFromAxisAngle(Z, FINGER_CURL * (i % 3 ? 1.15 : 0.9))));
        thumb.forEach((n, i) => B[n].quaternion.copy(fingerRest.get(n)).multiply(qz.setFromAxisAngle(Z, i ? FINGER_CURL * 0.9 : 0)));
    }
    const handPos = new THREE.Vector3(), handT = new THREE.Vector3(), poleT = new THREE.Vector3();
    // the nurse holds the robot only once it is on the belly; before that she stands, arms down
    let nurseHold = 1, lastT = 0;
    function poseNurse(on, dt) {
        if (!nurse.ready) return;
        const goal = on ? 1 : 0;
        if (nurseHold === goal) return;
        nurseHold = goal > nurseHold ? Math.min(1, nurseHold + dt * 1.6) : Math.max(0, nurseHold - dt * 1.6);
        const e = nurseHold * nurseHold * (3 - 2 * nurseHold);
        Object.values(nurse.bones).forEach((b, i) => b.quaternion.slerpQuaternions(nurse.restQ[i], nurse.poseQ[i], e));
    }
    function update(t, s) {
        const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
        poseNurse(s.robotOn, s.instant ? 10 : dt);
        // s: { net: 'sat'|'ground', linkOn, travel (s), gesture: {theta, phi}, showPackets }
        nTex.offset.set(t * 0.004, t * 0.006);
        foam.scale.setScalar(1 + Math.sin(t * 0.9) * 0.008); foamMat.opacity = 0.55 + Math.sin(t * 0.9) * 0.15;
        sat.position.y = SAT.y + Math.sin(t * 0.6) * 0.15;
        sat.rotation.y = Math.sin(t * 0.2) * 0.1;
        const satOn = s.net === 'sat', on = s.linkOn;
        // the link lines fade in and out instead of switching at once
        const fade = (l, goal) => { const m = l.material; m.opacity += (goal - m.opacity) * (1 - Math.exp(-dt * 4)); l.visible = m.opacity > 0.01; };
        lines.sat.forEach(l => fade(l, satOn || !on ? (on && satOn ? 0.85 : 0.12) : 0));
        lines.ground.forEach(l => fade(l, !satOn || !on ? (on && !satOn ? 0.85 : 0.12) : 0));
        const curves = satOn ? P.sat : P.ground;
        const rev = REV[satOn ? 'sat' : 'ground'];
        const n = s.showPackets ? N : 0;
        const travel = s.travel;
        for (let i = 0; i < N; i++) {
            const u = ((t / travel) + i / N) % 1;
            if (i < n && on) {
                // gestures: hospital -> island ; images: island -> hospital
                along(rev, u, dummy.position); dummy.scale.setScalar(i % 3 ? 0.6 : 1); dummy.updateMatrix(); pkFwd.setMatrixAt(i, dummy.matrix);
                along(curves, (u + 0.5 / N) % 1, dummy.position); dummy.scale.setScalar(i % 2 ? 0.8 : 1.15); dummy.updateMatrix(); pkBack.setMatrixAt(i, dummy.matrix);
            } else {
                dummy.scale.setScalar(0); dummy.updateMatrix(); pkFwd.setMatrixAt(i, dummy.matrix); pkBack.setMatrixAt(i, dummy.matrix);
            }
        }
        pkFwd.instanceMatrix.needsUpdate = true; pkBack.instanceMatrix.needsUpdate = true;
        // doctor's hand holds the fictive probe; it follows the gesture with no delay
        const g = s.gesture;
        doctor.armR.sh.rotation.x = -1.15 + Math.sin(g.phi) * g.theta * 0.25;
        doctor.armR.sh.rotation.z = -0.15 + Math.cos(g.phi) * g.theta * 0.25;
        if (expert.ready) {
            const B = expert.bones;
            // right hand: a fist around the probe's grip; the probe tilts with the gesture
            room.localToWorld(handT.set(0.2 + Math.sin(g.phi) * g.theta * 0.05, 0.99, -0.74 + Math.cos(g.phi) * g.theta * 0.05));
            room.localToWorld(poleT.set(0.7, 0.4, 0.2));
            ik(B.RUpperArm, B.RForearm, B.RHand, handT, poleT);
            room.localToWorld(handT.set(-0.25, 0.81, -0.86)); room.localToWorld(poleT.set(-0.6, 0.4, 0.2));
            ik(B.LUpperArm, B.LForearm, B.LHand, handT, poleT);
            curlFingers(B);
            // the grip sits inside the fist: between the knuckles and the curled finger tips
            B.RFinger2.getWorldPosition(handPos);
            B.RFinger22.getWorldPosition(poleT);
            handPos.lerp(poleT, 0.5);
        } else doctor.armR.hand.getWorldPosition(handPos);
        fictive.position.copy(handPos);
        fictive.rotation.set(0, 0, 0);
        fictive.rotateY(g.phi); fictive.rotateX(g.theta * 0.6);
        // breathing patient, idle assistant
        patient.spine.scale.z = 1 + Math.sin(t * 1.4) * 0.015;
        assistant.head.rotation.y = Math.sin(t * 0.3) * 0.15;
        doctor.head.rotation.x = 0.15 + Math.sin(t * 0.4) * 0.04;
        drawVideo(t, on);
        usTex.needsUpdate = true;
    }

    function setTheme(th) {
        const light = th === 'light';
        themed.forEach(({ m, dark, light: l }) => m.color.set(light ? l : dark));
        hospMat.emissiveIntensity = light ? 0 : 1.2;
        hospMat.map = light ? facade : null; hospMat.needsUpdate = true;
        lines.sat.forEach(l => l.material.color.set(light ? '#0891b2' : '#4de8ff'));
        lines.ground.forEach(l => l.material.color.set(light ? '#059669' : '#2ee6a6'));
        pkFwd.material.color.set(light ? '#0891b2' : '#4de8ff');
        pkBack.material.color.set(light ? '#ea580c' : '#ff9f43');
    }

    return { group, anchors, robotSlot, update, setTheme, setPlace, get place() { return place; } };
}
