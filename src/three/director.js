/* The director: one mutable object shared by the pages and the 3D frame loop.
   Pages say WHAT they want (camera shot, pose or animation, highlight, scan...);
   the frame loop moves there smoothly. Telemetry flows back through a tiny store. */
import { PRESETS } from './otelo.js';
import * as K from '../lib/kin.js';

export const SHOTS = {
    hero:    { pos: [10.8, 5.4, 12.2], target: [0, 2.0, 0] },
    heroM:   { pos: [9.5, 5.6, 11.5], target: [0, 2.2, 0] },
    wide:    { pos: [12.5, 7.4, 13.5], target: [0, 1.6, 0] },
    lab:     { pos: [9.4, 5.0, 10.2], target: [0, 2.3, 0] },
    housing: { pos: [5.2, 6.4, 6.8], target: [0, 3.1, 0] },
    slides:  { pos: [-5.2, 7.6, 6.8], target: [0, 2.7, 0] },
    r1:      { pos: [7.0, 4.8, 6.6], target: [0, 2.2, 0] },
    wrist:   { pos: [7.6, 3.4, 8.4], target: [0, 1.5, 0] },
    probe:   { pos: [4.6, 2.0, 5.2], target: [0, 0.8, 0] },
    rcm:     { pos: [4.4, 1.9, 5.0], target: [0, 0.7, 0] },
    top:     { pos: [0.01, 11, 0.6], target: [0, 1.5, 0] },
    side:    { pos: [11, 2.6, 0.01], target: [0, 1.8, 0] },
    low:     { pos: [8.6, 1.6, 8.2], target: [0, 1.7, 0] },
    orbit:   { pos: [-10.5, 5.2, 10.5], target: [0, 1.8, 0] },
    room:    { pos: [15.5, 10.5, 21.5], target: [-1.8, 0.6, -1.8] }   // exam room, whole scene
};

export function createDirector(init = {}) {
    const d = {
        shot: SHOTS.hero,          // desired camera
        shotOffset: [0, 0],        // horizontal screen offset (fraction), to leave room for text
        camLerp: 2.2,              // camera damping (1/s)
        flying: true,              // false once the user takes the orbit controls
        orbit: false,              // OrbitControls enabled
        autoSpin: 0,               // slow orbit around the robot (rad/s)
        anim: 'exam',              // 'exam' | 'pivot' | 'cross' | 'wiggle' | null
        animExtra: {},
        animT0: 0,
        qTarget: null,             // pose to tween to when anim is null
        q: PRESETS.rest.slice(),
        alpha: K.ALPHA,
        highlight: -1,
        scan: -1e6,                // scan height (scene units) solid above / hologram below
        scanTarget: null,
        xray: false,
        show: { axes: false, beam: true, cone: false, frames: false, patient: true, housing: true, rcm: false },
        scene: 'studio',
        callouts: new Map(),       // name -> HTMLElement (positioned by the frame loop)
        calloutsOn: false,
        model: null,
        ...init
    };
    d.play = (type, extra = {}) => { d.anim = type; d.animExtra = extra; d.animT0 = performance.now() / 1000; };
    d.stop = () => { d.anim = null; };
    d.goto = (q) => { d.anim = null; d.qTarget = q.slice(); };
    d.fly = (shot) => { d.shot = typeof shot === 'string' ? SHOTS[shot] : shot; d.flying = true; };
    return d;
}

/* telemetry store (useSyncExternalStore) */
export function createTelemetry() {
    let snap = { q: PRESETS.rest.slice(), tilt: 0, det: 0, invk: 0, speed: 0, anim: null, alpha: K.ALPHA };
    const subs = new Set();
    return {
        get: () => snap,
        set(v) { snap = v; subs.forEach(f => f()); },
        subscribe(f) { subs.add(f); return () => subs.delete(f); }
    };
}
