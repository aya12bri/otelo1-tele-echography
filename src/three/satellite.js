import * as THREE from 'three';

/* A small communication satellite (gold body, two solar wings, a dish), drawn in code.
   It is the link between the expert and the robot, so it floats behind the home title. */

function panelTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0b1f3a'; g.fillRect(0, 0, 256, 128);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) {
        const grd = g.createLinearGradient(0, y * 32, 0, y * 32 + 32);
        grd.addColorStop(0, '#1d4f8f'); grd.addColorStop(1, '#0f2c57');
        g.fillStyle = grd; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
    }
    g.strokeStyle = 'rgba(160,210,255,.55)'; g.lineWidth = 1;
    for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
}

export function buildSatellite({ lights = true } = {}) {
    const group = new THREE.Group();
    const spin = new THREE.Group(); spin.rotation.order = 'ZYX'; group.add(spin);

    const gold = new THREE.MeshStandardMaterial({ color: '#d4a548', metalness: 0.9, roughness: 0.32, emissive: '#3a2600', emissiveIntensity: 0.25 });
    const silver = new THREE.MeshStandardMaterial({ color: '#c9d3dc', metalness: 0.85, roughness: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: '#1a222b', metalness: 0.6, roughness: 0.5 });
    const tex = panelTexture();
    const cells = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#3d8bff', emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.3 });

    // body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.9), gold); spin.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.96), silver); top.position.y = 0.59; spin.add(top);
    const bot = top.clone(); bot.position.y = -0.59; spin.add(bot);

    // two solar wings on booms
    for (const s of [-1, 1]) {
        const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), silver);
        boom.rotation.z = Math.PI / 2; boom.position.x = s * 0.8; spin.add(boom);
        const wing = new THREE.Group(); wing.position.x = s * 1.15; spin.add(wing);
        for (let k = 0; k < 2; k++) {
            const p = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.03, 0.75), [dark, dark, cells, cells, dark, dark]);
            p.position.x = s * (0.65 + k * 1.3); wing.add(p);
        }
        wing.rotation.x = 0.35;
    }

    // dish pointing down (to the Earth, so to the robot)
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), silver);
    dish.material = silver.clone(); dish.material.side = THREE.DoubleSide;
    const dishHolder = new THREE.Group(); dishHolder.position.set(0.18, -0.62, 0.1); dishHolder.rotation.z = 0.35;
    dish.position.y = -0.55;   // the cap's pole touches the holder, the hollow side looks down
    dishHolder.add(dish);
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6), silver); feed.position.y = -0.2; dishHolder.add(feed);
    spin.add(dishHolder);

    // antenna whip + blinking light
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), silver); whip.position.set(-0.25, 0.9, 0.2); spin.add(whip);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff5a5a', toneMapped: false }));
    lamp.position.set(-0.25, 1.22, 0.2); spin.add(lamp);

    // signal: rings that leave the dish
    const ringMat = new THREE.MeshBasicMaterial({ color: '#4de8ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const rings = [0, 1, 2].map(() => {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 6, 48), ringMat.clone());
        r.rotation.x = Math.PI / 2 - 0.7; group.add(r); return r;
    });

    // its own light, from the viewer's side, so the gold reads on the dark background
    if (lights) {
        const key = new THREE.PointLight('#fff3dc', 30, 9, 1.5); key.position.set(1.6, 1.8, 3); group.add(key);
        const rim = new THREE.PointLight('#4de8ff', 14, 7, 1.5); rim.position.set(-2, -0.5, -1.5); group.add(rim);
    }

    return {
        group,
        setTheme(light) { rings.forEach(r => r.material.color.set(light ? '#0891b2' : '#4de8ff')); },
        tick(t) {
            // seen from a little above, so the solar wings stay visible while it turns
            // turns slowly around the axis of its solar wings, seen three-quarter
            spin.rotation.x = t * 0.4;
            spin.rotation.y = 0.55 + Math.sin(t * 0.25) * 0.1;
            spin.rotation.z = -0.18 + Math.sin(t * 0.33) * 0.05;
            lamp.visible = (t % 1.6) < 0.18;
            rings.forEach((r, i) => {
                const k = ((t * 0.45 + i / 3) % 1);
                r.position.y = -1.0 - k * 1.6;
                r.scale.setScalar(0.5 + k * 1.3);
                r.material.opacity = Math.sin(k * Math.PI) * 0.3;
            });
        }
    };
}
