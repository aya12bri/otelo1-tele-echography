/* Annotated photos of the real robot: markers in % of the picture, j = joint shown in the 3D lab */
export const PHOTOS = [
    {
        id: 'front', src: 'assets/img/photo-front', w: 1100, h: 1467,
        title: { en: 'The whole robot, held by its handles', fr: 'Le robot entier, tenu par ses poignées' },
        text: {
            en: 'This is how the assistant holds OTELO 1 on the patient: one hand on each rod, the white ring resting on the skin. Everything that moves is under the green housing.',
            fr: 'C’est ainsi que l’assistant tient OTELO 1 sur le patient : une main sur chaque tige, l’anneau blanc posé sur la peau. Tout ce qui bouge est sous le boîtier vert.'
        },
        spots: [
            { x: 55, y: 37, en: ['Housing', 'Pale green box that contains the two slides P1 and P2 (positioning module), close to the base to reduce inertia.'], fr: ['Boîtier', 'Boîte vert pâle qui contient les deux glissières P1 et P2 (module de positionnement), près de la base pour réduire l’inertie.'] },
            { x: 71, y: 29, en: ['Cable gland', 'Metal gland where the single cable enters: power for the six motors and all the sensor signals.'], fr: ['Presse-étoupe', 'Presse-étoupe métallique où entre le câble unique : alimentation des six moteurs et tous les signaux capteurs.'] },
            { x: 22, y: 30, en: ['Braided cable', 'The thick black cable goes to the control cabinet; the robot itself stays light.'], fr: ['Câble tressé', 'Le gros câble noir va vers l’armoire de commande ; le robot lui-même reste léger.'] },
            { x: 46, y: 47, j: 2, en: ['R1 motor', 'Pink anodised motor under the housing: turns the whole wrist about the vertical axis (q₃).'], fr: ['Moteur R1', 'Moteur anodisé rose sous le boîtier : fait tourner tout le poignet autour de l’axe vertical (q₃).'] },
            { x: 51, y: 53, j: 2, en: ['L-bracket', 'Rigid link of the R1 body; it holds the R2 motor at the angle α from the vertical.'], fr: ['Équerre', 'Corps rigide de R1 ; il tient le moteur R2 à l’angle α de la verticale.'] },
            { x: 60, y: 60, j: 3, en: ['R2 motor', 'The big cylinder. Its axis points at the contact point; it sets the tilt of the probe (q₄).'], fr: ['Moteur R2', 'Le gros cylindre. Son axe vise le point de contact ; il règle l’inclinaison de la sonde (q₄).'] },
            { x: 61, y: 72, j: 4, en: ['Harmonic Drive motor', 'Small motor with a blue label, parallel to the probe axis, next to the holder.'], fr: ['Moteur Harmonic Drive', 'Petit moteur à étiquette bleue, parallèle à l’axe de la sonde, à côté du support.'] },
            { x: 67, y: 79, j: 5, en: ['Brass probe holder', 'The ultrasound probe slides into this brass cup; it turns about the probe axis (R3) and moves along it (P3).'], fr: ['Support de sonde en laiton', 'La sonde d’échographie se glisse dans ce godet en laiton ; il tourne autour de l’axe de la sonde (R3) et se déplace le long (P3).'] },
            { x: 41, y: 87, en: ['White ring', 'Plastic ring placed on the skin around the contact point; the three rods and struts hold the robot on it.'], fr: ['Anneau blanc', 'Anneau en plastique posé sur la peau autour du point de contact ; les trois tiges et entretoises y tiennent le robot.'] },
            { x: 8, y: 40, en: ['Handle rods', 'Three vertical rods: the non-specialist assistant holds the robot by them.'], fr: ['Tiges-poignées', 'Trois tiges verticales : l’assistant non spécialiste tient le robot par elles.'] }
        ]
    },
    {
        id: 'side', src: 'assets/img/photo-side', w: 1200, h: 887,
        title: { en: 'Side view on the lab table', fr: 'Vue de côté sur la table du labo' },
        text: {
            en: 'Seen from the side, the spherical wrist is easy to read: R1 vertical under the housing, R2 tilted, and the probe holder pointing down to the centre of the white ring, where all three axes meet.',
            fr: 'Vu de côté, le poignet sphérique se lit facilement : R1 vertical sous le boîtier, R2 incliné, et le support de sonde qui vise le centre de l’anneau blanc, où les trois axes se rejoignent.'
        },
        spots: [
            { x: 61, y: 28, en: ['Label', '“ROBOT • OTELO Robot with its cable”: the original lab label.'], fr: ['Étiquette', '« ROBOT • OTELO Robot with its cable » : l’étiquette d’origine du labo.'] },
            { x: 62, y: 18, en: ['Cable gland', 'The cable leaves from the top of the housing.'], fr: ['Presse-étoupe', 'Le câble sort par le dessus du boîtier.'] },
            { x: 43, y: 64, j: 4, en: ['Probe holder and wrist', 'Brass cup tilted by R2: the probe would sit inside and point at the ring centre.'], fr: ['Support et poignet', 'Godet en laiton incliné par R2 : la sonde s’y loge et vise le centre de l’anneau.'] },
            { x: 51, y: 74, en: ['Contact point (RCM)', 'Centre of the ring, on the skin: the remote centre of motion.'], fr: ['Point de contact (RCM)', 'Centre de l’anneau, sur la peau : le centre de rotation déporté.'] },
            { x: 57, y: 79, en: ['Connector', 'Round multi-pin connector between the robot cable and the extension.'], fr: ['Connecteur', 'Connecteur rond multibroche entre le câble du robot et la rallonge.'] },
            { x: 75, y: 42, en: ['Rod and strut', 'Each rod ends in an angled strut fixed to the ring.'], fr: ['Tige et entretoise', 'Chaque tige se termine par une entretoise inclinée fixée à l’anneau.'] }
        ]
    },
    {
        id: 'inside', src: 'assets/img/photo-inside', w: 973, h: 1000,
        title: { en: 'Inside the housing (cover removed)', fr: 'Dans le boîtier (capot retiré)' },
        text: {
            en: 'With the housing turned over, you see the positioning module: guide shafts, a lead screw, a linear position sensor and the wiring. These are the prismatic joints P1 and P2.',
            fr: 'Boîtier retourné, on voit le module de positionnement : arbres de guidage, vis, capteur de position linéaire et câblage. Ce sont les articulations prismatiques P1 et P2.'
        },
        spots: [
            { x: 24, y: 35, en: ['Position sensor', 'Cylindrical Sensorex sensor along a slide: it measures the position of the carriage.'], fr: ['Capteur de position', 'Capteur cylindrique Sensorex le long d’une glissière : il mesure la position du chariot.'] },
            { x: 21, y: 42, j: 0, en: ['Lead screw', 'Threaded rod turned by a stepper motor: it converts rotation into the translation of the slide.'], fr: ['Vis', 'Tige filetée entraînée par un moteur pas à pas : elle transforme la rotation en translation de la glissière.'] },
            { x: 58, y: 22, en: ['Guide shaft', 'Polished steel shaft (“Made in France”) that guides the carriage.'], fr: ['Arbre de guidage', 'Arbre en acier poli (« Made in France ») qui guide le chariot.'] },
            { x: 65, y: 52, j: 1, en: ['Carriage frame', 'Pink anodised frame of the second slide, perpendicular to the first one.'], fr: ['Cadre du chariot', 'Cadre anodisé rose de la seconde glissière, perpendiculaire à la première.'] },
            { x: 13, y: 59, en: ['Connections', 'Terminal block and wires for the motors and sensors.'], fr: ['Connexions', 'Bornier et fils des moteurs et des capteurs.'] },
            { x: 55, y: 69, en: ['Cable sleeve', 'Grey braided sleeve carrying the wires down to the wrist motors.'], fr: ['Gaine', 'Gaine tressée grise qui descend les fils vers les moteurs du poignet.'] }
        ]
    },
    {
        id: 'motor', src: 'assets/img/photo-motor', w: 1100, h: 1467,
        title: { en: 'Close-up of the wrist', fr: 'Gros plan sur le poignet' },
        text: {
            en: 'Under the big R2 cylinder, a Harmonic Drive Systems motor (made in Japan) is mounted parallel to the probe axis. Harmonic gearing gives almost no backlash, which matters for precise probe orientation.',
            fr: 'Sous le gros cylindre R2, un moteur Harmonic Drive Systems (fabriqué au Japon) est monté parallèlement à l’axe de la sonde. Un réducteur harmonique n’a presque pas de jeu, ce qui compte pour orienter précisément la sonde.'
        },
        spots: [
            { x: 47, y: 24, j: 3, en: ['R2 motor', 'The large brushed-aluminium cylinder.'], fr: ['Moteur R2', 'Le grand cylindre en aluminium brossé.'] },
            { x: 56, y: 58, j: 4, en: ['Harmonic Drive motor', 'Blue label “Harmonic Drive … 5502-E050AL”.'], fr: ['Moteur Harmonic Drive', 'Étiquette bleue « Harmonic Drive … 5502-E050AL ».'] },
            { x: 18, y: 66, j: 4, en: ['R3 housing', 'Rounded pink housing around the probe axis.'], fr: ['Carter R3', 'Carter rose arrondi autour de l’axe de la sonde.'] },
            { x: 58, y: 89, en: ['Strut', 'Aluminium strut of the support, going down to the ring.'], fr: ['Entretoise', 'Entretoise en aluminium du support, qui descend vers l’anneau.'] }
        ]
    },
    {
        id: 'label', src: 'assets/img/photo-label', w: 1100, h: 1467,
        title: { en: 'Top of the housing', fr: 'Dessus du boîtier' },
        text: {
            en: 'The cable gland, the original label and the wires running from the base plate to the motors.',
            fr: 'Le presse-étoupe, l’étiquette d’origine et les fils qui vont de la plaque de base aux moteurs.'
        },
        spots: [
            { x: 48, y: 43, en: ['Label', 'Original label of the lab.'], fr: ['Étiquette', 'Étiquette d’origine du labo.'] },
            { x: 60, y: 31, en: ['Cable gland', 'Threaded metal gland.'], fr: ['Presse-étoupe', 'Presse-étoupe métallique fileté.'] },
            { x: 45, y: 62, en: ['Motor wires', 'White wires going down to the R1 and R2 motors.'], fr: ['Fils moteurs', 'Fils blancs qui descendent vers les moteurs R1 et R2.'] },
            { x: 71, y: 62, en: ['Handle rod', 'One of the three rods held by the assistant.'], fr: ['Tige-poignée', 'Une des trois tiges tenues par l’assistant.'] }
        ]
    }
];
