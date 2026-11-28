// currency-switcher.js

(function () {
    'use strict';

    if (!window._mnxCurr) {
        window._mnxCurr = {
            current:     null,
            available:   [],
            initialized: false,
        };
    }

    const S = window._mnxCurr;

    function $id(id) { return document.getElementById(id); }

    function getLang() {
        return document.documentElement.lang || 'en';
    }

    function getDisplayName(curr) {
        const lang = getLang();
        return (lang === 'ar' && curr.name_ar) ? curr.name_ar : curr.name;
    }

    function updateTriggerUI(curr) {
        const flag = $id('mnxCurrFlag');
        const code = $id('mnxCurrCode');
        if (flag) flag.textContent = curr.flag || '🌐';
        if (code) code.textContent = curr.code || 'USD';
    }

    function buildDropdown() {
        const dropdown = $id('mnxCurrDropdown');
        if (!dropdown) return;
        dropdown.innerHTML = '';
        S.available.forEach(curr => {
            const btn = document.createElement('button');
            btn.type      = 'button';
            btn.className = 'mnx-curr-opt' +
                (S.current && S.current.code === curr.code ? ' is-selected' : '');
            btn.innerHTML =
                `<span class="mnx-curr-flag">${curr.flag}</span>` +
                `<span class="curr-name">${getDisplayName(curr)}</span>` +
                `<span class="curr-symbol">${curr.code}</span>`;
            btn.addEventListener('click', e => {
                e.stopPropagation();
                selectCurrency(curr);
                dropdown.classList.remove('is-open');
            });
            dropdown.appendChild(btn);
        });
    }

    function markSelectedInDropdown() {
        document.querySelectorAll('.mnx-curr-opt').forEach(btn => {
            const sym = btn.querySelector('.curr-symbol');
            btn.classList.toggle('is-selected', !!sym && sym.textContent === S.current?.code);
        });
    }

    function selectCurrency(curr) {
        S.current = curr;
        updateTriggerUI(curr);
        markSelectedInDropdown();
        try { localStorage.setItem('preferredCurrency', curr.code); } catch (_) {}
        fetch('/api/set-currency', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ currency: curr.code }),
        }).catch(() => {});
        window.dispatchEvent(
            new CustomEvent('currency-changed', { detail: { currency: curr } })
        );
    }

    function init() {
        if (window.__AVAILABLE_CURRENCIES__?.length) {
            S.available = window.__AVAILABLE_CURRENCIES__;
        }

        if (S.initialized) {
            if (S.current) updateTriggerUI(S.current);
            if (S.available.length) buildDropdown();
            bindToggle();
            if (S.current) {
                window.dispatchEvent(
                    new CustomEvent('currency-changed', { detail: { currency: S.current } })
                );
            }
            return;
        }

        buildDropdown();
        bindToggle();

        let savedCode = null;
        try { savedCode = localStorage.getItem('preferredCurrency'); } catch (_) {}

        if (savedCode) {
            const saved = S.available.find(c => c.code === savedCode);
            if (saved) {
                selectCurrency(saved);
                S.initialized = true;
                return;
            }
        }

        const initCurr = window.__INIT_CURRENCY__;
        if (initCurr) {
            selectCurrency(initCurr);
            S.initialized = true;
            return;
        }

        selectCurrency({ code: 'USD', symbol: '$', symbol_en: '$', flag: '🌐', name: 'US Dollar', name_ar: 'الدولار الأمريكي', rate: 1 });
        S.initialized = true;
    }

    function bindToggle() {
        const old = $id('mnxCurrencyTrigger');
        if (!old) return;
        const fresh = old.cloneNode(true);
        old.replaceWith(fresh);
        fresh.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            $id('mnxCurrDropdown')?.classList.toggle('is-open');
        });
    }

    if (!window._mnxCurrOutsideClick) {
        window._mnxCurrOutsideClick = true;
        document.addEventListener('click', () => {
            $id('mnxCurrDropdown')?.classList.remove('is-open');
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();