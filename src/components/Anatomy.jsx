import { useState } from 'react';
import KinChain, { CHAIN_COLORS } from './KinChain.jsx';
import { PRESETS } from '../three/otelo.js';
import Icon from './Icon.jsx';

/* the part in the 3D model of the site: the part in colour, the rest of the robot as glass */
function Part3D({ id, name }) {
    return (
        <div className="mb-3 aspect-[16/10] overflow-hidden rounded-lg border border-line bg-[radial-gradient(ellipse_at_50%_45%,#2a3340,#12161c)]">
            <img src={`/img/parts/${id}.webp`} alt={name} loading="lazy" width="640" height="400" className="h-full w-full object-cover" />
        </div>
    );
}

/* Every part of OTELO 1, sorted by its job: actuators move, sensors measure, the control
   board links them, the structure carries everything. Hover a part: its joint lights up on
   the kinematic chain. "See in 3D" jumps to its layer in the CAD model above.
   j = joint index (0..5) or -1 when it concerns the whole chain; layer = BUILD_STEPS id. */
const GROUPS = [
    {
        id: 'act', icon: 'zap', color: '#f59e0b',
        name: ['Actuators', 'Actionneurs'],
        what: ['They move the robot: one motor per joint, 6 in all.', 'Ils font bouger le robot : un moteur par articulation, 6 en tout.'],
        items: [
            { j: 0, layer: 'drives', img: 'p1', name: ['P1 motor', 'Moteur de P1'], kind: ['Stepper motor + lead screw', 'Moteur pas à pas + vis'], role: ['Slides the probe along x (±25 mm).', 'Fait glisser la sonde selon x (±25 mm).'] },
            { j: 1, layer: 'drives', img: 'p2', name: ['P2 motor', 'Moteur de P2'], kind: ['Stepper motor + lead screw', 'Moteur pas à pas + vis'], role: ['Slides the probe along y (±25 mm).', 'Fait glisser la sonde selon y (±25 mm).'] },
            { j: 2, layer: 'wrist', img: 'r1', name: ['R1 motor', 'Moteur de R1'], kind: ['Direct-drive motor (pink, under the housing)', 'Moteur direct (rose, sous le boîtier)'], role: ['Turns the wrist about the vertical: the direction the probe leans.', 'Tourne le poignet autour de la verticale : la direction où la sonde penche.'] },
            { j: 3, layer: 'wrist', img: 'r2', name: ['R2 motor', 'Moteur de R2'], kind: ['Direct-drive motor (big cylinder)', 'Moteur direct (gros cylindre)'], role: ['Tilts the probe, from 0° to 85.4°.', 'Incline la sonde, de 0° à 85,4°.'] },
            { j: 4, layer: 'wrist', img: 'r3', name: ['R3 motor', 'Moteur de R3'], kind: ['Harmonic Drive motor + reducer', 'Moteur Harmonic Drive + réducteur'], role: ['Spins the probe on its axis: turns the image plane.', 'Fait tourner la sonde sur son axe : tourne le plan de coupe.'] },
            { j: 5, layer: 'probe', img: 'p3', name: ['P3 motor', 'Moteur de P3'], kind: ['Stepper motor', 'Moteur pas à pas'], role: ['Pushes the probe on the skin (3 cm stroke).', 'Appuie la sonde sur la peau (course 3 cm).'] }
        ]
    },
    {
        id: 'sens', icon: 'signal', color: '#22d3ee',
        name: ['Sensors', 'Capteurs'],
        what: ['They measure: where the robot is, how hard it presses, what it sees.', 'Ils mesurent : où est le robot, combien il appuie, ce qu’il voit.'],
        items: [
            { j: 5, layer: 'probe', img: 'force', name: ['Force sensor', 'Capteur d’effort'], kind: ['Under the probe, in the brass cup', 'Sous la sonde, dans le godet en laiton'], role: ['Measures the contact force on the patient: safety, and feedback for the expert.', 'Mesure la force d’appui sur le patient : sécurité, et retour pour l’expert.'] },
            { j: -1, layer: 'drives', img: 'pos', name: ['Position sensors', 'Capteurs de position'], kind: ['Along the slides (shown: their guide shafts); one per joint', 'Le long des glissières (ici : leurs arbres de guidage) ; un par articulation'], role: ['Give q1 … q6. With the forward model (MGD) they give the probe pose.', 'Donnent q1 … q6. Avec le MGD, ils donnent la pose de la sonde.'] },
            { j: 5, layer: 'probe', img: 'probe', name: ['Ultrasound probe', 'Sonde échographique'], kind: ['The main sensor', 'Le capteur principal'], role: ['Makes the image sent live to the expert.', 'Fait l’image envoyée en direct à l’expert.'] }
        ]
    },
    {
        id: 'ctl', icon: 'code', color: '#ef4444',
        name: ['Control', 'Commande'],
        what: ['It links sensors and motors, and talks to the expert station.', 'Elle relie capteurs et moteurs, et parle au poste expert.'],
        items: [
            { j: -1, layer: 'electronics', img: 'board', name: ['Control board', 'Carte de commande'], kind: ['Inside the housing (simplified)', 'Dans le boîtier (simplifié)'], role: ['Reads the sensors, computes the joint values (MGI) and drives the 6 motors.', 'Lit les capteurs, calcule les valeurs articulaires (MGI) et pilote les 6 moteurs.'] },
            { j: -1, layer: 'electronics', img: 'wiring', name: ['Wiring and main cable', 'Câblage et câble principal'], kind: ['Cable gland on the housing', 'Presse-étoupe sur le boîtier'], role: ['Power, motor signals, probe image and force data.', 'Alimentation, signaux moteurs, image de la sonde et effort.'] }
        ]
    },
    {
        id: 'str', icon: 'layers', color: '#94a3b8',
        name: ['Structure', 'Structure'],
        what: ['Parts that do not move by themselves: they hold and guide.', 'Pièces qui ne bougent pas seules : elles portent et guident.'],
        items: [
            { j: -1, layer: 'frame', img: 'ring', name: ['Skin ring', 'Anneau de contact'], kind: ['White ring, held by the assistant', 'Anneau blanc, tenu par l’assistant'], role: ['Rests on the belly. Its centre is the fixed point (RCM).', 'Repose sur le ventre. Son centre est le point fixe (RCM).'] },
            { j: -1, layer: 'frame', img: 'rods', name: ['Rods, feet and handle', 'Tiges, pieds et poignée'], kind: ['3 aluminium rods', '3 tiges en aluminium'], role: ['Hold the housing above the ring.', 'Tiennent le boîtier au-dessus de l’anneau.'] },
            { j: 0, layer: 'plate', img: 'plate', name: ['Base plate and rails', 'Plaque de base et rails'], kind: ['Guides of P1 and P2', 'Guides de P1 et P2'], role: ['Keep the slides straight.', 'Gardent les glissières bien droites.'] },
            { j: 3, layer: 'wrist', img: 'bracket', name: ['Angled bracket', 'Support coudé'], kind: ['Fixed angle α = 42.7°', 'Angle fixe α = 42,7°'], role: ['Sets the angle between R1, R2 and R3: all three axes meet at the RCM.', 'Fixe l’angle entre R1, R2 et R3 : les trois axes se coupent au RCM.'] },
            { j: 5, layer: 'probe', img: 'cup', name: ['Brass cup', 'Godet en laiton'], kind: ['Probe holder', 'Porte-sonde'], role: ['Holds the probe; the probe slides in it (P3).', 'Tient la sonde, qui coulisse dedans (P3).'] },
            { j: -1, layer: 'shell', img: 'cover', name: ['Cover and top box', 'Capot et boîtier'], kind: ['Green cover', 'Capot vert'], role: ['Closes and protects the inside.', 'Ferme et protège l’intérieur.'] }
        ]
    }
];

const JN = ['P1', 'P2', 'R1', 'R2', 'R3', 'P3'];

export default function Anatomy({ t, lang, onShow }) {
    const L = lang === 'fr' ? 1 : 0;
    const [tab, setTab] = useState('all');
    const [hot, setHot] = useState(null);           // key of the hovered item
    const [hl, setHl] = useState(-1);
    const on = (k, j) => { setHot(k); setHl(j); };
    const off = () => { setHot(null); setHl(-1); };
    const shown = GROUPS.filter(g => tab === 'all' || g.id === tab);

    return (
        <div>
            {/* the loop: what each family does, in order */}
            <ol className="mt-10 grid gap-3 md:grid-cols-4">
                {[GROUPS[3], GROUPS[1], GROUPS[2], GROUPS[0]].map((g, i) => (
                    <li key={g.id} className="relative">
                        <button onClick={() => setTab(tab === g.id ? 'all' : g.id)} aria-pressed={tab === g.id}
                            className={`flex h-full w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${tab === g.id ? 'bg-fg/[0.05]' : 'border-line hover:border-fg/25'}`}
                            style={tab === g.id ? { borderColor: g.color } : undefined}>
                            <span className="grid h-9 w-9 flex-none place-items-center rounded-xl" style={{ color: g.color, background: `color-mix(in srgb, ${g.color} 14%, transparent)` }}><Icon name={g.icon} className="h-4 w-4" /></span>
                            <span>
                                <b className="block font-semibold">{g.name[L]} <span className="font-normal text-mute">({g.items.length})</span></b>
                                <span className="mt-1 block text-[0.85rem] leading-snug text-soft">{g.what[L]}</span>
                            </span>
                        </button>
                        {i < 3 && <Icon name="arrow" className="absolute -right-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-mute max-md:hidden" />}
                    </li>
                ))}
            </ol>
            <p className="mt-3 text-sm text-mute">{t('The structure carries; sensors measure; the board decides; actuators move. Click a family to filter.', 'La structure porte ; les capteurs mesurent ; la carte décide ; les actionneurs bougent. Cliquez une famille pour filtrer.')}</p>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                {/* chain */}
                <div className="lg:sticky lg:top-24 lg:self-start">
                    <div className="box p-4">
                        <div className="aspect-[4/3.4]">
                            <KinChain q={PRESETS.report} hl={hl} onHover={j => setHl(j)} t={t} />
                        </div>
                        <p className="mt-2 text-center text-[0.82rem] text-mute">{hl >= 0 ? <>{t('Joint', 'Articulation')} <b style={{ color: CHAIN_COLORS[hl] }}>{JN[hl]}</b></> : t('Hover a part: its joint lights up here.', 'Survolez une pièce : son articulation s’allume ici.')}</p>
                    </div>
                </div>

                {/* parts */}
                <div className="space-y-8">
                    <div className="flex flex-wrap gap-2">
                        {[['all', ['All', 'Tout']], ...GROUPS.map(g => [g.id, g.name])].map(([id, n]) => (
                            <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id}
                                className={`rounded-full px-3.5 py-1.5 text-[0.82rem] font-medium transition-colors ${tab === id ? 'bg-cyan text-on-accent' : 'border border-line text-soft hover:text-fg'}`}>{n[L]}</button>
                        ))}
                    </div>
                    {shown.map(g => (
                        <section key={g.id}>
                            <h3 className="flex items-center gap-2.5 font-display text-xl font-semibold">
                                <span className="h-3 w-3 rounded-full" style={{ background: g.color }} />{g.name[L]}
                            </h3>
                            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                                {g.items.map((it, k) => {
                                    const key = g.id + k;
                                    const c = it.j >= 0 ? CHAIN_COLORS[it.j] : null;
                                    return (
                                        <li key={key} tabIndex={0} onMouseEnter={() => on(key, it.j)} onMouseLeave={off} onFocus={() => on(key, it.j)} onBlur={off}
                                            className={`flex flex-col rounded-xl border p-4 transition-colors ${hot === key ? 'bg-fg/[0.05]' : 'border-line bg-fg/[0.02]'}`}
                                            style={{ borderLeft: `3px solid ${g.color}`, ...(hot === key ? { borderColor: g.color } : {}) }}>
                                            <Part3D id={it.img} name={it.name[L]} />
                                            <div className="flex items-start justify-between gap-2">
                                                <strong className="font-semibold text-fg">{it.name[L]}</strong>
                                                <span className="mono flex-none rounded-md px-2 py-0.5 text-[0.72rem] font-semibold"
                                                    style={c ? { color: c, background: `color-mix(in srgb, ${c} 14%, transparent)` } : { color: 'var(--color-mute)', border: '1px solid var(--color-line)' }}>
                                                    {it.j >= 0 ? JN[it.j] : t('whole robot', 'tout le robot')}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-[0.8rem] text-mute">{it.kind[L]}</p>
                                            <p className="mt-2 flex-1 text-[0.9rem] leading-relaxed text-soft">{it.role[L]}</p>
                                            <button onClick={() => onShow(it.layer)} className="mt-3 inline-flex items-center gap-1.5 self-start text-[0.82rem] font-medium text-cyan hover:underline">
                                                <Icon name="cube" className="h-3.5 w-3.5" />{t('See it in 3D', 'Voir dans la 3D')}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    ))}
                    <p className="text-sm text-mute">{t('Images: the 3D model of this site, the part in colour and the rest of the robot as glass. Motors, board and sensors are simplified in the model.', 'Images : le modèle 3D du site, la pièce en couleur et le reste du robot en transparence. Moteurs, carte et capteurs sont simplifiés dans le modèle.')}</p>
                </div>
            </div>
        </div>
    );
}
