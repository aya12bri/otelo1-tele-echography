# OTELO 1: a tele-echography robot, explained in 3D

**Live site:** https://otelo1.ayabriksine.com

An interactive bilingual (English / French) website about **OTELO 1**, a 6-DOF tele-echography robot (P P R R R P, spherical wrist with a remote centre of motion on the skin). It was built for the Medical Robotics course, M2 MARS / EMINENT, Polytech Orléans – Université d’Orléans.

| Route | What it does |
|---|---|
| `/` | Cinematic scroll story: the 3D robot is scanned in, then each chapter flies the camera to a joint, the RCM, α (X-ray) and the singularity |
| `/mission` | 3D simulation of a remote exam: patient and assistant on an island, expert at a mainland hospital, satellite or 4G/fibre link with live delays, simulated ultrasound image |
| `/build` | The CAD model layer by layer: assembly animation, exploded view, “see inside” cutaway (internals simplified), joint anatomy table |
| `/singularity` | Interactive wrist: distance to the central singularity, live det J, 1/κ and wrist rate, crossing animation, rate chart, the four fixes |
| `/lab` | HUD 3D lab: joint sliders, the doctor’s direction pad (live inverse kinematics), hologram / clinic / bench scenes, overlays, live telemetry (θ, det J, 1/κ, wrist speed, ⁰T₆) |
| `/learn` | The full explanation in two levels (*Beginner* / *Engineer*): DH table, forward and inverse models, Jacobian, singularities, live tables and charts, embedded 3D viewer |
| `/robot` | The real robot: annotated photos linked to the 3D joints |
| `/quiz` | 10 questions, each with an explanation |

Motion: GSAP + ScrollTrigger for the scroll story and reveals, Lenis for smooth scrolling, and a few [React Bits](https://github.com/DavidHDev/react-bits) components in `src/components/bits/` (SplitText, AnimatedContent, SpotlightCard, ShinyText, Magnet; MIT + Commons Clause, licence kept in that folder), wrapped for the site in `src/components/fx.jsx`.

The whole site has a light / dark theme (toggle in the header, follows the system by default) and English / French.

URL parameters for the lab: `?pose=rest|perp|report|max`, `?scene=studio|clinic|bench`, `?anim=exam|pivot|cross`, `?tab=joints|doctor|scene`, `?joint=0..5`.

## Tech

* [Vite](https://vite.dev) + [React 19](https://react.dev) + React Router
* [three.js](https://threejs.org) through [@react-three/fiber](https://r3f.docs.pmnd.rs) and drei; post-processing (N8AO, bloom, chromatic aberration, AgX tone mapping)
* Procedural robot model with a fresnel hologram shader and a clipping-plane scan reveal (`src/three/otelo.js`)
* [GSAP](https://gsap.com) ScrollTrigger + [Lenis](https://lenis.darkroom.engineering) smooth scrolling for the story
* [Tailwind CSS v4](https://tailwindcss.com); Inter, Space Grotesk and JetBrains Mono (self-hosted via Fontsource)
* The kinematics (modified DH, FK, IK, Jacobian) run live in the browser (`src/lib/kin.js`). The MATLAB originals are in `public/docs/`.

## Develop

```bash
npm install
npm run dev
```

## Build and deploy (Cloudflare)

```bash
npm run build
npx wrangler deploy
```

`wrangler.jsonc` serves `./dist` as static assets with single-page-app routing and attaches the custom domain `otelo1.ayabriksine.com` (the `ayabriksine.com` zone must be on the same Cloudflare account). With Git integration, set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.

## Credits

Group report by Souad Elkhataby, Aya Briksine, Sirine Basti, Wijdene Chaftar and Mahmud Shoyeb, supervised by Prof. Pierre Vieyres. Website and 3D model: Aya Briksine. Faces of other students are blurred in the photos.
