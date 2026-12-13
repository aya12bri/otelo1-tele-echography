/* the site in 4 sections; pages in reading order (menu + "next page" link) */
export const GROUPS = [
    { to: '/', icon: 'play', en: 'Home', fr: 'Accueil' },
    { to: '/otelo', icon: 'robot', en: 'OTELO 1', fr: 'OTELO 1' },
    { to: '/how', icon: 'sliders', en: 'How it works', fr: 'Fonctionnement' },
    { to: '/mission', icon: 'island', en: 'Simulation', fr: 'Simulation' },
    { to: '/build', icon: 'wrench', en: 'Inside', fr: 'Composants' },
    { to: '/lab', icon: 'move', en: 'Try it', fr: 'Essayer' }
];
export const PAGES = [
    { to: '/', group: '/', icon: 'play', en: 'Home', fr: 'Accueil', den: 'Start here', dfr: 'Commencez ici' },
    { to: '/otelo', group: '/otelo', icon: 'robot', en: 'What is OTELO 1?', fr: 'C’est quoi OTELO 1 ?', den: 'The idea, for whom', dfr: 'L’idée, pour qui' },
    { to: '/how', group: '/how', icon: 'sliders', en: 'How it works', fr: 'Comment ça marche', den: '3 translations, 3 rotations', dfr: '3 translations, 3 rotations' },
    { to: '/mission', group: '/mission', icon: 'island', en: 'Remote exam', fr: 'Examen à distance', den: 'A full exam, step by step', dfr: 'Un examen complet, pas à pas' },
    { to: '/build', group: '/build', icon: 'wrench', en: 'Parts in 3D', fr: 'Pièces en 3D', den: 'Taken apart, layer by layer', dfr: 'Démonté, couche par couche' },
    { to: '/robot', group: '/build', icon: 'camera', en: 'Real photos', fr: 'Vraies photos', den: 'The robot in the lab', dfr: 'Le robot au labo' },
    { to: '/lab', group: '/lab', icon: 'move', en: 'Move it', fr: 'Le bouger', den: 'All 6 motors', dfr: 'Les 6 moteurs' },
    { to: '/singularity', group: '/lab', icon: 'alert', en: 'Singularity', fr: 'Singularité', den: 'Where it gets stuck', dfr: 'Là où il bloque' }
];
export const groupOf = path => (PAGES.find(p => p.to === path) || {}).group;
