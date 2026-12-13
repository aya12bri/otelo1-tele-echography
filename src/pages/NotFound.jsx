import { Link } from 'react-router';
import { useLang, useTitle } from '../lib/i18n.jsx';
import Icon from '../components/Icon.jsx';

export default function NotFound() {
    const { t } = useLang();
    useTitle('Page not found', 'Page introuvable');
    return (
        <main id="main" className="relative grid min-h-[88vh] place-items-center overflow-hidden px-6 pt-24">
            <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-danger/10 blur-[110px]" />
            <div className="relative text-center">
                <p className="kicker justify-center text-danger">{t('Signal lost', 'Signal perdu')}</p>
                <h1 className="mt-6 font-display text-[clamp(6rem,22vw,13rem)] font-semibold leading-none tracking-tighter text-gradient-warn">404</h1>
                <p className="mx-auto mt-4 max-w-md text-lg text-soft">{t('This page is outside the robot’s workspace. Like a singularity, there is no way through: let’s go back.', 'Cette page est hors de l’espace de travail du robot. Comme une singularité, impossible de passer : revenons en arrière.')}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link to="/" className="btn btn-primary"><Icon name="arrowL" className="h-4 w-4" />{t('Back to the story', 'Retour à l’histoire')}</Link>
                    <Link to="/lab" className="btn btn-ghost"><Icon name="cube" className="h-4 w-4" />{t('3D lab', 'Labo 3D')}</Link>
                </div>
            </div>
        </main>
    );
}
