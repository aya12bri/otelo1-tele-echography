/* Assembly layers of the OTELO 1 model, in a logical build order (illustrative: the real factory order may differ).
   ex = exploded offset, fly = where the layer flies in from (robot frame, mm, z up). */
export const BUILD_STEPS = [
    {
        id: 'frame', color: 'var(--color-teal)', ex: [0, 0, 0], fly: [0, 0, 260],
        en: ['Frame and skin ring', 'The white ring rests on the patient’s skin, around the point to examine. Three aluminium rods with feet hold the robot above it, and side arms give the assistant something to hold.'],
        fr: ['Châssis et anneau', 'L’anneau blanc repose sur la peau du patient, autour du point à examiner. Trois tiges en aluminium avec leurs pieds tiennent le robot au-dessus, et des bras latéraux permettent à l’assistant de le tenir.'],
        parts: [['Skin ring', 'Anneau de contact'], ['3 aluminium rods + feet', '3 tiges alu + pieds'], ['Side arms and handle', 'Bras latéraux et poignée']]
    },
    {
        id: 'plate', color: 'var(--color-sky)', ex: [0, 0, 150], fly: [0, 0, 260],
        en: ['Base plate and rails', 'A plate closes the bottom of the housing. Under it, two steel rails guide the first linear axis.'],
        fr: ['Plaque de base et rails', 'Une plaque ferme le bas du boîtier. En dessous, deux rails en acier guident le premier axe linéaire.'],
        parts: [['Base plate', 'Plaque de base'], ['2 guide rails', '2 rails de guidage']]
    },
    {
        id: 'stage', color: 'var(--color-cyan)', ex: [0, 0, 70], fly: [0, 0, 220],
        en: ['Linear stage: P1 and P2', 'Carriage P1 slides along x and carriage P2 along y, ±25 mm each in the model. Together they choose where the probe touches the skin. The stator of R1 hangs under P2.'],
        fr: ['Table linéaire : P1 et P2', 'Le chariot P1 glisse selon x et le chariot P2 selon y, ±25 mm chacun dans le modèle. Ensemble, ils choisissent où la sonde touche la peau. Le stator de R1 est suspendu sous P2.'],
        parts: [['P1 carriage + rails', 'Chariot P1 + rails'], ['P2 carriage', 'Chariot P2'], ['R1 stator', 'Stator de R1']]
    },
    {
        id: 'wrist', color: 'var(--color-violet)', ex: [0, 0, -270], fly: [0, 0, -220],
        en: ['Spherical wrist: R1, R2, R3', 'R1 turns the whole wrist about the vertical axis. An angled bracket holds R2 at α = 42.7° from R1, and R2 carries the R3 ring at the same angle. The three axes always cross at one point on the skin.'],
        fr: ['Poignet sphérique : R1, R2, R3', 'R1 fait tourner tout le poignet autour de l’axe vertical. Un support coudé tient R2 à α = 42,7° de R1, et R2 porte l’anneau de R3 au même angle. Les trois axes se croisent toujours en un point de la peau.'],
        parts: [['R1 flange and angled bracket', 'Bride R1 et support coudé'], ['R2 motor', 'Moteur R2'], ['R3 ring and reducer', 'Anneau R3 et réducteur']]
    },
    {
        id: 'probe', color: 'var(--color-orange)', ex: [0, 0, -450], fly: [0, 0, -220],
        en: ['Probe holder and probe: P3', 'A brass cup holds the ultrasound probe and turns with R3. P3 slides the probe along its own axis (−10 to +20 mm in the model) to set how hard it presses, measured by a force sensor.'],
        fr: ['Porte-sonde et sonde : P3', 'Une coupelle en laiton tient la sonde échographique et tourne avec R3. P3 fait glisser la sonde le long de son axe (−10 à +20 mm dans le modèle) pour régler l’appui, mesuré par un capteur d’effort.'],
        parts: [['Brass cup', 'Coupelle en laiton'], ['Force sensor', 'Capteur d’effort'], ['Ultrasound probe', 'Sonde échographique']]
    },
    {
        id: 'drives', color: 'var(--color-amber)', ex: [0, 0, 250], fly: [0, 0, 220], inside: true,
        en: ['Drives (inside, simplified)', 'Inside the housing sit the drives of the linear axes. Translations use stepper motors and lead screws; rotations use direct-drive motors. The layout shown here is simplified.'],
        fr: ['Motorisation (intérieur, simplifié)', 'À l’intérieur du boîtier se trouvent les moteurs des axes linéaires. Les translations utilisent des moteurs pas à pas et des vis à billes ; les rotations, des moteurs à entraînement direct. La disposition montrée ici est simplifiée.'],
        parts: [['2 stepper motors', '2 moteurs pas à pas'], ['Lead screws + nuts', 'Vis + écrous'], ['Guide shafts', 'Arbres de guidage']]
    },
    {
        id: 'electronics', color: 'var(--color-danger)', ex: [0, 0, 350], fly: [0, 0, 220], inside: true,
        en: ['Electronics and cables (simplified)', 'A control board drives the motors and reads the sensors. Cables run to each motor and to the probe, then leave through the gland in one main cable to the control unit.'],
        fr: ['Électronique et câbles (simplifié)', 'Une carte de commande pilote les moteurs et lit les capteurs. Des câbles vont à chaque moteur et à la sonde, puis sortent par le presse-étoupe en un câble principal vers l’unité de commande.'],
        parts: [['Control board', 'Carte de commande'], ['Motor and probe wiring', 'Câblage moteurs et sonde'], ['Cable gland + main cable', 'Presse-étoupe + câble principal']]
    },
    {
        id: 'shell', color: 'var(--color-teal)', ex: [0, 0, 480], fly: [0, 0, 260],
        en: ['Cover and label', 'The green cover, the top box and the screws close the housing and protect everything inside. Use “See inside” to make it transparent again.'],
        fr: ['Capot et étiquette', 'Le capot vert, le boîtier supérieur et les vis ferment le boîtier et protègent l’intérieur. Utilisez « Voir l’intérieur » pour le rendre transparent.'],
        parts: [['Green cover', 'Capot vert'], ['Top box', 'Boîtier supérieur'], ['Screws and label', 'Vis et étiquette']]
    }
];
