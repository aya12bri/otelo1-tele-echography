import { useLang, useTitle } from '../lib/i18n.jsx';
import Story, { NextPage } from '../components/Story.jsx';

/* How it works: the 6 motors, the tilt, the fixed point, the link */
export default function How() {
    const { t } = useLang();
    useTitle('How OTELO 1 works', 'Comment marche OTELO 1');
    const chapters = [
        { id: 'intro', shot: 'hero', off: 0.25, spin: 0.12, parallax: true, anim: 'exam',
            kicker: t('How it works', 'Comment ça marche'),
            title: t('Six motors copy the expert’s hand.', 'Six moteurs copient la main de l’expert.'),
            text: t('A hand can slide, push and turn. So can OTELO 1: 3 translations and 3 rotations.', 'Une main peut glisser, appuyer et tourner. OTELO 1 aussi : 3 translations et 3 rotations.') },
        { id: 'slide', shot: 'motors', off: 0.22, cycle: [0, 1, 5], callouts: ['P1', 'P2', 'P3'],
            subtitles: { P1: t('slide x', 'glisse x'), P2: t('slide y', 'glisse y'), P3: t('push', 'appuie') },
            kicker: t('3 translations', '3 translations'),
            title: t('Slide and push', 'Glisser et appuyer'),
            text: t('P1 slides the probe along x, P2 along y (±25 mm). P3 pushes it on the skin, with a force sensor.', 'P1 fait glisser la sonde selon x, P2 selon y (±25 mm). P3 l’appuie sur la peau, avec un capteur d’effort.') },
        { id: 'turn', shot: 'wrist', off: -0.22, right: true, cycle: [2, 3, 4], callouts: ['R1', 'R2', 'R3'],
            subtitles: { R1: t('turn', 'tourne'), R2: t('tilt', 'incline'), R3: t('spin', 'pivote') },
            kicker: t('3 rotations', '3 rotations'),
            title: t('Turn, tilt, spin', 'Tourner, incliner, pivoter'),
            text: t('R1 turns the wrist around the vertical. R2 tilts the probe. R3 spins it on its own axis.', 'R1 tourne le poignet autour de la verticale. R2 incline la sonde. R3 la fait tourner sur son axe.') },
        { id: 'tilt', shot: 'tilt', off: 0.24, anim: 'pivot',
            kicker: t('Tilt', 'Inclinaison'),
            title: t('The probe can lean almost flat', 'La sonde peut presque se coucher'),
            text: t('R2 alone sets how much it leans.', 'R2 règle seul l’inclinaison.') },
        { id: 'point', shot: 'point', off: -0.24, anim: 'pivot', right: true, callouts: ['RCM'], show: { rcm: true },
            kicker: t('Fixed point', 'Point fixe'),
            title: t('It turns without sliding', 'Elle tourne sans glisser'),
            text: t('All rotations cross one point on the skin, the RCM (remote centre of motion). The probe turns around it, like a pen whose tip stays put.',
                'Toutes les rotations passent par un point sur la peau, le CDR (centre de rotation déporté). La sonde tourne autour, comme un stylo dont la pointe reste en place.') },
        { id: 'link', shot: 'delay', off: 0.24, anim: 'exam', spin: 0.1,
            kicker: t('The link', 'La liaison'),
            title: t('Gestures go, images come back', 'Les gestes partent, les images reviennent'),
            text: t('By satellite: about 1 s round trip. By 4G or fibre: a few hundredths of a second.', 'Par satellite : environ 1 s aller-retour. En 4G ou fibre : quelques centièmes de seconde.') }
    ];
    return <Story chapters={chapters} heroDim outro={<NextPage to="/mission" label={t('Next', 'Suite')} title={t('See a full exam', 'Voir un examen complet')} />} />;
}
