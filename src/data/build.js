/* Assembly layers of the OTELO 1 model, in a logical build order (illustrative: the real factory order may differ).
   ex = exploded offset, fly = where the layer flies in from (robot frame, mm, z up). */
export const BUILD_STEPS = [
    {
        id: 'frame', color: 'var(--color-teal)', ex: [0, 0, 0], fly: [0, 0, 260],
        en: ['The frame', 'Three legs and a ring. The ring sits on the patient’s belly.'],
        fr: ['Le cadre', 'Trois pieds et un anneau. L’anneau repose sur le ventre du patient.'],
        parts: [['Skin ring', 'Anneau de contact'], ['3 aluminium rods + feet', '3 tiges alu + pieds'], ['Side arms and handle', 'Bras latéraux et poignée']]
    },
    {
        id: 'plate', color: 'var(--color-sky)', ex: [0, 0, 150], fly: [0, 0, 260],
        en: ['The base plate', 'A flat plate with rails: it carries all the moving parts.'],
        fr: ['La plaque de base', 'Une plaque avec des rails : elle porte toutes les pièces qui bougent.'],
        parts: [['Base plate', 'Plaque de base'], ['2 guide rails', '2 rails de guidage']]
    },
    {
        id: 'stage', color: 'var(--color-cyan)', ex: [0, 0, 70], fly: [0, 0, 220],
        en: ['Two sliders', 'They move the probe left–right and forward–back, to choose where it touches.'],
        fr: ['Deux glissières', 'Elles déplacent la sonde gauche–droite et avant–arrière, pour choisir où elle touche.'],
        parts: [['P1 carriage + rails', 'Chariot P1 + rails'], ['P2 carriage', 'Chariot P2'], ['R1 stator', 'Stator de R1']]
    },
    {
        id: 'wrist', color: 'var(--color-violet)', ex: [0, 0, -270], fly: [0, -380, 0],
        en: ['The wrist', 'Three motors turn and tilt the probe, like a human wrist.'],
        fr: ['Le poignet', 'Trois moteurs tournent et inclinent la sonde, comme un poignet.'],
        parts: [['R1 flange and angled bracket', 'Bride R1 et support coudé'], ['R2 motor', 'Moteur R2'], ['R3 ring and reducer', 'Anneau R3 et réducteur']]
    },
    {
        id: 'probe', color: 'var(--color-orange)', ex: [0, 0, -450], fly: [0, -380, 0],
        en: ['The probe', 'The ultrasound probe. A motor presses it gently on the skin; a sensor checks how hard.'],
        fr: ['La sonde', 'La sonde d’échographie. Un moteur l’appuie doucement sur la peau ; un capteur vérifie la force.'],
        parts: [['Brass cup', 'Coupelle en laiton'], ['Force sensor', 'Capteur d’effort'], ['Ultrasound probe', 'Sonde échographique']]
    },
    {
        id: 'drives', color: 'var(--color-amber)', ex: [0, 0, 250], fly: [0, 0, 220], inside: true,
        en: ['Motors inside', 'Small motors turn screws, and the screws push the sliders.'],
        fr: ['Les moteurs dedans', 'De petits moteurs tournent des vis, et les vis poussent les glissières.'],
        parts: [['2 stepper motors', '2 moteurs pas à pas'], ['Lead screws + nuts', 'Vis + écrous'], ['Guide shafts', 'Arbres de guidage']]
    },
    {
        id: 'electronics', color: 'var(--color-danger)', ex: [0, 0, 350], fly: [0, 0, 220], inside: true,
        en: ['The electronics', 'A board receives the doctor’s orders and drives the motors.'],
        fr: ['L’électronique', 'Une carte reçoit les ordres du médecin et pilote les moteurs.'],
        parts: [['Control board', 'Carte de commande'], ['Motor and probe wiring', 'Câblage moteurs et sonde'], ['Cable gland + main cable', 'Presse-étoupe + câble principal']]
    },
    {
        id: 'shell', color: 'var(--color-teal)', ex: [0, 0, 480], fly: [0, 0, 260],
        en: ['The cover', 'Closes and protects everything inside.'],
        fr: ['Le capot', 'Ferme et protège tout l’intérieur.'],
        parts: [['Green cover', 'Capot vert'], ['Top box', 'Boîtier supérieur'], ['Screws and label', 'Vis et étiquette']]
    }
];
