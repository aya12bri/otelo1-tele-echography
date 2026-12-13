/* Real robot page: photos with numbered markers; marker and list item highlight each other */
import { PHOTOS } from './photos-data.js';
import { lang, icon, onLang } from './i18n.js';

const root = document.getElementById('ph-list');
const lb = document.getElementById('lightbox');
const lbImg = lb.querySelector('img');
const lbCap = lb.querySelector('figcaption');

function render() {
    const L = lang();
    const see = L === 'fr' ? 'Voir bouger en 3D' : 'See it move in 3D';
    root.innerHTML = PHOTOS.map((p, i) => `
        <article class="ph-card" id="${p.id}">
            <div class="ph-fig">
                <img src="${p.src}.webp" srcset="${p.src}-640.webp 640w, ${p.src}.webp ${p.w}w" sizes="(max-width: 860px) 100vw, 600px"
                     width="${p.w}" height="${p.h}" alt="${p.title[L]}" loading="${i ? 'lazy' : 'eager'}" data-i="${i}">
                ${p.spots.map((s, k) => `<button class="ph-spot" type="button" style="left:${s.x}%;top:${s.y}%" data-k="${k}" aria-label="${k + 1}. ${s[L][0]}">${k + 1}</button>`).join('')}
            </div>
            <div class="ph-text">
                <p class="eyebrow">${L === 'fr' ? 'Photo' : 'Photo'} ${i + 1} / ${PHOTOS.length}</p>
                <h2>${p.title[L]}</h2>
                <p>${p.text[L]}</p>
                <ol class="ph-items">
                    ${p.spots.map((s, k) => `<li data-k="${k}" tabindex="0"><b>${k + 1}</b><div><strong>${s[L][0]}</strong><p>${s[L][1]}${s.j !== undefined ? ` <a href="lab.html?joint=${s.j}">${see} →</a>` : ''}</p></div></li>`).join('')}
                </ol>
            </div>
        </article>`).join('');

    root.querySelectorAll('.ph-card').forEach(card => {
        const set = (k, on) => card.querySelectorAll(`[data-k="${k}"]`).forEach(el => el.classList.toggle('on', on || el.classList.contains('pinned')));
        card.querySelectorAll('[data-k]').forEach(el => {
            const k = el.dataset.k;
            el.addEventListener('mouseenter', () => set(k, true));
            el.addEventListener('mouseleave', () => set(k, false));
            el.addEventListener('focus', () => set(k, true));
            el.addEventListener('blur', () => set(k, false));
            el.addEventListener('click', e => {
                if (e.target.closest('a')) return;
                const on = !el.classList.contains('pinned');
                card.querySelectorAll('.pinned').forEach(x => x.classList.remove('pinned', 'on'));
                if (on) {
                    card.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.add('pinned', 'on'));
                    // on a phone the list is below the photo: bring the matching item into view
                    if (el.classList.contains('ph-spot') && window.innerWidth < 860) card.querySelector(`li[data-k="${k}"]`).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            });
            el.addEventListener('keydown', e => { if (e.key === 'Enter' && el.tagName === 'LI') el.click(); });
        });
    });
    root.querySelectorAll('.ph-fig img').forEach(img => img.addEventListener('click', () => {
        const p = PHOTOS[+img.dataset.i];
        lbImg.src = p.src + '.webp'; lbImg.alt = p.title[lang()];
        lbCap.textContent = p.title[lang()];
        lb.showModal();
    }));
}
lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('button')) lb.close(); });
lb.querySelector('button').innerHTML = icon('x');

render();
onLang(render);
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
