/* ─────────────────────────────────────────────────────────────────────────────
 * mani-router.js — the Mani SPA router (window.ManiRouter) + the ManiPage registry.
 *
 * Extracted from templates/mani/shell_{ar,en}.html, where it used to be ~30 KB of
 * inline, parser-blocking JavaScript re-sent uncached inside every HTML response,
 * even though it is identical on every page and in both languages.
 *
 * Loaded with `defer`, so it executes after the document is parsed but before
 * DOMContentLoaded — window.ManiRouter and window.ManiPage therefore exist long
 * before a visitor can click anything, including the inline onclick handlers in
 * the fragments (onclick="...ManiRouter.navigate('pricing')...").
 *
 * Every server-rendered value comes from window.MANI_BOOT, emitted inline by the
 * shell. Do NOT put Jinja expressions in this file — it is served as a static asset.
 * ───────────────────────────────────────────────────────────────────────────── */
(function () {
    'use strict';

    window.ManiPage = {
        scripts: {},
        register: function (pageName, initFn) {
            this.scripts[pageName] = initFn;
            if (window.ManiRouter && window.ManiRouter.currentPage === pageName) {
                initFn();
            }
        },
        run: function (pageName) {
            if (typeof this.scripts[pageName] === 'function') {
                this.scripts[pageName]();
            }
        }
    };

    // Every server-rendered value arrives in ONE inline JSON object emitted by the shell
    // (window.MANI_BOOT, see templates/mani/shell_{ar,en}.html). Nothing below is
    // language-specific, so this file is byte-identical for AR and EN and is cached
    // across page views instead of being re-sent inside every HTML document.
    var BOOT = window.MANI_BOOT || {};
    var STR = BOOT.strings || {};

    var INIT_PAGE = BOOT.initPage || 'home';
    var LANG = BOOT.lang || document.documentElement.lang || 'en';
    var APP_VERSION = BOOT.appVersion || '';

    // Single source of truth: page_meta_dict (Jinja, top of the shell).
    // Each entry: { title (full SEO title), desc, label (short nav/breadcrumb), section }.
    var PAGE_META = BOOT.pageMeta || {};
    var DEFAULT_DESC = (PAGE_META['home'] && PAGE_META['home'].desc) || '';
    var NOINDEX = BOOT.noindex || [];
    var ROBOTS_INDEX = 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
    var ROBOTS_NOINDEX = 'noindex, nofollow';
    var XDEFAULT_PREFIX = BOOT.xdefaultPrefix || '/en';
    // The page the bare language root (/ar, /ar/, /en, /en/) resolves to. Canonical and
    // hreflang must use this form and never the bare root, or the self-referencing
    // hreflang stops matching the canonical and Google discards the whole cluster.
    var LANG_ROOT_PAGE = BOOT.langRootPage || 'home';

    var SECTION_LABELS = BOOT.sectionLabels || {};

    // Normalise any path to the single canonical shape: /<lang>/<page>.
    function normPath(p) {
        var q = (p || '/').replace(/\/+$/, '');
        if (q === '' || q === '/ar' || q === '/en') {
            return '/' + LANG + '/' + LANG_ROOT_PAGE;
        }
        return q;
    }

    var ManiRouter = {
        lang: LANG,
        currentPage: INIT_PAGE,
        currentNavToken: 0,
        MAX_CACHE: 14,
        cache: new Map(),
        container: null,
        loader: null,
        app: null,
        toggleBtn: null,
        drawerCloseBtn: null,
        drawerOverlay: null,
        drawerTitle: null,
        bcSub: null,
        topLangBtn: null,
        railLangBtn: null,
        _navItems: null,
        _navSections: null,
        _railBtns: null,

        init: function () {
            this.container = document.getElementById('pageContent');
            this.loader = document.getElementById('pageLoader');
            this.app = document.getElementById('mnxApp');
            this.toggleBtn = document.getElementById('mnxToggleBtn');
            this.drawerCloseBtn = document.getElementById('drawerCloseBtn');
            this.drawerOverlay = document.getElementById('drawerOverlay');
            // Drawer Hint
            var hint = document.createElement('div');
            hint.className = 'mnx-drawer-hint';
            hint.innerHTML = '<i class="fas fa-indent"></i>';
            this.drawerOverlay.appendChild(hint);

            this.drawerTitle = document.getElementById('drawerTitle');
            this.bcSub = document.getElementById('bcSub');
            this.topLangBtn = document.getElementById('topLangBtn');
            this.railLangBtn = document.getElementById('railLangBtn');
            this._navItems = document.querySelectorAll('.mnx-nav-item');
            this._navSections = document.querySelectorAll('.mnx-nav-section');
            this._railBtns = document.querySelectorAll('.mnx-rail-btn[data-section]');

            this._bindNavItems();
            this._bindRailInteraction();
            this._bindToggle();
            this._bindPopState();
            this._bindKeyboard();
            this._bindInternalLinks();

            var ssrContent = this.container ? this.container.innerHTML.trim() : '';
            if (ssrContent && ssrContent.length > 50) {
                this.cache.set(INIT_PAGE, ssrContent);
                this.currentPage = INIT_PAGE;
                this._updateUI(INIT_PAGE);
                this._showLoader(false);
                /* THE HASH IS PART OF THE ADDRESS, NOT NOISE TO BE SWEPT OFF.
                   This line used to rewrite the URL as the bare path, so a
                   visitor arriving on /pricing#implementation lost the hash
                   before the page's own script could read it, and landed on
                   the wrong tab of the page they were linked to. Search results
                   and shared links carry these hashes. */
                history.replaceState({ page: INIT_PAGE }, '',
                    window.location.pathname + window.location.search + window.location.hash);
                window.dispatchEvent(new CustomEvent('fragment-mount', { detail: { page: INIT_PAGE } }));
                if (window.ManiPage) window.ManiPage.run(INIT_PAGE);
                /* A section behind a tab has just been opened by the page's own
                   script; this puts it in front of the reader's eyes, which is
                   what following a link to it meant. */
                if (window.location.hash.length > 1) {
                    var landed = window.location.hash.slice(1);
                    var self = this;
                    setTimeout(function () { self._goToAnchor(landed, null); }, 60);
                }
            } else {
                this.navigate(INIT_PAGE, false);
            }
        },

        _bindInternalLinks: function () {
            var self = this;
            document.addEventListener('click', function (e) {
                var link = e.target.closest('a[href]');
                if (!link) return;
                if (link.dataset.page && link.classList.contains('mnx-nav-item')) return;
                if (link.target === '_blank') return;
                if (link.hasAttribute('download')) return;

                var href = link.getAttribute('href');
                if (!href) return;
                if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) return;

                // Convert absolute same-origin URLs to relative
                if (href.startsWith('http')) {
                    if (!href.startsWith(window.location.origin)) return;
                    href = href.substring(window.location.origin.length);
                }

                var match = href.match(new RegExp('^\\/(' + self.lang + ')\\/(.+)$'));
                if (!match) return;

                var page = match[2];
                if (!page) return;

                /* A #hash IS NOT PART OF THE PAGE NAME.
                 *
                 * This took everything after /<lang>/ as the page, so
                 * /en/pricing#implementation asked for a page called
                 * "pricing#implementation": the fragment still arrived, because
                 * the browser drops the hash from the request, but the
                 * stylesheet swap built /static/css/shell/mani-pricing#...-ltr.css
                 * and that truncates to a 404 - the pricing page rendered with
                 * no CSS at all, and the breadcrumb read "pricing#implementation".
                 *
                 * Split here rather than at the call sites: any plain anchor
                 * link on the site now works, with no inline JavaScript. */
                var anchor = null;
                var hashAt = page.indexOf('#');
                if (hashAt > -1) {
                    anchor = page.slice(hashAt + 1) || null;
                    page = page.slice(0, hashAt);
                }
                if (!page) return;

                e.preventDefault();
                self.navigate(page, true, anchor);
            });
        },

        _closeMobileSidebar: function () {
            if (window.innerWidth > 768) return;
            this.app.classList.add('drawer-closed');
            this.app.classList.remove('drawer-hovered');
            var icon = this.toggleBtn.querySelector('i');
            if (icon) icon.className = 'fas fa-indent';
            this.toggleBtn.setAttribute('aria-expanded', 'false');
        },

        _bindRailInteraction: function () {
            var self = this;
            var enterTimer, leaveTimer;
            var rail = document.querySelector('.mnx-rail');
            var drawer = document.querySelector('.mnx-drawer');

            var showSection = function (secId) {
                self._navSections.forEach(function (s) { s.classList.remove('is-active'); s.hidden = true; });
                var target = document.getElementById('sec-' + secId);
                if (target) {
                    target.hidden = false;
                    void target.offsetWidth;
                    target.classList.add('is-active');
                }
                if (self.drawerTitle) self.drawerTitle.textContent = SECTION_LABELS[secId] || secId;
                self._railBtns.forEach(function (b) { b.classList.remove('is-peek'); });
                var peekBtn = document.querySelector('.mnx-rail-btn[data-section="' + secId + '"]');
                if (peekBtn && !peekBtn.classList.contains('is-active')) peekBtn.classList.add('is-peek');
            };

            var activateSection = function (secId, btn) {
                self._railBtns.forEach(function (b) { b.classList.remove('is-active'); b.classList.remove('is-peek'); });
                if (btn) btn.classList.add('is-active');
                showSection(secId);
            };

            var onEnter = function (btn) {
                clearTimeout(leaveTimer);
                clearTimeout(enterTimer);
                var fullyClosed = self.app.classList.contains('drawer-closed') && !self.app.classList.contains('drawer-hovered');
                if (fullyClosed && window.innerWidth > 768) {
                    enterTimer = setTimeout(function () {
                        self.app.classList.add('drawer-hovered');
                        if (btn) showSection(btn.dataset.section);
                    }, 180);
                } else if (btn) {
                    enterTimer = setTimeout(function () { showSection(btn.dataset.section); }, 80);
                }
            };

            var onLeave = function () {
                if (window.innerWidth <= 768) return;
                clearTimeout(enterTimer);
                leaveTimer = setTimeout(function () {
                    self.app.classList.remove('drawer-hovered');
                    self._railBtns.forEach(function (b) { b.classList.remove('is-peek'); });
                }, 150);
            };

            this._railBtns.forEach(function (btn) {
                btn.addEventListener('mouseenter', function () { onEnter(btn); });
                btn.addEventListener('click', function () {
                    clearTimeout(enterTimer);
                    activateSection(btn.dataset.section, btn);
                    self.app.classList.remove('drawer-closed', 'drawer-hovered');
                    var icon = self.toggleBtn.querySelector('i');
                    if (icon) icon.className = 'fas fa-outdent';
                    self.toggleBtn.setAttribute('aria-expanded', 'true');
                });
            });

            rail.addEventListener('mouseenter', function () { onEnter(null); });
            rail.addEventListener('mouseleave', onLeave);
            drawer.addEventListener('mouseenter', function () { onEnter(null); });
            drawer.addEventListener('mouseleave', onLeave);
            document.getElementById('pageContainer')
                .addEventListener('mouseenter', onLeave);
        },

        _bindNavItems: function () {
            var self = this;
            document.querySelectorAll('.mnx-nav-item[data-page], .mnx-footer-link[data-page]').forEach(function (item) {
                item.addEventListener('mouseenter', function () {
                    var page = item.dataset.page;
                    if (page && page !== self.currentPage && !self.cache.has(page)) {
                        fetch('/' + self.lang + '/frag/' + page)
                            .then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); })
                            .then(function (html) { self._setCache(page, html); })
                            .catch(function (err) { console.debug('[ManiRouter] prefetch failed:', page, err); });
                    }
                });
                item.addEventListener('click', function (e) {
                    e.preventDefault();
                    self.navigate(item.dataset.page);
                    self._closeMobileSidebar();
                });
            });
        },

        _bindToggle: function () {
            var self = this;
            this.toggleBtn.addEventListener('click', function () {
                var isNowClosed = self.app.classList.toggle('drawer-closed');
                self.app.classList.remove('drawer-hovered');
                var icon = self.toggleBtn.querySelector('i');
                if (icon) icon.className = isNowClosed ? 'fas fa-indent' : 'fas fa-outdent';
                self.toggleBtn.setAttribute('aria-expanded', String(!isNowClosed));
            });
            if (this.drawerCloseBtn) this.drawerCloseBtn.addEventListener('click', function () { self._closeMobileSidebar(); });
            if (this.drawerOverlay) this.drawerOverlay.addEventListener('click', function () {
                self.app.classList.add('drawer-closed');
                self.app.classList.remove('drawer-hovered');
                var icon = self.toggleBtn.querySelector('i');
                if (icon) {
                    icon.classList.add('is-turning');
                    setTimeout(function () { icon.className = 'fas fa-indent'; }, 300);
                }
                self.toggleBtn.setAttribute('aria-expanded', 'false');
            });
        },

        _bindPopState: function () {
            var self = this;
            window.addEventListener('popstate', function (e) {
                if (window.location.hash && (!e.state || !e.state.page)) return;
                var page = e.state && e.state.page ? e.state.page : INIT_PAGE;
                self.navigate(page, false);
            });
        },

        _bindKeyboard: function () {
            var self = this;
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') self._closeMobileSidebar();
            });
        },

        _setCache: function (page, html) {
            if (this.cache.size >= this.MAX_CACHE) {
                var oldest = this.cache.keys().next().value;
                this.cache.delete(oldest);
            }
            this.cache.set(page, html);
        },

        _resolveCssName: function (page) {
            var base = page.split('/')[0];
            // PAGES THAT WEAR ANOTHER PAGE'S SHEET come from the server, not
            // from a list kept here. This file used to hold its own copy, and
            // the server template held a shorter one: every page reached by
            // clicking was styled, and the same page opened directly from a
            // search result was not. One map, one owner - MANI_CSS_ALIASES.
            var alias = (window.MANI_BOOT && window.MANI_BOOT.cssAlias) || {};
            if (alias[base]) return alias[base];
            var known = [
                'home', 'pricing', 'use-cases', 'contact', 'compare-erp', 'partnership',
                'affiliates', 'what-is-managely', 'why-switch', 'erpnext', 'recharge',
                'faq', 'support', 'sla', 'nda', 'privacy', 'terms', 'refund',
                'agreements', 'blog', 'learn', '404', 'seo-landing', 'integrations', 'marketplace', 'customization', 'partners', 'implementation', 'whatsapp', 'team-chat', 'store', 'delivery', 'pos', 'booking', 'restaurant', 'business-email', 'ai-agents', 'industries', 'security', 'status', 'about'
            ];
            if (known.indexOf(base) !== -1) return base;
            return 'seo-landing';
        },

        _swapCSS: function (page) {
            return new Promise(function (resolve) {
                var cssPageName = ManiRouter._resolveCssName(page);
                var href = '/static/css/shell/mani-' + cssPageName + '-ltr.css?v=' + APP_VERSION;

                var currentLink = document.getElementById('mnx-page-css');

                if (currentLink && currentLink.getAttribute('href') === href) {
                    return resolve();
                }

                var newLink = document.createElement('link');
                newLink.rel = 'stylesheet';
                newLink.href = href;

                if (currentLink) currentLink.removeAttribute('id');
                newLink.id = 'mnx-page-css';

                var settled = false;
                var finish = function () {
                    if (settled) return;
                    settled = true;
                    setTimeout(function () {
                        document.querySelectorAll('link[href*="/static/css/shell/mani-"]').forEach(function (linkNode) {
                            var targetHref = linkNode.getAttribute('href') || '';

                            var isPageCss = targetHref.indexOf('-ltr.css') !== -1 &&
                                targetHref.indexOf('shell-ltr.css') === -1 &&
                                targetHref.indexOf('globals-ltr.css') === -1 &&
                                targetHref.indexOf('colors-ltr.css') === -1;

                            if (isPageCss && linkNode.id !== 'mnx-page-css') {
                                linkNode.remove();
                            }
                        });
                        resolve();
                    }, 40);
                };

                newLink.onload = finish;
                newLink.onerror = finish;
                setTimeout(finish, 1200);
                document.head.appendChild(newLink);
            });
        },

        /* THE THIRD ARGUMENT IS AN ANCHOR, AND IT IS WHY SECTIONS HAVE IDS.
         *
         * A section worth linking to from another page - the implementation
         * shelf on /pricing, say - could be reached by a full page load with a
         * #hash, and by nothing else: this router took a page name, pushed a
         * URL without the hash, and scrolled to the top on arrival. So the one
         * link that mattered landed the reader at the hero and left them to
         * find it.
         *
         * Optional and last, so every existing navigate(page) call behaves
         * exactly as it did. Already on the page: no fetch, just the scroll,
         * which is what a same-page anchor has always meant. */
        /* Scroll a section into view, and say so in the URL when asked. The
         * lookup is by id, so a hash that names nothing simply does nothing -
         * a dead anchor must not throw in the middle of a navigation. */
        _goToAnchor: function (anchor, pageForUrl) {
            var el = document.getElementById(anchor);
            if (!el) { return; }
            /* A section that lives behind a tab cannot be scrolled to while it
               is hidden - scrollIntoView on a hidden element does nothing, and
               the reader lands on the page top with no idea the link worked.
               So a hidden target is opened first, through whatever control
               declares itself its tab. aria-controls is the contract, which
               keeps this general: the router knows about tabs, not about the
               pricing page. */
            var shut = el.hasAttribute('hidden') ? el
                : (el.closest ? el.closest('[hidden]') : null);
            if (shut && shut.id) {
                var tab = document.querySelector('[aria-controls="' + shut.id + '"]');
                if (tab) { tab.click(); }
            }
            if (el.offsetParent === null && el.getClientRects().length === 0) { return; }
            if (pageForUrl) {
                history.pushState({ page: pageForUrl }, '',
                    '/' + this.lang + '/' + pageForUrl + '#' + anchor);
            }
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        },

        navigate: function (page, pushState, anchor) {
            if (pushState === undefined) pushState = true;
            if (!page) return;
            /* The same rule as the link handler, kept here too because this is
               the function every inline onclick on the site calls: a page name
               that arrives with a #hash is a page and an anchor, and a '#' in a
               page name is what put a 404 in the stylesheet URL. */
            var hashAt = page.indexOf('#');
            if (hashAt > -1) {
                if (!anchor) { anchor = page.slice(hashAt + 1) || null; }
                page = page.slice(0, hashAt);
                if (!page) return;
            }
            if (page === this.currentPage) {
                if (anchor) { this._goToAnchor(anchor, pushState ? page : null); }
                return;
            }
            var self = this;
            var token = Date.now();
            this.currentNavToken = token;
            window.dispatchEvent(new CustomEvent('fragment-unmount', { detail: { page: this.currentPage } }));
            this.currentPage = page;
            this._showLoader(true);
            this.container.classList.add('is-swapping');

            var fetchHTML = this.cache.has(page)
                ? Promise.resolve(this.cache.get(page))
                : Promise.race([
                    fetch('/' + this.lang + '/frag/' + page)
                        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
                        .then(function (html) { self._setCache(page, html); return html; }),
                    new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, 8000); })
                ]);

            Promise.all([this._swapCSS(page), fetchHTML]).then(function (results) {
                var html = results[1];
                if (self.currentNavToken !== token) return;

                self.container.innerHTML = html;
                self._execScripts(self.container);

                if (pushState) {
                    history.pushState({ page: page }, '',
                        '/' + self.lang + '/' + page + (anchor ? '#' + anchor : ''));
                    // The top is where a page starts - unless the reader asked
                    // for a particular section, which the scroll below honours
                    // once the fragment is actually on the screen.
                    if (!anchor && self.container.parentElement) {
                        self.container.parentElement.scrollTo({ top: 0, behavior: 'instant' });
                    }
                }

                self._updateUI(page);
                void self.container.offsetWidth;

                setTimeout(function () {
                    self._showLoader(false);
                    requestAnimationFrame(function () {
                        self.container.classList.remove('is-swapping');
                    });
                    window.dispatchEvent(new CustomEvent('fragment-mount', { detail: { page: page } }));
                    if (window.ManiPage) window.ManiPage.run(page);
                    if (anchor) { self._goToAnchor(anchor, null); }
                }, 40);

            }).catch(function (err) {
                if (self.currentNavToken !== token) return;
                self.container.innerHTML = '<div class="mnx-route-error">'
                    + '<i class="fas fa-exclamation-triangle" aria-hidden="true"></i>'
                    + '<h3>' + (STR.errTitle || '') + '</h3>'
                    + '<p>' + (STR.errBody || '') + '</p>'
                    + '<button type="button" onclick="ManiRouter.navigate(\'home\')">'
                    + (STR.errCta || '') + '</button></div>';
                self._showLoader(false);
                self.container.classList.remove('is-swapping');
            });
        },

        _execScripts: function (root) {
            const existingSpaScripts = document.querySelectorAll('script[data-spa-script="true"]');
            existingSpaScripts.forEach(function (script) {
                script.remove();
            });

            root.querySelectorAll('script').forEach(function (oldScript) {
                const newScript = document.createElement('script');
                newScript.setAttribute('data-spa-script', 'true');

                // Copy the script type if it exists (Crucial for application/ld+json SEO Schema)
                if (oldScript.type) {
                    newScript.type = oldScript.type;
                }

                if (oldScript.id) {
                    newScript.id = oldScript.id;
                }

                if (oldScript.src) {
                    if (!document.querySelector('script[src="' + oldScript.src + '"]:not([data-spa-script="true"])')) {
                        newScript.src = oldScript.src;
                        newScript.async = true;
                        document.body.appendChild(newScript);
                    }
                    oldScript.remove();
                } else {
                    newScript.textContent = oldScript.textContent;
                    oldScript.replaceWith(newScript);
                }
            });
        },

        _updateUI: function (page) {
            var meta = PAGE_META[page];
            var dynamicMetaTag = document.getElementById('mnx-dynamic-meta');

            if (dynamicMetaTag) {
                var dynTitle = dynamicMetaTag.getAttribute('data-title') || '';
                var dynDesc = dynamicMetaTag.getAttribute('data-desc') || '';
                if (dynTitle || dynDesc) {
                    meta = {
                        title: dynTitle || (meta && meta.title) || '',
                        desc: dynDesc || (meta && meta.desc) || '',
                        label: dynTitle || (meta && meta.label) || '',
                        section: 'corporate'
                    };
                }
            }
            if (!meta) meta = { title: page, desc: '', label: page, section: null };

            // meta.title is the authored SEO title and already carries the brand:
            // it goes into <title> verbatim. meta.label is the short nav/breadcrumb name.
            var title = meta.title || '';
            var label = meta.label || title;

            if (this.bcSub) {
                this.bcSub.textContent = label;
                this.bcSub.classList.toggle('mnx-breadcrumb-long', label.length > 25);
            }

            if (title) document.title = title;

            // page_meta_dict is now one physical line per entry, so this no longer has any
            // work to do for the static entries. It is kept only for `dynamic_desc` values
            // (blog articles, pSEO landings) that come from the DB via #mnx-dynamic-meta
            // and can still contain newlines. Safe to drop if those are ever normalised
            // server-side.
            var desc = (meta.desc || DEFAULT_DESC || '').replace(/\s+/g, ' ').trim();
            if (desc) {
                var descTag = document.querySelector('meta[name="description"]');
                if (descTag) descTag.setAttribute('content', desc);
                var ogDescTag = document.querySelector('meta[property="og:description"]');
                if (ogDescTag) ogDescTag.setAttribute('content', desc);
                var twDescTag = document.querySelector('meta[name="twitter:description"]');
                if (twDescTag) twDescTag.setAttribute('content', desc);
            }

            var robotsTag = document.querySelector('meta[name="robots"]');
            if (robotsTag) robotsTag.setAttribute('content', NOINDEX.indexOf(page) !== -1 ? ROBOTS_NOINDEX : ROBOTS_INDEX);

            var ogTitleTag = document.querySelector('meta[property="og:title"]');
            if (ogTitleTag) ogTitleTag.setAttribute('content', title);
            var twTitleTag = document.querySelector('meta[name="twitter:title"]');
            if (twTitleTag) twTitleTag.setAttribute('content', title);

            // One normalised path drives canonical, og:url and all three hreflangs — the same
            // rule the shell applies server-side. location.pathname is the raw form
            // (/ar, /ar/, /ar/home); currentPath is the single canonical form.
            var currentPath = normPath(window.location.pathname);
            var targetLang = this.lang === 'ar' ? 'en' : 'ar';

            var newPath;
            if (/^\/(en|ar)(\/|$)/.test(currentPath)) {
                newPath = currentPath.replace(/^\/(en|ar)/, '/' + targetLang);
            } else {
                newPath = '/' + targetLang + currentPath;
            }

            // Canonical / hreflang must never carry a query string (UTM, ?ref=...).
            // The language switcher href keeps it so campaign params survive the switch.
            var langBase = window.location.origin + newPath;
            var langUrl = langBase + window.location.search;
            var currentUrl = window.location.origin + currentPath;
            var altLangEn = this.lang === 'en' ? currentUrl : langBase;
            var altLangAr = this.lang === 'ar' ? currentUrl : langBase;

            var canonicalTag = document.querySelector('link[rel="canonical"]');
            if (canonicalTag) canonicalTag.setAttribute('href', currentUrl);

            var hreflangEn = document.querySelector('link[hreflang="en"]');
            if (hreflangEn) hreflangEn.setAttribute('href', altLangEn);
            var hreflangAr = document.querySelector('link[hreflang="ar"]');
            if (hreflangAr) hreflangAr.setAttribute('href', altLangAr);
            var hreflangDefault = document.querySelector('link[hreflang="x-default"]');
            if (hreflangDefault) hreflangDefault.setAttribute('href', window.location.origin + currentPath.replace(/^\/(en|ar)/, XDEFAULT_PREFIX));

            var ogUrlTag = document.querySelector('meta[property="og:url"]');
            if (ogUrlTag) ogUrlTag.setAttribute('content', currentUrl);

            this._navItems.forEach(function (i) { i.classList.remove('is-active'); });
            document.querySelectorAll('.mnx-nav-item[data-page="' + page + '"]').forEach(function (i) { i.classList.add('is-active'); });

            if (page.indexOf('blog') === 0) {
                document.querySelectorAll('.mnx-nav-item[data-page="blog"]').forEach(function (i) { i.classList.add('is-active'); });
            }

            if (meta.section) {
                this._navSections.forEach(function (s) { s.hidden = true; s.classList.remove('is-active'); });
                var target = document.getElementById('sec-' + meta.section);
                if (target) {
                    target.hidden = false;
                    void target.offsetWidth;
                    target.classList.add('is-active');
                }
                this._railBtns.forEach(function (b) { b.classList.remove('is-active'); });
                var activeRail = document.querySelector('.mnx-rail-btn[data-section="' + meta.section + '"]');
                if (activeRail) {
                    activeRail.classList.add('is-active');
                    if (this.drawerTitle) this.drawerTitle.textContent = SECTION_LABELS[meta.section] || meta.section;
                }
            }

            if (this.topLangBtn) this.topLangBtn.href = langUrl;
            if (this.railLangBtn) this.railLangBtn.href = langUrl;
        },

        _showLoader: function (show) {
            if (!this.loader) return;
            this.loader.hidden = !show;
            this.loader.setAttribute('aria-hidden', String(!show));
        }
    };

    (function guardPageCSS() {
        var link = document.getElementById('mnx-page-css');
        if (link) link.addEventListener('error', function () { console.debug('[ManiRouter] initial page CSS not found.'); });
    })();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { ManiRouter.init(); });
    } else {
        ManiRouter.init();
    }

    window.ManiRouter = ManiRouter;
})();
