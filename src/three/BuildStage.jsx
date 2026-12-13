import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { buildOtelo, animStep } from './otelo.js';
import { detectLow, Effects } from './Stage.jsx';
import { BUILD_STEPS } from '../data/build.js';
import { useTheme } from '../lib/theme.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const STEP = Object.fromEntries(BUILD_STEPS.map((s, i) => [s.id, i]));
const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3();

/* simplified internals of the housing (illustrative, robot frame, mm, z up) */
function buildInternals() {
    const drives = new THREE.Group(), elec = new THREE.Group();
    const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.3, ...o });
    const dark = std('#26292e'), alu = std('#c9cdd2', { metalness: 0.9, roughness: 0.25 }), steel = std('#aeb5bd', { metalness: 0.95, roughness: 0.2 });
    const brass = std('#c59a55', { metalness: 0.9, roughness: 0.3 });
    const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
    const box = (x, y, z, m) => mesh(new THREE.BoxGeometry(x, y, z), m);
    const rod = (a, b, r, m) => {
        const d = b.clone().sub(a), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), m);
        o.position.copy(a).add(b).multiplyScalar(0.5);
        o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
        return o;
    };
    // a stepper motor: dark body, aluminium end caps, shaft along `axis`
    const stepper = (p, axis) => {
        const g = new THREE.Group();
        g.add(box(40, 42, 42, dark));
        [-21, 21].forEach(x => { const c = box(4, 43, 43, alu); c.position.x = x; g.add(c); });
        const sh = rod(V(23, 0, 0), V(34, 0, 0), 2.5, steel); g.add(sh);
        const cp = rod(V(34, 0, 0), V(46, 0, 0), 6, alu); g.add(cp);
        g.position.copy(p);
        if (axis === 'y') g.rotation.z = Math.PI / 2;
        return g;
    };
    // x axis drive (P1): motor + lead screw + nut + guide shaft
    drives.add(stepper(V(-112, -78, 332), 'x'));
    drives.add(rod(V(-66, -78, 332), V(120, -78, 332), 4, steel));
    drives.add(rod(V(-90, -40, 324), V(120, -40, 324), 3, steel));
    const n1 = box(22, 24, 20, brass); n1.position.set(10, -78, 332); drives.add(n1);
    // y axis drive (P2)
    drives.add(stepper(V(110, -62, 332), 'y'));
    drives.add(rod(V(110, -16, 332), V(110, 108, 332), 4, steel));
    drives.add(rod(V(72, -60, 324), V(72, 108, 324), 3, steel));
    const n2 = box(24, 22, 20, brass); n2.position.set(110, 40, 332); drives.add(n2);
    [[-130, -100], [130, -100], [130, 100], [-60, 100]].forEach(([x, y]) => { const s = rod(V(x, y, 306), V(x, y, 318), 4, alu); drives.add(s); });

    // control board
    const pcbMat = std('#1d6b45', { roughness: 0.6, metalness: 0.1 });
    const pcb = box(170, 110, 2.4, pcbMat); pcb.position.set(-30, 40, 372); elec.add(pcb);
    const chip = std('#111316', { roughness: 0.35 });
    [[-80, 60, 26, 26], [-35, 70, 18, 18], [10, 60, 30, 14], [-70, 15, 14, 22], [20, 12, 22, 22]].forEach(([x, y, w, h]) => {
        const c = box(w, h, 3, chip); c.position.set(x, y, 375); elec.add(c);
    });
    const cap = std('#2e5fa8');
    [[-100, 80], [-100, 0], [40, 80], [40, -5]].forEach(([x, y]) => { const c = rod(V(x, y, 373), V(x, y, 383), 4, cap); elec.add(c); });
    const conn = std('#f2f2ee', { roughness: 0.5, metalness: 0 });
    [[-110, 40], [45, 30], [-20, -8]].forEach(([x, y]) => { const c = box(10, 22, 8, conn); c.position.set(x, y, 377); elec.add(c); });
    // wiring from the board to the motors and to the gland
    const wire = (pts, r, c) => { const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 8), std(c, { roughness: 0.6, metalness: 0 })); elec.add(t); };
    wire([V(-110, 40, 380), V(-130, 0, 370), V(-120, -60, 356), V(-112, -78, 354)], 2.2, '#e85d3a');
    wire([V(45, 30, 380), V(80, 0, 368), V(105, -40, 356), V(110, -62, 354)], 2.2, '#3a7be8');
    wire([V(-20, -8, 380), V(30, -30, 384), V(80, -45, 386), V(105, -50, 392)], 3.2, '#d8d8d2');
    wire([V(-110, 40, 380), V(-130, 70, 360), V(-60, 80, 320), V(-30, 70, 300)], 2.2, '#e8c33a');
    return { drives, elec };
}

function World({ ctl, low }) {
    const { camera, controls } = useThree();
    const theme = useTheme();
    const light = theme === 'light';
    const model = useMemo(() => {
        const m = buildOtelo({ low });
        m.setScene('none');
        m.show({ axes: false, frames: false, beam: false, cone: false, patient: false, housing: true, rcm: false });
        m.setQ(animStep('exam', 1.4, m.state.q));
        return m;
    }, [low]);
    useEffect(() => { model.setTheme(theme); }, [model, theme]);

    // sort every object of the robot into an assembly layer
    const units = useMemo(() => {
        const { M, parts, housing, shell, robot } = model;
        const list = [];
        const put = (obj, id) => list.push({ obj, step: STEP[id] });
        housing.children.forEach(c => {
            const m = c.material;
            if (c === shell) return put(c, 'shell');
            if (c.userData.dynamic || c.isGroup || m === M.blackBraid) return put(c, 'electronics');
            if (m === M.whitePlastic || m === M.alu || m === M.dark) return put(c, 'frame');
            if (m === M.green) return put(c, c.position.z > 395 ? 'shell' : 'frame');
            if (m === M.pink || m === M.metal) return put(c, 'plate');
            put(c, 'shell');                                  // screws, label
        });
        put(parts.p1, 'stage'); put(parts.p2, 'stage');
        put(parts.f3, 'wrist'); put(parts.f4, 'wrist');
        put(parts.f5, 'probe'); put(parts.f6, 'probe');
        const { drives, elec } = buildInternals();
        robot.add(drives, elec);
        put(drives, 'drives'); put(elec, 'electronics');
        // own materials per layer, so a layer can glow or turn to glass on its own
        const mats = BUILD_STEPS.map(() => []);
        const cache = new Map();
        list.forEach(u => {
            u.matrixMode = !u.obj.matrixAutoUpdate;
            u.base = u.matrixMode ? u.obj.matrix.clone() : u.obj.position.clone();
            u.obj.traverse(o => {
                if (!o.isMesh || o.userData.isTwin) return;
                const key = u.step + ':' + o.material.uuid;
                if (!cache.has(key)) { const c = o.material.clone(); c.userData.op = c.opacity; c.userData.tr = c.transparent; cache.set(key, c); mats[u.step].push(c); }
                o.material = cache.get(key);
            });
        });
        // centre of each layer, for its label
        const centres = BUILD_STEPS.map(() => new THREE.Box3());
        robot.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(robot.matrixWorld).invert();
        list.forEach(u => { const b = new THREE.Box3().setFromObject(u.obj).applyMatrix4(inv); if (!b.isEmpty()) centres[u.step].union(b); });
        return { list, mats, centres: centres.map(b => b.getCenter(new THREE.Vector3())) };
    }, [model]);

    useEffect(() => {
        if (!controls) return;
        const stop = () => { ctl.auto = false; };
        controls.addEventListener('start', stop);
        return () => controls.removeEventListener('start', stop);
    }, [controls, ctl]);

    const st = useRef({ a: BUILD_STEPS.map(() => 0), ex: 0, glass: 0, stepT: 0, last: -1 });
    useFrame((state, dtRaw) => {
        const dt = Math.min(dtRaw, 0.1), t = state.clock.elapsedTime, s = st.current;
        if (s.last !== ctl.step) { s.last = ctl.step; s.stepT = t; }
        s.ex += (ctl.explode - s.ex) * (1 - Math.exp(-dt * 5));
        s.glass += ((ctl.cutaway ? 1 : 0) - s.glass) * (1 - Math.exp(-dt * 6));
        const offs = BUILD_STEPS.map((b, i) => {
            const want = i <= ctl.step ? 1 : 0;
            s.a[i] += Math.sign(want - s.a[i]) * Math.min(Math.abs(want - s.a[i]), dt / 0.9);
            const e = 1 - (1 - s.a[i]) ** 3;
            return V(...b.ex).multiplyScalar(s.ex).addScaledVector(V(...b.fly), 1 - e);
        });
        units.list.forEach(u => {
            const o = offs[u.step];
            u.obj.visible = s.a[u.step] > 0.002;
            if (u.matrixMode) { u.obj.matrix.copy(tmpM.makeTranslation(o.x, o.y, o.z).multiply(u.base)); u.obj.matrixWorldNeedsUpdate = true; }
            else u.obj.position.copy(u.base).add(o);
        });
        // the newest layer glows for a moment; the cover can turn to glass
        const glow = ctl.all ? 0 : 0.9 * Math.exp(-(t - s.stepT) * 0.8) + 0.12 * (0.5 + 0.5 * Math.sin(t * 3));
        units.mats.forEach((list, i) => list.forEach(m => {
            if (m.emissive) { m.emissive.set(BUILD_STEPS[i].hex || '#4de8ff'); m.emissiveIntensity = i === ctl.step ? glow : 0; }
            if (i === STEP.shell) {
                const op = THREE.MathUtils.lerp(m.userData.op, 0.12, s.glass);
                m.opacity = op; const tr = s.glass > 0.01 || m.userData.tr;
                if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
                m.depthWrite = s.glass < 0.5;
            }
        }));
        // label of the current layer
        const el = ctl.label;
        if (el) {
            const c = units.centres[ctl.step], o = offs[ctl.step];
            tmpV.copy(c).add(o).applyMatrix4(model.robot.matrixWorld).project(camera);
            el.style.opacity = s.a[ctl.step] > 0.6 ? '1' : '0';
            el.style.transform = `translate3d(${((tmpV.x + 1) / 2 * state.size.width).toFixed(1)}px, ${((1 - tmpV.y) / 2 * state.size.height).toFixed(1)}px, 0)`;
        }
        // keep the whole (exploded) robot in view until the user takes the camera
        if (ctl.auto && controls) {
            const tgt = V(0, 2.5 + 0.3 * s.ex, 0), dist = (ctl.portrait ? 21 : 13.5) + s.ex * (ctl.portrait ? 18 : 11);
            controls.target.lerp(tgt, 1 - Math.exp(-dt * 3));
            tmpW.copy(camera.position).sub(controls.target);
            tmpW.setLength(THREE.MathUtils.lerp(tmpW.length(), dist, 1 - Math.exp(-dt * 3)));
            camera.position.copy(controls.target).add(tmpW);
        }
        model.tick(t);
    });

    return (
        <>
            <color attach="background" args={[light ? '#e6ecf1' : '#04070a']} />
            <fog attach="fog" args={[light ? '#e6ecf1' : '#04070a', 25, 70]} />
            <ambientLight intensity={light ? 0.55 : 0.14} />
            <hemisphereLight args={['#ffffff', '#b7c4cf', light ? 0.6 : 0]} />
            <directionalLight position={[4, 10, 5]} intensity={2.4} color="#fff3e6" castShadow={!low}
                shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.02}
                shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={9} shadow-camera-bottom={-6} />
            <directionalLight position={[-6, 4, -5]} intensity={light ? 1.0 : 2.2} color={light ? '#bfefff' : '#38d9ff'} />
            <directionalLight position={[5, 2, -6]} intensity={1.0} color="#7c6cff" />
            <Environment resolution={256} frames={1} environmentIntensity={0.55}>
                <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
                <Lightformer form="rect" intensity={2} color="#bfefff" position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
                <Lightformer form="rect" intensity={1.5} color="#ffe6d0" position={[6, 3, 3]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
                <Lightformer form="ring" intensity={2} color="#4de8ff" position={[0, 2, -8]} scale={4} />
            </Environment>
            <primitive object={model.group} />
            <group position-y={-5.4}>
                <mesh rotation-x={-Math.PI / 2} receiveShadow>
                    <circleGeometry args={[40, 64]} />
                    <meshStandardMaterial color={light ? '#dde5eb' : '#05090c'} roughness={light ? 0.7 : 0.4} metalness={light ? 0.05 : 0.25} />
                </mesh>
                <Grid infiniteGrid fadeDistance={30} fadeStrength={2.2} cellSize={0.5} sectionSize={2.5}
                    cellColor={light ? '#c3d0da' : '#0c2f37'} sectionColor={light ? '#0891b2' : '#14b8c8'} cellThickness={0.6} sectionThickness={1} position-y={0.002} />
            </group>
        </>
    );
}

/** ctl: mutable { step, explode 0..1, cutaway, all, auto, label (HTML element), portrait } */
export default function BuildStage({ ctl, className = '' }) {
    const [low] = useState(detectLow);
    const wrap = useRef();
    const [active, setActive] = useState(true);
    useEffect(() => {
        const io = new IntersectionObserver(e => setActive(e[0].isIntersecting), { threshold: 0 });
        io.observe(wrap.current);
        return () => io.disconnect();
    }, []);
    return (
        <div ref={wrap} className={className}>
            <Canvas shadows={!low} dpr={low ? 1.25 : [1, 1.75]} frameloop={active ? 'always' : 'never'}
                gl={{ antialias: false, powerPreference: 'high-performance', localClippingEnabled: true }}
                camera={{ fov: 38, near: 0.05, far: 200, position: [8, 5.5, 10] }}
                onCreated={({ gl }) => { gl.localClippingEnabled = true; }}>
                <World ctl={ctl} low={low} />
                <OrbitControls makeDefault target={[0, 2.5, 0]} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={60}
                    autoRotate autoRotateSpeed={0.6} enableZoom={false} />
                <Effects low={low} />
            </Canvas>
        </div>
    );
}
