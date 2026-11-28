/* ManiPhone - ONE smart WhatsApp number field for the whole site.
 *
 *     ManiPhone.enhance(document.getElementById('drPhone'))  ->  controller
 *
 * Used by the demo dialog (fragments/<lang>/home.html) and the contact page
 * (contact.js). The <input> you give it stays in the form, hidden, and always
 * holds the number as E.164 (+201001234567) - so the page reads .value as
 * before. The visitor types into a field of its own, beside a country picker:
 *
 *   - countries from the Countries settings (/api/leads/phone_countries), Egypt
 *     and the Gulf first, searchable in Arabic, English, ISO code or dial code;
 *     the visitor's own country (GeoIP) selected to start with
 *   - formatted as typed for that country; Arabic digits (٠-٩) read as digits;
 *     a leading national 0 is fine; a pasted +966... or 00966... picks its
 *     country by itself
 *   - checked on blur and on submit, never on every key: a tick when valid; a
 *     plain error when not; «this looks like a Saudi number - switch?» when
 *     the digits belong to another country
 *   - WhatsApp means MOBILE: numbers are checked with libphonenumber-js's
 *     mobile metadata (vendored, static/vendor/libphonenumber-js-1.13.10)
 *
 * The number is always written left to right, the country on its left, in
 * Arabic pages too - the way a phone number is read. Labels stay RTL.
 *
 * If the library cannot load, the original input is left exactly as it was:
 * a plain text field never stops anyone sending a form.
 *
 *     ctrl.e164()       '+201001234567' or '' (not valid yet)
 *     ctrl.isValid()    true / false
 *     ctrl.isEmpty()
 *     ctrl.validate()   shows the error under the field; returns isValid()
 *     ctrl.country()    'EG'
 *     ctrl.focus()
 *     ctrl.display()    the number as the visitor reads it: '+20 100 123 4567'
 */
(function () {
    'use strict';
    if (window.ManiPhone) { return; }

    var BASE = '/static/vendor/libphonenumber-js-1.13.10/';
    var PIN = ['EG', 'SA', 'AE', 'KW', 'QA', 'OM', 'BH', 'JO'];
    var AR = function () { return (document.documentElement.lang || '').slice(0, 2) === 'ar'; };
    var DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
                   '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };
    var T = {
        en: { search: 'Search country or code', none: 'No country found', invalid: 'This number doesn\'t look right for {c}.',
              other: 'This looks like a {c} number.', switchTo: 'Use {c}', empty: 'Enter your WhatsApp number.',
              country: 'Country' },
        ar: { search: 'ابحث باسم الدولة أو الكود', none: 'مفيش دولة بالاسم ده', invalid: 'الرقم ده مش مظبوط لـ{c}.',
              other: 'الرقم ده شكله من {c}.', switchTo: 'اختار {c}', empty: 'اكتب رقم الواتساب.',
              country: 'الدولة' }
    };
    function t(key, c) { return (AR() ? T.ar : T.en)[key].replace('{c}', c || ''); }

    var CSS = [
        '.mph{display:flex;align-items:stretch;position:relative;direction:ltr;box-sizing:border-box;cursor:text}',
        '.mph.is-focus{box-shadow:0 0 0 3px rgba(37,99,235,.18)!important;border-color:#2563eb!important}',
        '.mph.is-bad{border-color:#dc2626!important}',
        '.mph-cc{display:flex;align-items:center;gap:6px;border:0;background:none;padding:0 10px 0 2px;margin:0 10px 0 0;',
        'font:inherit;color:inherit;cursor:pointer;border-right:1px solid rgba(100,116,139,.25);white-space:nowrap}',
        '.mph-cc:focus-visible{outline:2px solid #2563eb;outline-offset:2px;border-radius:6px}',
        '.mph-flag{font-size:1.15em;line-height:1}',
        '.mph-dial{font-weight:600;font-variant-numeric:tabular-nums}',
        '.mph-car{width:10px;height:10px;opacity:.55}',
        '.mph input.mph-num{flex:1;min-width:0;border:0!important;background:transparent!important;box-shadow:none!important;',
        'outline:none!important;padding:0 0 0 4px!important;margin:0!important;height:auto!important;font:inherit;color:inherit;',
        'direction:ltr;text-align:left;font-variant-numeric:tabular-nums;letter-spacing:.02em}',
        /* The example number makes room the moment they start: a placeholder left
           under the first digit they type is what made it hard to read. */
        '.mph input.mph-num::placeholder{color:#c3cad5;opacity:1}',
        '.mph input.mph-num:focus::placeholder{color:transparent}',
        '.mph-ok{display:none;align-self:center;margin-left:8px;color:#16a34a}',
        '.mph.is-good .mph-ok{display:block}',
        '.mph-err{margin:6px 0 0;font-size:.85em;color:#dc2626;line-height:1.5}',
        '.mph-err button{border:0;background:none;padding:0;margin-inline-start:6px;color:#2563eb;font:inherit;font-weight:700;',
        'text-decoration:underline;cursor:pointer}',
        '.mph-pop{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:10050;background:#fff;color:#0f172a;',
        'border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 18px 40px -12px rgba(15,23,42,.35);overflow:hidden;',
        'display:flex;flex-direction:column;max-height:320px}',
        '.mph-pop[hidden]{display:none}',
        '.mph-q{border:0;border-bottom:1px solid #eef2f7;padding:12px 14px;font:inherit;font-size:16px;outline:none;',
        'background:#f8fafc;color:#0f172a}',
        '.mph-list{list-style:none;margin:0;padding:6px;overflow-y:auto}',
        '.mph-list li{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;cursor:pointer;font-size:.95em}',
        '.mph-list li[aria-selected=true],.mph-list li:hover{background:#eef4ff}',
        '.mph-list li .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.mph-list li .d{color:#64748b;font-variant-numeric:tabular-nums;direction:ltr}',
        '.mph-list .sep{height:1px;background:#eef2f7;margin:6px 4px;padding:0;pointer-events:none}',
        '.mph-list .empty{color:#64748b;cursor:default;justify-content:center}',
        '[dir=rtl] .mph-list li,.mph-rtl li{direction:rtl}',
        '@media (max-width:640px){.mph-pop{position:fixed;left:0;right:0;bottom:0;top:auto;max-height:70vh;',
        'border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}.mph-list li{padding:12px}}'
    ].join('');

    var CHECK = '<svg class="mph-ok" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var CARET = '<svg class="mph-car" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5" fill="none" ' +
        'stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

    var loading = null;
    var data = { countries: [], byIso: {}, def: 'EG', wa_required: false, examples: {} };

    function script(src) {
        return new Promise(function (ok, bad) {
            var s = document.createElement('script');
            s.src = src; s.async = true; s.onload = ok; s.onerror = bad;
            document.head.appendChild(s);
        });
    }

    /* Everything the field needs, fetched once per page view: the library, the
       countries (with the visitor's own and whether WhatsApp is mandatory - read
       live, never from a cached page) and example numbers for placeholders. */
    function load() {
        if (loading) { return loading; }
        if (!document.getElementById('mph-css')) {
            var st = document.createElement('style'); st.id = 'mph-css'; st.textContent = CSS;
            document.head.appendChild(st);
        }
        var lib = window.libphonenumber ? Promise.resolve() : script(BASE + 'libphonenumber-mobile.js');
        var list = fetch('/api/leads/phone_countries', { credentials: 'same-origin' }).then(function (r) {
            return r.ok ? r.json() : {};
        }).catch(function () { return {}; });
        var ex = fetch(BASE + 'examples.mobile.json').then(function (r) { return r.ok ? r.json() : {}; })
            .catch(function () { return {}; });
        loading = Promise.all([lib, list, ex]).then(function (got) {
            var d = got[1] || {};
            data.examples = got[2] || {};
            data.countries = (d.countries || []).filter(function (c) {
                return c.iso && c.dial && window.libphonenumber.isSupportedCountry(c.iso);
            });
            data.countries.forEach(function (c) { data.byIso[c.iso] = c; });
            data.def = data.byIso[d.default] ? d.default : (data.byIso.EG ? 'EG' : (data.countries[0] || {}).iso);
            data.wa_required = !!d.wa_required;
            return data;
        });
        loading.catch(function () { loading = null; });
        return loading;
    }

    function ascii(s) { return String(s || '').replace(/[٠-٩۰-۹]/g, function (c) { return DIGITS[c]; }); }
    function flag(iso) {
        return iso ? String.fromCodePoint.apply(null, iso.toUpperCase().split('').map(function (c) {
            return 127397 + c.charCodeAt(0);
        })) : '🌐';
    }
    function nameOf(c) { return c ? (AR() ? (c.name_ar || c.name_en) : c.name_en) : ''; }
    function fold(s) {
        return String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
            .replace(/[ً-ْ]/g, '');
    }

    function enhance(input, opts) {
        opts = opts || {};
        if (!input) { return null; }
        if (input.maniPhone) { return input.maniPhone; }
        var ctrl = { ready: load() };
        input.maniPhone = ctrl;
        ctrl.e164 = function () { return ''; };
        ctrl.isValid = function () { return true; };
        ctrl.isEmpty = function () { return !input.value.trim(); };
        ctrl.validate = function () { return true; };
        ctrl.country = function () { return ''; };
        ctrl.focus = function () { input.focus(); };
        ctrl.display = function () { return input.value; };
        ctrl.required = !!opts.required;
        ctrl.ready.then(function () { build(input, ctrl, opts); }).catch(function () {
            /* No library: the plain field stays, exactly as it was. */
            input.maniPhone = null;
        });
        return ctrl;
    }

    function build(input, ctrl, opts) {
        var L = window.libphonenumber;
        var cs = getComputedStyle(input);
        var wrap = document.createElement('div');
        wrap.className = 'mph';
        ['borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderRadius', 'backgroundColor', 'paddingTop',
         'paddingBottom', 'paddingLeft', 'paddingRight', 'fontSize', 'fontFamily', 'color', 'minHeight', 'height',
         'transition'].forEach(function (k) { wrap.style[k] = cs[k]; });
        wrap.style.boxSizing = 'border-box';
        wrap.style.width = '100%';
        wrap.style.alignItems = 'center';
        if (cs.boxSizing !== 'border-box') { wrap.style.height = 'auto'; }

        var cc = document.createElement('button');
        cc.type = 'button'; cc.className = 'mph-cc';
        cc.setAttribute('aria-haspopup', 'listbox'); cc.setAttribute('aria-expanded', 'false');
        var num = document.createElement('input');
        num.type = 'tel'; num.className = 'mph-num'; num.id = input.id + '-local';
        num.setAttribute('inputmode', 'tel'); num.setAttribute('autocomplete', 'tel-national'); num.dir = 'ltr';
        num.required = input.required;
        var label = input.id && document.querySelector('label[for="' + input.id + '"]');
        if (label) { label.htmlFor = num.id; }
        var aria = input.getAttribute('aria-label');
        if (aria) { num.setAttribute('aria-label', aria); }
        wrap.appendChild(cc); wrap.appendChild(num);
        wrap.insertAdjacentHTML('beforeend', CHECK);
        var pop = document.createElement('div'); pop.className = 'mph-pop'; pop.hidden = true;
        var q = document.createElement('input'); q.className = 'mph-q'; q.type = 'search'; q.placeholder = t('search');
        q.setAttribute('aria-label', t('search'));
        var list = document.createElement('ul'); list.className = 'mph-list' + (AR() ? ' mph-rtl' : '');
        list.setAttribute('role', 'listbox');
        pop.appendChild(q); pop.appendChild(list); wrap.appendChild(pop);
        var err = document.createElement('p'); err.className = 'mph-err'; err.hidden = true; err.id = input.id + '-err';
        num.setAttribute('aria-describedby', err.id);

        input.parentNode.insertBefore(wrap, input);
        wrap.parentNode.insertBefore(err, wrap.nextSibling);
        var hint = input.parentNode.querySelector('.dr-hint, .ct-hint');
        input.type = 'hidden';

        var iso = data.byIso[opts.country] ? opts.country : data.def;
        var number = null;          // a PhoneNumber when the digits parse for the country

        function paintCountry(code) {
            iso = code;
            var c = data.byIso[code];
            cc.innerHTML = '<span class="mph-flag">' + flag(code) + '</span><span class="mph-dial">+' + c.dial +
                '</span>' + CARET;
            cc.setAttribute('aria-label', t('country') + ': ' + nameOf(c) + ' +' + c.dial);
            var ex = data.examples[code];
            num.placeholder = ex ? new L.AsYouType(code).input(ex) : '';
        }

        function setCountry(code, keepFocus) {
            if (!data.byIso[code]) { return; }
            paintCountry(code);
            reformat();
            if (keepFocus) { num.focus(); }
        }

        function digitsOf(s) { return ascii(s).replace(/[^\d+]/g, ''); }

        function publish(ok, value) {
            input.value = value;
            wrap.classList.toggle('is-good', ok);
            if (ok) { clearError(); }
            if (opts.onChange) { opts.onChange(ctrl); }
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }

        function reformat() {
            var raw = digitsOf(num.value);
            var atEnd = num.selectionStart === num.value.length || document.activeElement !== num;
            if (/^(\+|00)/.test(raw)) {
                /* Written with its country code: keep it international until the
                   country is known, then move to that country and its national form. */
                var intl = '+' + raw.replace(/^(\+|00)/, '').replace(/\+/g, '');
                var ty = new L.AsYouType();
                var out = ty.input(intl);
                var found = ty.getCountry();
                var code = ty.getCallingCode();
                if (found && data.byIso[found] && code) {
                    if (found !== iso) { paintCountry(found); }
                    raw = intl.slice(1 + String(code).length);
                } else {
                    if (atEnd) { num.value = out; }
                    number = ty.getNumber() || null;
                    var good = !!(number && number.isValid());
                    if (good && number.country && data.byIso[number.country] && number.country !== iso) {
                        paintCountry(number.country);
                    }
                    publish(good, good ? number.number : intl);
                    return;
                }
            }
            raw = raw.replace(/\+/g, '');
            var typer = new L.AsYouType(iso);
            var shown = typer.input(raw).replace(/\s+/g, '');   /* digits as typed, no gaps */
            if (atEnd) { num.value = shown; }
            number = typer.getNumber() || null;
            var ok = !!(number && number.isValid());
            /* At rest, the number as it is read after the country code beside it:
               '+971 | 543472220', never '054 347 2220' - the national form adds the
               trunk 0 (not dialled after +971, read as a wrong number) and gaps. */
            if (ok && atEnd && document.activeElement !== num) { num.value = afterCode(number); }
            publish(ok, ok ? number.number : (raw ? '+' + (data.byIso[iso] || {}).dial + raw.replace(/^0+/, '') : ''));
        }

        function afterCode(n) {
            return String(n.nationalNumber || '');      /* the digits after the code, no trunk 0, no gaps */
        }

        function clearError() { err.hidden = true; err.textContent = ''; wrap.classList.remove('is-bad');
            num.setAttribute('aria-invalid', 'false'); if (hint) { hint.hidden = false; } }

        function showError() {
            var raw = digitsOf(num.value).replace(/^(\+|00)/, '');
            err.innerHTML = '';
            if (!raw) {
                err.textContent = t('empty');
            } else {
                /* The digits may be a whole number of another country, typed
                   without its +: say so, and offer to switch in one tap. */
                var other = L.parsePhoneNumberFromString('+' + raw);
                if (other && other.isValid() && other.country && other.country !== iso && data.byIso[other.country]) {
                    var oc = data.byIso[other.country];
                    err.textContent = t('other', nameOf(oc));
                    var b = document.createElement('button'); b.type = 'button';
                    b.textContent = t('switchTo', nameOf(oc));
                    b.addEventListener('click', function () {
                        num.value = other.formatNational();
                        setCountry(other.country, true);
                    });
                    err.appendChild(b);
                } else {
                    err.textContent = t('invalid', nameOf(data.byIso[iso]));
                }
            }
            err.hidden = false;
            wrap.classList.add('is-bad');
            num.setAttribute('aria-invalid', 'true');
            if (hint) { hint.hidden = true; }
        }

        /* ---- the country list ---- */
        var shown = [], active = -1;
        function paint() {
            var f = fold(q.value.trim()).replace(/^\+/, '');
            var pinned = [], rest = [];
            data.countries.forEach(function (c) {
                if (f && !(fold(c.name_en).indexOf(f) >= 0 || fold(c.name_ar).indexOf(f) >= 0 ||
                    c.iso.toLowerCase() === f || String(c.dial).indexOf(f) === 0)) { return; }
                (PIN.indexOf(c.iso) >= 0 ? pinned : rest).push(c);
            });
            pinned.sort(function (a, b) { return PIN.indexOf(a.iso) - PIN.indexOf(b.iso); });
            rest.sort(function (a, b) { return nameOf(a).localeCompare(nameOf(b), AR() ? 'ar' : 'en'); });
            shown = pinned.concat(rest);
            list.innerHTML = '';
            if (!shown.length) {
                var e = document.createElement('li'); e.className = 'empty'; e.textContent = t('none'); list.appendChild(e);
            }
            shown.forEach(function (c, i) {
                if (i === pinned.length && pinned.length && rest.length) {
                    var s = document.createElement('li'); s.className = 'sep'; s.setAttribute('role', 'presentation');
                    list.appendChild(s);
                }
                var li = document.createElement('li');
                li.setAttribute('role', 'option'); li.dataset.i = i;
                li.setAttribute('aria-selected', c.iso === iso ? 'true' : 'false');
                li.innerHTML = '<span class="mph-flag"></span><span class="n"></span><span class="d"></span>';
                li.children[0].textContent = flag(c.iso);
                li.children[1].textContent = nameOf(c);
                li.children[2].textContent = '+' + c.dial;
                li.addEventListener('mousedown', function (ev) { ev.preventDefault(); pick(c.iso); });
                list.appendChild(li);
            });
            active = shown.findIndex(function (c) { return c.iso === iso; });
        }
        function mark() {
            Array.prototype.forEach.call(list.querySelectorAll('li[role=option]'), function (li) {
                var on = Number(li.dataset.i) === active;
                li.setAttribute('aria-selected', on ? 'true' : 'false');
                if (on) { li.scrollIntoView({ block: 'nearest' }); }
            });
        }
        function open() {
            pop.hidden = false; cc.setAttribute('aria-expanded', 'true'); q.value = ''; paint();
            setTimeout(function () { q.focus(); mark(); }, 0);
        }
        function close(back) {
            pop.hidden = true; cc.setAttribute('aria-expanded', 'false');
            if (back) { num.focus(); }
        }
        function pick(code) { close(false); setCountry(code, true); }

        cc.addEventListener('click', function () { if (pop.hidden) { open(); } else { close(true); } });
        q.addEventListener('input', function () { paint(); active = shown.length ? 0 : -1; mark(); });
        q.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(shown.length - 1, active + 1); mark(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); mark(); }
            else if (e.key === 'Enter') { e.preventDefault(); if (shown[active]) { pick(shown[active].iso); } }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
        });
        q.addEventListener('blur', function () { setTimeout(function () {
            if (!pop.contains(document.activeElement)) { close(false); } }, 120); });

        /* ---- the number ---- */
        num.addEventListener('input', function () {
            var before = num.value;
            var clean = ascii(before);
            if (clean !== before) { num.value = clean; }
            reformat();
        });
        num.addEventListener('focus', function () { wrap.classList.add('is-focus'); });
        num.addEventListener('blur', function () {
            wrap.classList.remove('is-focus');
            if (digitsOf(num.value)) { ctrl.validate(); }
        });
        wrap.addEventListener('mousedown', function (e) {
            if (e.target === wrap) { e.preventDefault(); num.focus(); }
        });

        ctrl.e164 = function () { return number && number.isValid() ? number.number : ''; };
        ctrl.isValid = function () { return !!(number && number.isValid()); };
        ctrl.isEmpty = function () { return !digitsOf(num.value).replace(/^\+/, ''); };
        ctrl.validate = function () {
            if (ctrl.isValid()) { clearError(); return true; }
            if (ctrl.isEmpty() && !ctrl.required) { clearError(); return true; }
            showError(); return false;
        };
        ctrl.country = function () { return iso; };
        ctrl.focus = function () { num.focus(); };
        ctrl.display = function () { return number ? number.formatInternational() : input.value; };
        ctrl.clear = function () { num.value = ''; reformat(); clearError(); };
        ctrl.setRequired = function (on) { ctrl.required = !!on; num.required = !!on; };

        /* A number the page already had (a signed-in customer's): its own country. */
        var start = ascii(input.value || '').trim();
        if (start && start.replace(/\D/g, '').length > 4) {
            var p = L.parsePhoneNumberFromString(start.charAt(0) === '+' ? start : '+' + start.replace(/\D/g, ''));
            if (p && p.country && data.byIso[p.country]) { iso = p.country; num.value = p.nationalNumber; }
        }
        setCountry(iso);
    }

    window.ManiPhone = { enhance: enhance, load: load, data: function () { return data; } };
    document.dispatchEvent(new Event('maniphone:ready'));
})();
