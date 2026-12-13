/* Assembly layers of the OTELO 1 model, in a logical build order (illustrative: the real factory order may differ).
   ex = exploded offset, fly = where the layer flies in from (robot frame, mm, z up). */
export const BUILD_STEPS = [
    {
        id: 'frame', color: 'var(--color-teal)', ex: [0, 0, 0], fly: [0, 0, 260],
        en: ['Frame and skin ring', 'The ring sits on the skin.'],
        fr: ['Cadre et anneau', 'L’anneau repose sur la peau.'],
        parts: [['Skin ring', 'Anneau de contact'], ['3 aluminium rods + feet', '3 tiges alu + pieds'], ['Side arms and handle', 'Bras latéraux et poignée']]
    },
    {
        id: 'plate', color: 'var(--color-sky)', ex: [0, 0, 150], fly: [0, 0, 260],
        en: ['Base plate and rails', 'Rails guide the first slide.'],
        fr: ['Plaque de base et rails', 'Des rails guident la première glissière.'],
        parts: [['Base plate', 'Plaque de base'], ['2 guide rails', '2 rails de guidage']]
    },
    {
        id: 'stage', color: 'var(--color-cyan)', ex: [0, 0, 70], fly: [0, 0, 220],
        en: ['Slides: P1 and P2', 'Choose where the probe touches.'],
        fr: ['Glissières : P1 et P2', 'Choisissent où la sonde touche.'],
        parts: [['P1 carriage + rails', 'Chariot P1 + rails'], ['P2 carriage', 'Chariot P2'], ['R1 stator', 'Stator de R1']]
    },
    {
        id: 'wrist', color: 'var(--color-violet)', ex: [0, 0, -270], fly: [0, 0, -220],
        en: ['Wrist: R1, R2, R3', 'Three rotations orient the probe.'],
        fr: ['Poignet : R1, R2, R3', 'Trois rotations orientent la sonde.'],
        parts: [['R1 flange and angled bracket', 'Bride R1 et support coudé'], ['R2 motor', 'Moteur R2'], ['R3 ring and reducer', 'Anneau R3 et réducteur']]
    },
    {
        id: 'probe', color: 'var(--color-orange)', ex: [0, 0, -450], fly: [0, 0, -220],
        en: ['Probe and P3', 'P3 pushes the probe on the skin.'],
        fr: ['Sonde et P3', 'P3 appuie la sonde sur la peau.'],
        parts: [['Brass cup', 'Coupelle en laiton'], ['Force sensor', 'Capteur d’effort'], ['Ultrasound probe', 'Sonde échographique']]
    },
    {
        id: 'drives', color: 'var(--color-amber)', ex: [0, 0, 250], fly: [0, 0, 220], inside: true,
        en: ['Motors (simplified)', 'Steppers for slides, direct drives for rotations.'],
        fr: ['Moteurs (simplifiés)', 'Pas-à-pas pour les glissières, moteurs directs pour les rotations.'],
        parts: [['2 stepper motors', '2 moteurs pas à pas'], ['Lead screws + nuts', 'Vis + écrous'], ['Guide shafts', 'Arbres de guidage']]
    },
    {
        id: 'electronics', color: 'var(--color-danger)', ex: [0, 0, 350], fly: [0, 0, 220], inside: true,
        en: ['Electronics (simplified)', 'A board drives the motors.'],
        fr: ['Électronique (simplifiée)', 'Une carte pilote les moteurs.'],
        parts: [['Control board', 'Carte de commande'], ['Motor and probe wiring', 'Câblage moteurs et sonde'], ['Cable gland + main cable', 'Presse-étoupe + câble principal']]
    },
    {
        id: 'shell', color: 'var(--color-teal)', ex: [0, 0, 480], fly: [0, 0, 260],
        en: ['Cover', 'Closes the housing.'],
        fr: ['Capot', 'Ferme le boîtier.'],
        parts: [['Green cover', 'Capot vert'], ['Top box', 'Boîtier supérieur'], ['Screws and label', 'Vis et étiquette']]
    }
];
