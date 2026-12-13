/* every page of the site, in reading order (used by the menu and the "next page" link) */
export const PAGES = [
    { to: '/', icon: 'play', en: 'Story', fr: 'Histoire', den: 'The robot, chapter by chapter, in a cinematic scroll', dfr: 'Le robot, chapitre par chapitre, en défilement cinématique' },
    { to: '/mission', icon: 'island', en: 'Mission', fr: 'Mission', den: 'Simulation: a doctor examines a patient on a remote island', dfr: 'Simulation : un médecin examine un patient sur une île isolée' },
    { to: '/build', icon: 'wrench', en: 'Build & inside', fr: 'Conception', den: 'The CAD model part by part, exploded view and what is inside', dfr: 'Le modèle CAO pièce par pièce, vue éclatée et intérieur' },
    { to: '/singularity', icon: 'alert', en: 'Singularity', fr: 'Singularité', den: 'Where the robot loses a movement, and how to handle it', dfr: 'Là où le robot perd un mouvement, et comment le gérer' },
    { to: '/lab', icon: 'cube', en: '3D Lab', fr: 'Labo 3D', den: 'Drive the six motors yourself, with live kinematics', dfr: 'Pilotez vous-même les six moteurs, cinématique en direct' },
    { to: '/learn', icon: 'book', en: 'Learn', fr: 'Comprendre', den: 'The full explanation, from beginner to engineer', dfr: 'L’explication complète, du débutant à l’ingénieur' },
    { to: '/robot', icon: 'camera', en: 'Real robot', fr: 'Robot réel', den: 'Annotated photos of the real OTELO 1', dfr: 'Photos annotées du vrai OTELO 1' },
    { to: '/quiz', icon: 'trophy', en: 'Quiz', fr: 'Quiz', den: '10 questions to test yourself', dfr: '10 questions pour vous tester' }
];
export const PRIMARY = ['/mission', '/build', '/singularity', '/lab', '/learn'];
