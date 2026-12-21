import Safe3D from '../components/Safe3D.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { buildOtelo, PRESETS } from './otelo.js';
import { buildBench } from './bench.js';
import { buildInternals } from './BuildStage.jsx';
import { detectLow, Effects, StudioEnv } from './Stage.jsx';
import { useTheme } from '../lib/theme.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;

/* which tour group a mesh of the robot belongs to */
function tagOf(o, model) {
    if (o.userData.tour) return o.userData.tour;
    const { parts, housing, shell, M } = model;
    let a = o, top = null;
    while (a && a !== model.robot) { if (a.parent === model.robot) top = a; a = a.parent; }
    const mat = o.material;
    if (top === parts.p1) return 'p1';
    if (top === parts.p2) return o.userData.joint === 2 ? 'r1' : 'p2';
    if (top === parts.f3) return 'r1';
    if (top === parts.f4) {
        if (mat === M.greyBraid) return 'wire';
        return o.userData.joint === 4 || o.parent !== parts.f4 ? 'r3' : 'r2';
    }
    if (top === parts.f5) return mat === M.metal ? 'force' : 'cup';
    if (top === parts.f6) return 'probe';
    if (top === housing) {
        if (o === shell) return 'cover';
        if (o.userData.dynamic) return 'wire';
        if (o.parent !== housing) return 'wire';                 // cable gland
        if (mat === M.blackBraid) return 'wire';
        if (mat === M.whitePlastic) return 'ring';
        if (mat === M.alu || mat === M.dark) return 'frame';
        if (mat === M.green) return o.position.z > 395 ? 'cover' : 'frame';
        if (mat === M.pink || mat === M.metal) return 'plate';
        return 'cover';
    }
    return 'frame';
}

function World({ tour, stops, low }) {
    const { camera, size } = useThree();
    const light = useTheme() === 'light';
    const model = useMemo(() => {
        const m = buildOtelo({ low });
        m.setScene('none');
        m.show({ axes: false, frames: false, beam: false, cone: false, patient: false, housing: true, rcm: false });
        m.setQ(PRESETS.rest.slice());
        return m;
    }, [low]);
    useEffect(() => { model.setTheme(light ? 'light' : 'dark'); }, [model, light]);
    const bench = useMemo(() => buildBench(-0.53, { phantom: 0.45 }), []);

    const data = useMemo(() => {
        const { drives, elec } = buildInternals();
        model.robot.add(drives, elec);
        model.robot.updateMatrixWorld(true);
        model.group.updateMatrixWorld(true);
        const groups = {};                      // tag -> { mats: [], meshes: [] }
        const cache = new Map();
        const coverBase = [];
        const shown = o => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
        model.robot.traverse(o => {
            if (!o.isMesh || o.userData.isTwin || !shown(o)) return;
            const k = tagOf(o, model);
            const g = groups[k] || (groups[k] = { mats: [], meshes: [] });
            g.meshes.push(o);
            const key = k + ':' + o.material.uuid;
            if (!cache.has(key)) {
                const c = o.material.clone();
                c.userData.op = c.opacity; c.userData.tr = c.transparent;
                if (c.emissive) c.userData.em = c.emissive.clone();
                cache.set(key, c); g.mats.push(c);
            }
            o.material = cache.get(key);
            if (k === 'cover' && o.parent === model.housing) coverBase.push([o, o.position.z]);
        });
        // world-space framing of each stop: centre + size of its parts
        const frames = stops.map(s => {
            const b = new THREE.Box3();
            (s.focus === 'all' ? Object.keys(groups).filter(k => k !== 'cover') : s.focus).forEach(k => (groups[k]?.meshes || []).forEach(m => b.expandByObject(m)));
            const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
            const az = (s.az || 0) * Math.PI / 180, el = (s.el ?? 22) * Math.PI / 180;
            const dir = V(Math.sin(0.68 + az) * Math.cos(el), Math.sin(el), Math.cos(0.68 + az) * Math.cos(el));
            return { c, r, dir, dist: Math.max(s.min || 2.4, r * (s.k || 2.6)) };
        });
        return { groups, coverBase, frames };
    }, [model, stops]);

    const st = useRef({ pos: null, tgt: V(0, 2.5, 0), w: {}, open: 0 });
    useFrame((state, dtRaw) => {
        const dt = Math.min(dtRaw, 0.1), t = state.clock.elapsedTime, s = st.current;
        const n = stops.length - 1, p = Math.max(0, Math.min(n, tour.p));
        const i = Math.min(n - 1, Math.floor(p)), f = ease(Math.max(0, Math.min(1, (p - i - 0.5) / 0.5)));
        const A = stops[i], B = stops[i + 1], FA = data.frames[i], FB = data.frames[i + 1];
        const portrait = size.width < size.height;
        // camera: target and distance blend, direction swings around the robot
        const tgt = tmp.copy(FA.c).lerp(FB.c, f);
        const dir = tmp2.copy(FA.dir).lerp(FB.dir, f).normalize();
        const sway = Math.sin(t * 0.18) * 0.06;
        dir.applyAxisAngle(V(0, 1, 0), sway);
        const dist = THREE.MathUtils.lerp(FA.dist, FB.dist, f) * (portrait ? 1.75 : 1) * (1 + 0.25 * Math.sin(f * Math.PI));
        const want = dir.multiplyScalar(dist).add(tgt);
        if (!s.pos) { s.pos = want.clone(); s.tgt.copy(tgt); }
        const k = 1 - Math.exp(-dt * 4);
        s.pos.lerp(want, k); s.tgt.lerp(tgt, k);
        camera.position.copy(s.pos); camera.lookAt(s.tgt);
        // on portrait screens the caption sits at the bottom: aim a little lower so the part is in the top half
        // the caption covers part of the screen: shift the view so the part sits in the free space
        if (portrait) camera.setViewOffset(size.width, size.height, 0, size.height * 0.16, size.width, size.height);
        else camera.setViewOffset(size.width, size.height, -size.width * 0.13, 0, size.width, size.height);

        // the cover lifts off and fades once the tour starts
        const openWant = THREE.MathUtils.lerp(A.open ?? 1, B.open ?? 1, f);
        s.open += (openWant - s.open) * k;
        data.coverBase.forEach(([o, z]) => { o.position.z = z + 260 * s.open; });
        // focus weights: the part of the current stop is solid, the rest is glass
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
        Object.entries(data.groups).forEach(([tag, g]) => {
            const on = x => x.focus === 'all' ? (tag === 'cover' ? 0 : 1) : x.focus.includes(tag) ? 1 : 0;
            let w = on(A) * (1 - f) + on(B) * f;
            if (tag === 'cover') w = 1 - s.open;
            const prev = s.w[tag] ?? w;
            s.w[tag] = prev + (w - prev) * k;
            const ww = s.w[tag];
            const solo = A.focus !== 'all' || B.focus !== 'all';
            const col = A.focus !== 'all' && A.focus.includes(tag) ? A.c : B.focus !== 'all' && B.focus.includes(tag) ? B.c : null;
            g.mats.forEach(m => {
                const op = tag === 'cover' ? m.userData.op * ww : THREE.MathUtils.lerp(light ? 0.13 : 0.09, m.userData.op, ww);
                m.opacity = op;
                const tr = op < 0.995 || m.userData.tr;
                if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
                m.depthWrite = op > 0.5;
                if (m.emissive && m.userData.em) {
                    if (col && solo && ww > 0.5) { m.emissive.set(col); m.emissiveIntensity = (0.04 + 0.1 * pulse) * ww; }
                    else { m.emissive.copy(m.userData.em); m.emissiveIntensity = 1; }
                }
            });
            g.meshes.forEach(o => { o.visible = tag !== 'cover' || ww > 0.01; o.castShadow = ww > 0.5; });
        });

        // label at the centre of the current part
        const el = tour.label;
        if (el) {
            const near = p - i < 0.5 ? i : (f > 0.6 ? i + 1 : -1);
            if (near < 0 || stops[near].focus === 'all') el.style.opacity = '0';
            else {
                tmp.copy(data.frames[near].c).project(camera);
                const px = (tmp.x + 1) / 2 * size.width, py = (1 - tmp.y) / 2 * size.height;
                el.style.opacity = '1';
                el.classList.toggle('flip', px > size.width - 260);
                el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
                if (el.dataset.k !== String(near)) { el.dataset.k = near; el.style.setProperty('--c', stops[near].c); el.querySelector('.tag').textContent = tour.name(near); }
            }
        }
        model.tick(t);
    });

    const bg = light ? '#e6e9ed' : '#07090c';
    return (
        <>
            <color attach="background" args={[bg]} />
            <fog attach="fog" args={[bg, 16, 60]} />
            <hemisphereLight args={['#ffffff', '#6d6a66', light ? 0.5 : 0.18]} />
            <directionalLight position={[6, 14, 8]} intensity={light ? 2.1 : 1.5} color="#fff4e6" castShadow={!low}
                shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.02}
                shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-near={1} shadow-camera-far={60} />
            <spotLight position={[-7, 9, -5]} angle={0.5} penumbra={1} intensity={light ? 40 : 70} color="#9fd8ff" />
            <StudioEnv intensity={light ? 0.85 : 0.45} />
            <primitive object={model.group} />
            <primitive object={bench} />
            <ContactShadows position={[0, 0.008, 0]} scale={[4.7, 3.7]} resolution={low ? 256 : 1024} blur={2.2} far={6} opacity={0.5} color="#1a1410" />
        </>
    );
}

/** tour: mutable { p: progress 0..stops-1, label: HTML element, name(i) } */
export default function InsideStage({ tour, stops, className = '' }) {
    const [low] = useState(detectLow);
    const wrap = useRef();
    const [active, setActive] = useState(false);
    useEffect(() => {
        const io = new IntersectionObserver(e => setActive(e[0].isIntersecting), { rootMargin: '200px 0px' });
        io.observe(wrap.current);
        return () => io.disconnect();
    }, []);
    return (
        <div ref={wrap} className={className}>
            <Safe3D><Canvas shadows={low ? false : 'percentage'} dpr={low ? 1.1 : [1, 1.5]} frameloop={active ? 'always' : 'never'}
                gl={{ antialias: false, powerPreference: 'high-performance' }}
                camera={{ fov: 34, near: 0.05, far: 200, position: [8, 5.5, 10] }}>
                <World tour={tour} stops={stops} low={low} />
                <Effects low={low} bare aa />
            </Canvas></Safe3D>
        </div>
    );
}
