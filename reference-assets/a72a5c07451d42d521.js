(() => {
    'use strict';

    const CONFIG = {
        API: {
            LOCATION: '/api/user-location',
            SUBMIT:   '/send_contact_form',
            TIMEOUT:  10000
        },
        REGEX: {
            EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            NAME:  /^[A-Za-z\u0600-\u06FF\s]+$/,
            PHONE: /^\+[0-9]{5,}$/
        },
        // «Contact us» with WhatsApp mandatory (GeneralSettings, the console):
        // a code on WhatsApp proves the number once per browser (leads.py).
        WA: {
            STATE:  '/api/leads/contact_state',
            CODE:   '/api/leads/contact_code',
            VERIFY: '/api/leads/contact_verify'
        },
        SEL: {
            name:         'contact-name',
            email:        'contact-email',
            phone:        'contact-phone',
            message:      'contact-message',
            sendBtn:      'contact-send-message-btn',
            formInner:    'ct-form-inner',
            successState: 'ct-success-state',
            successReset: 'ct-success-reset-btn',
            errorState:   'ct-error-state',
            errorTitle:   'ct-error-title',
            errorMsg:     'ct-error-msg',
            errorReset:   'ct-error-reset-btn'
        }
    };

    const MESSAGES = {
        en: {
            name_only_letters:    'Name must contain only letters.',
            invalid_phone_number: 'Please check your WhatsApp number.',
            invalid_email:        'Please enter a valid email address.',
            all_fields_required:  'All fields are required!',
            visitor_id_missing:   'Could not identify device. Please refresh and try again.',
            message_sent_failure: 'Failed to send your message. Please try again later.',
            limit_reached:        'You have reached the daily submission limit (3 messages).',
            sending:              'Sending...',
            send_button:          'Send Now',
            wa_sent:              'We sent a code on WhatsApp to',
            wa_sub:               'Type it here and your message goes right away',
            wa_change:            'Change number',
            wa_resend:            'Resend',
            wa_ok:                'Verified',
            wa_failed:            'We could not send the code on WhatsApp. Please try again.',
            wa_linked:            'This number is now linked to your account.'
        },
        ar: {
            name_only_letters:    'يجب أن يحتوي الاسم على أحرف فقط.',
            invalid_phone_number: 'راجع رقم الواتساب.',
            invalid_email:        'يرجى إدخال عنوان بريد إلكتروني صالح.',
            all_fields_required:  'جميع الحقول مطلوبة!',
            visitor_id_missing:   'لم نتمكن من تحديد الجهاز. يرجى تحديث الصفحة والمحاولة مرة أخرى.',
            message_sent_failure: 'لم تصل رسالتك. أعد المحاولة بعد قليل.',
            limit_reached:        'لقد وصلت إلى الحد الأقصى للإرسال اليومي (3 رسائل).',
            sending:              'جاري الإرسال...',
            send_button:          'إرسال الآن',
            wa_sent:              'أرسلنا كود على واتساب',
            wa_sub:               'اكتبه هنا وهنبعت رسالتك على طول',
            wa_change:            'تغيير الرقم',
            wa_resend:            'إعادة الإرسال',
            wa_ok:                'رقم مؤكَّد',
            wa_failed:            'تعذر إرسال الكود على واتساب. حاول مرة أخرى.',
            wa_linked:            'ربطنا الرقم ده بحسابك.'
        }
    };

    const state = { lang: 'en', submitting: false, els: {}, wa: { required: false, verified: [] } };

    const el  = (id) => { if (!state.els[id]) state.els[id] = document.getElementById(id); return state.els[id]; };
    const msg = (key) => (MESSAGES[state.lang] || MESSAGES.en)[key] || key;
    const isAr = () => state.lang === 'ar';

    const notify = (message, type = 'error') => {
        if (window.ManiAlert) {
            window.ManiAlert.show(message, type);
        } else {
            console.warn('ManiAlert Notice:', message);
        }
    };

    const validateName    = n => !n ? { ok: false, key: 'all_fields_required' } : !CONFIG.REGEX.NAME.test(n)  ? { ok: false, key: 'name_only_letters' }      : { ok: true };
    const validateEmail   = e => !e ? { ok: false, key: 'all_fields_required' } : !CONFIG.REGEX.EMAIL.test(e) ? { ok: false, key: 'invalid_email' }           : { ok: true };
    // The WhatsApp field is ManiPhone's (phone-field.js): it knows the country
    // and shows its own error under the field; the E.164 number is in .value.
    const phoneCtrl = () => el(CONFIG.SEL.phone)?.maniPhone || null;
    const validatePhone   = p => {
        const c = phoneCtrl();
        if (c && c.validate) return c.validate() ? { ok: true } : { ok: false, key: 'invalid_phone_number' };
        return !p ? { ok: false, key: 'all_fields_required' } : !CONFIG.REGEX.PHONE.test(p) ? { ok: false, key: 'invalid_phone_number' } : { ok: true };
    };
    const validateMessage = m => !m ? { ok: false, key: 'all_fields_required' }                                                                                : { ok: true };

    const restoreBtn = () => {
        const btn = el(CONFIG.SEL.sendBtn);
        if (btn) {
            btn.disabled  = false;
            btn.innerHTML = `<i class="fas fa-paper-plane"></i> ${msg('send_button')}`;
        }
    };

    const fadeOutForm = (cb) => {
        const inner = el(CONFIG.SEL.formInner);
        if (!inner) { cb && cb(); return; }
        inner.classList.add('is-leaving');
        setTimeout(() => {
            inner.hidden = true;
            inner.classList.remove('is-leaving');
            cb && cb();
        }, 290);
    };

    const fadeInForm = () => {
        const inner = el(CONFIG.SEL.formInner);
        if (!inner) return;
        inner.hidden = false;
        inner.classList.add('is-entering');
        requestAnimationFrame(() => requestAnimationFrame(() => {
            inner.classList.remove('is-entering');
        }));
    };

    const showSuccess = () => {
        fadeOutForm(() => {
            const s = el(CONFIG.SEL.successState);
            if (s) s.classList.add('ct-visible');
        });
    };

    const hideSuccess = () => {
        const s = el(CONFIG.SEL.successState);
        if (s) s.classList.remove('ct-visible');
        fadeInForm();
    };

    const showError = (key) => {
        const titleEl = el(CONFIG.SEL.errorTitle);
        const msgEl   = el(CONFIG.SEL.errorMsg);

        if (key === 'limit_reached') {
            if (titleEl) titleEl.textContent = isAr() ? 'تم الوصول للحد اليومي' : 'Daily Limit Reached';
            if (msgEl)   msgEl.innerHTML     = isAr()
                ? 'أرسلت 3 رسائل اليوم.<br>جرب غدا، أو راسلنا على واتساب مباشرة.'
                : "You've already sent 3 messages today.<br>Please try again tomorrow or reach us directly via WhatsApp.";
        } else {
            if (titleEl) titleEl.textContent = isAr() ? 'حدث خطأ' : 'Something went wrong';
            if (msgEl)   msgEl.innerHTML     = msg('message_sent_failure');
        }

        fadeOutForm(() => {
            const e = el(CONFIG.SEL.errorState);
            if (e) e.classList.add('ct-visible');
        });
    };

    const hideError = () => {
        const e = el(CONFIG.SEL.errorState);
        if (e) e.classList.remove('ct-visible');
        fadeInForm();
    };

    // ---- THE WHATSAPP CODE --------------------------------------------------
    // With WhatsApp mandatory, «Send» first asks for a code on WhatsApp (unless
    // this browser proved this number before - the list comes from the session).
    // The code box opens under the number, the button steps aside, and the
    // sixth digit sends the message: nothing else to press. The server checks
    // the proof again when the message arrives (/send_contact_form).
    const wa = { box: null, timer: null, waiting: false };

    const postJSON = async (url, body) => {
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                                       credentials: 'same-origin', body: JSON.stringify(body || {}) });
        let data = {};
        try { data = await res.json(); } catch (_) {}
        return { ok: res.ok, status: res.status, data };
    };

    const loadWaState = async () => {
        try {
            const res = await fetch(CONFIG.WA.STATE, { credentials: 'same-origin', cache: 'no-store' });
            const d = await res.json();
            state.wa.required = !!d.required;
            state.wa.verified = Array.isArray(d.verified) ? d.verified : [];
        } catch (_) {}
        paintVerified();
    };

    const isVerified = (number) => !!number && state.wa.verified.indexOf(number) >= 0;

    const paintVerified = () => {
        const wrap = el(CONFIG.SEL.phone)?.parentElement?.querySelector('.mph') || document.querySelector('#contact-form .mph');
        if (!wrap) return;
        let badge = wrap.querySelector('.cv-badge');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'cv-badge';
            badge.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
                'stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
            badge.appendChild(document.createTextNode(msg('wa_ok')));
            wrap.appendChild(badge);
        }
        wrap.classList.toggle('is-verified', state.wa.required && isVerified(el(CONFIG.SEL.phone)?.value || ''));
    };

    const codeBox = () => {
        if (wa.box && document.body.contains(wa.box)) return wa.box;
        const field = el(CONFIG.SEL.phone)?.closest('.ct-field');
        if (!field) return null;
        const box = document.createElement('div');
        box.className = 'cv';
        box.innerHTML =
            '<div><div class="cv-box" role="group">' +
            '<div class="cv-head"><i class="fab fa-whatsapp" aria-hidden="true"></i><div>' +
            '<span class="cv-sent"></span> <b class="cv-num" dir="ltr"></b><small class="cv-sub"></small></div></div>' +
            '<div class="cv-otp">' + '<input inputmode="numeric" maxlength="1" autocomplete="one-time-code">'.repeat(6) + '</div>' +
            '<p class="cv-err" hidden></p>' +
            '<div class="cv-foot"><a class="cv-change" href="#" role="button"></a>' +
            '<a class="cv-resend" href="#" role="button" aria-disabled="true"><span class="cv-rl"></span> <span class="cv-t"></span></a></div>' +
            '</div></div>';
        box.querySelector('.cv-sent').textContent = msg('wa_sent');
        box.querySelector('.cv-sub').textContent = msg('wa_sub');
        box.querySelector('.cv-change').textContent = msg('wa_change');
        box.querySelector('.cv-rl').textContent = msg('wa_resend');
        const inputs = Array.from(box.querySelectorAll('.cv-otp input'));
        inputs.forEach((b, i) => {
            b.setAttribute('aria-label', (isAr() ? 'الرقم ' : 'Digit ') + (i + 1));
            b.addEventListener('input', () => {
                b.value = b.value.replace(/\D/g, '').slice(-1);
                if (b.value) codeError('');
                if (b.value && i < 5) inputs[i + 1].focus();
                const code = inputs.map(x => x.value).join('');
                if (code.length === 6) checkCode(code);
            });
            b.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !b.value && i > 0) inputs[i - 1].focus();
            });
            b.addEventListener('paste', (e) => {
                const d = ((e.clipboardData && e.clipboardData.getData('text')) || '').replace(/\D/g, '').slice(0, 6);
                if (!d) return;
                e.preventDefault();
                d.split('').forEach((c, k) => { if (inputs[k]) inputs[k].value = c; });
                if (d.length === 6) checkCode(d); else inputs[d.length].focus();
            });
        });
        box.querySelector('.cv-change').addEventListener('click', (e) => { e.preventDefault(); closeCode(); phoneCtrl()?.focus?.(); });
        box.querySelector('.cv-resend').addEventListener('click', (e) => {
            e.preventDefault();
            if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
            askCode(true);
        });
        field.after(box);
        wa.box = box;
        return box;
    };

    const codeInputs = () => Array.from(codeBox()?.querySelectorAll('.cv-otp input') || []);

    const codeError = (text) => {
        const p = codeBox()?.querySelector('.cv-err');
        if (!p) return;
        p.textContent = text || '';
        p.hidden = !text;
    };

    const countdown = (seconds) => {
        const box = codeBox();
        const link = box.querySelector('.cv-resend'), t = box.querySelector('.cv-t');
        clearInterval(wa.timer);
        let s = Math.max(0, parseInt(seconds, 10) || 0);
        const paint = () => {
            t.textContent = s > 0 ? '0:' + String(s).padStart(2, '0') : '';
            link.setAttribute('aria-disabled', s > 0 ? 'true' : 'false');
        };
        paint();
        wa.timer = setInterval(() => { s -= 1; paint(); if (s <= 0) clearInterval(wa.timer); }, 1000);
    };

    const openCode = (masked, retryAfter) => {
        const box = codeBox();
        if (!box) return;
        box.querySelector('.cv-num').textContent = phoneCtrl()?.display?.() || masked || '';
        codeInputs().forEach(b => { b.value = ''; });
        codeError('');
        box.classList.add('is-open');
        el(CONFIG.SEL.sendBtn)?.classList.add('is-waiting');
        wa.waiting = true;
        countdown(retryAfter);
        setTimeout(() => codeInputs()[0]?.focus(), 350);
    };

    const closeCode = () => {
        if (wa.box) wa.box.classList.remove('is-open');
        el(CONFIG.SEL.sendBtn)?.classList.remove('is-waiting');
        clearInterval(wa.timer);
        wa.waiting = false;
    };

    // Asks the server for a code for the number in the field. Resolves true
    // when the number is already proven (send at once), false otherwise.
    const askCode = async (resend) => {
        const phone = el(CONFIG.SEL.phone)?.value || '';
        const btn = el(CONFIG.SEL.sendBtn);
        if (!resend && btn) { btn.disabled = true; btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${msg('sending')}`; }
        try {
            const { ok, status, data } = await postJSON(CONFIG.WA.CODE, {
                phone, country_iso: phoneCtrl()?.country?.() || '', visitor_id: sessionStorage.getItem('visitor_id')
            });
            if (ok && (data.verified || data.required === false)) {
                if (data.verified && data.number) { state.wa.verified.push(data.number); paintVerified(); }
                if (data.required === false) state.wa.required = false;
                return true;
            }
            if (ok && data.sent) { openCode(data.masked, data.retry_after); return false; }
            if (status === 429) { showError('limit_reached'); return false; }
            notify(data.message || msg('wa_failed'), 'error');
            return false;
        } catch (_) {
            notify(msg('wa_failed'), 'error');
            return false;
        } finally {
            if (!resend) restoreBtn();
        }
    };

    const checkCode = async (code) => {
        const inputs = codeInputs();
        inputs.forEach(b => { b.disabled = true; });
        let res;
        try {
            res = await postJSON(CONFIG.WA.VERIFY, { code });
        } catch (_) {
            res = { ok: false, data: {} };
        }
        inputs.forEach(b => { b.disabled = false; });
        if (res.ok && res.data.verified) {
            if (res.data.number) state.wa.verified.push(res.data.number);
            state.wa.linked = !!res.data.linked;
            closeCode();
            paintVerified();
            send();
            return;
        }
        const otp = codeBox().querySelector('.cv-otp');
        otp.classList.add('is-bad');
        setTimeout(() => {
            otp.classList.remove('is-bad');
            inputs.forEach(b => { b.value = ''; });
            inputs[0]?.focus();
        }, 450);
        codeError(res.data.message || msg('message_sent_failure'));
        if (res.data.reason === 'expired') askCode(true);
    };

    // Country, formatting and the visitor's own country (GeoIP) come with the
    // field; phone-field.js may load after this script on the first page view.
    const prefillPhone = () => {
        const input = el(CONFIG.SEL.phone);
        if (!input) return;
        const go = () => { const c = window.ManiPhone.enhance(input, { required: true }); if (c && c.ready) c.ready.catch(() => {}); };
        if (window.ManiPhone) go();
        else document.addEventListener('maniphone:ready', go, { once: true });
    };

    const submit = async () => {
        if (state.submitting) return;

        const name    = el(CONFIG.SEL.name)?.value?.trim()    || '';
        const email   = el(CONFIG.SEL.email)?.value?.trim()   || '';
        const phone   = el(CONFIG.SEL.phone)?.value?.trim()   || '';
        const message = el(CONFIG.SEL.message)?.value?.trim() || '';
        const visitorId = sessionStorage.getItem('visitor_id');

        const checks = [
            { result: validateName(name),       field: CONFIG.SEL.name },
            { result: validateEmail(email),     field: CONFIG.SEL.email },
            { result: validatePhone(phone),     field: CONFIG.SEL.phone },
            { result: validateMessage(message), field: CONFIG.SEL.message }
        ];

        for (const { result, field } of checks) {
            if (!result.ok) {
                notify(msg(result.key), 'error');
                if (window.innerWidth >= 1024) {
                    el(field)?.focus();
                }
                return;
            }
        }

        if (!visitorId) {
            notify(msg('visitor_id_missing'), 'error');
            return;
        }

        if (state.wa.required && !isVerified(phone)) {
            if (wa.waiting) { codeInputs()[0]?.focus(); return; }
            state.submitting = true;
            let proven = false;
            try { proven = await askCode(false); } finally { state.submitting = false; }
            if (!proven) return;
        }
        return send();
    };

    const send = async () => {
        if (state.submitting) return;
        const name    = el(CONFIG.SEL.name)?.value?.trim()    || '';
        const email   = el(CONFIG.SEL.email)?.value?.trim()   || '';
        const phone   = el(CONFIG.SEL.phone)?.value?.trim()   || '';
        const message = el(CONFIG.SEL.message)?.value?.trim() || '';
        const visitorId = sessionStorage.getItem('visitor_id');

        state.submitting = true;
        const btn = el(CONFIG.SEL.sendBtn);
        if (btn) {
            btn.disabled  = true;
            btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${msg('sending')}`;
        }

        try {
            const ctrl = new AbortController();
            const tid  = setTimeout(() => ctrl.abort(), CONFIG.API.TIMEOUT);

            const res = await fetch(CONFIG.API.SUBMIT, {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ name, email, phone, message, visitor_id: visitorId }),
                signal:  ctrl.signal
            });
            clearTimeout(tid);

            if (!res.ok) {
                if (res.status === 403) {
                    // The server does not hold this number as proven (a new
                    // session, the console's switch just turned on): ask now.
                    let data = {};
                    try { data = await res.json(); } catch (_) {}
                    if (data.code === 'verify_whatsapp') {
                        state.wa.required = true;
                        state.wa.verified = state.wa.verified.filter(n => n !== phone);
                        paintVerified();
                        restoreBtn();
                        state.submitting = false;
                        if (await askCode(false)) send();
                        return;
                    }
                }
                if (res.status === 429) {
                    restoreBtn();
                    state.submitting = false;
                    showError('limit_reached');
                    return;
                }
                let errMsg = msg('message_sent_failure');
                try {
                    const errData = await res.json();
                    if (String(errData?.message || '').indexOf('valid international WhatsApp') >= 0) errMsg = msg('invalid_phone_number');
                    else if (errData?.message === MESSAGES.en.all_fields_required) errMsg = msg('all_fields_required');
                    else if (errData?.message) errMsg = errData.message;
                } catch (_) {}
                throw new Error(errMsg);
            }

            await res.json();

            // Only the message is cleared: «send another message» starts from
            // the same name, address and (proven) number.
            const box = el(CONFIG.SEL.message);
            if (box) box.value = '';
            // A signed-in customer's number just became their account's: say so
            // once, on the success card.
            const done = el(CONFIG.SEL.successState);
            const note = done?.querySelector('.ct-linked');
            if (note) note.remove();
            if (state.wa.linked && done) {
                const p = document.createElement('p');
                p.className = 'ct-linked';
                p.textContent = '✓ ' + msg('wa_linked');
                done.querySelector('.ct-success-msg')?.after(p);
                state.wa.linked = false;
            }
            showSuccess();

        } catch (err) {
            console.error('Contact submit error:', err);
            notify(err.message || msg('message_sent_failure'), 'error');
            restoreBtn();
        } finally {
            state.submitting = false;
        }
    };

    const init = () => {
        state.els = {}; 
        state.lang = document.documentElement.lang || 'en';

        prefillPhone();
        loadWaState();
        el(CONFIG.SEL.phone)?.addEventListener('input', () => {
            paintVerified();
            if (wa.waiting) closeCode();          // a different number: its own code
        });

        const sendBtn = el(CONFIG.SEL.sendBtn);
        if (sendBtn) {
            sendBtn.removeEventListener('click', submit);
            sendBtn.addEventListener('click', submit);
        }

        const successReset = el(CONFIG.SEL.successReset);
        if (successReset) {
            successReset.onclick = () => {
                hideSuccess();
                setTimeout(restoreBtn, 350);
            };
        }

        const errorReset = el(CONFIG.SEL.errorReset);
        if (errorReset) {
            errorReset.onclick = () => {
                hideError();
                setTimeout(restoreBtn, 350);
            };
        }

        window.ContactForm = {
            validateName, validateEmail, validatePhone, validateMessage,
            submit,
            getLanguage: () => state.lang,
            setLanguage: (lang) => { state.lang = lang; }
        };
    };

    if (window.ManiPage) {
        window.ManiPage.register('contact', init);
    } else {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
        } else {
            init();
        }
    }
})();