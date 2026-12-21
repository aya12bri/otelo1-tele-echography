import Safe3D, { softwareGL, weakGPU } from '../components/Safe3D.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { buildWard, WARD_FLOOR } from './ward.js';
import { Environment, Lightformer, Grid, Sparkles, OrbitControls, PerformanceMonitor, ContactShadows, MeshReflectorMaterial } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ToneMapping, N8AO } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { buildSatellite } from './satellite.js';
import { buildOtelo, animStep, approach } from './otelo.js';
import * as K from '../lib/kin.js';
import { useTheme } from '../lib/theme.js';

/* a photo-studio light environment made of a few soft boxes: replaces a 1.6 MB HDR file, nothing to download */
export function StudioEnv({ intensity = 1 }) {
    return (
        <Environment resolution={256} frames={1} environmentIntensity={intensity}>
            <color attach="background" args={['#202226']} />
            <Lightformer form="rect" intensity={6} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
            <Lightformer form="rect" intensity={3.5} position={[-6, 3, 4]} rotation-y={Math.PI / 3} scale={[3, 6, 1]} />
            <Lightformer form="rect" intensity={2.5} position={[6, 3, 3]} rotation-y={-Math.PI / 3} scale={[3, 6, 1]} />
            <Lightformer form="rect" intensity={1.2} color="#e8f0ff" position={[0, 2, -8]} scale={[12, 3, 1]} />
            <Lightformer form="rect" intensity={0.6} color="#fff1e0" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
        </Environment>
    );
}

export function detectLow() {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const cores = navigator.hardwareConcurrency || 4;
    return coarse || small || cores <= 4 || softwareGL() || weakGPU();
}

function partOf(o) {
    while (o) {
        if (o.userData && o.userData.joint !== undefined) return o.userData.joint;
        if (o.userData && o.userData.part) return o.userData.part;
        o = o.parent;
    }
    return null;
}

const FLOORS = { studio: -2.34, clinic: -10.6, bench: -7.71, ward: WARD_FLOOR };
const tmpV = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpT = new THREE.Vector3();
const sphA = new THREE.Spherical();
const sphB = new THREE.Spherical();

/* laser sheet that sweeps the robot during the scan reveal */
function ScanSheet({ director, light }) {
    const ref = useRef();
    const mat = useMemo(() => new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
        uniforms: { uColor: { value: new THREE.Color('#4de8ff') }, uO: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform vec3 uColor; uniform float uO; varying vec2 vUv;
            void main(){ float r = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, r) * 0.22 + smoothstep(0.03, 0.0, abs(r - 0.92)) * 0.9;
            gl_FragColor = vec4(uColor * 2.0, a * uO); }`
    }), []);
    useEffect(() => {
        mat.uniforms.uColor.value.set(light ? '#0891b2' : '#4de8ff');
        mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
        mat.needsUpdate = true;
    }, [light, mat]);
    useFrame(() => {
        const s = director.scan;
        const on = s > -2.2 && s < 6.6;
        ref.current.visible = on;
        if (on) { ref.current.position.y = s; mat.uniforms.uO.value = Math.min(1, (6.6 - s) * 2, (s + 2.2) * 2); }
    });
    return (
        <mesh ref={ref} rotation-x={-Math.PI / 2} material={mat} renderOrder={20}>
            <planeGeometry args={[7, 7]} />
        </mesh>
    );
}

function Driver({ director, telemetry, model }) {
    const { camera, controls, size, pointer } = useThree();
    const st = useRef({ last: null, lastT: 0, speed: 0, telT: 0, show: '', hl: -2, xray: null, scene: '', off: 0, alpha: K.ALPHA });
    useEffect(() => {
        if (!controls) return;
        const stop = () => { director.flying = false; };
        controls.addEventListener('start', stop);
        return () => controls.removeEventListener('start', stop);
    }, [controls, director]);

    useFrame((state, dtRaw) => {
        const d = director, s = st.current;
        const dt = Math.min(dtRaw, 0.05);
        const now = performance.now() / 1000;
        model.tick(state.clock.elapsedTime);

        /* α */
        if (Math.abs(d.alpha - s.alpha) > 1e-6) { s.alpha = d.alpha; model.setAlpha(d.alpha * 180 / Math.PI); }

        /* pose */
        let q = d.q;
        if (d.anim) {
            const t = now - d.animT0;
            const target = animStep(d.anim, Math.max(0, t), q, d.alpha, d.animExtra);
            const k = d.anim === 'cross' ? 1 : Math.min(1, 0.06 + t * t * 0.5);
            q = k >= 1 ? target : approach(q, target, k);
            if (d.anim === 'cross' && t > (d.animExtra.dur || 7) + 1.2) d.anim = null;
            if (d.anim === 'wiggle' && !d.animExtra.loop && t > 3.4) { q = d.animExtra.from.slice(); d.anim = null; }
        } else if (d.qTarget) {
            q = approach(q, d.qTarget, 1 - Math.exp(-dt * 5));
            if (q.every((v, j) => Math.abs(v - d.qTarget[j]) < 1e-3)) { q = d.qTarget.slice(); d.qTarget = null; }
        }
        if (q !== s.applied) { d.q = q; s.applied = q; model.setQ(q); }

        /* wrist speed (rad/s) */
        if (s.last && dtRaw > 0) {
            const v = Math.hypot(...[2, 3, 4].map(j => K.wrap(q[j] - s.last[j]) / Math.max(dtRaw, 1e-3)));
            s.speed = s.speed * 0.8 + v * 0.2;
        }
        s.last = q.slice();

        /* visibility, highlight, scene, x-ray */
        const showKey = JSON.stringify(d.show) + d.scene;
        if (showKey !== s.show) { s.show = showKey; model.setScene(d.scene); model.show(d.show); }
        if (d.highlight !== s.hl) { s.hl = d.highlight; model.highlight(d.highlight); }
        if (d.scanTarget !== null && d.scanTarget !== undefined) {
            const step = 4.5 * Math.min(dtRaw, 0.25);
            d.scan += Math.sign(d.scanTarget - d.scan) * Math.min(step, Math.abs(d.scanTarget - d.scan));
            if (Math.abs(d.scanTarget - d.scan) < 0.01) { d.scan = -1e6; d.scanTarget = null; }
        }
        if (d.xray !== s.xray) { s.xray = d.xray; }
        model.setScan(d.xray ? 1e6 : d.scan);

        /* camera */
        if (d.flying && d.shot) {
            const k = 1 - Math.exp(-dt * d.camLerp);
            tmpP.fromArray(d.shot.pos);
            tmpT.fromArray(d.shot.target);
            if (d.autoSpin) tmpP.applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.sin(state.clock.elapsedTime * d.autoSpin) * 0.35);
            if (d.parallax) { tmpP.x += pointer.x * 0.5; tmpP.y += pointer.y * 0.3; }
            const tgt = controls ? controls.target : (s.tgt || (s.tgt = new THREE.Vector3().fromArray(d.shot.target)));
            // move on a sphere around the target, so the camera never cuts through the robot
            sphA.setFromVector3(tmpV.copy(camera.position).sub(tgt));
            tgt.lerp(tmpT, k);
            sphB.setFromVector3(tmpV.copy(tmpP).sub(tmpT));
            let dTh = sphB.theta - sphA.theta;
            dTh = Math.atan2(Math.sin(dTh), Math.cos(dTh));
            sphA.radius += (sphB.radius - sphA.radius) * k;
            sphA.phi += (sphB.phi - sphA.phi) * k;
            sphA.theta += dTh * k;
            camera.position.setFromSpherical(sphA).add(tgt);
            if (!controls) camera.lookAt(tgt);
        }
        // phones: wider lens so the robot stays in frame
        const fov = size.width / size.height < 0.8 ? 46 : size.width / size.height < 1.1 ? 42 : 36;
        const ka = 1 - Math.exp(-dt * 3);
        s.off += ((d.shotOffset[0] || 0) - s.off) * ka;
        s.offY = (s.offY || 0) + ((d.shotOffset[1] || 0) - (s.offY || 0)) * ka;
        if (camera.fov !== fov || Math.abs(s.off) > 1e-4 || Math.abs(s.offY) > 1e-4 || camera.view) {
            camera.fov = fov;
            if (Math.abs(s.off) > 1e-4 || Math.abs(s.offY) > 1e-4) camera.setViewOffset(size.width, size.height, -size.width * s.off, size.height * s.offY, size.width, size.height);
            else camera.clearViewOffset();
            camera.updateProjectionMatrix();
        }

        /* HTML callouts */
        if (d.callouts.size) {
            for (const [name, el] of d.callouts) {
                if (!d.calloutsOn || el.dataset.on !== '1') { el.style.opacity = '0'; continue; }
                model.anchor(name, tmpV);
                tmpV.project(camera);
                const vis = tmpV.z < 1 && Math.abs(tmpV.x) < 1.1 && Math.abs(tmpV.y) < 1.1;
                el.style.opacity = vis ? '1' : '0';
                el.style.transform = `translate3d(${((tmpV.x + 1) / 2 * size.width).toFixed(1)}px, ${((1 - tmpV.y) / 2 * size.height).toFixed(1)}px, 0)`;
            }
        }

        /* telemetry ~12 Hz */
        if (telemetry && now - s.telT > (d.telRate || 0.08)) {
            s.telT = now;
            telemetry.set({
                q: q.slice(),
                tilt: K.tiltDeg(q[3], d.alpha),
                det: K.detFormula(q[3], d.alpha),
                invk: K.invCond(q[3], d.alpha),
                speed: s.speed < 1e-3 ? 0 : s.speed,
                anim: d.anim,
                alpha: d.alpha,
                T6: model.T ? model.T[5] : null
            });
        }
    });
    return null;
}


/* the satellite floats at a fixed place on screen (director.satScreen, in -1..1), far behind the robot */
const satV = new THREE.Vector3();
// k = 0 is the main satellite (director.satScreen); k >= 1 are smaller, farther ones (director.satExtra[k - 1] = [x, y, depth, scale, phase])
function SatelliteRig({ director, light, k = 0 }) {
    const sat = useMemo(() => buildSatellite({ lights: k === 0 }), [k]);
    useEffect(() => sat.setTheme(light), [sat, light]);
    useFrame(({ camera, size, clock }) => {
        const extra = k > 0 ? (director.satExtra || [])[k - 1] : null;
        sat.group.visible = director.satOn !== false && (k === 0 || !!extra);
        if (!sat.group.visible) return;
        const phase = extra ? extra[4] || 0 : 0;
        const t = clock.elapsedTime + phase;
        sat.tick(t);
        const [sx, sy, depth = 26] = extra || director.satScreen || [-0.55, 0.45];
        const off = (director.shotOffset && director.shotOffset[0]) || 0;
        const h = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth;
        // slow drift along a small orbit
        const x = (sx - 2 * off) + Math.cos(t * 0.18) * 0.05, y = sy + Math.sin(t * 0.18) * 0.04;
        satV.set(x * h * (size.width / size.height), y * h, -depth);
        sat.group.position.copy(camera.localToWorld(satV));
        sat.group.quaternion.copy(camera.quaternion);
        const sc = extra ? extra[3] : director.satScale || 1; sat.group.scale.setScalar(sc * depth / 26);
    });
    return <primitive object={sat.group} />;
}

/* a soft light that follows the mouse, so the metal catches it */
function CursorLight() {
    const ref = useRef();
    useFrame(({ pointer }) => {
        if (!ref.current) return;
        ref.current.position.x += (pointer.x * 6 - ref.current.position.x) * 0.08;
        ref.current.position.y += (3.2 + pointer.y * 3 - ref.current.position.y) * 0.08;
    });
    return <pointLight ref={ref} position={[0, 3.2, 6]} intensity={14} distance={16} decay={1.6} color="#d9f7ff" />;
}

function Scene({ director, telemetry, low, onPick, onHover, bare, floor: withFloor = true, satellite = false }) {
    const model = useMemo(() => {
        const m = buildOtelo({ low });
        director.model = m;
        return m;
    }, [low, director]);
    const theme = useTheme();
    const light = theme === 'light';
    useEffect(() => { model.setTheme(theme); }, [model, theme]);
    const [floor, setFloor] = useState(FLOORS[director.scene] ?? 0);
    const [scn, setScn] = useState(director.scene);
    useFrame(() => { const f = FLOORS[director.scene] ?? 0; if (f !== floor) setFloor(f); if (director.scene !== scn) setScn(director.scene); });
    // the exam room is built once, then kept (pages can switch scenes back and forth)
    const wardCache = useRef(null);
    if (scn === 'ward' && !wardCache.current) wardCache.current = buildWard();
    const ward = scn === 'ward' ? wardCache.current : null;
    useFrame((st) => ward && ward.tick(st.clock.elapsedTime));

    return (
        <>
            {!bare && <color attach="background" args={[light ? '#e6ecf1' : '#04070a']} />}
            {!bare && <fog attach="fog" args={[light ? '#e6ecf1' : '#04070a', 16, 40]} />}
            {bare ? <>
                <ambientLight intensity={0.08} />
                <directionalLight position={[5, 10, 6]} intensity={2.2} color="#fff6ec" castShadow
                    shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.02} shadow-radius={6}
                    shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={60} />
                <directionalLight position={[-7, 5, -6]} intensity={0.9} color="#dfe9ff" />
                <StudioEnv intensity={1.0} />
                {withFloor ? <>
                <ContactShadows position={[0, -0.025, 0]} scale={16} resolution={low ? 256 : 1024} blur={2.6} far={7} opacity={0.85} color="#000000" />
                <mesh rotation-x={-Math.PI / 2} position-y={-0.03} receiveShadow>
                    <circleGeometry args={[60, 64]} />
                    {low ? <meshStandardMaterial color="#0f1113" roughness={0.55} metalness={0.2} />
                        : <MeshReflectorMaterial color="#101214" roughness={0.75} metalness={0.25} mirror={0.55} blur={[400, 120]} mixBlur={1.2} mixStrength={2.2} resolution={1024} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3} />}
                </mesh>
                <spotLight position={[0, 9, 2]} angle={0.5} penumbra={1} intensity={35} decay={1.6} distance={22} color="#ffffff" />
                <fog attach="fog" args={['#000000', 11, 24]} />
                </> : <>
                    {scn === 'ward' ? <>
                        {/* exam room: soft daylight bounce + a ceiling panel overhead */}
                        <hemisphereLight args={['#fffaf0', '#8f8a80', 0.7]} />
                        <spotLight position={[4, 18.5, 1]} angle={0.95} penumbra={1} intensity={260} decay={1.6} distance={60} color="#fff6e8" castShadow
                            shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-radius={8} />
                        <pointLight position={[-14, 12, 14]} intensity={60} decay={1.4} distance={60} color="#eaf2ff" />
                    </> : light ? <>
                        {/* light theme: product shot on a white seamless backdrop */}
                        <hemisphereLight args={['#ffffff', '#dfe6ee', 0.9]} />
                        <directionalLight position={[-6, 6, -4]} intensity={1.2} color="#eef4ff" />
                        <ContactShadows position={[0, -0.02, 0]} scale={18} resolution={low ? 256 : 1024} blur={2.4} far={8} opacity={0.42} color="#20344a" />
                        <ContactShadows position={[0, -0.01, 0]} scale={7} resolution={low ? 256 : 512} blur={0.8} far={2} opacity={0.35} color="#10202e" />
                    </> : <>
                        <directionalLight position={[-6, 3.5, -7]} intensity={3.2} color="#3fe0ff" />
                        <directionalLight position={[7, 2.5, -5]} intensity={1.6} color="#2bb8ff" />
                        <pointLight position={[0, 0.4, 1.2]} intensity={4} distance={5} decay={1.6} color="#4de8ff" />
                    </>}
                </>}
            </> : <>
                <ambientLight intensity={light ? 0.55 : 0.12} />
                <hemisphereLight args={['#ffffff', '#b7c4cf', light ? 0.6 : 0]} />
                <directionalLight position={[4, 9, 5]} intensity={2.4} color="#fff3e6" castShadow
                    shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.02}
                    shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={7} shadow-camera-bottom={-6} shadow-camera-near={1} shadow-camera-far={30} />
                <directionalLight position={[-6, 4, -5]} intensity={light ? 1.0 : 2.2} color={light ? '#bfefff' : '#38d9ff'} />
                <directionalLight position={[5, 2, -6]} intensity={1.0} color="#7c6cff" />
                <pointLight position={[0, 0.6, 2.5]} intensity={light ? 0.6 : 3} distance={6} color="#4de8ff" />
                <Environment resolution={256} frames={1} environmentIntensity={bare ? 0.9 : 0.55}>
                    <Lightformer form="rect" intensity={4} position={[4, 5, 6]} rotation={[0, Math.PI / 4, 0]} scale={[4, 6, 1]} />
                    <Lightformer form="rect" intensity={1.2} color="#9fd8ff" position={[0, 1, 8]} scale={[12, 1.2, 1]} />
                    <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
                    <Lightformer form="rect" intensity={2} color="#bfefff" position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
                    <Lightformer form="rect" intensity={1.5} color="#ffe6d0" position={[6, 3, 3]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
                    <Lightformer form="ring" intensity={2} color="#4de8ff" position={[0, 2, -8]} scale={4} />
                </Environment>
            </>}

            <primitive object={model.group}
                onPointerMove={onHover ? (e) => { e.stopPropagation(); onHover(partOf(e.object), e); } : undefined}
                onPointerOut={onHover ? () => onHover(null) : undefined}
                onClick={onPick ? (e) => { e.stopPropagation(); const p = partOf(e.object); if (p !== null) onPick(p, e); } : undefined} />
            <ScanSheet director={director} light={light} />
            {satellite && [0, 1, 2].map(k => <SatelliteRig key={k} k={k} director={director} light={light} />)}
            {ward && <primitive object={ward.group} />}

            {!bare && <group position-y={floor}>
                <mesh rotation-x={-Math.PI / 2} receiveShadow position-y={-0.005}>
                    <circleGeometry args={[40, 64]} />
                    <meshStandardMaterial color={light ? '#dde5eb' : '#05090c'} roughness={light ? 0.7 : 0.38} metalness={light ? 0.05 : 0.6} />
                </mesh>
                <Grid infiniteGrid fadeDistance={26} fadeStrength={2.2} cellSize={0.5} sectionSize={2.5}
                    cellColor={light ? '#c3d0da' : '#0c2f37'} sectionColor={light ? '#0891b2' : '#14b8c8'} cellThickness={0.6} sectionThickness={1} position-y={0.002} />
            </group>}
            {!bare && <Sparkles count={low ? 30 : 70} scale={[14, 7, 14]} position-y={2} size={2.2} speed={0.25} opacity={light ? 0.5 : 0.35} color={light ? '#0891b2' : '#7fefff'} />}

            <Driver director={director} telemetry={telemetry} model={model} />
        </>
    );
}

export function Effects({ low, bare, glow = false, director, calm = false, msaa = true, aa = false }) {
    // kept light on purpose: one bloom pass + vignette + tone mapping, no ambient occlusion or MSAA
    const light = useTheme() === 'light';
    // the white exam room must never bloom (it turns into a milky haze in dark mode)
    const [scn, setScn] = useState(director ? director.scene : '');
    useFrame(() => { if (director && director.scene !== scn) setScn(director.scene); });
    if (scn === 'ward') glow = false;
    return (
        <EffectComposer multisampling={(calm || aa) && !low && msaa ? 4 : 0} disableNormalPass={!(bare && !low && !calm)}>
            {bare && !low && !calm ? <N8AO halfRes aoRadius={0.5} distanceFalloff={0.6} intensity={2.2} color="black" /> : <></>}
            {!low && (!bare || glow) ? <Bloom mipmapBlur luminanceThreshold={light ? 1.1 : 0.85} luminanceSmoothing={0.25} intensity={light ? 0.35 : 0.8} radius={0.7} /> : <></>}
            <Vignette offset={0.22} darkness={light || scn === 'ward' ? 0.3 : 0.8} />
            <ToneMapping mode={ToneMappingMode.AGX} />
        </EffectComposer>
    );
}

export default function Stage({ director, telemetry, orbit = false, orbitZoom = true, className = '', onReady, onFirstFrame, eventSource, onPick, onHover, bare = false, floor = true, calm = false, glow, satellite = false }) {
    const theme = useTheme();
    const [low] = useState(detectLow);
    const [dpr, setDpr] = useState(low ? 1.1 : calm ? Math.min(1.5, Math.max(1.2, window.devicePixelRatio || 1)) : bare ? 1.75 : 1.5);
    const wrap = useRef();
    const [msaa, setMsaa] = useState(true);
    const [active, setActive] = useState(true);
    useEffect(() => {
        const io = new IntersectionObserver(e => setActive(e[0].isIntersecting && !document.hidden), { threshold: 0 });
        io.observe(wrap.current);
        const onVis = () => setActive(!document.hidden);
        document.addEventListener('visibilitychange', onVis);
        return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
    }, []);
    const shot = director.shot;
    return (
        <div ref={wrap} className={className}>
            <Safe3D><Canvas
                shadows="percentage"
                dpr={dpr}
                frameloop={active ? 'always' : 'never'}
                eventSource={eventSource}
                gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, alpha: bare }}
                camera={{ fov: 36, near: 0.05, far: 120, position: shot.pos }}
                onCreated={({ gl, camera }) => {
                    gl.localClippingEnabled = true;
                    camera.lookAt(...shot.target);
                    onReady && onReady();
                    // first frames are drawn (shaders compiled): tell the page it can drop its poster
                    if (onFirstFrame) { let n = 0; const f = () => (++n < 3 ? requestAnimationFrame(f) : onFirstFrame()); requestAnimationFrame(f); }
                }}
            >
                <PerformanceMonitor onDecline={() => { setDpr(1); setMsaa(false); }} />
                <Scene director={director} telemetry={telemetry} low={low} onPick={onPick} onHover={onHover} bare={bare} floor={floor} satellite={satellite} />
                {orbit && <OrbitControls makeDefault target={shot.target} enableDamping dampingFactor={0.08}
                    minDistance={1.4} maxDistance={40} enableZoom={orbitZoom} maxPolarAngle={Math.PI * 0.94} />}
                <Effects low={low} bare={bare} glow={glow ?? (bare && !floor && theme !== 'light')} director={director} calm={calm} msaa={msaa} />
            </Canvas></Safe3D>
        </div>
    );
}
