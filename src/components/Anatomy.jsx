import { useState } from 'react';
import { CHAIN_COLORS } from './KinChain.jsx';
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
        name: ['Motors', 'Moteurs'],
        what: ['They make the robot move: 6 motors, each does one simple move.', 'Ils font bouger le robot : 6 moteurs, chacun fait un seul mouvement simple.'],
        items: [
            { j: 0, layer: 'drives', img: 'p1', name: ['Left–right motor', 'Moteur gauche–droite'], kind: ['Stepper motor + screw', 'Moteur pas à pas + vis'], role: ['Slides the probe left and right, up to 2.5 cm each way.', 'Fait glisser la sonde à gauche et à droite, jusqu’à 2,5 cm de chaque côté.'] },
            { j: 1, layer: 'drives', img: 'p2', name: ['Forward–back motor', 'Moteur avant–arrière'], kind: ['Stepper motor + screw', 'Moteur pas à pas + vis'], role: ['Slides the probe forward and back, up to 2.5 cm each way.', 'Fait glisser la sonde en avant et en arrière, jusqu’à 2,5 cm de chaque côté.'] },
            { j: 2, layer: 'wrist', img: 'r1', name: ['Turning motor', 'Moteur de rotation'], kind: ['Direct-drive motor, under the housing', 'Moteur direct, sous le boîtier'], role: ['Chooses which side the probe leans to.', 'Choisit de quel côté la sonde penche.'] },
            { j: 3, layer: 'wrist', img: 'r2', name: ['Tilting motor', 'Moteur d’inclinaison'], kind: ['Direct-drive motor (big cylinder)', 'Moteur direct (gros cylindre)'], role: ['Tilts the probe, from straight down to almost flat (85°).', 'Incline la sonde, de tout droit à presque à plat (85°).'] },
            { j: 4, layer: 'wrist', img: 'r3', name: ['Spinning motor', 'Moteur de pivot'], kind: ['Motor + gear reducer', 'Moteur + réducteur'], role: ['Spins the probe on itself, to turn the image.', 'Fait pivoter la sonde sur elle-même, pour tourner l’image.'] },
            { j: 5, layer: 'probe', img: 'p3', name: ['Pressing motor', 'Moteur d’appui'], kind: ['Stepper motor', 'Moteur pas à pas'], role: ['Pushes the probe gently on the skin (up to 3 cm).', 'Appuie doucement la sonde sur la peau (jusqu’à 3 cm).'] }
        ]
    },
    {
        id: 'sens', icon: 'signal', color: '#22d3ee',
        name: ['Sensors', 'Capteurs'],
        what: ['They measure: where the robot is, how hard it presses, and the image.', 'Ils mesurent : où est le robot, combien il appuie, et l’image.'],
        items: [
            { j: 5, layer: 'probe', img: 'force', name: ['Force sensor', 'Capteur d’effort'], kind: ['Under the probe, in the brass cup', 'Sous la sonde, dans le godet en laiton'], role: ['Measures how hard the probe presses, so the patient is never hurt.', 'Mesure la force d’appui, pour ne jamais blesser le patient.'] },
            { j: -1, layer: 'drives', img: 'pos', name: ['Position sensors', 'Capteurs de position'], kind: ['One per motor', 'Un par moteur'], role: ['Tell where each motor is, so the robot always knows where the probe is.', 'Disent où est chaque moteur : le robot sait toujours où est la sonde.'] },
            { j: 5, layer: 'probe', img: 'probe', name: ['Ultrasound probe', 'Sonde échographique'], kind: ['The main sensor', 'Le capteur principal'], role: ['Makes the image sent live to the expert.', 'Fait l’image envoyée en direct à l’expert.'] }
        ]
    },
    {
        id: 'ctl', icon: 'code', color: '#ef4444',
        name: ['Control', 'Commande'],
        what: ['The brain: it gets the doctor’s orders and drives the motors.', 'Le cerveau : il reçoit les ordres du médecin et pilote les moteurs.'],
        items: [
            { j: -1, layer: 'electronics', img: 'board', name: ['Control board', 'Carte de commande'], kind: ['Inside the housing (simplified)', 'Dans le boîtier (simplifié)'], role: ['Reads the sensors, works out how much each motor must move, and drives them.', 'Lit les capteurs, calcule de combien chaque moteur doit bouger, et les pilote.'] },
            { j: -1, layer: 'electronics', img: 'wiring', name: ['Wiring and main cable', 'Câblage et câble principal'], kind: ['Cable gland on the housing', 'Presse-étoupe sur le boîtier'], role: ['Carries power, motor orders, the image and the force.', 'Transporte le courant, les ordres aux moteurs, l’image et la force.'] }
        ]
    },
    {
        id: 'str', icon: 'layers', color: '#94a3b8',
        name: ['Structure', 'Structure'],
        what: ['Parts that do not move by themselves: they hold and guide.', 'Pièces qui ne bougent pas seules : elles portent et guident.'],
        items: [
            { j: -1, layer: 'frame', img: 'ring', name: ['Skin ring', 'Anneau de contact'], kind: ['White ring, held by the assistant', 'Anneau blanc, tenu par l’assistant'], role: ['Sits on the belly. Its centre stays fixed: the probe tip pivots there.', 'Repose sur le ventre. Son centre reste fixe : la pointe de la sonde pivote là.'] },
            { j: -1, layer: 'frame', img: 'rods', name: ['Rods, feet and handle', 'Tiges, pieds et poignée'], kind: ['3 aluminium rods', '3 tiges en aluminium'], role: ['Hold the housing above the ring.', 'Tiennent le boîtier au-dessus de l’anneau.'] },
            { j: 0, layer: 'plate', img: 'plate', name: ['Base plate and rails', 'Plaque de base et rails'], kind: ['Guides for the two sliders', 'Guides des deux glissières'], role: ['Keep the slides straight.', 'Gardent les glissières bien droites.'] },
            { j: 3, layer: 'wrist', img: 'bracket', name: ['Angled bracket', 'Support coudé'], kind: ['Fixed angle of 42.7°', 'Angle fixe de 42,7°'], role: ['Holds the turning motors at the right angle, so the probe tip always stays on the same spot.', 'Tient les moteurs de rotation au bon angle : la pointe de la sonde reste toujours au même endroit.'] },
            { j: 5, layer: 'probe', img: 'cup', name: ['Brass cup', 'Godet en laiton'], kind: ['Probe holder', 'Porte-sonde'], role: ['Holds the probe, which slides in it.', 'Tient la sonde, qui coulisse dedans.'] },
            { j: -1, layer: 'shell', img: 'cover', name: ['Cover and top box', 'Capot et boîtier'], kind: ['Green cover', 'Capot vert'], role: ['Closes and protects the inside.', 'Ferme et protège l’intérieur.'] }
        ]
    }
];

const JN = ['P1', 'P2', 'R1', 'R2', 'R3', 'P3'];

export default function Anatomy({ t, lang, onShow }) {
    const L = lang === 'fr' ? 1 : 0;
    const [tab, setTab] = useState('all');
    const [hot, setHot] = useState(null);           // key of the hovered item
    const on = k => setHot(k);
    const off = () => setHot(null);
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

            <div className="mt-8">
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
                            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {g.items.map((it, k) => {
                                    const key = g.id + k;
                                    const c = it.j >= 0 ? CHAIN_COLORS[it.j] : null;
                                    return (
                                        <li key={key} tabIndex={0} onMouseEnter={() => on(key)} onMouseLeave={off} onFocus={() => on(key)} onBlur={off}
                                            className={`flex flex-col rounded-xl border p-4 transition-colors ${hot === key ? 'bg-fg/[0.05]' : 'border-line bg-fg/[0.02]'}`}
                                            style={{ borderLeft: `3px solid ${g.color}`, ...(hot === key ? { borderColor: g.color } : {}) }}>
                                            <Part3D id={it.img} name={it.name[L]} />
                                            <div className="flex items-start justify-between gap-2">
                                                <strong className="font-semibold text-fg">{it.name[L]}</strong>
                                                <span title={t('Motor name used on the other pages', 'Nom du moteur sur les autres pages')} className="mono flex-none rounded-md px-2 py-0.5 text-[0.72rem] font-semibold"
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
