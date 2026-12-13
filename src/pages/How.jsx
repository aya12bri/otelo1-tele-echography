import { useLang, useTitle } from '../lib/i18n.jsx';
import Story, { NextPage } from '../components/Story.jsx';

/* How it works, in an exam room: the nurse holds OTELO 1 on the patient, then each movement is shown */
export default function How() {
    const { t } = useLang();
    useTitle('How OTELO 1 works', 'Comment marche OTELO 1');
    const chapters = [
        { id: 'setup', shot: 'room', off: 0.2, anim: null,
            kicker: t('How it works', 'Comment ça marche'),
            title: t('The nurse holds it. The patient lies down.', 'L’infirmière le tient. Le patient est allongé.'),
            text: t('The nurse puts OTELO 1 on the patient’s belly and holds it still. The expert, far away, does the rest.', 'L’infirmière pose OTELO 1 sur le ventre du patient et le tient. L’expert, au loin, fait le reste.') },
        { id: 'slide', shot: 'roomTop', off: 0.22, cycle: [0, 1], callouts: ['P1', 'P2'],
            kicker: t('Move 1', 'Mouvement 1'),
            title: t('It slides', 'Il glisse'),
            text: t('Left-right and forward-back on the belly.', 'Gauche-droite et avant-arrière sur le ventre.') },
        { id: 'push', shot: 'roomHand', off: -0.22, right: true, cycle: [5], callouts: ['P3'],
            kicker: t('Move 2', 'Mouvement 2'),
            title: t('It presses', 'Il appuie'),
            text: t('It pushes the probe gently on the skin.', 'Il appuie doucement la sonde sur la peau.') },
        { id: 'turn', shot: 'roomHand', off: 0.22, cycle: [2, 3, 4], callouts: ['R1', 'R2', 'R3'],
            kicker: t('Move 3', 'Mouvement 3'),
            title: t('It turns', 'Il tourne'),
            text: t('It turns, tilts and spins the probe to look from every angle.', 'Il tourne, incline et fait pivoter la sonde pour regarder sous tous les angles.') },
        { id: 'all', shot: 'roomSide', off: -0.22, right: true, anim: 'exam',
            kicker: t('All together', 'Tout ensemble'),
            title: t('It copies the expert’s hand', 'Il copie la main de l’expert'),
            text: t('The 6 motors move together, exactly like the expert’s hand far away.', 'Les 6 moteurs bougent ensemble, exactement comme la main de l’expert au loin.') }
    ];
    return <Story chapters={chapters} scene="ward" show={{ glow: false }} panel
        outro={<NextPage to="/mission" label={t('Next', 'Suite')} title={t('See a full exam', 'Voir un examen complet')} />} />;
}
