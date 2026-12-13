# OTELO 1: a tele-echography robot, explained in 3D

**Live site:** https://otelo1.ayabriksine.com

An interactive bilingual (English / French) website about **OTELO 1**, a 6-DOF tele-echography robot (P P R R R P, spherical wrist with a remote centre of motion on the skin). It was built for the Medical Robotics course, M2 MARS / EMINENT, Polytech Orléans – Université d’Orléans.

| Page | What it does |
|---|---|
| `index.html` | Home: the 3D robot performing an exam, the idea in 4 steps, and where to start |
| `tour.html` | Guided tour in 12 steps for beginners, with the 3D camera following the story |
| `lab.html` | 3D lab: joint sliders, the doctor’s controls (direction pad), presets, animations, clinic or bench scene, live kinematics |
| `learn.html` | The full explanation in two levels (*simple* / *engineer*): DH parameters, forward and inverse kinematics, Jacobian, singularities, interactive charts |
| `robot.html` | The real robot: annotated photos linked to the 3D joints |
| `quiz.html` | 10 questions, each with an explanation |

## Tech

* Plain static site: HTML, CSS and ES modules. **No build step, no dependencies to install.**
* [three.js](https://threejs.org) r160, vendored in `vendor/` (MIT licence, see `vendor/three-LICENSE.txt`).
* The kinematics (modified DH, FK, IK, Jacobian) run live in the browser, in `assets/js/kin.js`. The MATLAB originals are in `assets/docs/`.
* Performance: the 3D renders only when something changes, pauses when off-screen, uses a lighter quality tier on phones, and loads lazily on the home and learn pages.
* Fonts: Inter and Space Grotesk, self-hosted (SIL Open Font License).

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. A server is needed because ES modules do not load from `file://`.

## Deploy on Cloudflare (otelo1.ayabriksine.com)

The site deploys as a Cloudflare Worker with static assets (configured in `wrangler.jsonc`).

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Import a repository** → choose this repo.
2. Leave the build command empty; the deploy command is `npx wrangler deploy`.
3. The `routes` entry in `wrangler.jsonc` attaches the custom domain **otelo1.ayabriksine.com** automatically, as long as `ayabriksine.com` is a zone in the same Cloudflare account. Otherwise, add it under the Worker → **Settings → Domains & Routes → Add → Custom domain**.

Every push to `main` then redeploys the site. `.assetsignore` keeps the README and config files from being served, and `_headers` sets the caching rules.

## Credits

OTELO 1 student team, Medical Robotics, Polytech Orléans. Website: Aya Briksine, [ayabriksine.com](https://ayabriksine.com).
The original OTELO robot comes from the PRISME laboratory (Université d’Orléans) and the European OTELO project. Faces of other students in the photos are blurred.
