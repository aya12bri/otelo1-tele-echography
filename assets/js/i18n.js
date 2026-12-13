/* Shared language helpers and texts used by several pages */
export const lang = () => (document.documentElement.lang === 'fr' ? 'fr' : 'en');
export const tr = o => (o == null ? '' : typeof o === 'string' ? o : (o[lang()] ?? o.en));
export const fmt = (v, n = 2) => {
    const s = (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n);
    return lang() === 'fr' ? s.replace('.', ',') : s;
};
export const both = (en, fr) => `<span class="en">${en}</span><span class="fr">${fr}</span>`;
export const icon = (name, cls = '') => `<svg class="i ${cls}" aria-hidden="true"><use href="/assets/icons.svg#${name}"/></svg>`;
export const onLang = fn => document.addEventListener('langchange', fn);
export const onTheme = fn => document.addEventListener('themechange', fn);
export const css = name => getComputedStyle(document.body).getPropertyValue(name).trim();
export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const TXT = {
    joints: [
        { en: 'P1 · slide x', fr: 'P1 · glissière x' },
        { en: 'P2 · slide y', fr: 'P2 · glissière y' },
        { en: 'R1 · lean direction', fr: 'R1 · direction' },
        { en: 'R2 · tilt', fr: 'R2 · inclinaison' },
        { en: 'R3 · spin', fr: 'R3 · rotation propre' },
        { en: 'P3 · push', fr: 'P3 · appui' }
    ],
    tips: [
        { en: 'P1: horizontal slide along x (5 cm), stepper motor. Chooses the contact point.', fr: 'P1 : glissière horizontale selon x (5 cm), moteur pas à pas. Choisit le point de contact.' },
        { en: 'P2: horizontal slide along y (5 cm), perpendicular to P1.', fr: 'P2 : glissière horizontale selon y (5 cm), perpendiculaire à P1.' },
        { en: 'R1: rotation about the vertical. Sets the direction in which the probe leans.', fr: 'R1 : rotation autour de la verticale. Fixe la direction dans laquelle la sonde penche.' },
        { en: 'R2: its axis is at α from R1 and R3. Sets the probe tilt.', fr: 'R2 : son axe est à α de R1 et R3. Fixe l’inclinaison de la sonde.' },
        { en: 'R3: rotation about the probe axis. Turns the ultrasound image plane.', fr: 'R3 : rotation autour de l’axe de la sonde. Tourne le plan de coupe.' },
        { en: 'P3: translation along the probe axis (3 cm) to adjust the contact force.', fr: 'P3 : translation le long de l’axe de la sonde (3 cm) pour régler l’effort de contact.' }
    ],
    housing: { en: 'Housing with the P1/P2 positioning module, held by legs on a ring placed on the patient.', fr: 'Boîtier avec le module de positionnement P1/P2, tenu par des pieds sur un anneau posé sur le patient.' },
    rcm: { en: 'RCM: remote centre of motion. The three wrist axes cross here, on the skin.', fr: 'RCM : centre de rotation déporté. Les trois axes du poignet s’y croisent, sur la peau.' },
    status: {
        central: { en: 'Central singularity: probe ⟂ skin, R1 and R3 aligned, one rotation is lost', fr: 'Singularité centrale : sonde ⟂ peau, R1 et R3 alignés, une rotation est perdue' },
        nearCentral: { en: 'Close to the central singularity: small gestures → fast wrist motions', fr: 'Proche de la singularité centrale : petits gestes → mouvements rapides du poignet' },
        peripheral: { en: 'Peripheral singularity: maximum tilt 2α, edge of the workspace', fr: 'Singularité périphérique : inclinaison max 2α, bord de l’espace de travail' },
        overSpeed: { en: 'Wrist motors at {v} rad/s: the same calm gesture now needs a dangerous speed', fr: 'Moteurs du poignet à {v} rad/s : le même geste calme exige une vitesse dangereuse' },
        lifted: { en: 'Probe lifted off the skin (q₆ < 0)', fr: 'Sonde décollée de la peau (q₆ < 0)' },
        crossing: { en: 'The expert tilts the probe calmly through the vertical…', fr: 'L’expert incline calmement la sonde en passant par la verticale…' },
        exam: { en: 'Exam in progress: the probe pivots about the contact point', fr: 'Examen en cours : la sonde pivote autour du point de contact' },
        pivot: { en: 'Only the wrist moves: the contact point (red) never moves', fr: 'Seul le poignet bouge : le point de contact (rouge) ne bouge jamais' }
    }
};

export const robotTexts = {
    tips: j => tr(TXT.tips[j]),
    housing: () => tr(TXT.housing),
    rcm: () => tr(TXT.rcm)
};

export function statusHtml(s) {
    if (!s) return '';
    const msg = tr(TXT.status[s.key]).replace('{v}', fmt(s.v || 0, 1));
    return `${icon(s.level ? 'alert' : 'info')}<span>${msg}</span>`;
}

// fill the coloured part of a range input (CSS variable --p)
export function fillRange(el) {
    const min = +el.min || 0, max = +el.max || 100;
    el.style.setProperty('--p', ((+el.value - min) / (max - min) * 100) + '%');
}
