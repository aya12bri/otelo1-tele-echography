/* the site in 4 sections; pages in reading order (menu + "next page" link) */
export const GROUPS = [
    { to: '/mission', icon: 'island', en: 'Simulation', fr: 'Simulation' },
    { to: '/build', icon: 'wrench', en: 'The robot', fr: 'Le robot' },
    { to: '/lab', icon: 'cube', en: 'Try it', fr: 'Essayer' },
    { to: '/learn', icon: 'book', en: 'Learn', fr: 'Comprendre' }
];
export const PAGES = [
    { to: '/', group: null, icon: 'play', en: 'Story', fr: 'Histoire', den: 'The robot in one scroll', dfr: 'Le robot en un défilement' },
    { to: '/mission', group: '/mission', icon: 'island', en: 'Remote exam', fr: 'Examen à distance', den: 'Watch it in 3D', dfr: 'À voir en 3D' },
    { to: '/build', group: '/build', icon: 'wrench', en: 'Parts', fr: 'Pièces', den: 'Exploded 3D model', dfr: 'Modèle 3D éclaté' },
    { to: '/robot', group: '/build', icon: 'camera', en: 'Real photos', fr: 'Vraies photos', den: 'The robot in the lab', dfr: 'Le robot au labo' },
    { to: '/lab', group: '/lab', icon: 'cube', en: '3D Lab', fr: 'Labo 3D', den: 'Drive the 6 motors', dfr: 'Pilotez les 6 moteurs' },
    { to: '/singularity', group: '/lab', icon: 'alert', en: 'Weak spot', fr: 'Point faible', den: 'Where it gets stuck', dfr: 'Là où il bloque' },
    { to: '/learn', group: '/learn', icon: 'book', en: 'Explanation', fr: 'Explication', den: 'Beginner to engineer', dfr: 'Du débutant à l’ingénieur' },
    { to: '/quiz', group: '/learn', icon: 'trophy', en: 'Quiz', fr: 'Quiz', den: '10 questions', dfr: '10 questions' }
];
export const groupOf = path => (PAGES.find(p => p.to === path) || {}).group;
