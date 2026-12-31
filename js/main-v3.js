/**
 * WSRicardo - Scripts Utilitários v3
 * Controle de menu mobile, proteção notranslate e Google Translate sob demanda
 */

document.addEventListener('DOMContentLoaded', () => {
    const mobileToggle = document.getElementById('mobile-toggle');
    const navLinks = document.getElementById('nav-links');

    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => {
            const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
            mobileToggle.setAttribute('aria-expanded', String(!isExpanded));
            navLinks.classList.toggle('active');
        });

        // Fechar menu ao clicar fora
        document.addEventListener('click', (event) => {
            if (!mobileToggle.contains(event.target) && !navLinks.contains(event.target)) {
                navLinks.classList.remove('active');
                mobileToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // Protege código, equações matemáticas (KaTeX) e anúncios contra tradução automática quebrada
    document.querySelectorAll('pre, code, .katex, .katex-display, .ad-slot-container').forEach((el) => {
        el.setAttribute('translate', 'no');
        el.classList.add('notranslate');
    });

    // Controle compacto do Google Translate (lazy load para zero custo inicial)
    const translateToggle = document.getElementById('translate-toggle');
    const translateMenu = document.getElementById('translate-menu');
    const translateBadge = document.getElementById('translate-lang-badge');
    const translateOptions = document.querySelectorAll('.translate-option[data-lang]');
    const translateMoreBtn = document.getElementById('translate-more-btn');
    const translateMorePanel = document.getElementById('translate-more-panel');
    const translatePlaceholder = document.getElementById('translate-all-placeholder');

    if (!translateToggle || !translateMenu) return;

    let gtLoaded = false;
    let pendingLang = null;
    let comboMounted = false;

    function getActiveLang() {
        const match = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]+\/([^;]+)/);
        return match ? match[1] : 'pt';
    }

    function clearGoogTransCookie() {
        const expires = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';
        const host = window.location.hostname;
        document.cookie = `googtrans=; ${expires}; path=/`;
        if (host && host.includes('.')) {
            document.cookie = `googtrans=; ${expires}; path=/; domain=.${host}`;
            const parts = host.split('.');
            if (parts.length > 2) {
                document.cookie = `googtrans=; ${expires}; path=/; domain=.${parts.slice(-2).join('.')}`;
            }
        }
    }

    function updateLangUI(lang) {
        const normalized = lang || 'pt';
        translateOptions.forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.lang === normalized);
        });
        if (translateBadge) {
            if (normalized !== 'pt') {
                translateBadge.textContent = normalized.toUpperCase().slice(0, 5);
                translateBadge.hidden = false;
            } else {
                translateBadge.textContent = '';
                translateBadge.hidden = true;
            }
        }
    }

    function closeTranslateMenu() {
        translateMenu.hidden = true;
        translateToggle.setAttribute('aria-expanded', 'false');
    }

    function mountComboInPanel(attempts = 0) {
        if (!translateMorePanel || comboMounted) return;
        const combo = document.querySelector('.goog-te-combo');
        if (!combo) {
            if (attempts < 30) {
                setTimeout(() => mountComboInPanel(attempts + 1), 150);
            } else if (translatePlaceholder) {
                translatePlaceholder.textContent = 'Não foi possível carregar os idiomas.';
            }
            return;
        }
        comboMounted = true;
        if (translatePlaceholder) translatePlaceholder.hidden = true;
        translateMorePanel.appendChild(combo);
        combo.addEventListener('change', () => {
            const selected = combo.value || 'pt';
            updateLangUI(selected);
            closeTranslateMenu();
        });
    }

    function applyGoogleLang(lang, attempts = 0) {
        const combo = document.querySelector('.goog-te-combo');
        if (!combo) {
            if (attempts < 25) {
                setTimeout(() => applyGoogleLang(lang, attempts + 1), 150);
            }
            return;
        }
        combo.value = lang;
        combo.dispatchEvent(new Event('change'));
        updateLangUI(lang);
    }

    function loadGoogleTranslate(onReady) {
        if (gtLoaded) {
            if (onReady) onReady();
            return;
        }
        gtLoaded = true;
        window.googleTranslateElementInit = () => {
            if (window.google && window.google.translate) {
                new window.google.translate.TranslateElement({
                    pageLanguage: 'pt',
                    autoDisplay: false
                }, 'google_translate_element');
            }
            mountComboInPanel();
            if (pendingLang) {
                const target = pendingLang;
                pendingLang = null;
                applyGoogleLang(target);
            }
            if (onReady) onReady();
        };

        const script = document.createElement('script');
        script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        script.async = true;
        document.body.appendChild(script);
    }

    translateToggle.addEventListener('click', (event) => {
        event.stopPropagation();
        const isOpen = !translateMenu.hidden;
        translateMenu.hidden = isOpen;
        translateToggle.setAttribute('aria-expanded', String(!isOpen));
    });

    translateMenu.addEventListener('click', (event) => {
        event.stopPropagation();
    });

    translateOptions.forEach((btn) => {
        btn.addEventListener('click', () => {
            const lang = btn.dataset.lang;
            closeTranslateMenu();

            if (lang === 'pt') {
                clearGoogTransCookie();
                updateLangUI('pt');
                window.location.reload();
                return;
            }

            pendingLang = lang;
            updateLangUI(lang);
            loadGoogleTranslate(() => applyGoogleLang(lang));
        });
    });

    if (translateMoreBtn && translateMorePanel) {
        translateMoreBtn.addEventListener('click', () => {
            const willOpen = translateMorePanel.hidden;
            translateMorePanel.hidden = !willOpen;
            translateMoreBtn.setAttribute('aria-expanded', String(willOpen));
            if (willOpen) {
                loadGoogleTranslate(() => mountComboInPanel());
            }
        });
    }

    document.addEventListener('click', (event) => {
        if (!translateToggle.contains(event.target) && !translateMenu.contains(event.target)) {
            closeTranslateMenu();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeTranslateMenu();
        }
    });

    // Sincroniza o estado visual se o usuário já estiver em um idioma traduzido
    const currentLang = getActiveLang();
    updateLangUI(currentLang);
    if (currentLang !== 'pt') {
        loadGoogleTranslate();
    }
});
