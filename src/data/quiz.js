/* The 10 quiz questions (a = index of the right answer) */
const p = (en, fr) => ({ en, fr });
export const Q = [
    {
        topic: p('The idea', 'L’idée'),
        q: p('What does OTELO 1 make possible?', 'Que permet OTELO 1 ?'),
        opts: [
            p('A doctor performs an ultrasound exam on a patient who is far away', 'Un médecin fait une échographie à un patient éloigné'),
            p('A patient scans themselves with no one else involved', 'Un patient s’examine seul, sans personne d’autre'),
            p('A surgeon operates on a patient from another city', 'Un chirurgien opère un patient depuis une autre ville'),
            p('A robot makes the diagnosis automatically', 'Un robot fait le diagnostic automatiquement')
        ],
        a: 0,
        why: p('The expert moves a fake probe in the hospital; the robot, held on the patient by an assistant, copies the gesture with the real probe. The expert still reads the images and makes the diagnosis.', 'L’expert bouge une fausse sonde à l’hôpital ; le robot, maintenu sur le patient par un assistant, copie le geste avec la vraie sonde. C’est toujours l’expert qui lit les images et pose le diagnostic.')
    },
    {
        topic: p('Anatomy', 'Anatomie'),
        q: p('How many motors (degrees of freedom) does OTELO 1 have?', 'Combien de moteurs (degrés de liberté) a OTELO 1 ?'),
        opts: [p('3', '3'), p('4', '4'), p('6', '6'), p('7', '7')],
        a: 2,
        why: p('6: three slides (P1, P2, P3) and three rotations (R1, R2, R3). Its ancestor TERESA had 4, and the MELODY robot has 3.', '6 : trois glissières (P1, P2, P3) et trois rotations (R1, R2, R3). Son ancêtre TERESA en avait 4, et le robot MELODY en a 3.')
    },
    {
        topic: p('Anatomy', 'Anatomie'),
        q: p('Which joints choose WHERE the probe touches the skin?', 'Quelles articulations choisissent OÙ la sonde touche la peau ?'),
        opts: [p('R1 and R2', 'R1 et R2'), p('P1 and P2', 'P1 et P2'), p('R3 and P3', 'R3 et P3'), p('Only P3', 'Seulement P3')],
        a: 1,
        why: p('P1 and P2 are two horizontal slides (5 cm each, along x and y) at the top of the robot. They move the whole wrist, and therefore the contact point.', 'P1 et P2 sont deux glissières horizontales (5 cm chacune, selon x et y) en haut du robot. Elles déplacent tout le poignet, donc le point de contact.')
    },
    {
        topic: p('Anatomy', 'Anatomie'),
        q: p('Which single joint sets how much the probe is tilted?', 'Quelle articulation fixe à elle seule l’inclinaison de la sonde ?'),
        opts: [p('R1', 'R1'), p('R2', 'R2'), p('R3', 'R3'), p('P3', 'P3')],
        a: 1,
        why: p('The tilt depends only on R2: cos θ = cos²α − sin²α · cos q₄. R1 chooses the direction of the lean and R3 turns the image plane.', 'L’inclinaison ne dépend que de R2 : cos θ = cos²α − sin²α · cos q₄. R1 choisit la direction et R3 tourne le plan de coupe.')
    },
    {
        topic: p('Anatomy', 'Anatomie'),
        q: p('What does R3 do?', 'À quoi sert R3 ?'),
        opts: [
            p('It pushes the probe into the skin', 'Il enfonce la sonde dans la peau'),
            p('It spins the probe about its own axis, which turns the image plane', 'Il fait tourner la sonde sur elle-même, ce qui tourne le plan de coupe'),
            p('It moves the whole robot sideways', 'Il déplace tout le robot latéralement'),
            p('It tilts the probe up to 85°', 'Il incline la sonde jusqu’à 85°')
        ],
        a: 1,
        why: p('Doctors rotate the probe to see an organ lengthwise or crosswise. R3 does that; P3 is the joint that pushes.', 'Les médecins tournent la sonde pour voir un organe en long ou en travers. C’est le rôle de R3 ; c’est P3 qui appuie.')
    },
    {
        topic: p('The clever trick', 'L’astuce'),
        q: p('What is special about the three rotation axes R1, R2 and R3?', 'Qu’ont de particulier les trois axes de rotation R1, R2 et R3 ?'),
        opts: [
            p('They are parallel', 'Ils sont parallèles'),
            p('They are all horizontal', 'Ils sont tous horizontaux'),
            p('They all cross at one point on the skin', 'Ils se croisent tous en un point de la peau'),
            p('They never cross', 'Ils ne se croisent jamais')
        ],
        a: 2,
        why: p('They form a spherical wrist with a remote centre of motion (RCM) on the skin: the probe pivots about the contact point without moving it, like the sonographer’s hand.', 'Ils forment un poignet sphérique avec un centre de rotation déporté (RCM) sur la peau : la sonde pivote autour du point de contact sans le déplacer, comme la main de l’échographiste.')
    },
    {
        topic: p('Design', 'Conception'),
        q: p('What is the angle α = 42.7°?', 'Qu’est-ce que l’angle α = 42,7° ?'),
        opts: [
            p('A motor angle that changes during the exam', 'Un angle moteur qui change pendant l’examen'),
            p('The fixed angle between the wrist axes, chosen by optimisation', 'L’angle fixe entre les axes du poignet, choisi par optimisation'),
            p('The maximum tilt of the probe', 'L’inclinaison maximale de la sonde'),
            p('The angle of the patient on the table', 'L’angle du patient sur la table')
        ],
        a: 1,
        why: p('α is a shape of the metal, not a motor. Researchers chose it to keep the wrist well conditioned. The maximum tilt is 2α = 85.4°.', 'α est une forme du métal, pas un moteur. Les chercheurs l’ont choisi pour que le poignet reste bien conditionné. L’inclinaison maximale vaut 2α = 85,4°.')
    },
    {
        topic: p('Singularity', 'Singularité'),
        q: p('When is OTELO 1 in its central singularity?', 'Quand OTELO 1 est-il dans sa singularité centrale ?'),
        opts: [
            p('When the probe is perpendicular to the skin', 'Quand la sonde est perpendiculaire à la peau'),
            p('When the probe is tilted at its maximum, 85.4°', 'Quand la sonde est inclinée au maximum, 85,4°'),
            p('When the network connection is lost', 'Quand la connexion réseau est perdue'),
            p('When P3 is fully pushed', 'Quand P3 est complètement enfoncé')
        ],
        a: 0,
        why: p('With the probe straight down (q₄ = ±180°), R1 and R3 are aligned and do the same rotation, so one rotation is lost. The maximum tilt is the other one, the peripheral singularity.', 'Sonde verticale (q₄ = ±180°), R1 et R3 sont alignés et font la même rotation : une rotation est perdue. L’inclinaison maximale correspond à l’autre, la singularité périphérique.')
    },
    {
        topic: p('Singularity', 'Singularité'),
        q: p('Close to the central singularity, the doctor makes a small, calm gesture. What happens?', 'Près de la singularité centrale, le médecin fait un petit geste calme. Que se passe-t-il ?'),
        opts: [
            p('Nothing special', 'Rien de spécial'),
            p('The robot stops for safety', 'Le robot s’arrête par sécurité'),
            p('The wrist motors must turn very fast', 'Les moteurs du poignet doivent tourner très vite'),
            p('The probe leaves the skin', 'La sonde quitte la peau')
        ],
        a: 2,
        why: p('For the same 0.1 rad/s gesture, the wrist needs 0.18 rad/s at q₄ = 90° but 11.95 rad/s at 1° from the singularity: about 65 times faster.', 'Pour le même geste de 0,1 rad/s, le poignet a besoin de 0,18 rad/s en q₄ = 90° mais de 11,95 rad/s à 1° de la singularité : environ 65 fois plus vite.')
    },
    {
        topic: p('Teleoperation', 'Téléopération'),
        q: p('Why must the singularity be handled by the robot itself rather than by the remote doctor?', 'Pourquoi la singularité doit-elle être gérée par le robot lui-même plutôt que par le médecin à distance ?'),
        opts: [
            p('Because of the network delay, the doctor would react too late', 'À cause du retard réseau, le médecin réagirait trop tard'),
            p('Because the doctor cannot see the patient', 'Parce que le médecin ne voit pas le patient'),
            p('Because the robot has no motors in the wrist', 'Parce que le robot n’a pas de moteurs au poignet'),
            p('Because it is cheaper', 'Parce que c’est moins cher')
        ],
        a: 0,
        why: p('By satellite a round trip takes about 1 s. A fast, jerky wrist motion happens much quicker than that, so the robot must limit it locally (limit motor speeds, use only R1 or R3 near the vertical, or change the mechanics).', 'Par satellite, un aller-retour prend environ 1 s. Un mouvement rapide et saccadé du poignet est bien plus rapide : le robot doit le limiter localement (limiter les vitesses, n’utiliser que R1 ou R3 près de la verticale, ou changer la mécanique).')
    }
];
