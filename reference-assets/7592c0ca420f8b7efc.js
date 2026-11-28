/* ─────────────────────────────────────────────────────────────────────────────
 * mani-analytics.js — Meta Pixel + GA bootstrap, the Google OAuth popup login,
 * conversion-event delegation, and the lazy loader for the heavy third-party
 * scripts (fbevents / gtag / FingerprintJS).
 *
 * Extracted from templates/mani/shell_{ar,en}.html, where it used to be ~8 KB of
 * inline, parser-blocking JavaScript re-sent uncached in every HTML response.
 * The AR and EN copies differed only in code comments, so one shared file serves both.
 *
 * Loaded with `defer`. Server-rendered values come from window.MANI_BOOT; the GTM
 * and Meta Pixel ids still come from the #mnx-analytics-data element in the shell.
 * Do NOT put Jinja expressions in this file — it is served as a static asset.
 * ───────────────────────────────────────────────────────────────────────────── */
(function () {
    'use strict';

    // Server-rendered values arrive in one inline JSON object (window.MANI_BOOT);
    // the GTM / Meta Pixel ids stay on the #mnx-analytics-data element as before.
    var BOOT = window.MANI_BOOT || {};

    var dataElement = document.getElementById('mnx-analytics-data');
    if (!dataElement) return;

    var gtmId = dataElement.getAttribute('data-gtm');
    var pixelId = dataElement.getAttribute('data-pixel');

    if (pixelId && pixelId.trim() !== '') {
        !function (f, b, e, v, n, t, s) {
            if (f.fbq) return; n = f.fbq = function () {
                n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
            }; if (!f._fbq) f._fbq = n;
            n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        }(window, document, 'script');
        fbq('init', pixelId);
        fbq('track', 'PageView');
    }

    if (gtmId && gtmId.trim() !== '') {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { dataLayer.push(arguments); };
        gtag('js', new Date());
        gtag('config', gtmId, { anonymize_ip: true });
    }

    /* ---- One cookie writer for the whole site --------------------------
     * Two different facts travel from here to the console on the shared
     * registrable domain: which plan was clicked (pricing.js) and that the
     * visitor came here to start (below). They were written by two copies of
     * this function, and the copy that mattered was the DOMAIN calculation:
     * the console clears these cookies with its own copy of it, and if the two
     * ever disagreed the console could read a cookie it could never delete -
     * one click deciding every visit afterwards. One definition instead.
     * ------------------------------------------------------------------- */
    /* Two facts, two honest lifetimes. A plan choice has to survive a signup
     * that got interrupted and picked up the next morning. "I just pressed
     * start" does not: it describes a journey that is minutes old, and a week
     * of it would send someone to the create screen on a visit they made for
     * some other reason entirely. */
    var TTL_PLAN = 7 * 24 * 60 * 60;
    var TTL_INTENT = 30 * 60;

    function cookieDomain() {
        var h = String(location.hostname || '').toLowerCase();
        // An IP or a single-label host has no registrable domain to share.
        if (!h || h.indexOf('.') === -1 || /^[\d.]+$/.test(h)) { return ''; }
        return h.split('.').slice(-2).join('.');
    }

    function remember(name, value, ttl) {
        var d = cookieDomain();
        document.cookie = name + '=' + encodeURIComponent(value) +
            '; Max-Age=' + (ttl || TTL_PLAN) +
            '; Path=/; SameSite=Lax' +
            (location.protocol === 'https:' ? '; Secure' : '') +
            (d ? '; Domain=.' + d : '');
    }

    window.MGLSite = { remember: remember, TTL_PLAN: TTL_PLAN, TTL_INTENT: TTL_INTENT };

    /* --- Login via a real Google OAuth popup window (reliable; replaces the flaky
           One Tap). Opens the console's OAuth route in a popup; on success the popup
           posts the result back to the opener and we navigate to the user's dashboard.
           If the popup is blocked, we fall back to a normal full-page redirect. --- */
    (function () {
        // Host-aware console base: derive it from the domain the visitor is actually on
        // (managely.me -> console.managely.me) so login stays on the same domain and a
        // failover is automatic. This is done client-side because the server-rendered
        // BOOT.consoleBase is baked into the shared (domain-agnostic) page cache.
        var CONSOLE_BASE = (function () {
            var fallback = BOOT.consoleBase || '';
            try {
                var parts = (window.location.hostname || '').toLowerCase().split('.');
                if (parts.length >= 2) {
                    return 'https://console.' + parts.slice(-2).join('.');
                }
            } catch (e) {}
            return fallback;
        })();
        var LAUNCH_URL = BOOT.launchUrl || '';
        if (!CONSOLE_BASE) return;   // not configured: buttons keep their normal redirect

        function openLogin(href) {
            // Referral is NOT sent in the URL — the console reads the shared
            // 'referral_id' cookie (.managely.cloud) server-side. Sending ?ref=
            // here is redundant and risks leaking it into cached pages.
            var url = CONSOLE_BASE + '/login/google?mode=popup&origin=' + encodeURIComponent(window.location.origin);
            var w = 500, h = 660;
            var x = Math.max(0, (window.screenX || 0) + ((window.outerWidth || w) - w) / 2);
            var y = Math.max(0, (window.screenY || 0) + ((window.outerHeight || h) - h) / 3);
            var popup = window.open(url, 'managelyLogin', 'width=' + w + ',height=' + h + ',left=' + x + ',top=' + y);
            if (!popup) { window.location.href = href || LAUNCH_URL; return; }  // blocked -> full redirect
            function onMsg(e) {
                if (e.origin !== CONSOLE_BASE) return;
                var d = e.data || {};
                if (d.source !== 'managely-auth') return;
                window.removeEventListener('message', onMsg);
                if (d.ok && d.url) window.location.href = d.url;
            }
            window.addEventListener('message', onMsg);
        }

        document.addEventListener('click', function (ev) {
            var btn = ev.target.closest('.mnx-login-btn');
            if (!btn) return;
            ev.preventDefault();
            openLogin(btn.getAttribute('href'));
        }, true);

        /* ---- WHAT THE VISITOR CAME FOR TRAVELS WITH THEM ------------------
         * Every start button on this site - the hero, the pricing cards, the
         * menu, the CTA blocks - points at launch_url, and launch_url is the
         * console's /portal when they are signed in and /login/google when they
         * are not. Neither is the create screen, so pressing a button that says
         * "start free" put them on a list of the systems they do not have yet.
         *
         * The logged-out half cannot carry a query string: it leaves for Google
         * and comes back to a URL this site did not write. So it goes in a
         * cookie on the registrable domain the site and the console share -
         * the same mechanism referral_id has always used - and the console
         * reads it once when it decides where to land them (portal_landing in
         * auth_routes.py) and clears it.
         *
         * href === BOOT.launchUrl is the test, and it is exact on purpose. The
         * console is also linked as user_dashboard_url (the avatar, "Go to
         * Dashboard") and as email_hosting_url, and someone asking for their
         * dashboard must not be sent to the create screen instead. Matching
         * "any link to the console" would have done exactly that.
         * ------------------------------------------------------------------ */
        document.addEventListener('click', function (ev) {
            if (!LAUNCH_URL) { return; }
            var a = ev.target.closest('a[href]');
            if (!a || a.getAttribute('href') !== LAUNCH_URL) { return; }
            remember('mgl_intent', 'create', TTL_INTENT);
        }, true);
    })();

    document.addEventListener('click', function (e) {
        var target = e.target.closest('a, button');
        if (!target) return;

        var dataPage = target.getAttribute('data-page');
        var href = target.getAttribute('href') || '';
        var targetId = target.id || '';

        var eventName = null;
        var eventLabel = target.innerText.trim().slice(0, 30) || targetId || 'Action_Button';

        if (dataPage === 'pricing') {
            eventName = 'ViewPricing';
        } else if (dataPage === 'contact') {
            eventName = 'Contact';
        } else if (targetId === 'shellCtaBtn' || href.indexOf('/dashboard') !== -1 || target.classList.contains('mnx-login-btn')) {
            eventName = 'Lead';
        }

        if (eventName) {
            if (typeof fbq === 'function') {
                if (eventName === 'ViewPricing') {
                    fbq('trackCustom', 'ViewPricing', { content_name: eventLabel });
                } else if (eventName === 'Lead') {
                    fbq('track', 'Lead', {
                        content_name: eventLabel,
                        content_category: BOOT.country || 'Global',
                        value: Number(BOOT.lowestPrice || 99),
                        currency: 'USD'
                    });
                } else {
                    fbq('track', eventName, { content_name: eventLabel });
                }
            }
            if (typeof gtag === 'function') {
                gtag('event', eventName, {
                    'event_category': 'engagement',
                    'event_label': eventLabel
                });
            }
        }
    });

    var scriptsLoaded = false;
    var fallbackTimer;
    var interactionEvents = ['scroll', 'mousemove', 'touchstart', 'keydown', 'click'];

    function loadHeavyScripts() {
        if (scriptsLoaded || /bot|crawler|spider|lighthouse|pagespeed/i.test(navigator.userAgent)) return;
        scriptsLoaded = true;
        interactionEvents.forEach(function (evt) { window.removeEventListener(evt, triggerLoad, { passive: true }); });
        if (fallbackTimer) clearTimeout(fallbackTimer);

        if (pixelId && pixelId.trim() !== '') {
            var fbScript = document.createElement('script');
            fbScript.async = true;
            fbScript.src = "https://connect.facebook.net/en_US/fbevents.js";
            document.head.appendChild(fbScript);
        }

        if (gtmId && gtmId.trim() !== '') {
            var gtagScript = document.createElement('script');
            gtagScript.async = true;
            gtagScript.src = "https://www.googletagmanager.com/gtag/js?id=" + gtmId;
            document.head.appendChild(gtagScript);
        }

        var fpScript = document.createElement('script');
        fpScript.src = "https://cdn.jsdelivr.net/npm/@fingerprintjs/fingerprintjs@3/dist/fp.min.js";
        fpScript.async = true;
        fpScript.onload = function () {
            var localFp = document.createElement('script');
            localFp.src = BOOT.fingerprintUrl || '/static/js/shell/fingerprint.js';
            localFp.async = true;
            document.body.appendChild(localFp);
        };
        document.body.appendChild(fpScript);
    }

    function triggerLoad() {
        if ('requestIdleCallback' in window) {
            requestIdleCallback(loadHeavyScripts, { timeout: 2000 });
        } else {
            requestAnimationFrame(loadHeavyScripts);
        }
    }

    interactionEvents.forEach(function (evt) { window.addEventListener(evt, triggerLoad, { once: true, passive: true }); });
    fallbackTimer = setTimeout(triggerLoad, 3500);
})();
