/* The cinematic tour inside OTELO 1: each stop flies the camera to one part.
   focus = tour groups shown solid (the rest turns to glass); fam = family; c = its colour;
   az/el = camera direction (degrees), k = distance factor, open = cover lifted (0..1). */
export const FAM = {
    mot: { c: '#f59e0b', en: 'Motor', fr: 'Moteur' },
    sen: { c: '#22d3ee', en: 'Sensor', fr: 'Capteur' },
    brain: { c: '#ef4444', en: 'Brain', fr: 'Cerveau' },
    str: { c: '#94a3b8', en: 'Structure', fr: 'Structure' }
};
export const STOPS = [
    { focus: 'all', open: 0, az: 0, el: 20, k: 2.9,
      en: ['This is OTELO 1', 'Scroll to open it and see every part, one by one.'],
      fr: ['Voici OTELO 1', 'Faites défiler pour l’ouvrir et voir chaque pièce, une par une.'] },
    { focus: ['ring', 'frame'], fam: 'str', az: -25, el: 18, k: 3.4,
      en: ['The frame and the skin ring', 'Three legs hold the robot. The white ring sits on the patient’s belly; a helper keeps it in place.'],
      fr: ['Le cadre et l’anneau', 'Trois pieds portent le robot. L’anneau blanc repose sur le ventre du patient ; un aidant le tient en place.'] },
    { focus: ['p1'], fam: 'mot', az: -40, el: 38, k: 4.4,
      en: ['Left–right motor', 'A small motor turns a screw. The screw pushes a slider: the probe moves left or right, up to 2.5 cm each way.'],
      fr: ['Moteur gauche–droite', 'Un petit moteur tourne une vis. La vis pousse une glissière : la sonde va à gauche ou à droite, jusqu’à 2,5 cm.'] },
    { focus: ['p2'], fam: 'mot', az: 40, el: 38, k: 4.4,
      en: ['Forward–back motor', 'Same idea, at a right angle: the probe moves forward or back. Together, the two sliders choose where the probe touches.'],
      fr: ['Moteur avant–arrière', 'Même idée, à angle droit : la sonde avance ou recule. Ensemble, les deux glissières choisissent où la sonde touche.'] },
    { focus: ['r1'], fam: 'mot', az: -10, el: 12, k: 4.6,
      en: ['Turning motor', 'Under the housing, it turns the whole wrist around: it chooses which side the probe leans to.'],
      fr: ['Moteur de rotation', 'Sous le boîtier, il fait tourner tout le poignet : il choisit de quel côté la sonde penche.'] },
    { focus: ['r2'], fam: 'mot', az: 30, el: 10, k: 4.6,
      en: ['Tilting motor', 'The big cylinder. It tilts the probe, from straight down to almost flat.'],
      fr: ['Moteur d’inclinaison', 'Le gros cylindre. Il incline la sonde, de tout droit à presque à plat.'] },
    { focus: ['r3'], fam: 'mot', az: 70, el: 14, k: 4.4,
      en: ['Spinning motor', 'A motor with a gear reducer spins the probe on itself, to turn the ultrasound image.'],
      fr: ['Moteur de pivot', 'Un moteur avec réducteur fait pivoter la sonde sur elle-même, pour tourner l’image.'] },
    { focus: ['force'], fam: 'sen', az: -35, el: 8, k: 6.5, min: 3,
      en: ['Force sensor', 'Inside the brass cup. It measures how hard the probe presses, so the patient is never hurt.'],
      fr: ['Capteur d’effort', 'Dans la coupelle en laiton. Il mesure la force d’appui, pour ne jamais blesser le patient.'] },
    { focus: ['probe'], fam: 'sen', az: 10, el: 6, k: 4.6, min: 3.6,
      en: ['The ultrasound probe', 'The main sensor: it makes the image the doctor sees live. A motor slides it in the cup to press it gently on the skin.'],
      fr: ['La sonde d’échographie', 'Le capteur principal : elle fait l’image que le médecin voit en direct. Un moteur la fait glisser dans la coupelle pour l’appuyer doucement.'] },
    { focus: ['board'], fam: 'brain', az: 15, el: 55, k: 3.8,
      en: ['The control board', 'The brain. It receives the doctor’s orders, reads the sensors and tells each motor how much to move.'],
      fr: ['La carte de commande', 'Le cerveau. Elle reçoit les ordres du médecin, lit les capteurs et dit à chaque moteur de combien bouger.'] },
    { focus: ['wire'], fam: 'brain', az: -60, el: 25, k: 2.7,
      en: ['Wires and main cable', 'They carry power, the orders to the motors, the image and the force, between the robot and the computer.'],
      fr: ['Fils et câble principal', 'Ils transportent le courant, les ordres aux moteurs, l’image et la force, entre le robot et l’ordinateur.'] },
    { focus: 'all', open: 1, az: 25, el: 24, k: 2.9,
      en: ['All together', '6 motors, 2 sensors and one board: everything a doctor’s hand needs, from far away.'],
      fr: ['Tout ensemble', '6 moteurs, 2 capteurs et une carte : tout ce qu’il faut à la main d’un médecin, à distance.'] }
];
STOPS.forEach(s => { s.c = s.fam ? FAM[s.fam].c : '#4de8ff'; });
