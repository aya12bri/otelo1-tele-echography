import { useLang, useTitle } from '../lib/i18n.jsx';
import Story, { NextPage } from '../components/Story.jsx';

/* What is OTELO 1: the idea, for whom, who does what, what it is made of */
export default function Otelo() {
    const { t } = useLang();
    useTitle('What is OTELO 1?', 'C’est quoi OTELO 1 ?');
    const chapters = [
        { id: 'what', shot: 'hero', off: 0.25, spin: 0.12, parallax: true, anim: 'exam',
            kicker: t('What is OTELO 1?', 'C’est quoi OTELO 1 ?'),
            title: t('A robot that holds the ultrasound probe.', 'Un robot qui tient la sonde d’échographie.'),
            text: t('An ultrasound exam needs an expert’s hands. OTELO 1 lends them: the expert moves it from far away, and it moves the probe on the patient.',
                'Une échographie demande les mains d’un expert. OTELO 1 les prête : l’expert le pilote de loin, et il bouge la sonde sur le patient.') },
        { id: 'who', shot: 'wide', off: -0.22, spin: 0.1, anim: 'exam', right: true,
            kicker: t('For whom', 'Pour qui'),
            title: t('People far from a specialist', 'Les gens loin d’un spécialiste'),
            text: t('Islands, villages, ships, mountains: places with a nurse, but no ultrasound expert.', 'Îles, villages, navires, montagnes : là où il y a une infirmière, mais pas d’expert en échographie.') },
        { id: 'people', shot: 'front', off: 0.22, anim: 'exam',
            kicker: t('Three people', 'Trois personnes'),
            title: t('Patient, nurse, expert', 'Patient, infirmière, expert'),
            text: t('The nurse holds OTELO 1 on the patient’s belly. The expert, far away, moves a fake probe. The robot copies every move.',
                'L’infirmière tient OTELO 1 sur le ventre du patient. L’expert, au loin, bouge une fausse sonde. Le robot copie chaque geste.') },
        { id: 'body', shot: 'motors', off: -0.2, spin: 0.06, anim: 'exam', right: true, callouts: ['P1', 'P2', 'R1', 'R2', 'R3', 'P3'],
            kicker: t('In one look', 'En un coup d’œil'),
            title: t('6 motors, 1 probe', '6 moteurs, 1 sonde'),
            text: t('3 motors slide the probe (P). 3 motors turn it (R). The white ring rests on the belly.', '3 moteurs font glisser la sonde (P). 3 moteurs la font tourner (R). L’anneau blanc repose sur le ventre.') }
    ];
    return <Story chapters={chapters} heroDim outro={<NextPage to="/how" label={t('Next', 'Suite')} title={t('How it works', 'Comment ça marche')} />} />;
}
