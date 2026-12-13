/* Site chrome shared by every page: language, theme, mobile menu, footer year */
const root = document.documentElement;
const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
};

function applyLang() {
    const fr = root.lang === 'fr';
    const t = root.dataset[fr ? 'titleFr' : 'titleEn'];
    if (t) document.title = t;
    const d = root.dataset[fr ? 'descFr' : 'descEn'];
    const meta = document.querySelector('meta[name="description"]');
    if (d && meta) meta.setAttribute('content', d);
    const b = document.getElementById('lang-toggle');
    if (b) {
        b.textContent = fr ? 'EN' : 'FR';
        b.setAttribute('aria-label', fr ? 'Switch to English' : 'Passer en français');
    }
    // aria-labels and placeholders that have both languages
    document.querySelectorAll('[data-aria-en]').forEach(el => el.setAttribute('aria-label', el.dataset[fr ? 'ariaFr' : 'ariaEn']));
}
function applyTheme() {
    const dark = root.classList.contains('dark');
    const b = document.getElementById('theme-toggle');
    if (b) {
        b.innerHTML = `<svg class="i" aria-hidden="true"><use href="/assets/icons.svg#${dark ? 'sun' : 'moon'}"/></svg>`;
        b.setAttribute('aria-label', root.lang === 'fr' ? (dark ? 'Mode clair' : 'Mode sombre') : (dark ? 'Light mode' : 'Dark mode'));
    }
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', dark ? '#0b1416' : '#f4f7f6');
}

document.getElementById('lang-toggle')?.addEventListener('click', () => {
    root.lang = root.lang === 'fr' ? 'en' : 'fr';
    store.set('otelo-lang', root.lang);
    applyLang(); applyTheme();
    document.dispatchEvent(new CustomEvent('langchange'));
});
document.getElementById('theme-toggle')?.addEventListener('click', () => {
    root.classList.toggle('dark');
    store.set('otelo-theme', root.classList.contains('dark') ? 'dark' : 'light');
    applyTheme();
    document.dispatchEvent(new CustomEvent('themechange'));
});

// mobile menu
const menuBtn = document.getElementById('menu-btn');
const nav = document.getElementById('site-nav');
if (menuBtn && nav) {
    const set = open => {
        document.body.classList.toggle('nav-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => set(!document.body.classList.contains('nav-open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
}

// current page in the navigation
const page = document.body.dataset.page;
document.querySelectorAll('#site-nav a[data-page]').forEach(a => {
    if (a.dataset.page === page) a.setAttribute('aria-current', 'page');
});

document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

// header shadow once the page scrolls
const header = document.querySelector('.site-header');
if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

applyLang();
applyTheme();

// coloured track of range inputs
const fill = el => { const min = +el.min || 0, max = +el.max || 100; el.style.setProperty('--p', ((+el.value - min) / (max - min) * 100) + '%'); };
document.addEventListener('input', e => { if (e.target.matches?.('input[type="range"]')) fill(e.target); });
document.querySelectorAll('input[type="range"]').forEach(fill);
