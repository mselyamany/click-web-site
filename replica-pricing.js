// pricing.js
// Fixes: symbol/number separation · SPA-safe currency state · single event listener

(() => {
    'use strict';

    // ── Global currency state (set by currency-switcher, read here) ────────────
    // We read window._mnxCurr.current so we always start with the user's selection.

    // ── Single global currency listener (bound once, never duplicated) ─────────
    if (!window._pricingCurrListener) {
        window._pricingCurrListener = true;
        window.addEventListener('currency-changed', e => {
            const curr = e.detail?.currency;
            if (!curr?.code) return;

            // Find the pricing switch wherever it lives right now
            const sw = document.getElementById('pricing-switch');
            const period = sw?.checked ? 'annual' : 'monthly';

            // Only reload if the pricing fragment is mounted
            if (document.getElementById('pricing-section')) {
                _loadPricing(period, curr);
            }
        });
    }

    // ── The plan a visitor clicked has to reach the console ───────────────────
    if (!window._pricingPlanCookie) {
        window._pricingPlanCookie = true;

        document.addEventListener('click', ev => {
            const btn = ev.target.closest('.pr-card-btn[data-pid]');
            const pid = btn && btn.dataset.pid;
            if (!pid) return;
            if (!window.MGLSite) { return; }
            const sw = document.getElementById('pricing-switch');
            MGLSite.remember('mgl_plan', pid);
            MGLSite.remember('mgl_plan_term', sw && sw.checked ? 'annual' : 'monthly');
        }, true);
    }

    // ── Shared loader (module-level so the global listener can call it) ─────────
    let _loadPricing = () => { };

    const initPricing = () => {
        'use strict';

        if (window._prObservers) window._prObservers.forEach(o => o.disconnect());
        window._prObservers = [];

        // ── The two faces of the page: a subscription, and a one-off ──────────────
        //
        // #cloud and #implementation are panes with ids, so a face is a place you
        // can link to and come back to. The hash is the single source of truth:
        // it decides which face opens on load, it follows the visitor when they
        // switch, and it still works when a link elsewhere on the site sends them
        // straight to /pricing#implementation.
        //
        // history.replaceState, not push: switching face is choosing how to read
        // one page, and a visitor who presses Back expects the page they came
        // from, not the other tab.
        const initFaces = () => {
            const bar = document.getElementById('prFaces');
            if (!bar) return;

            const panes = {
                cloud: document.getElementById('cloud'),
                impl: document.getElementById('implementation')
            };
            if (!panes.cloud || !panes.impl) return;

            const HASH = { cloud: '#cloud', impl: '#implementation' };
            const buttons = bar.querySelectorAll('.pr-face[data-face]');

            const show = (face, writeHash) => {
                if (!panes[face]) face = 'cloud';

                Object.keys(panes).forEach(key => {
                    panes[key].hidden = (key !== face);
                });

                // The face that arrives, arrives softly. Restarting the class is
                // what replays the animation on a second switch.
                const shown = panes[face];
                shown.classList.remove('pr-face-in');
                void shown.offsetWidth;
                shown.classList.add('pr-face-in');

                buttons.forEach(btn => {
                    const on = btn.dataset.face === face;
                    btn.classList.toggle('is-on', on);
                    btn.setAttribute('aria-selected', on ? 'true' : 'false');
                });

                if (writeHash && window.history && history.replaceState) {
                    history.replaceState(null, '', location.pathname + location.search + HASH[face]);
                }
            };

            const faceOfHash = () => {
                const h = (location.hash || '').toLowerCase();
                return (h === '#implementation' || h === '#impl') ? 'impl' : 'cloud';
            };

            buttons.forEach(btn => {
                btn.addEventListener('click', () => {
                    show(btn.dataset.face, true);
                    /* Switching face from halfway down one shelf must not drop
                       the reader halfway down the other one. */
                    if (bar.getBoundingClientRect().top < 80) { toTop(); }
                });
            });

            if (!window._prFacesHash) {
                window._prFacesHash = true;
                window.addEventListener('hashchange', () => {
                    if (document.getElementById('prFaces')) show(faceOfHash(), false);
                });
            }

            /* THE READER LANDS AT THE TOP OF THE FACE THEY ASKED FOR.
               One scroll is not enough: the packages reveal themselves as they
               come into view, and a card that grows after the scroll has been
               issued leaves the switcher sitting half off the screen. So the
               position is taken again once the entrance is over, and corrected
               only if it actually drifted. */
            const toTop = () => {
                const scroller = bar.closest('.mnx-page')
                    || document.scrollingElement || document.documentElement;
                /* getBoundingClientRect is measured from the window, and this
                   scroller starts below a 60px bar, so the scroller's own top
                   has to come out of the sum - otherwise the switcher lands
                   behind the header by exactly that much. */
                const offsetInScroller = () => {
                    const barTop = bar.getBoundingClientRect().top;
                    const scTop = (scroller === document.scrollingElement
                        || scroller === document.documentElement)
                        ? 0 : scroller.getBoundingClientRect().top;
                    return barTop - scTop;
                };
                const land = () => {
                    const y = scroller.scrollTop + offsetInScroller() - 20;
                    if (scroller.scrollTo) scroller.scrollTo({ top: y, behavior: 'smooth' });
                    else scroller.scrollTop = y;
                };
                land();
                setTimeout(() => {
                    if (Math.abs(offsetInScroller() - 20) > 4) { land(); }
                }, 420);
            };

            /* Every plan card ends with a link to the implementation packages,
               because "who sets this up" is the question a plan card leaves a
               buyer holding. The link is a real href, so it is crawlable and it
               opens in a new tab like any link - but a plain click stays on the
               page and slides to the other face. */
            document.querySelectorAll('[data-face-go]').forEach(link => {
                link.addEventListener('click', ev => {
                    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
                    ev.preventDefault();
                    show(link.dataset.faceGo, true);
                    toTop();
                });
            });

            // No hash means the cloud face, which is the page most visitors came for.
            show(faceOfHash(), false);
        };

        initFaces();

        const lang = (typeof ManiRouter !== 'undefined' && ManiRouter.lang)
            ? ManiRouter.lang
            : (document.documentElement.lang || 'en');

        const T = {
            en: {
                yr: 'Yearly', mo: 'Monthly', start: 'Start 7-day trial',
                s_user: '/user/mo', s_mo: '/mo', s_users: 'users',
                per_user_mo: 'per concurrent user / month',
                m_title: 'What %s runs',
                m_sub: '%c core ERP apps in every plan, and %a store add-ons free in this one.',
                m_core: 'Core apps',
                m_core_note: 'The heart of the system, complete in every plan with no difference.',
                m_addons: 'Store add-ons \u2014 %a free in this plan',
                m_addons_note: 'Installed from the store in one click; the list follows your country store.',
                m_foot: 'Every add-on included in a plan is free \u2014 there is no extra charge on any of them.',
                mo_unit: 'per month',
                billed_each: 'a year', billed_flat: 'a year',
                that_is: 'total',
                billed_tip: 'One payment for the whole year, not every month. On the monthly plan you pay once a month instead.',
                unavail: 'Unavailable',
                unlimited: 'Unlimited users — you pay for concurrent ones',
                tooltip: 'Register your whole team at no charge — no limit on how many people you add. You pay for how many of them can work at the same time: %s.',
                err: 'Error fetching pricing',
            },
            ar: {
                yr: 'سنوي', mo: 'شهري', start: 'ابدأ تجربة 7 أيام',
                s_user: '/مستخدم/شهر', s_mo: '/شهر', s_users: 'مستخدم',
                per_user_mo: 'لكل مستخدم متزامن في الشهر',
                m_title: 'اللي بتشغّله باقة %s',
                m_sub: '%c برامج ERP أساسية في كل الباقات، و%a من إضافات المتجر مجانًا في الباقة دي.',
                m_core: 'البرامج الأساسية',
                m_core_note: 'دي نواة النظام، وموجودة بالكامل في كل الباقات من غير فرق.',
                m_addons: 'إضافات المتجر \u2014 %a مجانًا في الباقة دي',
                m_addons_note: 'بتتثبّت من المتجر بنقرة، والقايمة بتتحدث مع متجر بلدك.',
                m_foot: 'كل إضافة مشمولة في الباقة مجانية \u2014 مفيش أي رسوم إضافية عليها.',
                mo_unit: 'شهريًا',
                billed_each: 'في السنة', billed_flat: 'في السنة',
                that_is: 'إجمالي',
                billed_tip: 'دفعة واحدة عن السنة كاملة، لا كل شهر. وإذا اخترت الاشتراك الشهري تدفع مرة كل شهر.',
                unavail: 'غير متوفر',
                unlimited: 'عدد مستخدمين غير محدود — تدفع على المتزامنين',
                tooltip: 'سجّل فريقك كله بلا أي رسوم — مفيش حد لعدد اللي تضيفهم. اللي بتدفع عليه هو عدد اللي يشتغلوا مع بعض في نفس الوقت: %s.',
                err: 'خطأ في جلب الأسعار',
            },
        }[lang] || {};

        function fmtNum(n) {
            if (n == null || isNaN(n)) return '--';
            const f = parseFloat(n);
            return (f % 1 === 0) ? f.toString() : f.toFixed(2);
        }

        function fmtWhole(n) {
            if (n == null || isNaN(n)) return '--';
            // Always Latin digits: the 'ar-EG' locale renders Arabic-Indic numerals.
            // Grouping stays the same; only the numeral system is forced.
            return Math.round(parseFloat(n)).toLocaleString('en-US');
        }

        function initTooltips() {
            document.getElementById('pr-tooltip-bubble')?.remove();

            const bubble = Object.assign(document.createElement('div'), { id: 'pr-tooltip-bubble' });
            Object.assign(bubble.style, {
                position: 'fixed', zIndex: '99999',
                background: '#fff', color: '#1b2a4a',
                fontSize: '13.5px', fontWeight: '600', lineHeight: '1.65',
                padding: '16px 18px', borderRadius: '12px',
                width: '250px', textAlign: 'center', whiteSpace: 'normal',
                pointerEvents: 'none', opacity: '0', visibility: 'hidden',
                transition: 'opacity .25s, visibility .25s',
                boxShadow: '0 12px 40px -8px rgba(37,99,235,.15), 0 0 0 1px #e2e8f0',
                left: '-9999px', top: '-9999px',
            });
            document.body.appendChild(bubble);

            let activeTip = null;

            function show(tip, sticky) {
                const list = tip.getAttribute('data-tooltip-list');
                if (list) {
                    bubble.textContent = list;
                    Object.assign(bubble.style, { whiteSpace: 'pre-line', textAlign: 'start' });
                } else {
                    bubble.textContent = tip.getAttribute('data-tooltip');
                    Object.assign(bubble.style, { whiteSpace: 'normal', textAlign: 'center' });
                }
                Object.assign(bubble.style, { opacity: '1', visibility: 'visible' });

                const h = bubble.offsetHeight;
                const ir = tip.getBoundingClientRect();
                const card = tip.closest('.pr-card');
                const pr = card ? card.getBoundingClientRect() : ir;
                const bw = 250;

                let left = pr.left + pr.width / 2 - bw / 2;
                let top = ir.top - h - 14;
                if (left < 8) left = 8;
                if (left + bw > innerWidth - 8) left = innerWidth - bw - 8;
                if (top < 8) top = ir.bottom + 10;

                Object.assign(bubble.style, { left: left + 'px', top: top + 'px' });
                if (sticky) { activeTip = tip; tip.classList.add('is-active'); }
            }

            function hide(force) {
                if (!force && activeTip) return;
                Object.assign(bubble.style, { opacity: '0', visibility: 'hidden', left: '-9999px', top: '-9999px' });
                if (activeTip) { activeTip.classList.remove('is-active'); activeTip = null; }
            }

            document.querySelectorAll('.frag-pricing .pr-tooltip').forEach(tip => {
                tip.addEventListener('mouseenter', () => { if (!activeTip) show(tip, false); });
                tip.addEventListener('mouseleave', () => hide(false));
                tip.addEventListener('click', e => {
                    e.stopPropagation();
                    activeTip === tip ? hide(true) : (hide(true), show(tip, true));
                });
            });

            document.addEventListener('click', () => hide(true));
            window.addEventListener('scroll', () => hide(true), { passive: true });
        }

        // The seven core modules, handed over by the template from the one
        // server-side list. Read once; an empty list simply hides the section.
        const CORE_APPS = (() => {
            try { return JSON.parse(document.getElementById('pr-core-apps').textContent) || []; }
            catch (e) { return []; }
        })();

        // The card's limits are not composed here. The server writes them -- the
        // counting and the Arabic plurals live in one place, and the same array
        // is what the first paint rendered -- so this only paints what arrived.
        // A period switch therefore cannot word a line differently from the way
        // the page was delivered.
        function renderFeatures(idx, p) {
            const list = document.getElementById('feats-' + idx);
            if (!list) { return; }

            const paint = (ul, lines) => {
                ul.innerHTML = (Array.isArray(lines) ? lines : []).map(f =>
                    '<li><i class="fas fa-check" aria-hidden="true"></i><span>' + f.t +
                    (f.q ? ' <span class="pr-f-q">\u2014 ' + f.q + '</span>' : '') +
                    (f.tip ? '<span class="pr-tooltip" tabindex="0" role="button"' +
                             ' aria-label="' + f.tip + '" data-tooltip="' + f.tip + '">' +
                             '<i class="fas fa-info-circle" aria-hidden="true"></i></span>' : '') +
                    '</span></li>').join('');
            };
            paint(list, p.features);
            // The AI Team lines: the welcome credit is the term's own, so the
            // monthly and the yearly view each show theirs.
            const ai = document.getElementById('ai-' + idx);
            if (ai) { paint(ai, p.ai_features); }

            const opener = document.getElementById('opener-' + idx);
            const note = document.getElementById('opener-n-' + idx);
            const addons = Array.isArray(p.addons) ? p.addons.length : 0;
            if (opener) {
                if (!CORE_APPS.length && !addons) { opener.hidden = true; return; }
                if (note) { note.textContent = p.opener_note || note.textContent; }
                opener.hidden = false;
                openers.set(opener, p);
            }
        }

        // Which plan each button opens. A Map, not a data-index, so a re-render
        // cannot leave a button pointing at a plan that is no longer on the page.
        const openers = new Map();

        function initModules() {
            const veil = document.getElementById('pr-veil');
            if (!veil) { return; }

            // OUT OF THE FRAGMENT, ONTO <body>. Authored inside the card column so
            // the markup sits with what it describes, but left there it is trapped:
            // the page wrapper is `isolation: isolate`, so no z-index in it can beat
            // the rail or the assistant bubble, and a transformed ancestor makes
            // `position: fixed` resolve against that ancestor -- which is what held
            // the dialog under the top bar. The home page's demo modal does the same.
            if (veil.parentElement !== document.body) {
                // A previous mount of this fragment may have left one behind.
                document.querySelectorAll('body > #pr-veil').forEach(el => {
                    if (el !== veil) { el.remove(); }
                });
                document.body.appendChild(veil);
            }

            if (veil.dataset.bound) { return; }
            veil.dataset.bound = '1';

            let lastFocus = null;

            const open = (p) => {
                const names = (p.addons || [])
                    .map(a => (lang === 'ar' ? a.name_ar : null) || a.name || '')
                    .filter(Boolean);
                const pname = (lang === 'ar' ? (p.package_name_ar || p.package_name) : p.package_name) || '';

                document.getElementById('pr-m-title').textContent = T.m_title.replace('%s', pname);
                document.getElementById('pr-m-sub').textContent = T.m_sub
                    .replace('%c', fmtWhole(CORE_APPS.length))
                    .replace('%a', fmtWhole(names.length));

                const tile = (n) =>
                    '<div class="pr-m-item"><i class="fas fa-check" aria-hidden="true"></i>' + n + '</div>';

                document.getElementById('pr-m-body').innerHTML =
                    (CORE_APPS.length
                        ? '<div class="pr-m-sect">' + T.m_core + '</div>' +
                          '<p class="pr-m-note">' + T.m_core_note + '</p>' +
                          '<div class="pr-m-grid">' + CORE_APPS.map(tile).join('') + '</div>'
                        : '') +
                    (names.length
                        ? '<div class="pr-m-gap"></div>' +
                          '<div class="pr-m-sect">' +
                          T.m_addons.replace('%a', fmtWhole(names.length)) + '</div>' +
                          '<p class="pr-m-note">' + T.m_addons_note + '</p>' +
                          '<div class="pr-m-grid">' + names.map(tile).join('') + '</div>'
                        : '');

                document.getElementById('pr-m-note').textContent = T.m_foot;

                lastFocus = document.activeElement;
                veil.hidden = false;
                document.body.classList.add('pr-locked');
                document.getElementById('pr-m-x').focus();
            };

            const close = () => {
                veil.hidden = true;
                document.body.classList.remove('pr-locked');
                if (lastFocus) { lastFocus.focus(); }
            };

            // The two listeners below outlive the element they close over: the
            // router can replace the pricing fragment while they stay on document.
            // A detached dialog answers nothing.
            document.addEventListener('click', (e) => {
                if (!veil.isConnected) { return; }
                const btn = e.target.closest('.pr-opener');
                if (btn && openers.has(btn)) { e.preventDefault(); open(openers.get(btn)); return; }
                if (e.target === veil || e.target.closest('#pr-m-x')) { close(); }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && veil.isConnected && !veil.hidden) { close(); }
            });

            // It now lives on <body>, outside the fragment the router replaces,
            // so it has to take itself down with the page that owns it.
            window.addEventListener('fragment-unmount', function handler(e) {
                if (e.detail && e.detail.page === 'pricing') {
                    document.body.classList.remove('pr-locked');
                    veil.remove();
                    window.removeEventListener('fragment-unmount', handler);
                }
            });
        }

        // ── THE PLAN STAYS WITH YOU ────────────────────────────────────────
        // Once a card's head has scrolled away, a small glass bar takes its
        // place at the top of the card: the plan's name and the section being
        // read, its price (per user, or monthly with its number of users), the
        // card's own Start button, and a thin line for how far down the card
        // the reader is. It belongs to its card - sticky inside it - so it
        // never sits over another plan, and it leaves before the card's
        // implementation footer. Side by side on a wide screen the three bars
        // line up like the head of a comparison table.
        const sticks = [];

        function initStick() {
            for (let idx = 1; idx <= 3; idx++) {
                const card = document.getElementById('card-' + idx);
                const head = card && card.querySelector('.pr-card-head');
                const body = card && card.querySelector('.pr-card-body');
                if (!card || !head || !body || card.querySelector('.pr-stick')) continue;
                const el = document.createElement('div');
                el.className = 'pr-stick';
                el.innerHTML = '<div class="pr-stick-bar">' +
                    '<span class="pr-stick-p"><span class="pr-stick-n"><span data-s-name></span>' +
                    '<span class="pr-stick-sec" data-s-sec></span></span>' +
                    '<b><bdi data-s-price></bdi><small data-s-unit></small></b></span>' +
                    '<a class="mni-btn pr-stick-btn" tabindex="-1"></a></div>';
                card.insertBefore(el, body);
                const main = document.getElementById('package-btn-' + idx);
                const go = el.querySelector('.pr-stick-btn');
                go.addEventListener('click', ev => {
                    // The card's own button: same link, same plan remembered.
                    ev.preventDefault();
                    if (main) main.click();
                });
                sticks.push({ idx, el, card, head, go, main,
                              secs: [...body.querySelectorAll('.pr-sect')],
                              foot: card.querySelector('.pr-card-impl-wrap') });
            }
            if (!sticks.length) return;
            let scroller = sticks[0].card.parentElement;
            while (scroller && scroller !== document.body &&
                   !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
                scroller = scroller.parentElement;
            }
            const target = (!scroller || scroller === document.body) ? window : scroller;
            let raf = 0;
            const update = () => {
                raf = 0;
                const top = (target === window ? 0 : scroller.getBoundingClientRect().top) + 80;
                sticks.forEach(st => {
                    const h = st.head.getBoundingClientRect();
                    const c = st.card.getBoundingClientRect();
                    const end = st.foot ? st.foot.getBoundingClientRect().top : c.bottom;
                    const on = h.bottom < top - 40 && end > top + 10;
                    st.el.classList.toggle('is-on', on);
                    st.go.tabIndex = on ? 0 : -1;
                    if (!on) return;
                    const span = Math.max(1, end - h.bottom - 60);
                    const done = Math.min(1, Math.max(0, (top - h.bottom) / span));
                    st.el.style.setProperty('--pr-read', done.toFixed(3));
                    let cur = '';
                    st.secs.forEach(sec => {
                        if (sec.offsetParent && sec.getBoundingClientRect().top < top + 10) {
                            cur = (sec.firstChild && sec.firstChild.textContent || '').trim();
                        }
                    });
                    const out = st.el.querySelector('[data-s-sec]');
                    if (out.dataset.v !== cur) {
                        out.dataset.v = cur;
                        out.classList.add('is-swap');
                        setTimeout(() => { out.textContent = cur; out.classList.remove('is-swap'); }, 150);
                    }
                });
            };
            const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
            target.addEventListener('scroll', onScroll, { passive: true });
            window.addEventListener('resize', onScroll, { passive: true });
            window.addEventListener('fragment-unmount', function off(e) {
                if (e.detail && e.detail.page === 'pricing') {
                    target.removeEventListener('scroll', onScroll);
                    window.removeEventListener('resize', onScroll);
                    window.removeEventListener('fragment-unmount', off);
                }
            });
            update();
        }

        function fillStick(idx, p, symbol) {
            const st = sticks.find(x => x.idx === idx);
            if (!st) return;
            const name = document.getElementById('package-name-' + idx);
            st.el.querySelector('[data-s-name]').textContent = name ? name.textContent.trim() : '';
            const now = p.price_month != null ? p.price_month : p.price;
            const n = fmtWhole(now);
            st.el.querySelector('[data-s-price]').textContent = lang === 'ar' ? (n + ' ' + symbol) : (symbol + n);
            const unit = st.el.querySelector('[data-s-unit]');
            if (p.pricing_type === 'per_user') {
                unit.textContent = T.s_user;
            } else {
                unit.innerHTML = T.s_mo + (p.users ? ' <i>\u00b7</i> <em>' + fmtWhole(p.users) + '</em> ' + T.s_users : '');
                // (kept: on the sticky bar the card's head, and its count, are out of sight)
            }
            const label = st.main ? (st.main.dataset.label || st.main.textContent.trim()) : T.start;
            st.go.textContent = label;
            st.go.classList.toggle('mni-btn--outline', !p.highlight);
            st.el.hidden = !p.available;
        }

        function renderPricing(pkgs, period) {
            for (let i = 0; i < 3; i++) {
                const idx = i + 1;
                const wrap = document.getElementById('package-' + idx);
                if (!wrap) continue;

                const p = pkgs[i];
                if (!p) { wrap.hidden = true; continue; }
                wrap.hidden = false;

                const card = document.getElementById('card-' + idx);
                const badge = wrap.querySelector('.pr-pop-badge');
                const btn = document.getElementById('package-btn-' + idx);

                wrap.classList.toggle('pr-col--featured', !!p.highlight);
                card?.classList.toggle('pr-card--featured', !!p.highlight);
                if (badge) badge.hidden = !p.highlight;
                if (btn) {
                    btn.classList.toggle('mni-btn--outline', !p.highlight);
                }

                const offerBadge = document.getElementById('offer-badge-' + idx);
                if (offerBadge) offerBadge.hidden = !p.has_special_offer;

                const nameEl = document.getElementById('package-name-' + idx);
                if (nameEl) nameEl.textContent = (lang === 'ar' ? p.package_name_ar : null) || p.package_name;

                const symbol = lang === 'ar'
                    ? (p.currency_code === 'USD' ? 'دولار' : (p.currency_symbol_ar || p.currency_code))
                    : (p.currency_symbol_en || p.currency_code || '$');

                const amount = (v) => {
                    const n = fmtWhole(v);
                    return '<bdi>' + (lang === 'ar' ? (n + ' ' + symbol)
                                                    : (symbol + ' ' + n)) + '</bdi>';
                };

                const priceWrap = document.querySelector(`#package-${idx} .pr-price-wrap`);
                if (priceWrap) {
                    const currSpan = priceWrap.querySelector('.pr-curr');
                    const priceSpan = priceWrap.querySelector('.pr-price');

                    if (currSpan) currSpan.textContent = symbol;


                    const perUser = p.pricing_type === 'per_user';
                    const shownNow = p.price_month != null ? p.price_month : p.price;
                    const shownBase = p.base_price_month != null ? p.base_price_month : p.base_price;

                    if (priceSpan) priceSpan.textContent = fmtWhole(shownNow);

                    const base = Number(shownBase);
                    const now = Number(shownNow);
                    const discounted = isFinite(base) && isFinite(now) && base > now;

                    let wasRow = priceWrap.parentElement.querySelector('.pr-was');
                    if (!wasRow) {
                        wasRow = document.createElement('div');
                        wasRow.className = 'pr-was';
                        wasRow.innerHTML = '<span class="pr-was-amt"></span>' +
                                           '<span class="pr-was-off"></span>';
                        priceWrap.parentElement.insertBefore(wasRow, priceWrap);
                    }
                    wasRow.classList.toggle('pr-was--empty', !discounted);
                    wasRow.setAttribute('aria-hidden', 'true');

                    const shownWas = Math.round(parseFloat(discounted ? base : now));
                    const shownNowWhole = Math.round(parseFloat(now));
                    wasRow.querySelector('.pr-was-amt').innerHTML = amount(shownWas);
                    wasRow.querySelector('.pr-was-off').textContent =
                        '-' + ((discounted && shownWas > 0)
                            ? Math.round((1 - shownNowWhole / shownWas) * 100) : 0) + '%';
                }

                const periodEl = document.getElementById('period-' + idx);
                if (periodEl) {
                    const unitTxt = p.pricing_type === 'per_user' ? T.per_user_mo : T.mo_unit;

                    // ON THE UNIT LINE, NOT UNDER IT. Two money lines stacked read as
                    // two charges; joined by "that is" they read as one price quoted
                    // two ways - which is what they are.
                    const yearly = p.billing_months > 1
                        ? '<span class="pr-billed-in">\u2014 ' + T.that_is + ' <b>' +
                          amount(p.price) + '</b> ' +
                          (p.pricing_type === 'per_user' ? T.billed_each : T.billed_flat) +
                          ' <span class="pr-tooltip pr-billed-i" tabindex="0"' +
                          ' data-tooltip="' + T.billed_tip + '">' +
                          '<i class="fas fa-info-circle"></i></span></span>'
                        : '';
                    periodEl.innerHTML = unitTxt + ' ' +
                        '<span class="pr-billed' + (yearly ? '' : ' pr-billed--empty') + '">' +
                        (yearly || '&nbsp;') + '</span>';
                }

                fillStick(idx, p, symbol);

                // The plan's number of people working at once, under its name -
                // only where the plan fixes it; the row stays, empty, elsewhere.
                const seats = document.getElementById('seats-' + idx);
                if (seats) {
                    const n = p.pricing_type !== 'per_user' && p.users ? fmtWhole(p.users) : '';
                    seats.classList.toggle('is-empty', !n);
                    seats.setAttribute('aria-hidden', n ? 'false' : 'true');
                    const b = seats.querySelector('b');
                    if (b) b.textContent = n;
                }

                const uSub = document.getElementById('users-subtitle-' + idx);

                const setSub = (html) => {
                    if (!uSub) { return; }
                    uSub.innerHTML = html || '&nbsp;';
                    uSub.classList.toggle('is-empty', !html);
                };

                // The bought thing is concurrency; adding accounts is free. The
                // badge under the price says both halves in one sentence, and is
                // deliberately absent from a plan whose number caps accounts,
                // where the free half would be false.
                const concurrent = (p.pricing_type === 'per_user') || p.allow_concurrent_sessions;
                const cu = p.users != null ? p.users : 0;

                if (!concurrent) {
                    setSub('');
                } else {
                    const cut = T.unlimited.lastIndexOf(' ');
                    setSub(
                        T.unlimited.slice(0, cut) +
                        ` <span class="pr-badge-tail">${T.unlimited.slice(cut + 1)}` +
                        ` <span class="pr-tooltip" data-tooltip="${T.tooltip.replace('%s', cu)}">` +
                        `<i class="fas fa-info-circle"></i></span></span>`);
                }

                renderFeatures(idx, p);

                if (btn) {
                    if (!p.available) {
                        btn.textContent = T.unavail;
                        btn.classList.add('is-unavailable');
                        delete btn.dataset.pid;
                    } else {
                        // The server wrote the label for the visitor's market
                        // (a trial where there is one); it is kept.
                        btn.textContent = btn.dataset.label || T.start;
                        btn.classList.remove('is-unavailable');
                        btn.dataset.pid = p.package_id;
                    }
                }
            }

            const n1 = document.getElementById('package-name-1')?.textContent;
            const n2 = document.getElementById('package-name-2')?.textContent;
            if (n1) document.querySelectorAll('.dyn-pkg-1').forEach(el => el.textContent = n1);
            if (n2) document.querySelectorAll('.dyn-pkg-2').forEach(el => el.textContent = n2);

            initTooltips();
            initModules();
        }

        /* ── THE IMPLEMENTATION SHELF FOLLOWS THE CURRENCY, NOTHING ELSE ──────
         *
         * The section under the plan cards is rendered by the server with the
         * same figures and the same rounding the cards above use. Only one
         * thing can change it after that: the visitor picking another currency.
         *
         * So this repaints FIGURES ONLY - the price, the rate, the ladder
         * chips, the two numbers in the closing line - straight out of the
         * payload the plan cards were already fetching. It never rebuilds a
         * card: the names, the summaries and the feature lines are the
         * server's, written in the page's language, and re-rendering them in
         * JavaScript is how a translated page ends up half in English.
         *
         * A section that is not on the page (another fragment, or a catalogue
         * with nothing published) leaves every query empty and this does
         * nothing, which is the correct amount of work for that case. */
        function renderImplementation(impl) {
            if (!impl || !Array.isArray(impl.tiers)) return;

            const sym = impl.currency_symbol || '';
            document.querySelectorAll('.frag-pricing .impl-curr')
                .forEach(el => { el.textContent = sym; });
            // The plan cards' footer quotes the cheapest way in, in the same currency.
            if (impl.from_price != null) {
                document.querySelectorAll('.frag-pricing [data-impl-from]')
                    .forEach(el => { el.textContent = impl.from_price; });
            }

            impl.tiers.forEach(tier => {
                const card = document.querySelector(
                    '.frag-pricing [data-impl-tier="' + tier.id + '"]');
                if (!card) return;

                const put = (sel, value) => {
                    const el = card.querySelector(sel);
                    if (el && value != null) el.textContent = value;
                };
                put('[data-impl-price]', tier.entry?.price);
                put('[data-impl-rate]', tier.entry?.rate);
                put('[data-impl-rate-best]', tier.best?.rate);

                (tier.terms || []).forEach(term => {
                    const step = card.querySelector('[data-impl-term="' + term.id + '"]');
                    const fig = step?.querySelector('[data-impl-term-price]');
                    if (fig) fig.textContent = term.price;
                });
            });

            const hi = document.querySelector('.frag-pricing [data-impl-rate-hi]');
            const lo = document.querySelector('.frag-pricing [data-impl-rate-lo]');
            if (hi && impl.rate_hi) hi.textContent = impl.rate_hi;
            if (lo && impl.rate_lo) lo.textContent = impl.rate_lo;
        }

        function fetchAndRender(period, curr) {
            let url = '/get_pricing?period_type=' + period;
            if (curr?.code) url += '&currency=' + curr.code;

            window.clickPricingData(period, curr)
                .then(r => r.json())
                .then(d => {
                    // The implementation figures are repainted even when the
                    // plan list comes back empty: the two shelves are priced by
                    // one payload, and a currency the cards could not render is
                    // still the currency this section must quote.
                    renderImplementation(d?.implementation);
                    // The welcome credit under the title follows the period:
                    // a yearly term carries a larger credit than a monthly one.
                    document.querySelectorAll('.frag-pricing [data-credit-hero]').forEach(el => {
                        const max = d?.ai_credit_max;
                        el.hidden = !max;
                        const n = el.querySelector('[data-credit-max]');
                        if (n && max) n.textContent = max;
                        const note = el.querySelector('[data-credit-note]');
                        if (note) { note.textContent = d?.ai_credit_note || ''; note.hidden = !d?.ai_credit_note; }
                    });
                    if (!d?.packages?.length) return;
                    renderPricing(d.packages, period);
                })
                .catch(e => console.error(T.err, e));
        }

        initStick();
        _loadPricing = fetchAndRender;

        const sw = document.getElementById('pricing-switch');
        const mlBtn = document.getElementById('monthly-label-btn');
        const ylWrap = document.getElementById('yearly-label-btn');
        const yl = ylWrap?.querySelector('.pr-tog-lbl') || document.querySelector('.yearly-label');

        function getPeriod() { return sw?.checked ? 'annual' : 'monthly'; }

        function onPeriodChange() {
            const annual = sw?.checked;
            mlBtn?.classList.toggle('--on', !annual);
            mlBtn?.classList.toggle('pr-tog-active', !annual);
            yl?.classList.toggle('--on', annual);
            yl?.classList.toggle('pr-tog-active', annual);
            ylWrap?.classList.toggle('is-yearly-active', annual);
            fetchAndRender(annual ? 'annual' : 'monthly', window._mnxCurr?.current);
        }

        if (sw) {
            sw.checked = true;
            sw.addEventListener('change', onPeriodChange);

            if (mlBtn) mlBtn.onclick = () => { if (sw.checked) { sw.checked = false; onPeriodChange(); } };
            if (ylWrap) ylWrap.onclick = () => { if (!sw.checked) { sw.checked = true; onPeriodChange(); } };

            onPeriodChange();
        }

        // An answer opens to its own height, which only the page knows: the
        // script hands it over as --open-h and the stylesheet animates to it.
        window.prToggleFaq = function (el) {
            const item = el.parentElement;
            const answer = item.querySelector('.pr-faq-a');
            if (!answer) return;
            const isOpen = item.classList.contains('open');
            document.querySelectorAll('.pr-faq-item.open').forEach(o => o.classList.remove('open'));
            if (!isOpen) {
                answer.style.setProperty('--open-h', answer.scrollHeight + 'px');
                item.classList.add('open');
            }
        };

        if ('IntersectionObserver' in window) {
            const animEls = document.querySelectorAll(
                '.frag-pricing .pr-inc-item, .frag-pricing .pr-svc, ' +
                '.frag-pricing .pr-faq-item, .frag-pricing .pr-cta-box, ' +
                '.frag-pricing .pr-compare-callout, .frag-pricing .impl-tile, ' +
                '.frag-pricing .pr-sla-banner'
            );
            const ob = new IntersectionObserver(entries => {
                entries.forEach(e => {
                    if (!e.isIntersecting) return;
                    e.target.classList.add('pr-revealed');
                    ob.unobserve(e.target);
                });
            }, { threshold: .08 });

            animEls.forEach(el => {
                el.classList.add('pr-hidden');
                ob.observe(el);
            });
            window._prObservers.push(ob);
        }

        if ('IntersectionObserver' in window && typeof fbq === 'function') {
            const ps = document.getElementById('pricing-section');
            if (ps) {
                let fired = false;
                const io = new IntersectionObserver(entries => {
                    if (entries[0].isIntersecting && !fired) {
                        fired = true;
                        fbq('trackCustom', 'ViewedPricingTable');
                    }
                }, { threshold: .3 });
                io.observe(ps);
                window._prObservers.push(io);
            }
        }

        const pkg1El = document.getElementById('package-name-1');
        const pkg2El = document.getElementById('package-name-2');
        if (pkg1El && pkg2El) {
            const labelObs = new MutationObserver(() => {
                const n1 = pkg1El.textContent.trim();
                const n2 = pkg2El.textContent.trim();
                if (n1) document.querySelectorAll('.dyn-pkg-1').forEach(el => el.textContent = n1);
                if (n2) document.querySelectorAll('.dyn-pkg-2').forEach(el => el.textContent = n2);
            });
            [pkg1El, pkg2El].forEach(el => labelObs.observe(el, { childList: true, characterData: true, subtree: true }));
            window._prObservers.push(labelObs);
        }
    };

    if (window.ManiPage) {
        window.ManiPage.register('pricing', initPricing);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPricing);
    } else {
        initPricing();
    }

})();