/* =========================================================
   OTELO 1: procedural 3D model (pure three.js, no renderer)
   ---------------------------------------------------------
   buildOtelo() returns a THREE.Group plus a small API. Each moving
   body is placed with the matrix wT_j of the modified DH model
   (lib/kin.js), so what you see is the real kinematics.

   Model units: mm, z up, skin = plane z = 0 (the report's world
   frame). Scene units: 1 = 100 mm, y up.

   Every mesh has a holographic twin. A horizontal "scan plane"
   splits the robot: above it the solid robot, below it the
   hologram (clipping planes). Moving the plane gives the
   scan-reveal effect.
   ========================================================= */
import * as THREE from 'three';
import * as K from '../lib/kin.js';
import { examPose } from '../lib/solo.js';

const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const m4 = T => new THREE.Matrix4().set(...T[0], ...T[1], ...T[2], ...T[3]);

export const LIMITS = [[-25, 25, 0.5], [-25, 25, 0.5], [-180, 180, 1], [-180, 180, 1], [-180, 180, 1], [-10, 20, 0.5]];
export const PRESETS = {
    rest: [0, 0, 35 * D, 140 * D, 0, 5],
    perp: [0, 0, 0, 180 * D, 0, 5],
    report: [10, -15, 30 * D, 120 * D, -40 * D, 5],
    max: [0, 0, 30 * D, 0, 0, 5]
};

/* ---------- hologram shader (fresnel rim + moving scan lines) ---------- */
export function holoMaterial(color = '#4de8ff', strength = 1) {
    return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        clipping: true,
        uniforms: {
            uColor: { value: new THREE.Color(color) },
            uTime: { value: 0 },
            uStrength: { value: strength },
            uOpacity: { value: 1 }
        },
        vertexShader: /* glsl */`
            #include <clipping_planes_pars_vertex>
            varying vec3 vN; varying vec3 vV; varying vec3 vW;
            void main() {
                #include <begin_vertex>
                vec4 wp = modelMatrix * vec4(transformed, 1.0);
                vW = wp.xyz;
                vec4 mvPosition = viewMatrix * wp;
                vN = normalize(normalMatrix * normal);
                vV = normalize(-mvPosition.xyz);
                gl_Position = projectionMatrix * mvPosition;
                #include <clipping_planes_vertex>
            }`,
        fragmentShader: /* glsl */`
            #include <clipping_planes_pars_fragment>
            uniform vec3 uColor; uniform float uTime; uniform float uStrength; uniform float uOpacity;
            varying vec3 vN; varying vec3 vV; varying vec3 vW;
            void main() {
                #include <clipping_planes_fragment>
                float f = clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
                f = pow(f + 1e-4, 1.6);
                float lines = smoothstep(0.55, 1.0, sin(vW.y * 60.0 - uTime * 3.0) * 0.5 + 0.5) * 0.35;
                float flicker = 0.92 + 0.08 * sin(uTime * 17.0 + vW.y * 3.0);
                float a = (0.06 + f * 0.9 + lines * 0.5) * flicker * uOpacity;
                gl_FragColor = vec4(uColor * uStrength * (0.6 + f * 1.4), a);
            }`
    });
}

export function buildOtelo({ low = false, holoColor = '#4de8ff' } = {}) {
    const state = {
        q: PRESETS.rest.slice(),
        alpha: K.ALPHA,
        highlight: -1,
        show: { axes: true, frames: false, beam: true, cone: false, patient: true, housing: true },
        scene: 'clinic',
        scan: 1e6,          // scan plane height (scene units): solid above, hologram below
        holo: 0,            // 0..1 global hologram opacity (x-ray mode)
        solid: 1
    };

    /* ---------------- textures & materials ---------------- */
    const canvasTex = (w, h, draw, repeat) => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = low ? 2 : 8;
        if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
        return t;
    };
    const paintRough = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) {
            const v = 110 + Math.random() * 60 | 0;
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2);
        }
    }, [2, 2]);
    paintRough.colorSpace = THREE.NoColorSpace;
    const brushed = canvasTex(256, 64, (g, w, h) => {
        g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 500; i++) {
            const v = 120 + Math.random() * 80 | 0;
            g.strokeStyle = `rgba(${v},${v},${v},0.55)`;
            const y = Math.random() * h;
            g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + Math.random() * 2 - 1); g.stroke();
        }
    }, [1, 3]);
    brushed.colorSpace = THREE.NoColorSpace;

    const M = {
        green: new THREE.MeshPhysicalMaterial({ color: 0xa8d9a0, roughness: 0.62, roughnessMap: paintRough, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.5 }),
        pink: new THREE.MeshStandardMaterial({ color: 0xbc9a9c, roughness: 0.32, roughnessMap: brushed, metalness: 0.8 }),
        alu: new THREE.MeshStandardMaterial({ color: 0xcdcacc, roughness: 0.28, roughnessMap: brushed, metalness: 0.92 }),
        metal: new THREE.MeshStandardMaterial({ color: 0xd4d7dc, roughness: 0.2, metalness: 0.95 }),
        dark: new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.42, metalness: 0.3 }),
        screw: new THREE.MeshStandardMaterial({ color: 0x9da3aa, roughness: 0.3, metalness: 0.9 }),
        probe: new THREE.MeshStandardMaterial({ color: 0x4f545c, roughness: 0.4, metalness: 0.2 }),
        brass: new THREE.MeshStandardMaterial({ color: 0xc09550, roughness: 0.26, metalness: 0.95 }),
        whitePlastic: new THREE.MeshPhysicalMaterial({ color: 0xf3f2ee, roughness: 0.38, metalness: 0, clearcoat: 0.2 }),
        skin: new THREE.MeshPhysicalMaterial({ color: 0xc98a68, roughness: 0.6, sheen: 0.35, sheenColor: new THREE.Color(0xffd2bd), sheenRoughness: 0.7 }),
        towel: new THREE.MeshStandardMaterial({ color: 0x5f8ea8, roughness: 0.95, side: THREE.DoubleSide }),
        towel2: new THREE.MeshStandardMaterial({ color: 0x8fb3c2, roughness: 0.95, side: THREE.DoubleSide }),
        paper: new THREE.MeshStandardMaterial({ color: 0xeeeee8, roughness: 0.9 }),
        vinyl: new THREE.MeshPhysicalMaterial({ color: 0x1e3f44, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
        steel: new THREE.MeshStandardMaterial({ color: 0xc4c8ce, roughness: 0.26, metalness: 0.9 }),
        gel: new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.5 })
    };
    const braid = (base, line, repeat) => {
        const map = canvasTex(64, 64, (g) => {
            g.fillStyle = base; g.fillRect(0, 0, 64, 64);
            g.strokeStyle = line; g.lineWidth = 3;
            for (let k = -64; k < 128; k += 8) {
                g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke();
                g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke();
            }
        }, [repeat, 2]);
        return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: 0.8, metalness: 0 });
    };
    M.blackBraid = braid('#1c1d20', '#3a3c42', 70);
    M.greyBraid = braid('#9aa3ab', '#c6cdd3', 30);
    M.whiteWire = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5 });
    M.probeCable = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.55 });
    const wood = canvasTex(1024, 256, (g, w, h) => {
        g.fillStyle = '#cdb084'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 160; i++) {
            const y = Math.random() * h, a = 0.05 + Math.random() * 0.12;
            g.strokeStyle = `rgba(120,85,45,${a})`; g.lineWidth = 0.6 + Math.random() * 2;
            g.beginPath(); g.moveTo(0, y);
            for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 90 + i) * 3 + Math.random() * 1.5);
            g.stroke();
        }
    }, [1.5, 1.5]);
    M.wood = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5, metalness: 0 });

    const HL = new THREE.Color(holoColor), BLACK = new THREE.Color(0);
    const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };
    const seg = n => Math.max(12, Math.round(n * (low ? 0.6 : 1)));
    function cyl(r, len, mat, s = 32) {
        const g = new THREE.CylinderGeometry(r, r, Math.abs(len), seg(s));
        g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2);
        return shadowy(new THREE.Mesh(g, mat));
    }
    const box = (x, y, z, mat) => shadowy(new THREE.Mesh(new THREE.BoxGeometry(x, y, z), mat));
    function rbox(x, y, z, r, mat, bevel = 1.5) {
        const s = new THREE.Shape(), w = x / 2 - r, h = y / 2 - r;
        s.moveTo(-w, -y / 2); s.lineTo(w, -y / 2); s.quadraticCurveTo(x / 2, -y / 2, x / 2, -h);
        s.lineTo(x / 2, h); s.quadraticCurveTo(x / 2, y / 2, w, y / 2); s.lineTo(-w, y / 2);
        s.quadraticCurveTo(-x / 2, y / 2, -x / 2, h); s.lineTo(-x / 2, -h); s.quadraticCurveTo(-x / 2, -y / 2, -w, -y / 2);
        const g = new THREE.ExtrudeGeometry(s, { depth: z - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
        g.translate(0, 0, -(z - 2 * bevel) / 2);
        return shadowy(new THREE.Mesh(g, mat));
    }
    function bar(a, b, w, t, mat, up = V(1, 0, 0)) {
        const d = b.clone().sub(a), len = d.length();
        const m = box(w, t, len, mat);
        m.position.copy(a).add(b).multiplyScalar(0.5);
        const z = d.normalize(), x = up.clone().sub(z.clone().multiplyScalar(up.dot(z))).normalize(), y = z.clone().cross(x);
        m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
        return m;
    }
    const tube = (pts, r, mat, s = 64, radial = 12) =>
        shadowy(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg(s), r, low ? 8 : radial), mat));
    function screw(p, n, r = 4) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.2, 14), M.screw);
        m.position.copy(p);
        m.quaternion.setFromUnitVectors(V(0, 1, 0), n);
        const slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.7, 0.8, 0.9), M.dark);
        slot.position.y = 1.2; m.add(slot);
        return m;
    }

    /* ---------------- groups ---------------- */
    const group = new THREE.Group();          // scene space (y up, 1 = 100 mm)
    const root = new THREE.Group();           // report frame (mm, z up)
    root.rotation.x = -Math.PI / 2;
    root.scale.setScalar(0.01);
    group.add(root);
    const robot = new THREE.Group();          // everything that is "the robot" (gets a hologram twin)
    root.add(robot);

    /* ---------------- patient (clinic) ---------------- */
    const clinic = new THREE.Group();
    root.add(clinic);
    const BOTTOM = -232;
    const PROFILE = [
        [-760, 150, -70], [-560, 182, -40], [-360, 188, -22], [-160, 172, -4], [0, 168, 0],
        [140, 176, 4], [300, 196, 16], [430, 206, 2], [520, 150, -60]
    ];
    function prof(x) {
        let k = 0;
        while (k < PROFILE.length - 2 && x > PROFILE[k + 1][0]) k++;
        const [x0, a0, t0] = PROFILE[k], [x1, a1, t1] = PROFILE[k + 1];
        const u = Math.max(0, Math.min(1, (x - x0) / (x1 - x0))), e = (1 - Math.cos(Math.PI * u)) / 2;
        return [a0 + (a1 - a0) * e, t0 + (t1 - t0) * e];
    }
    function bodyGeo(xa, xb, off, nx, nt, n = 2.7) {
        const pos = [], idx = [];
        const xs = PROFILE[0][0], xe = PROFILE[PROFILE.length - 1][0], xm = (xs + xe) / 2, L = (xe - xs) / 2;
        const sp = (v, p) => Math.sign(v) * Math.abs(v) ** p;
        for (let i = 0; i <= nx; i++) {
            const x = xa + (xb - xa) * i / nx;
            const cap = Math.max(0.02, 1 - Math.abs((x - xm) / L) ** 8) ** 0.25;
            const [a, top] = prof(x);
            const hw = (a + off) * cap, tz = BOTTOM + (top + off - BOTTOM) * Math.sqrt(cap);
            const zc = (tz + BOTTOM) / 2, hb = (tz - BOTTOM) / 2;
            for (let j = 0; j <= nt; j++) {
                const t = 2 * Math.PI * j / nt;
                pos.push(x, hw * sp(Math.cos(t), 2 / n), zc + hb * sp(Math.sin(t), 2 / n));
            }
        }
        for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) {
            const a = i * (nt + 1) + j, b = a + nt + 1;
            idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
    }
    const torsoGeo = bodyGeo(PROFILE[0][0], PROFILE[PROFILE.length - 1][0], 0, seg(70), seg(64));
    clinic.add(shadowy(new THREE.Mesh(torsoGeo, M.skin)));
    clinic.add(shadowy(new THREE.Mesh(bodyGeo(-760, -250, 9, seg(30), seg(56)), M.towel)));
    clinic.add(shadowy(new THREE.Mesh(bodyGeo(215, 520, 8, seg(20), seg(56)), M.towel2)));
    const mattress = rbox(2000, 640, 90, 60, M.vinyl, 14);
    mattress.position.set(-200, 0, -275);
    clinic.add(mattress);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(1900, 520), M.paper);
    paper.position.set(-200, 0, -229.5);
    paper.receiveShadow = true;
    clinic.add(paper);
    const frame = box(1850, 520, 40, M.steel);
    frame.position.set(-200, 0, -340);
    clinic.add(frame);
    [-950, 550].forEach(x => [-210, 210].forEach(y => {
        const leg = cyl(22, -640, M.steel, 20); leg.position.set(x, y, -360); clinic.add(leg);
        const wheel = cyl(30, 26, M.dark, 20); wheel.rotation.x = Math.PI / 2; wheel.position.set(x, y + 13, -1030); clinic.add(wheel);
    }));
    const gel = new THREE.Mesh(new THREE.CircleGeometry(40, 40), M.gel);
    gel.position.z = 0.6;
    clinic.add(gel);

    // studio scene: the patient's skin as a glowing triangle mesh that fades out around the robot
    const holoPatient = new THREE.Group();
    root.add(holoPatient);
    const skinZ = (x, y) => {
        const [a, top] = prof(Math.max(-760, Math.min(520, x)));
        const r = y / (a * 1.25), ridge = Math.exp(-r * r * 1.5), along = Math.exp(-((x / 1150) ** 4));
        const d = Math.hypot(x, y), calm = 1 - Math.exp(-((d / 260) ** 2));
        return Math.max(BOTTOM + 6, BOTTOM + (top - BOTTOM) * ridge * (0.3 + 0.7 * along) + calm * ridge * 22 * Math.sin(x * 0.0045 + 0.6) * Math.cos(y * 0.006));
    };
    const skinGeo = new THREE.PlaneGeometry(3400, 2200, low ? 60 : 96, low ? 40 : 62);
    { const P = skinGeo.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, skinZ(P.getX(i), P.getY(i))); skinGeo.computeVertexNormals(); }
    const skinMat = (op) => new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color('#2fd6ff') }, uTime: { value: 0 }, uOpacity: { value: op } },
        vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uOpacity; varying vec3 vP;
            void main() {
                float d = length(vP.xy * vec2(0.62, 1.0));
                float fade = smoothstep(1000.0, 150.0, d) * smoothstep(1700.0, 1350.0, abs(vP.x)) * smoothstep(1100.0, 850.0, abs(vP.y));
                float h = clamp((vP.z + 232.0) / 232.0, 0.0, 1.0);
                float pulse = exp(-pow((d - mod(uTime * 240.0, 1500.0)) / 50.0, 2.0)) * 0.7;
                float glow = exp(-pow(d / 140.0, 2.0)) * 0.9;
                float a = uOpacity * fade * (0.35 + 0.65 * h + pulse + glow);
                gl_FragColor = vec4(uColor * (1.0 + pulse + glow), a);
            }`
    });
    const holoSkin = skinMat(0.03);
    holoPatient.add(new THREE.Mesh(skinGeo, holoSkin));
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(skinGeo), skinMat(0.42));
    holoPatient.add(wire);

    /* ---------------- lab bench ---------------- */
    const bench = new THREE.Group();
    root.add(bench);
    const desk = rbox(1700, 900, 30, 20, M.wood, 4);
    desk.position.set(-150, 80, -16);
    bench.add(desk);
    [[-950, -320], [-950, 480], [650, -320], [650, 480]].forEach(([x, y]) => {
        const leg = rbox(50, 50, 740, 6, M.steel, 3); leg.position.set(x, y, -16 - 15 - 370); bench.add(leg);
    });

    /* floor height of each scene (scene units, y) */
    const FLOOR = { clinic: -10.6, bench: -7.71, studio: -0.02 };

    /* ---------------- housing (static structure) ---------------- */
    const housing = new THREE.Group();
    robot.add(housing);
    const HOUSE_Z = 300, HOUSE_H = 92;
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, 104, 0, Math.PI * 2, false);
    const ringHole = new THREE.Path();
    ringHole.absarc(0, 0, 72, 0, Math.PI * 2, true);
    ringShape.holes.push(ringHole);
    const ring = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape, { depth: 11, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 2, curveSegments: seg(72) }), M.whitePlastic));
    ring.position.z = 1;
    housing.add(ring);
    const hPts = [V(-95, -125), V(132, -125), V(155, -102), V(155, 102), V(132, 125), V(-95, 125), V(-155, 65), V(-155, -65)];
    const hShape = new THREE.Shape(hPts.map(v => new THREE.Vector2(v.x, v.y)));
    const shell = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(hShape, { depth: HOUSE_H - 8, bevelEnabled: true, bevelThickness: 4, bevelSize: 3, bevelSegments: 3 }), M.green));
    shell.position.z = HOUSE_Z + 4;
    shell.userData.part = 'housing';
    housing.add(shell);
    const basePlate = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(hShape, { depth: 6, bevelEnabled: false }), M.pink));
    basePlate.scale.set(0.97, 0.97, 1);
    basePlate.position.z = HOUSE_Z - 4;
    housing.add(basePlate);
    const topBox = rbox(118, 96, 30, 6, M.green, 2);
    topBox.position.set(-72, 34, HOUSE_Z + HOUSE_H + 15);
    housing.add(topBox);
    [-84, 25, 140].forEach(x => housing.add(screw(V(x, -128.2, HOUSE_Z + 22), V(0, -1, 0), 3.6)));
    [-84, 140].forEach(x => housing.add(screw(V(x, -128.2, HOUSE_Z + HOUSE_H - 18), V(0, -1, 0), 3.6)));
    (() => {
        // front control strip: power button, status LEDs and a service port
        const zc = HOUSE_Z + HOUSE_H * 0.55, x0 = -56;
        const plate = shadowy(new THREE.Mesh(new THREE.BoxGeometry(42, 2.4, 60), M.dark));
        plate.position.set(x0, -128.9, zc); housing.add(plate);
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8, 4, 24), M.metal);
        btn.position.set(x0, -131, zc + 14); housing.add(btn);
        const ringL = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.9, 6, 28), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        ringL.rotation.x = Math.PI / 2; ringL.position.set(x0, -130.4, zc + 14); housing.add(ringL);
        [[-9, 0x22c55e], [0, 0xf59e0b], [9, 0x38bdf8]].forEach(([dx, c]) => {
            const led = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: c }));
            led.position.set(x0 + dx, -130.2, zc - 4); housing.add(led);
        });
        const port = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 7), M.metal);
        port.position.set(x0, -130.4, zc - 19); housing.add(port);
        const slot = new THREE.Mesh(new THREE.BoxGeometry(11, 1, 2.6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
        slot.position.set(x0, -132, zc - 19); housing.add(slot);
    })();
    housing.add(screw(V(-158.5, 0, HOUSE_Z + 30), V(-1, 0, 0), 3.6));
    (() => {
        const tex = canvasTex(640, 170, (g) => {
            const gr = g.createLinearGradient(0, 0, 640, 170);
            gr.addColorStop(0, '#d9dde0'); gr.addColorStop(0.45, '#f2f4f5'); gr.addColorStop(0.55, '#c9ced2'); gr.addColorStop(1, '#e4e7e9');
            g.fillStyle = gr; g.fillRect(0, 0, 640, 170);
            for (let y = 0; y < 170; y += 2) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + Math.random() * 0.05})`; g.fillRect(0, y, 640, 1); }
            g.strokeStyle = 'rgba(60,66,72,0.55)'; g.lineWidth = 3; g.strokeRect(12, 12, 616, 146);
            g.fillStyle = '#23272b'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.font = '600 92px "Times New Roman", Georgia, serif'; g.fillText('OTELO 1', 320, 92);
            g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillText('OTELO 1', 320, 94.5);
            g.fillStyle = '#23272b'; g.fillText('OTELO 1', 320, 92);
        });
        const lab = new THREE.Mesh(new THREE.PlaneGeometry(176, 47), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.75, roughness: 0.32 }));
        lab.position.set(60, -130.2, HOUSE_Z + HOUSE_H * 0.58);
        lab.rotation.x = Math.PI / 2;
        housing.add(lab);
        const backing = shadowy(new THREE.Mesh(new THREE.BoxGeometry(182, 2.4, 53), M.metal));
        backing.position.set(60, -128.9, HOUSE_Z + HOUSE_H * 0.58);
        housing.add(backing);
    })();
    const gland = new THREE.Group();
    gland.position.set(105, -50, HOUSE_Z + HOUSE_H);
    housing.add(gland);
    gland.add(shadowy(new THREE.Mesh(new THREE.CylinderGeometry(38, 38, 16, 6).rotateX(Math.PI / 2).translate(0, 0, 8), M.metal)));
    const glandBody = cyl(32, 48, M.metal); glandBody.position.z = 16; gland.add(glandBody);
    [22, 30, 38, 46, 54].forEach(z => { const r = shadowy(new THREE.Mesh(new THREE.TorusGeometry(32.5, 1.6, 6, seg(40)), M.metal)); r.position.z = z; gland.add(r); });
    const glandCap = cyl(28, 20, M.metal); glandCap.position.z = 64; gland.add(glandCap);
    const HZ = HOUSE_Z + HOUSE_H;
    const mainCable = tube([V(105, -50, HZ + 80), V(105, -45, HZ + 120), V(50, 5, HZ + 160), V(-110, 70, HZ + 150),
        V(-235, 110, HZ + 40), V(-285, 150, HZ - 170), V(-250, 230, -60), V(-120, 330, -110), V(80, 360, -140)], 22, M.blackBraid, 180);
    housing.add(mainCable);
    housing.add(bar(V(-112, -112, HOUSE_Z + 16), V(-262, -112, HOUSE_Z + 16), 16, 10, M.green, V(0, 0, 1)));
    const knob = cyl(13, 14, M.dark); knob.rotation.x = Math.PI / 2; knob.position.set(-262, -105, HOUSE_Z + 16); housing.add(knob);
    const RODS = [V(-262, -112, 0), V(172, -112, 0), V(40, 150, 0)];
    RODS.forEach((r, i) => {
        const rod = cyl(6, HOUSE_Z + 260 - 80, M.alu, 20);
        rod.position.set(r.x, r.y, 80);
        housing.add(rod);
        const capTop = cyl(6.6, 7, M.alu, 20); capTop.position.set(r.x, r.y, HOUSE_Z + 260); housing.add(capTop);
        if (i > 0) {
            const inner = V(r.x * 0.86, r.y * 0.86, HOUSE_Z + 22);
            housing.add(bar(V(r.x, r.y, HOUSE_Z + 22), inner, 14, 14, M.green, V(0, 0, 1)));
            const collar = cyl(9, 18, M.alu, 16); collar.position.set(r.x, r.y, HOUSE_Z + 13); housing.add(collar);
        }
        const foot = rbox(24, 24, 18, 4, M.alu, 1.5); foot.position.set(r.x, r.y, 80); housing.add(foot);
        const a = Math.atan2(r.y, r.x);
        housing.add(bar(V(r.x, r.y, 76), V(96 * Math.cos(a), 96 * Math.sin(a), 13), 14, 6, M.alu, V(0, 0, 1)));
        const pad = cyl(10, 4, M.alu, 16); pad.position.set(96 * Math.cos(a), 96 * Math.sin(a), 11); housing.add(pad);
    });
    [-60, 60].forEach(y => {
        const rail = cyl(5, 230, M.metal, 16);
        rail.rotation.y = Math.PI / 2;
        rail.position.set(-115, y, 290);
        housing.add(rail);
    });
    const wireRoot = V(-30, 70, HOUSE_Z - 6), sleeveRoot = V(70, 95, HOUSE_Z - 6), probeRoot = V(-80, -60, HOUSE_Z - 6);

    /* ---------------- moving parts ---------------- */
    const parts = { p1: new THREE.Group(), p2: new THREE.Group(), f3: new THREE.Group(), f4: new THREE.Group(), f5: new THREE.Group(), f6: new THREE.Group() };
    robot.add(parts.p1, parts.p2);
    [parts.f3, parts.f4, parts.f5, parts.f6].forEach(g => { g.matrixAutoUpdate = false; robot.add(g); });
    let jointMeshes = [[], [], [], [], [], []];
    function tagJoint(mesh, j) {
        mesh.userData.joint = j;
        jointMeshes[j].push(mesh);
        mesh.material = mesh.material.clone();
        return mesh;
    }
    function untag(mesh) { jointMeshes = jointMeshes.map(l => l.filter(m => m !== mesh)); }

    const car1 = tagJoint(rbox(56, 172, 12, 4, M.pink, 1.5), 0);
    car1.position.z = 282;
    parts.p1.add(car1);
    [-18, 18].forEach(x => {
        const rail = cyl(4, 160, M.metal, 12);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(x, 80, 272);
        parts.p1.add(rail);
    });
    [-60, 60].forEach(y => { const b = cyl(8, 14, M.dark, 16); b.rotation.y = Math.PI / 2; b.position.set(-7, y, 290); parts.p1.add(b); });
    const car2 = tagJoint(rbox(66, 58, 14, 4, M.pink, 1.5), 1);
    car2.position.z = 262;
    parts.p2.add(car2);
    const r1stator = tagJoint(cyl(30, 30, M.pink), 2);
    r1stator.position.z = 226;
    parts.p2.add(r1stator);
    const r1band = cyl(31, 5, M.dark); r1band.position.z = 238; parts.p2.add(r1band);
    [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2 + Math.PI / 4; parts.p2.add(screw(V(23 * Math.cos(a), 23 * Math.sin(a), 256.1), V(0, 0, 1), 2.6)); });

    const R2_IN = 118, R2_OUT = 236, R2_R = 28, R3_C = 78;
    const r1flange = tagJoint(cyl(31, 9, M.pink), 2);
    r1flange.position.z = -226;
    parts.f3.add(r1flange);
    const r2motor = tagJoint(cyl(R2_R, -(R2_OUT - R2_IN), M.pink, 40), 3);
    r2motor.position.z = -R2_IN;
    parts.f4.add(r2motor);
    const r2capTop = cyl(R2_R - 2, -10, M.alu); r2capTop.position.z = -R2_OUT; parts.f4.add(r2capTop);
    [0, 1, 2].forEach(k => { const a = k * 2 * Math.PI / 3; parts.f4.add(screw(V(15 * Math.cos(a), 15 * Math.sin(a), -R2_OUT - 10.6), V(0, 0, -1), 2.4)); });
    [-150, -172, -200].forEach(z => { const g = shadowy(new THREE.Mesh(new THREE.TorusGeometry(R2_R + 0.3, 0.8, 6, seg(48)), M.dark)); g.position.z = z; parts.f4.add(g); });
    const r2out = cyl(R2_R + 3, 14, M.pink); r2out.position.z = -R2_IN; parts.f4.add(r2out);
    const cup = new THREE.Group();
    parts.f5.add(cup);
    const cupOuter = tagJoint(shadowy(new THREE.Mesh(new THREE.CylinderGeometry(25, 25, 62, seg(40), 1, true).rotateX(Math.PI / 2).translate(0, 0, -R3_C + 6), M.brass)), 4);
    cupOuter.material.side = THREE.DoubleSide;
    cup.add(cupOuter);
    const cupLip = tagJoint(shadowy(new THREE.Mesh(new THREE.TorusGeometry(25, 2.6, 8, seg(40)), M.brass)), 4);
    cupLip.position.z = -R3_C - 25;
    cup.add(cupLip);
    const cupSlot = box(6, 3, 30, M.dark); cupSlot.position.set(0, 25.5, -R3_C + 4); cup.add(cupSlot);
    const sensor = cyl(27, 8, M.metal); sensor.position.z = -R3_C + 38; cup.add(sensor);
    const probeBody = tagJoint(cyl(19, -120, M.probe), 5);
    probeBody.position.z = -16;
    parts.f6.add(probeBody);
    const probeTail = tagJoint(shadowy(new THREE.Mesh(new THREE.CylinderGeometry(7, 17, 28, seg(24)).rotateX(-Math.PI / 2).translate(0, 0, -150), M.probe)), 5);
    parts.f6.add(probeTail);
    const headGeo = new THREE.CapsuleGeometry(8, 30, 6, seg(16));
    headGeo.rotateZ(Math.PI / 2);
    const probeHead = tagJoint(shadowy(new THREE.Mesh(headGeo, M.dark)), 5);
    probeHead.scale.set(1, 1.15, 1.3);
    probeHead.position.z = -9;
    parts.f6.add(probeHead);
    const probeNeck = tagJoint(shadowy(new THREE.Mesh(new THREE.CylinderGeometry(19, 21, 10, seg(28)).rotateX(Math.PI / 2), M.probe)), 5);
    probeNeck.position.z = -20;
    parts.f6.add(probeNeck);

    /* ---------------- overlays (not part of the hologram twin) ---------------- */
    const overlay = new THREE.Group();
    root.add(overlay);
    const f6o = new THREE.Group(); f6o.matrixAutoUpdate = false; overlay.add(f6o);
    // ultrasound fan
    const beam = (() => {
        const shape = new THREE.Shape();
        const n = 24, depth = 125, half = 32 * D;
        shape.moveTo(-14, 0);
        for (let k = 0; k <= n; k++) { const a = -half + 2 * half * k / n; shape.lineTo(depth * Math.sin(a), depth * Math.cos(a)); }
        shape.lineTo(14, 0);
        const g = new THREE.ShapeGeometry(shape);
        g.rotateX(Math.PI / 2);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        m.renderOrder = 10;
        const pts = [];
        for (let k = 0; k <= 8; k++) { const a = -half + 2 * half * k / 8; pts.push(V(0, 0, 0), V(depth * Math.sin(a), 0, depth * Math.cos(a))); }
        const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6, depthTest: false, toneMapped: false }));
        lines.renderOrder = 11;
        m.add(lines);
        return m;
    })();
    f6o.add(beam);
    const rings = new THREE.Group();
    for (let k = 0; k < 3; k++) {
        const r = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 72), new THREE.MeshBasicMaterial({ color: 0x7fefff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        r.position.z = 3; r.userData.k = k; rings.add(r);
    }
    f6o.add(rings);
    const coneGeo = new THREE.CylinderGeometry(7, 52, 80, 48, 1, true);
    coneGeo.rotateX(Math.PI / 2); coneGeo.translate(0, 0, 40);
    const lightCone = new THREE.Mesh(coneGeo, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color('#4de8ff') } },
        vertexShader: `varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z / 80.0; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uColor; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float edge = 1.0 - abs(dot(vN, vV)); float a = (0.10 + 0.35 * pow(edge, 2.0)) * smoothstep(0.0, 0.12, vZ) * (1.0 - vZ * 0.55); gl_FragColor = vec4(uColor * 1.6, a); }`
    }));
    lightCone.renderOrder = 9;
    f6o.add(lightCone);

    const axesGroup = new THREE.Group();
    overlay.add(axesGroup);
    const AXIS_COLORS = [0x4f9dff, 0xa78bfa, 0xff9f43];
    const axisLines = AXIS_COLORS.map(color => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 1)]),
            new THREE.LineDashedMaterial({ color, dashSize: 8, gapSize: 5, depthTest: false, transparent: true, toneMapped: false }));
        l.renderOrder = 12;
        axesGroup.add(l);
        return l;
    });
    const rcmDot = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xff3d5a, depthTest: false, toneMapped: false }));
    rcmDot.renderOrder = 13;
    rcmDot.userData.part = 'rcm';
    overlay.add(rcmDot);
    const rcmHalo = new THREE.Mesh(new THREE.RingGeometry(10, 13, 48), new THREE.MeshBasicMaterial({ color: 0xff3d5a, transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide, toneMapped: false }));
    rcmHalo.renderOrder = 13;
    overlay.add(rcmHalo);
    const triad = len => {
        const g = new THREE.Group();
        [[1, 0, 0, 0xff4d5e], [0, 1, 0, 0x2ee6a6], [0, 0, 1, 0x4f9dff]].forEach(([x, y, z, c]) => {
            const a = new THREE.ArrowHelper(V(x, y, z), V(0, 0, 0), len, c, len * 0.18, len * 0.09);
            a.line.material.depthTest = false; a.cone.material.depthTest = false;
            a.renderOrder = 14;
            g.add(a);
        });
        return g;
    };
    const worldTriad = triad(70); overlay.add(worldTriad);
    const probeTriad = triad(55); f6o.add(probeTriad);
    /* DH frames R0..R6: one small x-y-z triad per frame, its z axis named */
    const zLabel = (txt) => {
        const c = document.createElement('canvas'); c.width = 128; c.height = 64;
        const g = c.getContext('2d');
        g.fillStyle = '#2563eb'; g.beginPath(); g.roundRect(4, 8, 120, 48, 14); g.fill();
        g.fillStyle = '#ffffff'; g.font = '600 34px "Geist Variable", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 33);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, toneMapped: false }));
        sp.scale.set(52, 26, 1); sp.renderOrder = 15;
        return sp;
    };
    // thick arrows (lines are 1 px and vanish on the hologram floor)
    const fatTriad = len => {
        const g = new THREE.Group();
        [[V(1, 0, 0), 0xff4d5e], [V(0, 1, 0), 0x22c55e], [V(0, 0, 1), 0x3b82f6]].forEach(([dir, c]) => {
            const mat = new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, toneMapped: false });
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, len * 0.8, 10), mat);
            shaft.position.y = len * 0.4;
            const tip = new THREE.Mesh(new THREE.ConeGeometry(7, len * 0.2, 14), mat);
            tip.position.y = len * 0.9;
            const a = new THREE.Group(); a.add(shaft, tip);
            a.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
            [shaft, tip].forEach(m => { m.renderOrder = 14; });
            g.add(a);
        });
        return g;
    };
    const dhFrames = new THREE.Group(); dhFrames.visible = false; overlay.add(dhFrames);
    const dhTriads = Array.from({ length: 7 }, (_, j) => {
        const len = j === 0 ? 110 : 80 + j * 12;
        const g = fatTriad(len);
        g.matrixAutoUpdate = false;
        const lab = zLabel(`z${j}`); lab.position.set(0, 0, len + 18); g.add(lab);
        dhFrames.add(g);
        return g;
    });

    let cone = null;
    function buildCone() {
        if (cone) { overlay.remove(cone); cone.traverse(o => o.geometry && o.geometry.dispose()); }
        const tilt = Math.min(2 * state.alpha, 89.5 * D);
        const Ls = 230, h = Ls * Math.cos(tilt), r = Ls * Math.sin(tilt);
        const g = new THREE.ConeGeometry(r, h, 64, 1, true);
        g.rotateX(-Math.PI / 2); g.translate(0, 0, h / 2); g.rotateX(Math.PI);
        cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2ee6a6, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
            Array.from({ length: 64 }, (_, k) => V(r * Math.cos(k / 64 * 2 * Math.PI), r * Math.sin(k / 64 * 2 * Math.PI), h))),
            new THREE.LineBasicMaterial({ color: 0x2ee6a6, transparent: true, opacity: 0.9, toneMapped: false }));
        cone.add(rim);
        overlay.add(cone);
        if (state.theme === 'light') { cone.material.blending = THREE.NormalBlending; cone.material.color.set('#059669'); }
    }

    /* ---------------- α-dependent wrist parts ---------------- */
    let wristDyn = [];
    const HD_TEX = canvasTex(512, 128, (g) => {
        g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, 512, 128);
        g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, 150, 128);
        g.fillStyle = '#e8e8e8'; g.font = 'bold 22px Arial'; g.fillText('282261', 18, 74);
        g.fillStyle = '#1aa6e0'; g.fillRect(300, 0, 212, 128);
        g.fillStyle = '#0b0b0b'; g.font = 'italic bold 40px Arial'; g.fillText('HarmonicDrive', 160, 78);
    });
    function buildWrist() {
        wristDyn.forEach(m => { m.parent.remove(m); m.traverse(o => { untag(o); if (o.geometry) o.geometry.dispose(); }); });
        wristDyn = [];
        const al = state.alpha, s = Math.sin(al), c = Math.cos(al);
        const add = (parent, m, j) => { if (j !== undefined) tagJoint(m, j); parent.add(m); wristDyn.push(m); return m; };
        const d4 = V(0, s, -c);
        const top = d4.clone().multiplyScalar(R2_OUT + 6);
        const y1 = top.y + 18;
        add(parts.f3, bar(V(0, -18, -217), V(0, y1, -217), 46, 12, M.pink, V(1, 0, 0)), 2);
        add(parts.f3, bar(V(0, y1, -217), top.clone().add(V(0, 8, 0)), 46, 12, M.pink, V(1, 0, 0)), 2);
        add(parts.f3, bar(V(0, y1 - 6, -217), top.clone().add(V(0, -6, 0)), 46, 8, M.pink, V(1, 0, 0)), 2);
        add(parts.f3, screw(V(-23.2, y1 * 0.5, -217), V(-1, 0, 0), 3));
        const d5 = V(0, s, -c);
        const C = d5.clone().multiplyScalar(R3_C);
        const r3ring = shadowy(new THREE.Mesh(new THREE.TorusGeometry(34, 10, seg(16), seg(48)), M.pink));
        r3ring.position.copy(C);
        r3ring.quaternion.setFromUnitVectors(V(0, 0, 1), d5);
        add(parts.f4, r3ring, 4);
        const p0 = V(-30, 0, -R2_IN + 2), p1 = V(-38, C.y * 0.45, -R2_IN + 10 + (C.z + R2_IN) * 0.3), p2 = C.clone().add(V(-40, 0, 0));
        add(parts.f4, bar(V(0, 0, -R2_IN + 2), p0, 30, 14, M.pink, V(0, 0, 1)), 3);
        add(parts.f4, bar(p0, p1, 34, 14, M.pink, V(1, 0, 0)), 3);
        add(parts.f4, bar(p1, p2, 34, 14, M.pink, V(1, 0, 0)), 3);
        const hd = new THREE.Group();
        hd.position.copy(C).add(V(44, 0, 0));
        hd.quaternion.setFromUnitVectors(V(0, 0, 1), d5);
        add(parts.f4, hd);
        const hdBody = cyl(13, 90, new THREE.MeshStandardMaterial({ map: HD_TEX, roughness: 0.35, metalness: 0.6 }));
        hdBody.position.z = -10;
        hdBody.geometry.rotateZ(Math.PI / 2);
        hd.add(hdBody);
        const hdEnd = cyl(14.5, 34, M.dark); hdEnd.position.z = 80; hd.add(hdEnd);
        const hdFlange = cyl(16, 8, M.metal); hdFlange.position.z = -14; hd.add(hdFlange);
        tagJoint(hdBody, 4);
        add(parts.f4, bar(C.clone().add(V(20, 0, 0)), C.clone().add(V(36, 0, 0)), 20, 20, M.pink, V(0, 0, 1)), 4);
        const q0 = V(R2_R, 0, -R2_IN - 40), q3 = C.clone().add(V(44, 0, 0)).add(d5.clone().multiplyScalar(118));
        add(parts.f4, tube([q0, q0.clone().add(V(30, 10, 10)), q3.clone().add(V(20, 0, -20)), q3], 7, M.greyBraid, 40));
        buildCone();
        rebuildHolo();
        applyShow();
        applyHighlight();
    }

    /* ---------------- cables (rebuilt with the pose) ---------------- */
    const cables = [M.greyBraid, M.whiteWire, M.whiteWire, M.probeCable].map(mat => {
        const m = shadowy(new THREE.Mesh(new THREE.BufferGeometry(), mat));
        m.userData.dynamic = true;
        housing.add(m);
        return m;
    });
    const setTube = (m, pts, r, s) => {
        m.geometry.dispose();
        m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg(s), r, low ? 6 : 10);
        if (m.userData.twin) m.userData.twin.geometry = m.geometry;
    };
    function updateCables(T, q) {
        const p = (Tj, v) => v.clone().applyMatrix4(m4(Tj));
        const r2top = p(T[3], V(0, 0, -R2_OUT + 20));
        const r2side = p(T[3], V(-R2_R, 0, -R2_IN - 60));
        const r1 = V(q[0] + 30, q[1], 236);
        const mid = r2top.clone().lerp(sleeveRoot, 0.5).add(V(0, 0, -30));
        setTube(cables[0], [sleeveRoot, sleeveRoot.clone().add(V(0, -10, -30)), mid, r2top], 9, 40);
        setTube(cables[1], [wireRoot, wireRoot.clone().add(V(10, -20, -25)), r1.clone().add(V(10, 30, 5)), r1], 4, 30);
        setTube(cables[2], [wireRoot.clone().add(V(14, 0, 0)), wireRoot.clone().add(V(30, -40, -40)), r2side.clone().lerp(wireRoot, 0.4), r2side], 4, 40);
        const tail = p(T[5], V(0, 0, -165)), tail2 = p(T[5], V(0, 0, -215));
        const up = tail2.clone().add(V(0, 0, 40)).lerp(probeRoot, 0.35);
        setTube(cables[3], [tail, tail2, up, probeRoot.clone().add(V(0, 0, -40)), probeRoot], 4.5, 48);
    }

    /* ---------------- hologram twin + scan clipping ---------------- */
    const solidPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1e6);   // keeps y > scan
    const holoPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);    // keeps y < scan
    const holoMat = holoMaterial(holoColor, 1);
    holoMat.clippingPlanes = [holoPlane];
    const holoEdgeMat = new THREE.LineBasicMaterial({ color: holoColor, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: [holoPlane], toneMapped: false });
    let twins = [];
    function rebuildHolo() {
        twins.forEach(t => t.parent && t.parent.remove(t));
        twins = [];
        robot.traverse(o => {
            if (!o.isMesh || o.userData.isTwin) return;
            const t = new THREE.Mesh(o.geometry, holoMat);
            t.userData.isTwin = true;
            t.raycast = () => {};
            t.renderOrder = 5;
            o.userData.twin = t;
            o.add(t);
            twins.push(t);
            // crisp edges on the big parts only (cheap)
            if (!low && !o.userData.dynamic && o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere();
            if (!low && !o.userData.dynamic && o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 25 && o !== mainCable) {
                const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 25), holoEdgeMat);
                e.userData.isTwin = true;
                e.raycast = () => {};
                o.add(e);
                twins.push(e);
            }
        });
        applyClipping();
    }
    function applyClipping() {
        robot.traverse(o => {
            if (!o.isMesh || o.userData.isTwin) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(m => { if (m.clippingPlanes !== solidArr) { m.clippingPlanes = solidArr; m.needsUpdate = true; } });
        });
    }
    const solidArr = [solidPlane];
    function setScan(y) {
        state.scan = y;
        solidPlane.constant = -y;
        holoPlane.constant = y;
        const showHolo = y > -50 || state.holo > 0;
        twins.forEach(t => { t.visible = showHolo; });
    }
    function setHolo(v) {           // x-ray mode: 1 = full hologram, solid hidden
        state.holo = v;
        holoMat.uniforms.uOpacity.value = 1;
        if (v >= 0.999) setScan(1e6); else if (v <= 0.001 && state.scan >= 1e5) setScan(-1e6);
        else setScan(state.scan);
    }

    /* ---------------- pose ---------------- */
    const anchors = { P1: V(), P2: V(), R1: V(), R2: V(), R3: V(), P3: V(), RCM: V(), probe: V(), housing: V(0, 0, HOUSE_Z + HOUSE_H + 40) };
    const anchorsLocal = { ...anchors };
    let T = null;
    function pose() {
        const q = state.q, al = state.alpha;
        T = K.frames(q, al);
        parts.p1.position.set(q[0], 0, 0);
        parts.p2.position.set(q[0], q[1], 0);
        parts.f3.matrix.copy(m4(T[2]));
        parts.f4.matrix.copy(m4(T[3]));
        parts.f5.matrix.copy(m4(T[4]));
        parts.f6.matrix.copy(m4(T[5]));
        f6o.matrix.copy(m4(T[5]));
        [parts.f3, parts.f4, parts.f5, parts.f6, f6o].forEach(g => { g.matrixWorldNeedsUpdate = true; });
        const O = V(q[0], q[1], 0);
        const z = j => V(T[j][0][2], T[j][1][2], T[j][2][2]);
        [2, 3, 4].forEach((j, k) => {
            const l = axisLines[k];
            l.geometry.setFromPoints([O.clone().addScaledVector(z(j), -330), O.clone().addScaledVector(z(j), 70)]);
            l.computeLineDistances();
        });
        rcmDot.position.copy(O);
        rcmHalo.position.copy(O).add(V(0, 0, 0.8));
        gel.position.set(q[0], q[1], 0.6);
        if (cone) cone.position.copy(O);
        anchorsLocal.P1 = V(q[0], -95, 282);
        anchorsLocal.P2 = V(q[0] + 40, q[1], 262);
        anchorsLocal.R1 = V(q[0] + 40, q[1], 228);
        anchorsLocal.R2 = O.clone().addScaledVector(z(3), -175);
        anchorsLocal.R3 = O.clone().addScaledVector(z(4), -80);
        anchorsLocal.P3 = O.clone().addScaledVector(z(5), q[5] - 60);
        anchorsLocal.RCM = O.clone();
        anchorsLocal.probe = O.clone().addScaledVector(z(5), -120);
        anchorsLocal.housing = V(0, 0, HOUSE_Z + HOUSE_H + 40);
        updateCables(T, q);
        dhTriads[0].matrix.copy(m4(K.Z0));
        T.forEach((Tj, j) => dhTriads[j + 1].matrix.copy(m4(Tj)));
        dhTriads.forEach(g => { g.matrixWorldNeedsUpdate = true; });
        api.T = T;
    }
    /** anchor positions in the group's space (scene units, y up) */
    function anchor(name, out = new THREE.Vector3()) {
        const p = anchorsLocal[name];
        return out.set(p.x * 0.01, p.z * 0.01, -p.y * 0.01);
    }

    /* ---------------- highlight & visibility ---------------- */
    function applyHighlight() {
        jointMeshes.forEach((list, j) => list.forEach(m => {
            if (!m.material.emissive) return;
            const on = j === state.highlight;
            m.material.emissive.copy(on ? HL : BLACK);
            m.material.emissiveIntensity = on ? 1.6 : 0;
        }));
    }
    function highlight(j) { state.highlight = j; applyHighlight(); }
    function applyShow() {
        const s = state.show;
        axesGroup.visible = s.axes;
        rcmDot.visible = rcmHalo.visible = s.axes || s.rcm;
        worldTriad.visible = false; probeTriad.visible = false; dhFrames.visible = !!s.frames;
        beam.visible = s.beam; rings.visible = !!s.glow; lightCone.visible = !!s.glow;
        if (cone) cone.visible = s.cone;
        clinic.visible = s.patient && state.scene === 'clinic';
        holoPatient.visible = s.patient && state.scene === 'studio';
        bench.visible = state.scene === 'bench';
        housing.visible = s.housing;
    }
    function show(obj) { Object.assign(state.show, obj); applyShow(); }
    function setScene(name) { state.scene = name; applyShow(); }
    function setQ(q) { state.q = q.slice(); pose(); }
    function setAlpha(deg) { state.alpha = deg * D; buildWrist(); pose(); }
    function tick(time) {
        holoMat.uniforms.uTime.value = time;
        holoSkin.uniforms.uTime.value = time;
        rings.children.forEach(r => { const f = (time * 0.45 + r.userData.k / 3) % 1; r.scale.setScalar(18 + 90 * f); r.material.opacity = 0.9 * (1 - f) * Math.min(1, f * 6); });
        wire.material.uniforms.uTime.value = time;
        rcmHalo.scale.setScalar(1 + 0.25 * Math.sin(time * 3));
    }

    /* light / dark: additive glows vanish on a light background, so switch to normal blending and darker ink */
    function setTheme(th) {
        const light = th === 'light';
        const blend = light ? THREE.NormalBlending : THREE.AdditiveBlending;
        holoMat.uniforms.uColor.value.set(light ? '#0e7490' : holoColor);
        holoSkin.uniforms.uColor.value.set(light ? '#0369a1' : '#2fd6ff');
        holoSkin.uniforms.uOpacity.value = light ? 0.06 : 0.05;
        holoEdgeMat.color.set(light ? '#0e7490' : holoColor);
        holoEdgeMat.opacity = light ? 0.55 : 0.35;
        wire.material.uniforms.uColor.value.set(light ? '#0369a1' : '#2fd6ff');
        wire.material.uniforms.uOpacity.value = light ? 0.35 : 0.42;
        beam.material.color.set(light ? '#0284c7' : '#38bdf8');
        beam.material.opacity = light ? 0.22 : 0.32;
        beam.children[0].material.color.set(light ? '#0369a1' : '#7dd3fc');
        [holoMat, holoSkin, holoEdgeMat, wire.material, beam.material].forEach(m => { m.blending = blend; m.needsUpdate = true; });
        if (cone) { cone.material.blending = blend; cone.material.color.set(light ? '#059669' : '#2ee6a6'); cone.material.needsUpdate = true; }
        state.theme = th;
    }

    const api = {
        group, root, robot, parts, housing, shell, state, T: null, FLOOR, M,
        setQ, setAlpha, highlight, show, setScene, setScan, setHolo, anchor, tick, setTheme,
        get jointMeshes() { return jointMeshes; }
    };
    buildWrist();
    setScene('clinic');
    setScan(-1e6);
    pose();
    return api;
}

/* ---------------------------------------------------------
   Animations as pure functions: q(t) for a time t in seconds.
   --------------------------------------------------------- */
export function animStep(type, t, prev, alpha = K.ALPHA, extra = {}) {
    if (type === 'exam') return examPose(t, prev, alpha);
    if (type === 'slides') {
        const q = (extra.from || prev).slice();
        q[0] = 18 * Math.sin(t * 1.2); q[1] = 18 * Math.sin(t * 1.2 + Math.PI / 2);
        return q;
    }
    if (type === 'pivot') return K.solveDirection(30 * D, t * 0.9, 0, 0, 0, 0, prev, alpha);
    if (type === 'cross') {
        const dur = extra.dur || 7, s = Math.min(1, t / dur);
        const x = (-30 + 60 * s) * D, y = 1.5 * D;
        return K.solveDirection(Math.hypot(x, y), Math.atan2(y, x), 0, 0, 0, 5, prev, alpha);
    }
    if (type === 'wiggle') {
        const j = extra.joint, from = extra.from, base = from[j];
        const amp = K.SIGMA[j] ? (j === 5 ? 12 : 18) : (j === 3 ? 30 * D : 50 * D);
        const s = Math.sin(t * 2.6) * amp * Math.min(1, t * 2);
        const q = from.slice();
        q[j] = K.SIGMA[j] ? Math.max(LIMITS[j][0], Math.min(LIMITS[j][1], base + s)) : base + s;
        return q;
    }
    return prev;
}

/** move each joint a fraction k of the way to target (angles wrapped) */
export function approach(q, target, k) {
    return q.map((v, j) => v + (K.SIGMA[j] ? target[j] - v : K.wrap(target[j] - v)) * k);
}

export function statusFor(q, alpha, anim, wristSpeed) {
    const tilt = K.tiltDeg(q[3], alpha);
    if (anim === 'cross' && wristSpeed > 3) return { key: 'overSpeed', level: 'danger' };
    if (tilt < 1.5) return { key: 'central', level: 'danger' };
    if (tilt < 10) return { key: 'nearCentral', level: 'warn' };
    if (tilt > 2 * alpha / D - 2) return { key: 'peripheral', level: 'warn' };
    if (anim === 'cross') return { key: 'crossing', level: 'info' };
    if (anim === 'exam') return { key: 'exam', level: 'ok' };
    if (anim === 'pivot') return { key: 'pivot', level: 'ok' };
    if (q[5] < 0) return { key: 'lifted', level: 'info' };
    return { key: 'nominal', level: 'ok' };
}
