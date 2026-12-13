/* =========================================================
   OTELO 1 – reusable 3D robot (Three.js)
   ---------------------------------------------------------
   createRobot(host, options) builds the scene in `host` and returns
   a small API used by the lab, the guided tour, the home page and
   the learn page.

   Every moving body of the robot is placed with the matrix wT_j of the
   modified DH model (kin.js), so what you see is the real kinematics.
   The robot is modelled in mm (z up, skin = plane z = 0); the scene
   unit is 100 mm.

   Performance: the scene is only rendered when something changed
   (pose, camera, animation), it pauses off-screen and in hidden tabs,
   and phones get a lighter quality tier.
   ========================================================= */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import * as K from './kin.js';

const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const m4 = T => new THREE.Matrix4().set(...T[0], ...T[1], ...T[2], ...T[3]);
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const LIMITS = [[-25, 25, 0.5], [-25, 25, 0.5], [-180, 180, 1], [-180, 180, 1], [-180, 180, 1], [-10, 20, 0.5]];
export const PRESETS = {
    rest: [0, 0, 35 * D, 140 * D, 0, 5],
    perp: [0, 0, 0, 180 * D, 0, 5],
    report: [10, -15, 30 * D, 120 * D, -40 * D, 5],
    max: [0, 0, 30 * D, 0, 0, 5]
};
export const VIEWS = {
    home:    { pos: [9.4, 5.0, 10.2], target: [0, 2.3, 0] },
    wide:    { pos: [10.5, 6.2, 11.5], target: [0, 1.6, 0] },
    housing: { pos: [6.0, 6.4, 7.4], target: [0, 3.0, 0] },
    slides:  { pos: [4.4, 6.0, 6.0], target: [0, 2.8, 0] },
    wrist:   { pos: [6.0, 3.3, 7.0], target: [0, 1.5, 0] },
    probe:   { pos: [3.7, 1.5, 4.3], target: [0, 0.65, 0] },
    rcm:     { pos: [2.6, 1.1, 3.1], target: [0, 0.3, 0] },
    top:     { pos: [0.01, 11, 0.6], target: [0, 1.5, 0] },
    side:    { pos: [11, 2.6, 0.01], target: [0, 1.8, 0] }
};

export function detectQuality() {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const cores = navigator.hardwareConcurrency || 4;
    return (coarse || small || cores <= 4) ? 'low' : 'high';
}

export function createRobot(host, options = {}) {
    const opt = Object.assign({
        labels: true,
        quality: 'auto',
        scene: 'clinic',
        view: 'home',
        tooltip: null,           // element for hover/tap tooltips
        texts: null,             // { tips[6], housing, rcm } as functions returning strings
        touchGate: false,        // embedded viewers: on touch screens, controls start disabled
        autoRotate: false,
        onUpdate: null,          // called once per frame after the pose changed
        onAnim: null,            // called with the animation type (or null) when it changes
        onPick: null             // called with the joint index on click/tap
    }, options);
    const quality = opt.quality === 'auto' ? detectQuality() : opt.quality;
    const low = quality === 'low';

    const state = {
        q: PRESETS.rest.slice(),
        alpha: K.ALPHA,
        highlight: -1,
        anim: null,
        wristSpeed: 0,
        lastQ: null,
        lastT: performance.now(),
        show: { axes: true, frames: false, beam: true, cone: false, labels: opt.labels, patient: true, housing: true }
    };

    /* ---------------- renderer, camera, controls ---------------- */
    const stage = host.parentElement;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 120);
    const view0 = VIEWS[opt.view] || VIEWS.home;
    camera.position.fromArray(view0.pos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.fromArray(view0.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.minDistance = 1.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.rotateSpeed = low ? 0.8 : 0.9;
    controls.autoRotate = opt.autoRotate && !reduceMotion();
    controls.autoRotateSpeed = 0.6;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
    scene.environmentIntensity = 0.75;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 0.45));
    const sun = new THREE.DirectionalLight(0xfff6ea, 1.9);
    sun.position.set(3, 8, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xc8dcff, 0.45);
    fill.position.set(-5, 3, -3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.35);
    rim.position.set(-2, 4, 7);
    scene.add(rim);

    /* ---------------- materials ---------------- */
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
    // slightly uneven paint for the wooden housing
    const paintRough = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) {
            const v = 110 + Math.random() * 60 | 0;
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2);
        }
    }, [2, 2]);
    paintRough.colorSpace = THREE.NoColorSpace;
    // brushed metal streaks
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
        green: new THREE.MeshPhysicalMaterial({ color: 0xa8d9a0, roughness: 0.7, roughnessMap: paintRough, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.6 }),
        pink: new THREE.MeshStandardMaterial({ color: 0xbc9a9c, roughness: 0.36, roughnessMap: brushed, metalness: 0.75 }),
        alu: new THREE.MeshStandardMaterial({ color: 0xcdcacc, roughness: 0.3, roughnessMap: brushed, metalness: 0.9 }),
        metal: new THREE.MeshStandardMaterial({ color: 0xd4d7dc, roughness: 0.22, metalness: 0.95 }),
        dark: new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.45, metalness: 0.3 }),
        screw: new THREE.MeshStandardMaterial({ color: 0x9da3aa, roughness: 0.3, metalness: 0.9 }),
        probe: new THREE.MeshStandardMaterial({ color: 0x5b6068, roughness: 0.45, metalness: 0.15 }),
        brass: new THREE.MeshStandardMaterial({ color: 0xb8904f, roughness: 0.3, metalness: 0.95 }),
        whitePlastic: new THREE.MeshPhysicalMaterial({ color: 0xf3f2ee, roughness: 0.4, metalness: 0, transmission: 0.06, thickness: 4 }),
        skin: new THREE.MeshPhysicalMaterial({ color: 0xc98a68, roughness: 0.6, sheen: 0.35, sheenColor: new THREE.Color(0xffd2bd), sheenRoughness: 0.7 }),
        towel: new THREE.MeshStandardMaterial({ color: 0x8fb8cf, roughness: 0.95 }),
        paper: new THREE.MeshStandardMaterial({ color: 0xf6f6f1, roughness: 0.9 }),
        vinyl: new THREE.MeshPhysicalMaterial({ color: 0x2f6f73, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
        steel: new THREE.MeshStandardMaterial({ color: 0xc4c8ce, roughness: 0.28, metalness: 0.9 }),
        gel: new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.6, thickness: 1 }),
        rcm: new THREE.MeshBasicMaterial({ color: 0xe5484d, depthTest: false })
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
        return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: 0.85, metalness: 0 });
    };
    M.blackBraid = braid('#1c1d20', '#3a3c42', 70);
    M.greyBraid = braid('#9aa3ab', '#c6cdd3', 30);
    M.whiteWire = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5 });
    M.probeCable = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.55 });
    const wood = canvasTex(1024, 256, (g, w, h) => {
        g.fillStyle = '#dcc39a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 160; i++) {
            const y = Math.random() * h, a = 0.05 + Math.random() * 0.12;
            g.strokeStyle = `rgba(140,100,55,${a})`; g.lineWidth = 0.6 + Math.random() * 2;
            g.beginPath(); g.moveTo(0, y);
            for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 90 + i) * 3 + Math.random() * 1.5);
            g.stroke();
        }
    }, [1.5, 1.5]);
    M.wood = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55, metalness: 0 });
    M.floor = new THREE.MeshStandardMaterial({
        color: 0xc3c8cf, roughness: 0.9,
        map: canvasTex(512, 512, (g, w, h) => {
            g.fillStyle = '#d9dde2'; g.fillRect(0, 0, w, h);
            for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(120,128,138,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
            g.strokeStyle = 'rgba(110,118,128,0.35)'; g.lineWidth = 2;
            g.strokeRect(0, 0, w, h);
        }, [6, 6])
    });

    const HL = new THREE.Color(0x2f80ff), BLACK = new THREE.Color(0);
    const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };
    const seg = n => Math.max(12, Math.round(n * (low ? 0.6 : 1)));
    function cyl(r, len, mat, s = 32) {          // along local z, from z = 0 to z = len
        const g = new THREE.CylinderGeometry(r, r, Math.abs(len), seg(s));
        g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2);
        return shadowy(new THREE.Mesh(g, mat));
    }
    const box = (x, y, z, mat) => shadowy(new THREE.Mesh(new THREE.BoxGeometry(x, y, z), mat));
    // rounded box (rounded in x/y, bevelled in z), centred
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
    // screw head lying on a face with normal n
    function screw(p, n, r = 4) {
        const g = new THREE.CylinderGeometry(r, r, 2.2, 14);
        const m = new THREE.Mesh(g, M.screw);
        m.position.copy(p);
        m.quaternion.setFromUnitVectors(V(0, 1, 0), n);
        const slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.7, 0.8, 0.9), M.dark);
        slot.position.y = 1.2; m.add(slot);
        return m;
    }

    /* ---------------- room & scenes ---------------- */
    const root = new THREE.Group();           // robot local frame = world frame of the report (mm, z up)
    root.rotation.x = -Math.PI / 2;
    root.scale.setScalar(0.01);
    scene.add(root);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, seg(64)), M.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // clinic: patient lying on an examination table, abdomen under the robot
    const clinic = new THREE.Group();
    root.add(clinic);
    // lofted torso: rounded-rectangle sections (superellipse) along x, flat on the table
    const BOTTOM = -232;
    const PROFILE = [            // x (mm), half-width, top height (skin at the contact point = 0)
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
    const torso = shadowy(new THREE.Mesh(bodyGeo(PROFILE[0][0], PROFILE[PROFILE.length - 1][0], 0, seg(70), seg(64)), M.skin));
    clinic.add(torso);
    // sheet over the hips and legs, towel over the chest: the abdomen stays bare for the exam
    const drapeMat = M.towel.clone(); drapeMat.side = THREE.DoubleSide;
    clinic.add(shadowy(new THREE.Mesh(bodyGeo(-760, -250, 9, seg(30), seg(56)), drapeMat)));
    const towelMat = new THREE.MeshStandardMaterial({ color: 0xb9d3dc, roughness: 0.95, side: THREE.DoubleSide });
    clinic.add(shadowy(new THREE.Mesh(bodyGeo(215, 520, 8, seg(20), seg(56)), towelMat)));
    const mattressY = 640;
    const mattress = rbox(2000, mattressY, 90, 60, M.vinyl, 14);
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
        const wheel = cyl(30, 26, M.dark, 20); wheel.rotation.x = Math.PI / 2; wheel.position.set(x, y + 13, -1060 + 30); clinic.add(wheel);
    }));
    const gel = new THREE.Mesh(new THREE.CircleGeometry(40, 40), M.gel);
    gel.position.z = 0.6;
    clinic.add(gel);

    // bench: the robot standing on a wooden lab desk, as in the photos
    const bench = new THREE.Group();
    root.add(bench);
    const desk = rbox(1700, 900, 30, 20, M.wood, 4);
    desk.position.set(-150, 80, -16);
    bench.add(desk);
    [[-950, -320], [-950, 480], [650, -320], [650, 480]].forEach(([x, y]) => {
        const leg = rbox(50, 50, 740, 6, M.steel, 3); leg.position.set(x, y, -16 - 15 - 370); bench.add(leg);
    });
    const deskFloor = -16 - 15 - 740;
    const clinicFloor = -1060;

    function setScene(name) {
        opt.scene = name;
        const isBench = name === 'bench';
        bench.visible = isBench;
        clinic.visible = !isBench && state.show.patient;
        floor.position.y = (isBench ? deskFloor : clinicFloor) * 0.01 - 0.002;
        invalidate();
    }

    /* ---------------- static structure (from the photos) ---------------- */
    const housing = new THREE.Group();
    root.add(housing);
    const HOUSE_Z = 300, HOUSE_H = 92;
    // white plastic ring placed on the patient around the contact point
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, 104, 0, Math.PI * 2, false);
    const ringHole = new THREE.Path();
    ringHole.absarc(0, 0, 72, 0, Math.PI * 2, true);
    ringShape.holes.push(ringHole);
    const ring = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape, { depth: 11, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 2, curveSegments: seg(72) }), M.whitePlastic));
    ring.position.z = 1;
    housing.add(ring);
    // chamfered painted housing with a pink anodised base plate
    const hPts = [V(-95, -125), V(132, -125), V(155, -102), V(155, 102), V(132, 125), V(-95, 125), V(-155, 65), V(-155, -65)];
    const hShape = new THREE.Shape(hPts.map(v => new THREE.Vector2(v.x, v.y)));
    const shell = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(hShape, { depth: HOUSE_H - 8, bevelEnabled: true, bevelThickness: 4, bevelSize: 3, bevelSegments: 3 }), M.green));
    shell.position.z = HOUSE_Z + 4;
    housing.add(shell);
    const basePlate = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(hShape, { depth: 6, bevelEnabled: false }), M.pink));
    basePlate.scale.set(0.97, 0.97, 1);
    basePlate.position.z = HOUSE_Z - 4;
    housing.add(basePlate);
    const topBox = rbox(118, 96, 30, 6, M.green, 2);
    topBox.position.set(-72, 34, HOUSE_Z + HOUSE_H + 15);
    housing.add(topBox);
    // screws on the front face and on the top box
    [-110, 25, 140].forEach(x => housing.add(screw(V(x, -128.2, HOUSE_Z + 22), V(0, -1, 0), 3.6)));
    [-110, 140].forEach(x => housing.add(screw(V(x, -128.2, HOUSE_Z + HOUSE_H - 18), V(0, -1, 0), 3.6)));
    housing.add(screw(V(-158.5, 0, HOUSE_Z + 30), V(-1, 0, 0), 3.6));
    // the paper label of the real robot
    (() => {
        const tex = canvasTex(640, 170, (g) => {
            g.fillStyle = '#f3efe2'; g.fillRect(0, 0, 640, 170);
            g.fillStyle = '#1b1b1b';
            g.font = 'bold 50px "Times New Roman", serif'; g.fillText('ROBOT', 30, 64);
            g.font = '42px "Times New Roman", serif'; g.fillText('•  OTELO Robot with its cable', 60, 132);
        });
        const lab = new THREE.Mesh(new THREE.PlaneGeometry(165, 44), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
        lab.position.set(60, -128.6, HOUSE_Z + HOUSE_H * 0.58);
        lab.rotation.x = Math.PI / 2;
        housing.add(lab);
    })();
    // cable gland and the thick braided cable
    const gland = new THREE.Group();
    gland.position.set(105, -50, HOUSE_Z + HOUSE_H);
    housing.add(gland);
    gland.add(shadowy(new THREE.Mesh(new THREE.CylinderGeometry(38, 38, 16, 6).rotateX(Math.PI / 2).translate(0, 0, 8), M.metal)));
    const glandBody = cyl(32, 48, M.metal); glandBody.position.z = 16; gland.add(glandBody);
    [22, 30, 38, 46, 54].forEach(z => { const r = shadowy(new THREE.Mesh(new THREE.TorusGeometry(32.5, 1.6, 6, seg(40)), M.metal)); r.position.z = z; gland.add(r); });
    const glandCap = cyl(28, 20, M.metal); glandCap.position.z = 64; gland.add(glandCap);
    const HZ = HOUSE_Z + HOUSE_H;
    housing.add(tube([V(105, -50, HZ + 80), V(105, -45, HZ + 120), V(50, 5, HZ + 160), V(-110, 70, HZ + 150),
        V(-235, 110, HZ + 40), V(-285, 150, HZ - 170), V(-250, 230, -60), V(-120, 330, -110), V(80, 360, -140)], 22, M.blackBraid, 180));
    // side bar with its knob, three handle rods, angled struts down to the ring
    housing.add(bar(V(-150, -112, HOUSE_Z + 16), V(-262, -112, HOUSE_Z + 16), 16, 10, M.green, V(0, 0, 1)));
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
    // P1 guide rods under the housing
    [-60, 60].forEach(y => {
        const rail = cyl(5, 230, M.metal, 16);
        rail.rotation.y = Math.PI / 2;
        rail.position.set(-115, y, 290);
        housing.add(rail);
    });
    const wireRoot = V(-30, 70, HOUSE_Z - 6), sleeveRoot = V(70, 95, HOUSE_Z - 6), probeRoot = V(-80, -60, HOUSE_Z - 6);

    /* ---------------- moving parts ---------------- */
    const parts = { p1: new THREE.Group(), p2: new THREE.Group(), f3: new THREE.Group(), f4: new THREE.Group(), f5: new THREE.Group(), f6: new THREE.Group() };
    root.add(parts.p1, parts.p2);
    [parts.f3, parts.f4, parts.f5, parts.f6].forEach(g => { g.matrixAutoUpdate = false; root.add(g); });
    const pickable = [];
    const jointMeshes = [[], [], [], [], [], []];
    function tagJoint(mesh, j) {
        mesh.userData.joint = j;
        pickable.push(mesh);
        jointMeshes[j].push(mesh);
        mesh.material = mesh.material.clone();
        return mesh;
    }
    function untag(mesh) {
        jointMeshes.forEach((l, j) => { jointMeshes[j] = l.filter(m => m !== mesh); });
        const i = pickable.indexOf(mesh); if (i >= 0) pickable.splice(i, 1);
    }

    // P1 slide (moves along x) carrying the P2 guide rods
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
    // P2 slide (moves along y) holding the R1 motor
    const car2 = tagJoint(rbox(66, 58, 14, 4, M.pink, 1.5), 1);
    car2.position.z = 262;
    parts.p2.add(car2);
    const r1stator = tagJoint(cyl(30, 30, M.pink), 2);
    r1stator.position.z = 226;
    parts.p2.add(r1stator);
    const r1band = cyl(31, 5, M.dark); r1band.position.z = 238; parts.p2.add(r1band);
    [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2 + Math.PI / 4; parts.p2.add(screw(V(23 * Math.cos(a), 23 * Math.sin(a), 255.5 + 0.6), V(0, 0, 1), 2.6)); });

    // wrist dimensions (mm, estimated from the photos)
    const R2_IN = 118, R2_OUT = 236, R2_R = 28;
    const R3_C = 78;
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
    // R3: brass probe holder (frame 5)
    const cup = new THREE.Group();
    parts.f5.add(cup);
    const cupOuter = tagJoint(shadowy(new THREE.Mesh(new THREE.CylinderGeometry(25, 25, 62, seg(40), 1, true).rotateX(Math.PI / 2).translate(0, 0, -R3_C + 6), M.brass)), 4);
    cupOuter.material.side = THREE.DoubleSide;
    cup.add(cupOuter);
    const cupLip = tagJoint(shadowy(new THREE.Mesh(new THREE.TorusGeometry(25, 2.6, 8, seg(40)), M.brass)), 4);
    cupLip.position.z = -R3_C - 25;
    cup.add(cupLip);
    const cupSlot = box(6, 3, 30, M.dark); cupSlot.position.set(0, 25.5, -R3_C + 4); cup.add(cupSlot);
    // force sensor ring (the probe pushes through it)
    const sensor = cyl(27, 8, M.metal); sensor.position.z = -R3_C + 38; cup.add(sensor);
    // ultrasound probe (frame 6: origin = tip, body along −z, image plane = x6 z6)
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
    // ultrasound beam (fan in the x6 z6 plane, into the patient)
    const beam = (() => {
        const shape = new THREE.Shape();
        const n = 24, depth = 115, half = 32 * D;
        shape.moveTo(-14, 0);
        for (let k = 0; k <= n; k++) { const a = -half + 2 * half * k / n; shape.lineTo(depth * Math.sin(a), depth * Math.cos(a)); }
        shape.lineTo(14, 0);
        const g = new THREE.ShapeGeometry(shape);
        g.rotateX(Math.PI / 2);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthTest: false, depthWrite: false }));
        m.renderOrder = 10;
        const pts = [];
        for (let k = 0; k <= 8; k++) { const a = -half + 2 * half * k / 8; pts.push(V(0, 0, 0), V(depth * Math.sin(a), 0, depth * Math.cos(a))); }
        const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.5, depthTest: false }));
        lines.renderOrder = 11;
        m.add(lines);
        return m;
    })();
    parts.f6.add(beam);

    // joint axes through the RCM, RCM marker, frames, reachable cone
    const axesGroup = new THREE.Group();
    root.add(axesGroup);
    const axisLine = color => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 1)]),
            new THREE.LineDashedMaterial({ color, dashSize: 8, gapSize: 5, depthTest: false, transparent: true }));
        l.renderOrder = 12;
        axesGroup.add(l);
        return l;
    };
    const axisLines = [axisLine(0x3b82f6), axisLine(0x8b5cf6), axisLine(0xf97316)];
    const rcmDot = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), M.rcm);
    rcmDot.renderOrder = 13;
    rcmDot.userData.rcm = true;
    pickable.push(rcmDot);
    root.add(rcmDot);
    const triad = len => {
        const g = new THREE.Group();
        [[1, 0, 0, 0xe5484d], [0, 1, 0, 0x22a559], [0, 0, 1, 0x3b82f6]].forEach(([x, y, z, c]) => {
            const a = new THREE.ArrowHelper(V(x, y, z), V(0, 0, 0), len, c, len * 0.18, len * 0.09);
            a.line.material.depthTest = false; a.cone.material.depthTest = false;
            a.renderOrder = 14;
            g.add(a);
        });
        return g;
    };
    const worldTriad = triad(70); root.add(worldTriad);
    const probeTriad = triad(55); parts.f6.add(probeTriad);

    let cone = null;
    function buildCone() {
        if (cone) { root.remove(cone); cone.traverse(o => o.geometry && o.geometry.dispose()); }
        const tilt = Math.min(2 * state.alpha, 89.5 * D);
        const Ls = 230, h = Ls * Math.cos(tilt), r = Ls * Math.sin(tilt);
        const g = new THREE.ConeGeometry(r, h, 64, 1, true);
        g.rotateX(-Math.PI / 2); g.translate(0, 0, h / 2); g.rotateX(Math.PI);
        cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
        const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
            Array.from({ length: 64 }, (_, k) => V(r * Math.cos(k / 64 * 2 * Math.PI), r * Math.sin(k / 64 * 2 * Math.PI), h))),
            new THREE.LineBasicMaterial({ color: 0x16a34a, transparent: true, opacity: 0.8 }));
        cone.add(rim);
        root.add(cone);
    }

    // α-dependent parts: L-bracket (frame 3), lower link, R3 ring, Harmonic Drive motor (frame 4)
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
        applyShow();
        applyHighlight();
    }

    // cables from the housing to the moving wrist, rebuilt when the robot moves
    const cables = [M.greyBraid, M.whiteWire, M.whiteWire, M.probeCable].map(mat => {
        const m = shadowy(new THREE.Mesh(new THREE.BufferGeometry(), mat));
        housing.add(m);
        return m;
    });
    const setTube = (m, pts, r, s) => {
        m.geometry.dispose();
        m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg(s), r, low ? 6 : 10);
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
        // probe cable: from the tail of the probe, over the wrist, up to the housing
        const tail = p(T[5], V(0, 0, -165)), tail2 = p(T[5], V(0, 0, -215));
        const up = tail2.clone().add(V(0, 0, 40)).lerp(probeRoot, 0.35);
        setTube(cables[3], [tail, tail2, up, probeRoot.clone().add(V(0, 0, -40)), probeRoot], 4.5, 48);
    }

    /* ---------------- HTML labels ---------------- */
    const labelLayer = document.createElement('div');
    labelLayer.className = 'r3-labels';
    stage.appendChild(labelLayer);
    const labels = ['P1', 'P2', 'R1', 'R2', 'R3', 'P3', 'RCM'].map((t, i) => {
        const el = document.createElement('div');
        el.className = 'r3-label' + (t === 'RCM' ? ' rcm' : '');
        el.textContent = t;
        if (i < 6) el.dataset.joint = i;
        labelLayer.appendChild(el);
        return { el, pos: new THREE.Vector3() };
    });

    /* ---------------- pose ---------------- */
    let poseDirty = true;
    function pose() {
        const q = state.q, al = state.alpha;
        const T = K.frames(q, al);
        parts.p1.position.set(q[0], 0, 0);
        parts.p2.position.set(q[0], q[1], 0);
        parts.f3.matrix.copy(m4(T[2]));
        parts.f4.matrix.copy(m4(T[3]));
        parts.f5.matrix.copy(m4(T[4]));
        parts.f6.matrix.copy(m4(T[5]));
        [parts.f3, parts.f4, parts.f5, parts.f6].forEach(g => { g.matrixWorldNeedsUpdate = true; });
        const O = V(q[0], q[1], 0);
        const z = j => V(T[j][0][2], T[j][1][2], T[j][2][2]);
        [2, 3, 4].forEach((j, k) => {
            const l = axisLines[k];
            l.geometry.setFromPoints([O.clone().addScaledVector(z(j), -320), O.clone().addScaledVector(z(j), 60)]);
            l.computeLineDistances();
        });
        rcmDot.position.copy(O);
        gel.position.set(q[0], q[1], 0.6);
        if (cone) cone.position.copy(O);
        labels[0].pos.set(q[0], -95, 282);
        labels[1].pos.set(q[0] + 40, q[1], 262);
        labels[2].pos.set(q[0] + 40, q[1], 230);
        labels[3].pos.copy(O).addScaledVector(z(3), -175);
        labels[4].pos.copy(O).addScaledVector(z(4), -80);
        labels[5].pos.copy(O).addScaledVector(z(5), q[5] - 60);
        labels[6].pos.copy(O).add(V(0, 0, -22));
        updateCables(T, q);
        poseDirty = false;
        api.T = T;
    }

    /* ---------------- highlight & visibility ---------------- */
    function applyHighlight() {
        jointMeshes.forEach((list, j) => list.forEach(m => {
            if (!m.material.emissive) return;
            const on = j === state.highlight;
            m.material.emissive.copy(on ? HL : BLACK);
            m.material.emissiveIntensity = on ? 0.6 : 0;
        }));
        labels.forEach((l, i) => l.el.classList.toggle('hl', i === state.highlight));
        invalidate();
    }
    let hlTimer = null;
    function highlight(j, autoClearMs = 0) {
        state.highlight = j;
        applyHighlight();
        clearTimeout(hlTimer);
        if (autoClearMs) hlTimer = setTimeout(() => { state.highlight = -1; applyHighlight(); emit(); }, autoClearMs);
        emit();
    }
    function applyShow() {
        const s = state.show;
        axesGroup.visible = s.axes;
        worldTriad.visible = s.frames; probeTriad.visible = s.frames;
        beam.visible = s.beam;
        if (cone) cone.visible = s.cone;
        labelLayer.classList.toggle('off', !s.labels);
        clinic.visible = s.patient && opt.scene !== 'bench';
        housing.visible = s.housing;
        invalidate();
    }
    function show(name, on) {
        if (typeof name === 'object') Object.assign(state.show, name);
        else state.show[name] = on;
        applyShow();
    }

    /* ---------------- animations ---------------- */
    let tweenData = null;
    function setQ(q) { tweenData = null; state.q = q.slice(); changed(); }
    function tweenTo(target, ms = 900) {
        const from = state.q.slice();
        const to = target.map((v, j) => K.SIGMA[j] ? v : from[j] + K.wrap(v - from[j]));
        tweenData = { from, to, t0: performance.now(), dur: reduceMotion() ? 1 : ms, exact: target.slice() };
        wake();
    }
    function stepTween(now) {
        if (!tweenData) return;
        const s = Math.min(1, (now - tweenData.t0) / tweenData.dur);
        const e = s < 0.5 ? 2 * s * s : 1 - (-2 * s + 2) ** 2 / 2;
        state.q = tweenData.from.map((v, j) => v + (tweenData.to[j] - v) * e);
        if (s >= 1) { state.q = tweenData.exact.slice(); tweenData = null; }
        changed();
    }
    function play(type, extra = {}) {
        tweenData = null;
        state.anim = Object.assign({ type, t0: performance.now(), from: state.q.slice() }, extra);
        if (opt.onAnim) opt.onAnim(type);
        wake();
    }
    function stop() {
        if (!state.anim) return;
        const wasWiggle = state.anim.type === 'wiggle';
        if (wasWiggle) state.q = state.anim.from.slice();
        state.anim = null;
        if (opt.onAnim) opt.onAnim(null);
        changed();
    }
    function toggle(type) { if (state.anim && state.anim.type === type) stop(); else play(type); }
    function wiggle(j, delay = 300) { if (state.anim) stop(); play('wiggle', { joint: j, t0: performance.now() + delay, from: state.q.slice() }); }

    function stepAnim(now) {
        const a = state.anim;
        if (!a) return;
        const t = Math.max(0, (now - a.t0) / 1000);
        if (a.type === 'exam') {
            const blend = Math.min(1, t / 1.5);
            const theta = (24 + 14 * Math.sin(t * 0.7)) * D;
            const phi = t * 0.45, psi = 0.5 * Math.sin(t * 0.33);
            const q1 = 12 * Math.sin(t * 0.25), q2 = 9 * Math.sin(t * 0.31 + 1), q6 = 6 + 3 * Math.sin(t * 1.1);
            const target = K.solveDirection(theta, phi, psi, q1, q2, q6, state.q, state.alpha);
            const e = blend * blend * (3 - 2 * blend);
            state.q = state.q.map((v, j) => {
                if (blend >= 1) return target[j];
                const d = K.SIGMA[j] ? target[j] - v : K.wrap(target[j] - v);
                return v + d * Math.min(1, e + 0.06);
            });
        } else if (a.type === 'pivot') {
            // wrist only: the probe circles around the contact point, which never moves
            const blend = Math.min(1, t / 1.2);
            const theta = 30 * D, phi = t * 0.9;
            const target = K.solveDirection(theta, phi, 0, 0, 0, 0, state.q, state.alpha);
            state.q = state.q.map((v, j) => {
                if (blend >= 1) return target[j];
                const d = K.SIGMA[j] ? target[j] - v : K.wrap(target[j] - v);
                return v + d * Math.min(1, blend * 0.3 + 0.05);
            });
        } else if (a.type === 'cross') {
            const T = 7, s = Math.min(1, t / T);
            const x = (-30 + 60 * s) * D, y = 1.5 * D;
            state.q = K.solveDirection(Math.hypot(x, y), Math.atan2(y, x), 0, 0, 0, 5, state.q, state.alpha);
            if (t > T + 1.2) { state.anim = null; if (opt.onAnim) opt.onAnim(null); }
        } else if (a.type === 'wiggle') {
            const j = a.joint, base = a.from[j];
            const amp = K.SIGMA[j] ? (j === 5 ? 12 : 18) : (j === 3 ? 30 * D : 50 * D);
            const s = Math.sin(t * 2.6) * amp * Math.min(1, t * 2) * Math.max(0, 1 - (t - 3) / 0.6);
            state.q = a.from.slice();
            state.q[j] = K.SIGMA[j] ? Math.max(LIMITS[j][0], Math.min(LIMITS[j][1], base + s)) : base + s;
            if (t > 3.6) { state.q = a.from.slice(); state.anim = null; if (opt.onAnim) opt.onAnim(null); }
        }
        changed();
    }

    /* ---------------- camera moves ---------------- */
    let fly = null;
    function flyTo(v, ms = 1200) {
        const view = typeof v === 'string' ? VIEWS[v] : v;
        if (!view) return;
        fly = { p0: camera.position.clone(), t0v: controls.target.clone(), p1: V(...view.pos), t1: V(...view.target), start: performance.now(), dur: reduceMotion() ? 1 : ms };
        wake();
    }
    function stepFly(now) {
        if (!fly) return;
        const s = Math.min(1, (now - fly.start) / fly.dur);
        const e = s < 0.5 ? 4 * s * s * s : 1 - (-2 * s + 2) ** 3 / 2;
        camera.position.lerpVectors(fly.p0, fly.p1, e);
        controls.target.lerpVectors(fly.t0v, fly.t1, e);
        if (s >= 1) fly = null;
        invalidate();
    }

    /* ---------------- alpha ---------------- */
    function setAlpha(deg) {
        state.alpha = deg * D;
        buildWrist();
        changed();
    }

    /* ---------------- picking & tooltip ---------------- */
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const tooltip = opt.tooltip;
    let downAt = null;
    function pick(ev) {
        const r = renderer.domElement.getBoundingClientRect();
        mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(mouse, camera);
        const list = pickable.filter(m => m.visible && (m.userData.rcm || m.userData.joint !== undefined));
        if (housing.visible) list.push(shell);
        const hits = ray.intersectObjects(list, false);
        return hits.length ? hits[0].object : null;
    }
    function tipText(o) {
        if (!opt.texts) return '';
        if (o.userData.rcm) return opt.texts.rcm();
        if (o === shell) return opt.texts.housing();
        return opt.texts.tips(o.userData.joint);
    }
    function showTip(o, ev) {
        if (!tooltip) return;
        if (!o) { tooltip.hidden = true; return; }
        const r = stage.getBoundingClientRect();
        tooltip.textContent = tipText(o);
        tooltip.style.left = Math.max(8, Math.min(ev.clientX - r.left + 14, r.width - 260)) + 'px';
        tooltip.style.top = Math.min(ev.clientY - r.top + 14, r.height - 80) + 'px';
        tooltip.hidden = !tooltip.textContent;
    }
    const cvs = renderer.domElement;
    cvs.addEventListener('pointermove', ev => {
        if (ev.pointerType !== 'mouse') return;
        if (ev.buttons) { if (tooltip) tooltip.hidden = true; return; }
        const o = pick(ev);
        showTip(o, ev);
        cvs.style.cursor = o && o.userData.joint !== undefined ? 'pointer' : '';
    });
    cvs.addEventListener('pointerleave', () => { if (tooltip) tooltip.hidden = true; });
    cvs.addEventListener('pointerdown', ev => { downAt = [ev.clientX, ev.clientY]; if (fly) fly = null; });
    cvs.addEventListener('pointerup', ev => {
        if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 6) return;
        const o = pick(ev);
        if (ev.pointerType !== 'mouse') showTip(o, ev);
        if (o && o.userData.joint !== undefined) {
            highlight(o.userData.joint, 4000);
            if (opt.onPick) opt.onPick(o.userData.joint);
        }
    });

    // embedded viewers on touch screens: one finger scrolls the page until the user unlocks the 3D
    let gate = null;
    if (opt.touchGate && window.matchMedia('(pointer: coarse)').matches) {
        controls.enabled = false;
        cvs.style.touchAction = 'pan-y';
        gate = document.createElement('button');
        gate.type = 'button';
        gate.className = 'r3-gate';
        stage.appendChild(gate);
        const setGate = on => {
            controls.enabled = on;
            cvs.style.touchAction = on ? 'none' : 'pan-y';
            gate.classList.toggle('on', on);
            gate.innerHTML = on ? '<span class="en">Done</span><span class="fr">Terminé</span>' : '<span class="en">Tap to rotate in 3D</span><span class="fr">Toucher pour tourner en 3D</span>';
        };
        setGate(false);
        gate.addEventListener('click', () => setGate(!controls.enabled));
    }

    /* ---------------- render loop (on demand) ---------------- */
    let shiftX = 0;
    let dirty = true, running = false, visible = true, disposed = false, emitQueued = false;
    function invalidate() { dirty = true; wake(); }
    function changed() { poseDirty = true; invalidate(); }
    function emit() {
        if (!opt.onUpdate || emitQueued) return;
        emitQueued = true;
        requestAnimationFrame(() => { emitQueued = false; if (!disposed) opt.onUpdate(api); });
    }
    function wake() { if (!running && visible && !document.hidden && !disposed) { running = true; requestAnimationFrame(loop); } }
    controls.addEventListener('change', invalidate);

    const tmp = new THREE.Vector3();
    function placeLabels() {
        if (!state.show.labels) return;
        const w = host.clientWidth, h = host.clientHeight;
        root.updateMatrixWorld();
        labels.forEach((l, i) => {
            tmp.copy(l.pos).applyMatrix4(root.matrixWorld).project(camera);
            const on = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 && (i !== 0 || state.show.housing);
            l.el.style.display = on ? '' : 'none';
            if (on) l.el.style.transform = `translate(${((tmp.x + 1) / 2 * w).toFixed(1)}px, ${((1 - tmp.y) / 2 * h).toFixed(1)}px) translate(-50%, -50%)`;
        });
    }
    function measureSpeed(now) {
        const dt = (now - state.lastT) / 1000;
        if (state.lastQ && dt > 0 && dt < 0.5) {
            const v = Math.hypot(...[2, 3, 4].map(j => (state.q[j] - state.lastQ[j]) / dt));
            state.wristSpeed = state.wristSpeed * 0.75 + v * 0.25;
            if (state.wristSpeed < 1e-3) state.wristSpeed = 0;
        }
        state.lastQ = state.q.slice();
        state.lastT = now;
    }
    function loop(now) {
        if (disposed) return;
        stepTween(now);
        stepAnim(now);
        stepFly(now);
        const moving = controls.update();
        const busy = !!(tweenData || state.anim || fly || controls.autoRotate);
        const before = state.wristSpeed;
        measureSpeed(now);
        if (poseDirty) { pose(); emit(); }
        else if (Math.abs(before - state.wristSpeed) > 1e-3) emit();
        if (dirty || moving || busy) {
            renderer.render(scene, camera);
            placeLabels();
            dirty = false;
        }
        if ((busy || moving || state.wristSpeed > 0) && visible && !document.hidden) requestAnimationFrame(loop);
        else running = false;
    }

    function resize() {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // keep the robot in frame on tall (phone) screens
        camera.fov = camera.aspect < 0.8 ? 50 : camera.aspect < 1.1 ? 44 : 38;
        // optional horizontal shift of the picture (to leave room for an overlay card)
        if (shiftX) camera.setViewOffset(w, h, -w * shiftX, 0, w, h); else camera.clearViewOffset();
        camera.updateProjectionMatrix();
        invalidate();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) invalidate(); }, { threshold: 0 });
    io.observe(stage);
    const onVis = () => { if (!document.hidden) { state.lastT = performance.now(); invalidate(); } };
    document.addEventListener('visibilitychange', onVis);

    function dispose() {
        disposed = true;
        ro.disconnect(); io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        controls.dispose();
        renderer.dispose();
        cvs.remove(); labelLayer.remove(); if (gate) gate.remove();
    }

    const api = {
        state, T: null, renderer, camera, controls, scene, quality,
        setQ, tweenTo, play, stop, toggle, wiggle, highlight, show, setAlpha, setScene, flyTo,
        resetCamera: () => flyTo(opt.view, 700),
        setShift(f) { shiftX = f; resize(); },
        invalidate, dispose,
        get busy() { return !!(tweenData || state.anim || fly); },
        get scene3d() { return opt.scene; }
    };

    buildWrist();
    setScene(opt.scene);
    applyShow();
    pose();
    resize();
    invalidate();
    emit();
    return api;
}

/* ---------------------------------------------------------
   Live status message for a pose (shared by lab and tour)
   --------------------------------------------------------- */
export function statusFor(st) {
    const tilt = K.tiltDeg(st.q[3], st.alpha);
    if (st.anim && st.anim.type === 'cross' && st.wristSpeed > 3) return { key: 'overSpeed', level: 'danger', v: st.wristSpeed };
    if (tilt < 1.5) return { key: 'central', level: 'danger' };
    if (tilt < 10) return { key: 'nearCentral', level: 'warn' };
    if (tilt > 2 * st.alpha / D - 2) return { key: 'peripheral', level: 'warn' };
    if (st.anim && st.anim.type === 'cross') return { key: 'crossing', level: '' };
    if (st.anim && st.anim.type === 'exam') return { key: 'exam', level: '' };
    if (st.anim && st.anim.type === 'pivot') return { key: 'pivot', level: '' };
    if (st.q[5] < 0) return { key: 'lifted', level: '' };
    return null;
}
