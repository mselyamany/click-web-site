/* ============================================================================
 * visitor-notice.js - operator-to-visitor message, docked (non-blocking).
 *
 * Replaces the inline block that used to be duplicated in shell_ar.html and
 * shell_en.html (~243 identical lines each). Language is read at runtime from
 * <html lang>, so there is one implementation instead of two.
 *
 * Behaviour notes that are deliberate, not incidental:
 *   - The card is placed on the side OPPOSITE .mnx-rail, measured at runtime,
 *     so it is correct in any language without a second rule.
 *   - The message is written with textContent. It is operator-authored data,
 *     never markup.
 *   - Polling stops while the tab is hidden and resumes on focus.
 *   - It does not block the page. The visitor keeps browsing.
 * ========================================================================= */
(function () {
    'use strict';

    var API_GET     = '/api/visitor-notice';
    var API_DISMISS = '/api/dismiss-visitor-notice';
    var POLL_MS     = 60000;
    var ENTER_MS    = 1600;   // let the page settle before interrupting

    var lang    = (document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
    var isRTL   = lang === 'ar';
    var CONTACT = '/' + (isRTL ? 'ar' : 'en') + '/contact';

    var T = isRTL
        // The card is signed "Ghaith — Sales Manager". Saying "from the support
        // team" underneath it contradicts the name directly above it, and the
        // visitor reads the contradiction before they read the message.
        ? { got: 'فهمت', reply: 'الرد', meta: 'رسالة مباشرة · الآن', close: 'إغلاق' }
        : { got: 'Got it', reply: 'Reply', meta: 'Direct message · now', close: 'Close' };

    var card = null;
    var veil = null;
    var timer = null;
    var currentId = null;

    // Ghaith's bubble owns the corner it sits in. If this card lands on the
    // same side, its bottom is raised to clear him by the same 26px he keeps
    // from the page edge -- edge, 26, Ghaith, 26, this card. A no-op when the
    // corner is not actually shared.
    function stackAboveGhaith(el) {
        var g = document.querySelector('.ghx-launch');
        if (!g) return;
        var gr = g.getBoundingClientRect();
        var er = el.getBoundingClientRect();
        if (er.right > gr.left && er.left < gr.right) {
            el.style.setProperty('--lift', Math.round(window.innerHeight - gr.top + 26) + 'px');
        }
    }

    // Dock on the side opposite the navigation rail, whatever the language.
    function placeOppositeRail(el) {
        var rail = document.querySelector('.mnx-rail');
        if (!rail) return;                       // logical inset-inline-end already applied
        var r = rail.getBoundingClientRect();
        if (!r.width) return;
        var railOnRight = (r.left + r.width / 2) > window.innerWidth / 2;
        el.classList.toggle('is-dock-left', railOnRight);
        el.classList.toggle('is-dock-right', !railOnRight);
    }

    function remove() {
        releaseScreen('notice');
        if (!card) return;
        var el = card, vl = veil;
        card = null;
        veil = null;
        currentId = null;
        el.classList.add('mnx-out');
        el.classList.remove('mnx-in');
        if (vl) vl.classList.remove('mnx-in');
        setTimeout(function () {
            if (el.parentNode) el.parentNode.removeChild(el);
            if (vl && vl.parentNode) vl.parentNode.removeChild(vl);
        }, 600);
    }

    /* ------------------------------------------------------------- the lock
     *
     * Two cards can want the screen at the same moment: this one, and the
     * other overlay on the site. Two overlays stacked
     * on one veil is not a layout problem to be nudged with z-index -- it is
     * two people talking at once.
     *
     * So they share a claim. Whoever gets there first keeps the screen; the
     * other is told when it is free and tries again. The lock lives on
     * `window` and is created by whichever script loads first, so neither
     * file depends on the other being present at all.
     */
    function popupLock() {
        if (!window.__mnxPopup) {
            window.__mnxPopup = { owner: null, waiting: [] };
        }
        return window.__mnxPopup;
    }

    function claimScreen(who) {
        var L = popupLock();
        if (L.owner && L.owner !== who) return false;
        L.owner = who;
        return true;
    }

    function releaseScreen(who, retry) {
        var L = popupLock();
        if (L.owner !== who) return;
        L.owner = null;
        var next = L.waiting.shift();
        if (next) { try { next(); } catch (e) {} }
    }

    function waitForScreen(fn) {
        popupLock().waiting.push(fn);
    }

    // check() polls on a timer, so a notice that arrives while the voice card
    // is up used to push a fresh closure onto the queue on EVERY tick. The
    // queue then drained into several shows of the same message. One pending
    // entry is all that is ever meaningful.
    var queued = false;

    function queueOnce(fn) {
        if (queued) return;
        queued = true;
        waitForScreen(function () {
            queued = false;
            fn();
        });
    }

    function dismiss() {
        var id = currentId;
        remove();
        if (!id) return;
        fetch(API_DISMISS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notice_id: id }),
            // keepalive so the POST survives a full page navigation, which is
            // what happens when the router is unavailable and we fall back to
            // a plain href.
            keepalive: true
        }).catch(function () { /* the card is already gone; retry happens on next poll */ });
    }

    // Reply is an answer, so the notice is answered: dismiss it first, then
    // move. Router first to keep the SPA intact; href only as a fallback.
    function goReply(e) {
        if (e && e.preventDefault) e.preventDefault();
        dismiss();
        if (window.ManiRouter && typeof window.ManiRouter.navigate === 'function') {
            window.ManiRouter.navigate('contact');
        } else {
            window.location.href = CONTACT;
        }
    }

    function show(data) {
        if (card) return;
        if (!claimScreen('notice')) {
            // The voice card has the screen. Come back when it lets go --
            // the message keeps until then; it is not dropped.
            var pending = data;
            queueOnce(function () { if (!card) show(pending); });
            return;
        }

        currentId = data.notice_id;

        card = document.createElement('div');
        card.id = 'visitorNotice';
        card.setAttribute('role', 'status');
        card.setAttribute('aria-live', 'polite');
        card.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
        card.innerHTML =
            '<div class="mnx-nh">' +
              '<div class="mnx-ava">' +
                '<img src="/static/img/ghaith/ghaith-face.webp?v=3" alt="">' +
                '<span class="mnx-ring"></span>' +
              '</div>' +
              '<div class="mnx-who">' +
                '<div class="mnx-nm">' + (isRTL ? 'غيث — مدير المبيعات' : 'Ghaith — Sales Manager') +
                  '<svg class="mnx-vf" viewBox="0 0 24 24" aria-hidden="true">' +
                  '<circle cx="12" cy="12" r="11" fill="currentColor"/>' +
                  '<path d="M7.2 12.3l3.2 3.2 6.4-6.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
                  '</svg>' +
                '</div>' +
                '<div class="mnx-mt"></div>' +
              '</div>' +
              '<button class="mnx-x" type="button"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" ' +
              'stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button>' +
            '</div>' +
            '<p class="mnx-bd"></p>' +
            '<div class="mnx-ft">' +
              '<a class="mnx-b mnx-reply"></a>' +
              '<button class="mnx-b mnx-g mnx-got" type="button"></button>' +
            '</div>';


        var x = card.querySelector('.mnx-x');
        x.setAttribute('aria-label', T.close);
        card.querySelector('.mnx-mt').textContent = T.meta;
        card.querySelector('.mnx-bd').textContent = data.message;   // never innerHTML
        var ok = card.querySelector('.mnx-got');
        ok.textContent = T.got;
        var reply = card.querySelector('.mnx-reply');
        reply.textContent = T.reply;
        reply.setAttribute('href', CONTACT);

        x.addEventListener('click', dismiss);
        ok.addEventListener('click', dismiss);
        reply.addEventListener('click', goReply);

        veil = document.createElement('div');
        veil.id = 'visitorVeil';
        // Clicking the blur is the gesture everyone tries first. Honour it,
        // otherwise the softened page reads as a trap.
        veil.addEventListener('click', dismiss);

        document.body.appendChild(veil);
        document.body.appendChild(card);
        placeOppositeRail(card);
        stackAboveGhaith(card);

        setTimeout(function () {
            if (card) card.classList.add('mnx-in');
            if (veil) veil.classList.add('mnx-in');
        }, ENTER_MS);
    }

    function check() {
        if (document.hidden) return;             // do not poll a tab nobody is looking at
        fetch(API_GET)
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (data && data.has_notice) {
                    show(data);
                } else if (card) {
                    remove();                    // revoked or expired from the console
                }
            })
            .catch(function () { /* offline or blocked - the next tick retries */ });
    }

    function start() {
        check();
        timer = setInterval(check, POLL_MS);
    }

    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) check();
    });

    window.addEventListener('resize', function () {
        if (card) placeOppositeRail(card);
    });

    window.addEventListener('beforeunload', function () {
        if (timer) clearInterval(timer);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
