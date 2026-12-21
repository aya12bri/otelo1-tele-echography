/* the site in 5 sections; pages in reading order (menu + "next page" link) */
export const GROUPS = [
    { to: '/', icon: 'play', en: 'Home', fr: 'Accueil' },
    { to: '/understand', icon: 'clock', en: 'In 2 minutes', fr: 'En 2 minutes' },
    { to: '/mission', icon: 'island', en: 'Simulation', fr: 'Simulation' },
    { to: '/build', icon: 'wrench', en: 'The robot', fr: 'Le robot' },
    { to: '/model', icon: 'move', en: 'Try it', fr: 'Essayer' }
];
export const PAGES = [
    { to: '/', group: '/', icon: 'play', en: 'Home', fr: 'Accueil', den: 'Start here', dfr: 'Commencez ici' },
    { to: '/understand', group: '/understand', icon: 'clock', en: 'Understand in 2 minutes', fr: 'Comprendre en 2 minutes', den: 'The project in 5 short parts', dfr: 'Le projet en 5 courtes parties' },
    { to: '/mission', group: '/mission', icon: 'island', en: 'Simulation', fr: 'Simulation', den: 'A full remote exam, in 12 steps', dfr: 'Un examen à distance complet, en 12 étapes' },
    { to: '/build', group: '/build', icon: 'wrench', en: 'The robot in 3D', fr: 'Le robot en 3D', den: 'Taken apart, layer by layer', dfr: 'Démonté, couche par couche' },
    { to: '/robot', group: '/build', icon: 'camera', en: 'Real photos', fr: 'Vraies photos', den: 'The robot in the lab', dfr: 'Le robot au labo' },
    { to: '/model', group: '/model', icon: 'grid', en: 'Geometric model', fr: 'Modèle géométrique', den: 'DH tables, forward and inverse model', dfr: 'Tableaux DH, MGD et MGI' },
    { to: '/lab', group: '/model', icon: 'move', en: 'Move the robot', fr: 'Bouger le robot', den: 'The 6 motors, in the exam room', dfr: 'Les 6 moteurs, dans la salle d’examen' },
    { to: '/singularity', group: '/model', icon: 'alert', en: 'Singularity', fr: 'Singularité', den: 'Where it gets stuck', dfr: 'Là où il bloque' }
];
export const groupOf = path => (PAGES.find(p => p.to === path) || {}).group;
