import Safe3D from '../components/Safe3D.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Stars, PerformanceMonitor, Sky } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { buildMission } from './mission.js';
import { buildOtelo, animStep } from './otelo.js';
import { detectLow } from './Stage.jsx';
import * as K from '../lib/kin.js';
import { useTheme } from '../lib/theme.js';

export const MSHOTS = {
    // one wide view: island (left), hospital (right) and the satellite (top) all in frame
    overview: { pos: [-4, 12.5, 43], target: [-4, 8.6, -3] },
    island:   { pos: [-10.4, 3.25, 3.7], target: [-12.3, 2.0, -0.45] },
    post:     { pos: [-10.55, 3.45, 3.3], target: [-12.0, 2.15, -0.75] },
    arrive:   { pos: [-6.2, 4.4, 8.5], target: [-12, 1.8, -0.5] },
    robot:    { pos: [-11.45, 2.95, 1.05], target: [-12.42, 2.4, -0.3] },
    link:     { pos: [-4, 12.5, 43], target: [-4, 8.6, -3] },
    doctor:   { pos: [11.3, 2.75, 1.3], target: [13.3, 1.85, -0.9] },
    screens:  { pos: [12.2, 2.5, 0.75], target: [13.05, 2.05, -1.4] },
    final:    { pos: [-4, 12.5, 43], target: [-4, 8.6, -3] },
    // "Understand in 2 minutes" page: its own angles
    uFar:     { pos: [-21, 8.5, 21], target: [1, 2.2, -2] },
    uExpert:  { pos: [14.7, 2.95, 1.7], target: [12.9, 1.95, -1.0] },
    uLink:    { pos: [10, 7.5, 34], target: [-3, 10.5, -3] }
};

/** one-way delay (s) of each network, and how long a packet takes on screen (slowed down) */
export const NETS = {
    sat: { oneWay: 0.5, travel: 2.6 },
    ground: { oneWay: 0.02, travel: 0.9 }
};

const tmpV = new THREE.Vector3();

/* split screen: the island room and the expert's room side by side (stacked on portrait screens) */
const SPLIT = [
    { pos: [-11.0, 3.05, 1.75], target: [-12.42, 2.3, -0.3] },   // nurse, patient, OTELO 1
    { pos: [11.6, 2.9, 2.3], target: [13.55, 1.75, -0.8] }       // expert at the desk, screens
];
function SplitView() {
    const cams = useMemo(() => SPLIT.map(s => { const c = new THREE.PerspectiveCamera(50, 1, 0.05, 300); c.position.fromArray(s.pos); c.lookAt(...s.target); return c; }), []);
    useFrame(({ gl, scene, size }) => {
        const { width: w, height: h } = size, portrait = w < h;
        const boxes = portrait ? [[0, h / 2, w, h / 2], [0, 0, w, h / 2]] : [[0, 0, w / 2, h], [w / 2, 0, w / 2, h]];
        gl.autoClear = false; gl.setScissorTest(true);
        boxes.forEach(([x, y, bw, bh], i) => {
            const c = cams[i];
            c.aspect = bw / bh; c.fov = portrait ? 46 : 54; c.updateProjectionMatrix();
            gl.setViewport(x, y, bw, bh); gl.setScissor(x, y, bw, bh);
            gl.clear(); gl.render(scene, c);
        });
        gl.setScissorTest(false); gl.setViewport(0, 0, w, h); gl.autoClear = true;
    }, 1);
    return null;
}

function World({ sim, ultrasound, low, onFrame }) {
    const { camera, controls, size } = useThree();
    const theme = useTheme();
    const world = useMemo(() => buildMission({ low, ultrasound }), [low, ultrasound]);
    const robot = useMemo(() => {
        const m = buildOtelo({ low: true });
        m.setScene('none');
        m.show({ axes: false, beam: true, cone: false, frames: false, patient: false, housing: true, rcm: false });
        m.group.scale.setScalar(0.1);
        return m;
    }, []);
    useEffect(() => { world.robotSlot.add(robot.group); return () => world.robotSlot.remove(robot.group); }, [world, robot]);
    const { gl, scene } = useThree();
    useEffect(() => {
        // compile every material once, robot included, so nothing freezes when it first appears
        const v = robot.group.visible, pl = world.place;
        robot.group.visible = true; world.setPlace('all');
        try { gl.compile(scene, camera); } catch { /* ignore */ }
        robot.group.visible = v; world.setPlace(pl);
    }, [gl, scene, camera, world, robot]);
    useEffect(() => { world.setTheme(theme); robot.setTheme(theme); }, [theme, world, robot]);
    useEffect(() => {
        if (!controls) return;
        const stop = () => { sim.flying = false; };
        controls.addEventListener('start', stop);
        return () => controls.removeEventListener('start', stop);
    }, [controls, sim]);

    useEffect(() => {
        // a wider lens on portrait screens, so both shores fit
        camera.fov = size.width < size.height ? 62 : 40;
        camera.updateProjectionMatrix();
    }, [camera, size.width, size.height]);
    const st = useRef({ tgt: new THREE.Vector3(...MSHOTS.overview.target) });
    useFrame((state, dtRaw) => {
        const dt = Math.min(dtRaw, 0.05), t = state.clock.elapsedTime;
        const net = NETS[sim.net];
        const lat = sim.linkOn ? net.oneWay : 0;
        // the expert's gesture now; the robot does it one network delay later; the image comes back one more delay later
        const gq = animStep('exam', t, robot.state.q);
        const rq = animStep('exam', Math.max(0, t - lat), robot.state.q);
        const iq = animStep('exam', Math.max(0, t - 2 * lat), robot.state.q);
        sim.gq = gq; sim.rq = rq;                 // for the kinematic chain drawn over the scene
        const gesture = K.probeDirection(gq, K.ALPHA);
        if (sim.place && world.place !== sim.place) world.setPlace(sim.place);
        robot.group.visible = sim.robotOn;
        if (sim.robotOn) {
            // ease into / out of the exam gesture (no jump when the exam starts or stops)
            const k = 1 - Math.exp(-dt * 2.2);
            st.current.ex = (st.current.ex ?? 0) + ((sim.exam ? 1 : 0) - (st.current.ex ?? 0)) * k;
            const e = st.current.ex, rest = [0, 0, 0, Math.PI, 0, 0];
            robot.setQ(rest.map((r, i) => r + (rq[i] - r) * e));
            const rt = t - (sim.revealT0 ?? -10);
            robot.setScan(rt < 2.2 ? 3.15 - rt * 0.42 : -1e6);
            robot.tick(t);
        }
        world.update(t, { robotOn: sim.robotOn, net: sim.net, linkOn: sim.linkOn, travel: net.travel, gesture, showPackets: sim.linkOn });
        ultrasound.draw(t, K.probeDirection(iq, K.ALPHA), sim.linkOn && sim.exam, sim.net === 'sat' ? 'OTELO 1 · SATELLITE' : 'OTELO 1 · 4G / FIBRE');
        // camera flight: an eased arc from where the camera was to the step's shot
        const shot = MSHOTS[sim.shot] || MSHOTS.overview;
        const f = st.current;
        const tgt = controls ? controls.target : f.tgt;
        if (f.shot !== sim.shot || f.portrait !== (size.width < size.height)) {
            f.shot = sim.shot; f.portrait = size.width < size.height; f.p = 0;
            f.fromP = camera.position.clone(); f.fromT = tgt.clone();
            f.toP = new THREE.Vector3().fromArray(shot.pos); f.toT = new THREE.Vector3().fromArray(shot.target);
            if (f.portrait) {
                // narrow screens: wide shots back off more and aim lower so the scene sits above the text panel
                const wide = f.toP.distanceTo(f.toT) > 10;
                f.toP.sub(f.toT).multiplyScalar(wide ? 1.55 : 1.15).add(f.toT);
                if (wide) { f.toT.y -= 6; f.toP.y -= 2; }
            }
            const d = f.fromP.distanceTo(f.toP);
            f.dur = THREE.MathUtils.clamp(1.3 + d / 9, 1.8, 4.2);
            f.arc = d > 14 ? Math.min(6, d * 0.12) : 0;
        }
        // behind the fade (split screen on/off): cut straight to the shot instead of flying
        if (sim.snap) { sim.snap = false; f.p = 1; camera.position.copy(f.toP); tgt.copy(f.toT); camera.lookAt(tgt); }
        if (sim.flying && f.p < 1) {
            f.p = Math.min(1, f.p + Math.min(dtRaw, 0.25) / f.dur);
            const x = f.p, e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;   // ease in/out (cubic): slow start, slow landing
            camera.position.lerpVectors(f.fromP, f.toP, e);
            // arc up AND back towards the viewer, so the camera enters the rooms through their open front, never through a roof
            const bump = Math.sin(Math.PI * e) * f.arc;
            camera.position.y += bump * 0.45; camera.position.z += bump * 1.3;
            tgt.lerpVectors(f.fromT, f.toT, e);
            if (!controls) camera.lookAt(tgt);
        }
        // HTML labels
        for (const [name, el] of sim.labels) {
            const a = world.anchors[name];
            if (!a || !sim.labelsOn.includes(name) || (sim.flying && f.p < 0.85)) { el.style.opacity = '0'; continue; }
            a.getWorldPosition(tmpV).project(camera);
            const vis = tmpV.z < 1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05;
            el.style.opacity = vis ? '1' : '0';
            el.style.transform = `translate3d(${((tmpV.x + 1) / 2 * size.width).toFixed(1)}px, ${((1 - tmpV.y) / 2 * size.height).toFixed(1)}px, 0)`;
        }
        onFrame && onFrame(t, lat);
    });

    const light = theme === 'light';
    return (
        <>
            <color attach="background" args={[light ? '#cfe3ef' : '#03060a']} />
            <fog attach="fog" args={[light ? '#cfe1ec' : '#03060a', 55, 190]} />
            {light && <Sky distance={280} sunPosition={[-18, 28, 16]} turbidity={5} rayleigh={0.9} mieCoefficient={0.004} mieDirectionalG={0.82} />}
            {!light && <Stars radius={90} depth={40} count={low ? 1500 : 3500} factor={3} saturation={0} fade speed={0.4} />}
            <hemisphereLight args={[light ? '#ffffff' : '#7aa7d8', light ? '#8a9a7a' : '#0b1420', light ? 1.1 : 0.35]} />
            <directionalLight position={light ? [-18, 28, 16] : [-14, 20, 10]} intensity={light ? 3.0 : 1.1} color={light ? '#fff4e2' : '#a9c8ff'} castShadow={!low}
                shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.03}
                shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-camera-near={1} shadow-camera-far={90} />
            {!light && <pointLight position={[-12, 3.6, 0.6]} intensity={6} distance={7} color="#ffe2b8" />}
            {!light && <pointLight position={[13, 3.4, 0.2]} intensity={6} distance={7} color="#dbe9ff" />}
            <Environment resolution={128} frames={1} environmentIntensity={light ? 0.7 : 0.35}>
                <Lightformer form="rect" intensity={2} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[20, 8, 1]} />
                <Lightformer form="rect" intensity={1.5} color="#bfefff" position={[-10, 4, 6]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
            </Environment>
            <primitive object={world.group} />
        </>
    );
}

export default function MissionStage({ sim, ultrasound, className = '', onFrame, split = false }) {
    const [low] = useState(detectLow);
    const [dpr, setDpr] = useState(low ? 1.1 : 1.4);
    const wrap = useRef();
    const [active, setActive] = useState(true);
    const light = useTheme() === 'light';
    useEffect(() => {
        const io = new IntersectionObserver(e => setActive(e[0].isIntersecting && !document.hidden));
        io.observe(wrap.current);
        return () => io.disconnect();
    }, []);
    const s0 = MSHOTS.overview;
    return (
        <div ref={wrap} className={className}>
            <Safe3D><Canvas shadows={low ? false : 'percentage'} dpr={dpr} frameloop={active ? 'always' : 'never'}
                gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
                camera={{ fov: 40, near: 0.05, far: 300, position: s0.pos }}
                onCreated={({ gl, camera }) => { gl.localClippingEnabled = true; camera.lookAt(...s0.target); }}>
                <PerformanceMonitor onDecline={() => setDpr(1)} />
                <World sim={sim} ultrasound={ultrasound} low={low} onFrame={onFrame} />
                <OrbitControls makeDefault enabled={!split} target={s0.target} enableDamping dampingFactor={0.08} minDistance={1.2} maxDistance={160} maxPolarAngle={Math.PI * 0.49} />
                {split ? <SplitView /> : <EffectComposer multisampling={0} disableNormalPass>
                    <Bloom mipmapBlur luminanceThreshold={light ? 1.1 : 0.8} intensity={light ? 0.3 : 0.9} radius={0.65} />
                    <Vignette offset={0.25} darkness={light ? 0.3 : 0.75} />
                    <ToneMapping mode={ToneMappingMode.AGX} />
                </EffectComposer>}
            </Canvas></Safe3D>
        </div>
    );
}
