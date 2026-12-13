/* A real workbench for the assembly page: wood top, cutting mat with a printed grid,
   steel legs, a few tools and screws, on a polished concrete floor. Units: 1 = 10 cm (robot scene). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const tex = (w, h, draw, rep = [1, 1]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8;
    return t;
};
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };

export function buildBench(top = -5.4, { phantom = 0 } = {}) {
    const g = new THREE.Group();
    // ultrasound training phantom (silicone abdomen block): the robot stands on it, like on a patient,
    // so the probe presses into it instead of going through the table
    if (phantom > 0) {
        const skin = tex(512, 512, (c, w, h) => {
            c.fillStyle = '#e2b99a'; c.fillRect(0, 0, w, h);
            for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${150 + Math.random() * 60},${100 + Math.random() * 40},${80 + Math.random() * 30},${Math.random() * 0.08})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        });
        const pm = new THREE.MeshPhysicalMaterial({ map: skin, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color('#ffd9c4') });
        const block = sh(new THREE.Mesh(new RoundedBoxGeometry(4.8, phantom, 3.8, 4, Math.min(0.18, phantom / 2.2)), pm));
        block.position.set(0, -phantom / 2, 0); g.add(block);
        // grey base tray of the phantom
        const tray = sh(new THREE.Mesh(new RoundedBoxGeometry(5.1, 0.08, 4.1, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#5b6168', roughness: 0.5, metalness: 0.3 })));
        tray.position.set(0, -phantom - 0.04 + 0.001, 0); g.add(tray);
        // a little gel where the probe touches
        const gel = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshPhysicalMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1 }));
        gel.rotation.x = -Math.PI / 2; gel.position.y = 0.004; g.add(gel);
    }
    // butcher-block top
    const wood = tex(1024, 256, (c, w, h) => {
        c.fillStyle = '#b98a58'; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 16; k++) { const y = k * h / 16; c.fillStyle = `hsl(${28 + Math.random() * 8},${40 + Math.random() * 15}%,${45 + Math.random() * 12}%)`; c.fillRect(0, y, w, h / 16 - 1); }
        for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(90,55,25,${Math.random() * 0.18})`; c.lineWidth = 1; const y = Math.random() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + Math.random() * 6 - 3, w * 0.6, y + Math.random() * 6 - 3, w, y); c.stroke(); }
    }, [1, 1]);
    const topM = new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 });
    const slab = sh(new THREE.Mesh(new RoundedBoxGeometry(30, 0.6, 13, 3, 0.08), topM));
    slab.position.set(0, top - 0.3, 0); g.add(slab);
    // green self-healing cutting mat with a printed grid
    const mat = tex(1024, 768, (c, w, h) => {
        c.fillStyle = '#2f6b4f'; c.fillRect(0, 0, w, h);
        for (let x = 0; x <= w; x += w / 40) { c.strokeStyle = x % (w / 8) < 1 ? 'rgba(235,245,240,0.55)' : 'rgba(235,245,240,0.22)'; c.lineWidth = x % (w / 8) < 1 ? 2 : 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
        for (let y = 0; y <= h; y += h / 30) { c.strokeStyle = 'rgba(235,245,240,0.22)'; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        c.strokeStyle = 'rgba(235,245,240,0.35)'; c.lineWidth = 2; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.3, 0, Math.PI * 2); c.stroke();
        c.fillStyle = 'rgba(235,245,240,0.6)'; c.font = '600 22px "Geist Variable", sans-serif';
        for (let k = 1; k < 8; k++) c.fillText(String(k * 5), k * w / 8 + 4, 24);
    });
    const matMesh = sh(new THREE.Mesh(new RoundedBoxGeometry(9, 0.06, 6, 2, 0.03), new THREE.MeshStandardMaterial({ map: mat, roughness: 0.85 })));
    matMesh.position.set(0, top + 0.03, 0); g.add(matMesh);
    // steel legs + stretcher
    const steel = new THREE.MeshStandardMaterial({ color: '#3a3f45', roughness: 0.4, metalness: 0.8 });
    const H = 9;
    [[-13.8, -5.8], [13.8, -5.8], [-13.8, 5.8], [13.8, 5.8]].forEach(([x, z]) => {
        const l = sh(new THREE.Mesh(new THREE.BoxGeometry(0.5, H, 0.5), steel)); l.position.set(x, top - 0.6 - H / 2, z); g.add(l);
    });
    [-5.8, 5.8].forEach(z => { const b = sh(new THREE.Mesh(new THREE.BoxGeometry(28, 0.4, 0.4), steel)); b.position.set(0, top - 0.6 - H * 0.8, z); g.add(b); });
    // lower shelf
    const shelf = sh(new THREE.Mesh(new THREE.BoxGeometry(28, 0.2, 12), new THREE.MeshStandardMaterial({ color: '#c9a374', roughness: 0.8 })));
    shelf.position.set(0, top - 0.6 - H * 0.8 + 0.3, 0); g.add(shelf);
    // polished concrete floor
    const conc = tex(512, 512, (c, w, h) => {
        c.fillStyle = '#b9bbbd'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '70,72,75' : '240,240,238'},${Math.random() * 0.1})`; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
    }, [8, 8]);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: conc, roughness: 0.35, metalness: 0.05 }));
    floor.receiveShadow = true; floor.position.y = top - 0.6 - H; g.add(floor);

    /* tools on the mat */
    const chrome = new THREE.MeshStandardMaterial({ color: '#d4d8dc', roughness: 0.18, metalness: 1 });
    const black = new THREE.MeshStandardMaterial({ color: '#1c1e21', roughness: 0.5 });
    const red = new THREE.MeshStandardMaterial({ color: '#c8322b', roughness: 0.45 });
    // hex keys (L shape)
    [0.12, 0.1, 0.08, 0.065].forEach((r, k) => {
        const key = new THREE.Group();
        const a = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.6 - k * 0.15, 6).rotateZ(Math.PI / 2), black)); key.add(a);
        const b = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.5, 6), black)); b.rotation.x = Math.PI / 2; b.position.set(-(1.6 - k * 0.15) / 2, 0, 0.25); key.add(b);
        key.position.set(6.2 + k * 0.05, top + 0.06 + r, 3.4 + k * 0.42); key.rotation.y = 0.25; g.add(key);
    });
    // screwdriver
    const sd = new THREE.Group();
    const handle = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.1, 6, 16), red)); handle.rotation.z = Math.PI / 2; sd.add(handle);
    const shaft = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 10), chrome)); shaft.rotation.z = Math.PI / 2; shaft.position.x = 1.45; sd.add(shaft);
    sd.position.set(-6.4, top + 0.28, 2.6); sd.rotation.y = -0.4; g.add(sd);
    // a few M3 screws
    for (let k = 0; k < 7; k++) {
        const s = new THREE.Group();
        s.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 14), chrome)));
        const b = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8), chrome)); b.rotation.z = Math.PI / 2; b.position.set(0.18, -0.02, 0); s.add(b);
        s.position.set(-7.5 + Math.random() * 1.6, top + 0.06, -2.5 + Math.random() * 1.2); s.rotation.y = Math.random() * 6; g.add(s);
    }
    // digital caliper
    const cal = new THREE.Group();
    cal.add(sh(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 0.32), chrome)));
    const body = sh(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.6), new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.4 }))); body.position.set(-0.4, 0.06, 0.1); cal.add(body);
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), new THREE.MeshStandardMaterial({ color: '#b8c6a8', roughness: 0.3 })); lcd.rotation.x = -Math.PI / 2; lcd.position.set(-0.4, 0.145, 0.12); cal.add(lcd);
    cal.position.set(6.6, top + 0.1, -2.6); cal.rotation.y = 0.5; g.add(cal);
    return g;
}
