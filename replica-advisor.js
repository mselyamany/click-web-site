/* ============================================================================
 * ai-agent.js - Ghaith on every page: one button, one window.
 *
 * ONE WAY IN. Ghaith's own face is the button. The voice note that used to
 * be a card of its own now lives inside the window, as the first thing he
 * has to say - a visitor plays it when they choose to, and nothing appears
 * over the page uninvited.
 *
 * One file for both shells: the copy for both languages lives here, and every
 * position is written with logical properties, so the Arabic shell needs no
 * stylesheet of its own.
 *
 * WHERE THE WINDOW SITS
 * It takes the place of the page: flush against the rail, from the top bar
 * down, no gap, no shadow, no rounded corners. The drawer behaves over it
 * exactly as it does over a page - it peeks out on hover, and when pinned
 * open the window moves aside for it. The drawer switch in its header IS the
 * top bar's own button, shown through. Where the page begins is measured (on
 * a phone there is no rail) and handed to the stylesheet.
 *
 * WHAT THE BROWSER SENDS
 * The message, the page and the language. Never who the visitor is - the
 * server reads that from its own cookie and session (webapp/ghaith_chat.py).
 *
 * THE ANSWER IS TEXT, NOT MARKUP. It is escaped first; the one thing turned
 * into an element afterwards is a markdown link to an https address, which is
 * how Ghaith hands a visitor to the team.
 *
 * HIS PICTURE is a photograph with a transparent background. Outside the
 * window - his button - he looks as he always does (img/ghaith/ghaith.webp);
 * inside it he smiles: the greeting shows him standing over a card
 * (ghaith-smile.webp), the header and each answer his smiling face, a small
 * crop of its own (ghaith-face-smile.webp).
 * ========================================================================= */
(function () {
    'use strict';

    // The same limit the server enforces (webapp/ghaith_chat.py: MAX_MESSAGE).
    var MAX = 500;
    var SOUND = '/media/voice/';
    var SMALL = 'ghx_small', TEASED = 'ghx_teased', RESTING = 'ghx_resting';
    // The version in the address makes a browser that kept the old photo fetch the new one.
    var PHOTO = './reference-assets/ghaith.webp', SMILE = './reference-assets/ghaith-smile.webp',
        FACE = './reference-assets/ghaith-face-smile.webp';
    // The same photograph, framed to match it pixel for pixel, with his eyes
    // lit: he looks up at the visitor just before he speaks.
    var GLOW = './reference-assets/ghaith-glow.webp';
    var WIDE = 'ghx_wide';
    // A screen with room to spare (a laptop and up) opens Ghaith as a small
    // window in the corner; anything narrower gets the whole page.
    var ROOMY = window.matchMedia ? window.matchMedia('(min-width: 1025px)') : null;
    // On a phone his button is always the small round one.
    var PHONE = window.matchMedia ? window.matchMedia('(max-width: 600px)') : null;
    // A touch screen opens its keyboard on focus: there the box is focused
    // only by the visitor's own tap, never by the window.
    var TOUCH = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;

    function focusBox() {
        if (!(TOUCH && TOUCH.matches)) input.focus();
    }

    function pageIsArabic() {
        return (document.documentElement.lang || 'en').toLowerCase().slice(0, 2) === 'ar';
    }
    var isAR = pageIsArabic();

    var COPY = { ar: {
        ask: 'غيث، المستشار الذكي', name: 'غيث', role: 'AI Advisor', close: 'إغلاق', grow: 'تكبير النافذة', shrink: 'تصغير النافذة', replied: 'غيث ردّ عليك',
        fresh: 'محادثة جديدة',
        hi: 'مرحباً، أنا غيث', small: 'تصغير غيث', big: 'إظهار غيث',
        tease: { home: 'قولّي نشاطك، وأقولك الأنسب ليك.',
                 pricing: 'قولّي كام واحد هيشتغل على النظام، وأحسبلك التكلفة.',
                 compare: 'بتستخدم إيه دلوقتي؟ أقولك الفرق في حالتك.',
                 tech: 'عندك سؤال عن الربط أو الصلاحيات أو نقل البيانات؟ اسألني.',
                 trade: 'قولّي نشاطك، وأقولك Click هيشتغل إزاي عندك.' },
        // The two questions under his line, for the same pages.
        teaseAsks: { home: ['هل ينفع لنشاطي؟', 'إيه الأسعار؟'],
                     pricing: ['إيه الفرق بين الباقات؟', 'فيه تجربة مجانية؟'],
                     compare: ['إزاي أنقل سيستمي لClick؟', 'هل ينفع لنشاطي؟'],
                     tech: ['إزاي أنقل سيستمي لClick؟', 'إزاي بيتم التدريب والتنفيذ؟'],
                     trade: ['هل ينفع لنشاطي؟', 'إزاي بيتم التدريب والتنفيذ؟'] },
        hello: 'أقدر أساعدك في إيه؟',
        lead: 'كلّمني عن التحديات اللي بتواجه شركتك.',
        voice: 'Click في دقيقتين', play: 'تشغيل الرسالة الصوتية', pause: 'إيقاف مؤقت',
        hear: { ar: 'اسمعها بالعربي', en: 'اسمعها بالإنجليزي' },
        left: 'فاضلك {n} رسايل النهارده', none: 'خلصت رسايل النهارده', more: 'عندك نظام؟ سجّل دخولك لرسايل أكتر',
        rest: { back: 'نكمّل بعد {t}', renew: 'رسايلك بتتجدد {at}، وكلامنا محفوظ.', midnight: 'الساعة 12 بالليل',
                at: 'الساعة {c}', go: 'كمّل مع المبيعات', has: 'عندك نظام على Click؟', signin: 'سجّل دخولك',
                tail: 'وكمّل برسايل أكتر.' },
        asks: ['هل ينفع لنشاطي؟', 'إيه الأسعار؟', 'إزاي أنقل سيستمي لClick؟', 'إزاي بيتم التدريب والتنفيذ؟'],
        placeholder: 'اكتب سؤالك…', send: 'إرسال',
        thinking: 'بيفكّر…', reviewing: 'بيراجع الرد…', answering: 'بيكتب الرد…',
        deep: 'تفكير أعمق', deepHint: 'أدق وأبطأ شوية',
        deepAsk: 'اسأل سؤالك وغيث هيفكّر فيه بعمق…', thinkingDeep: 'بيفكّر بعمق…', deepAgain: 'فكّر فيه بعمق أكتر',
        warming: 'غيث في وضع الصيانة دلوقتي وهيرجع خلال 3 دقائق تقريباً. جرّب تاني بعدها.',
        busy: 'غيث مشغول مع زائر تاني دلوقتي. جرّب بعد لحظات، أو كلّم الفريق مباشرة.',
        down: 'غيث مش متاح دلوقتي. تقدر تكلّم الفريق مباشرة.',
        limit: 'بعتّ رسائل كتير في وقت قصير. استنى دقيقة وجرّب تاني.',
        long: 'الرسالة طويلة. اكتب سؤالك في ' + MAX + ' حرف أو أقل.',
        actions: { demo: 'استكشف النظام بدون دفع', trial: 'أنشئ نظامك التجريبي', order: 'اشترك الآن', wallet: 'اشحن المحفظة',
                   systems: 'أنظمتي', subscriptions: 'اشتراكاتي', customapps: 'تطبيقاتي المخصصة',
                   addons: 'متجر الإضافات', aiagents: 'وكلاء AI',
                   sales: 'تواصل مع المبيعات', support: 'تواصل مع الدعم', login: 'سجّل دخولك بجوجل',
                   fresh: 'ابدأ محادثة جديدة' },
        founder: { name: 'أحمد بدوي', role: 'المؤسس والمدير التنفيذي' },
        by: 'تطوير', maker: 'Click Business Solutions',
        team: 'انقر هنا للتواصل مع المبيعات', demoApp: 'النظام الكامل'
    }, en: {
        ask: 'Ghaith AI Advisor', name: 'Ghaith', role: 'AI Advisor', close: 'Close', grow: 'Expand the window', shrink: 'Shrink the window', replied: 'Ghaith replied',
        fresh: 'New chat',
        hi: 'Hi, I\u2019m Ghaith', small: 'Make Ghaith smaller', big: 'Show Ghaith',
        tease: { home: 'Tell me what you run, and I\u2019ll tell you what fits.',
                 pricing: 'Tell me how many people will use the system, and I\u2019ll work out the cost.',
                 compare: 'What do you use today? I\u2019ll tell you the difference for your case.',
                 tech: 'A question about integrations, permissions or moving your data? Ask me.',
                 trade: 'Tell me what you run, and I\u2019ll tell you how Click works for it.' },
        teaseAsks: { home: ['Does it fit my business?', 'What are the prices?'],
                     pricing: ['How do the plans differ?', 'Is there a free trial?'],
                     compare: ['How do I move my system to Click?', 'Does it fit my business?'],
                     tech: ['How do I move my system to Click?', 'How do training and implementation work?'],
                     trade: ['Does it fit my business?', 'How do training and implementation work?'] },
        hello: 'How can I help?',
        lead: 'Tell me about the challenges your business faces.',
        voice: 'Click in two minutes', play: 'Play the voice note', pause: 'Pause',
        hear: { ar: 'Listen in Arabic', en: 'Listen in English' },
        left: '{n} messages left today', none: 'No messages left today', more: 'Have a system? Sign in for more',
        rest: { back: 'Back with you in {t}', renew: 'Your messages renew {at}, and our chat is saved.',
                midnight: 'at midnight', at: 'at {c}', go: 'Continue with sales', has: 'Have a system on Click?',
                signin: 'Sign in', tail: 'for more messages.' },
        asks: ['Does it fit my business?', 'What are the prices?', 'How do I move my system to Click?',
               'How do training and implementation work?'],
        placeholder: 'Write your question…', send: 'Send',
        thinking: 'Thinking…', reviewing: 'Reviewing his answer…', answering: 'Writing…',
        deep: 'Think deeper', deepHint: 'Sharper, a bit slower',
        deepAsk: 'Ask, and Ghaith will think it through…', thinkingDeep: 'Thinking it through…', deepAgain: 'Think it through more deeply',
        warming: 'Ghaith is in maintenance right now and will be back in about 3 minutes. Try again then.',
        busy: 'Ghaith is with another visitor right now. Try again in a moment, or talk to the team directly.',
        down: 'Ghaith is not available right now. You can talk to the team directly.',
        limit: 'That was a lot of messages in a short time. Wait a minute and try again.',
        long: 'That message is too long. Keep your question to ' + MAX + ' characters.',
        actions: { demo: 'Explore the demo, no payment', trial: 'Create your trial system', order: 'Subscribe now', wallet: 'Top up the wallet',
                   systems: 'My systems', subscriptions: 'My subscriptions', customapps: 'My custom apps',
                   addons: 'Add-ons marketplace', aiagents: 'My AI agents',
                   sales: 'Contact sales', support: 'Contact support', login: 'Sign in with Google',
                   fresh: 'Start a new chat' },
        founder: { name: 'Ahmed Badawi', role: 'Founder & CEO' },
        by: 'Built by', maker: 'Click Business Solutions',
        team: 'Click here to contact sales', demoApp: 'the full system'
    } };
    var T = COPY[isAR ? 'ar' : 'en'];

    // The voice note is recorded in both languages. The way to the other one
    // is named in that language itself: whoever speaks it reads it at once,
    // and to anyone else it is quiet.
    var SPOKEN = { ar: 'بالعربي', en: 'English' };
    // The voice note as it introduces itself, in the language it speaks: its
    // title is an invitation to hear him, its line how long it is.
    var VOICE = { ar: { title: 'اسمع غيث يعرّفك بClick', sub: 'دقيقتين · رسالة صوتية', mark: 'ع' },
                  en: { title: 'Hear Ghaith explain Click', sub: '2 min · voice note', mark: 'EN' } };
    var voiceLang = isAR ? 'ar' : 'en';

    // A browser set to the other language is someone likely to want it.
    function wantsOther() {
        var langs = navigator.languages || [navigator.language || ''];
        var arabic = false;
        for (var i = 0; i < langs.length; i++) if (/^ar/i.test(langs[i])) arabic = true;
        return isAR ? !/^ar/i.test(langs[0] || '') : arabic;
    }

    var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
    var ENTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5v7a3 3 0 0 1-3 3H5M9 11l-4 4 4 4"/></svg>';
    var FRESH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6"/><path d="M17.5 3.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>';
    var HIDE = '<svg class="ghx-min-in" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l6-6M10 19v-5H5M20 4l-6 6M14 5v5h5"/></svg>';
    var PLUS = '<svg class="ghx-min-out" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14l-6 6M4 15v5h5M14 10l6-6M20 9V4h-5"/></svg>';
    var CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    var GROW = '<svg class="ghx-size-out" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>';
    var SHRINK = '<svg class="ghx-size-in" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 11h-6V5M13 11l7-7M5 13h6v6M11 13l-7 7"/></svg>';

    var btn, win, veilEl, log, hello, form, input, sendBtn, sizeBtn, busy = false;
    // «تفكير أعمق»: off by default, and for one message only - the hard
    // question gets it, the rest of the conversation stays quick.
    var deepBtn, deepOn = false;
    var SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18.5 15.5l.8 2 2 .7-2 .8-.8 2-.7-2-2-.8 2-.7z"/></svg>';

    function setDeep(on) {
        deepOn = !!on;
        if (!deepBtn) return;
        deepBtn.setAttribute('aria-pressed', deepOn ? 'true' : 'false');
        form.querySelector('.ghx-box').classList.toggle('is-deep', deepOn);
        input.placeholder = deepOn ? T.deepAsk : T.placeholder;
    }
    var audio = null, voiceEl, playBtn, playIcon, ringEl, titleEl, timeEl, langBtns;
    var dock, minBtn, sayEl;

    function el(tag, cls, html) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (html != null) node.innerHTML = html;
        return node;
    }

    var TICK = '<svg class="ghx-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    function escapeHtml(text) {
        return text.replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    // A link looks like what it opens: WhatsApp is the team's green button,
    // LinkedIn its own blue mark, any other page a plain underlined link
    // inside the sentence - a page of the site is not a call to action.
    var PHONE = '<svg class="ghx-wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>';
    var WHATSAPP = '<svg class="ghx-wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';
    var SPARK = '<svg class="ghx-spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.8 5.4L19 9.2l-5.2 1.8L12 16.4l-1.8-5.4L5 9.2l5.2-1.8L12 2Zm7 12 .9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14Z"/></svg>';
    var LINKEDIN = '<svg viewBox="0 0 56 14" aria-label="LinkedIn" role="img"><path d="m22.1 8.2 3.09 3.8h-2.44L20 8.51V12h-2V2h2v5.88L22.54 5h2.55zm-8-3.4A2.71 2.71 0 0 0 11.89 6V5H10v7h2V8.73a1.74 1.74 0 0 1 1.66-1.93C14.82 6.8 15 7.94 15 8.73V12h2V8.29c0-2.2-.73-3.49-2.86-3.49zM32 8.66a4 4 0 0 1 0 .44h-5.25v.07a1.79 1.79 0 0 0 1.83 1.43 2.5 2.5 0 0 0 1.84-.69l1.33 1a4.3 4.3 0 0 1-3.25 1.29 3.49 3.49 0 0 1-3.7-3.75 3.58 3.58 0 0 1 3.76-3.65C30.44 4.8 32 6.13 32 8.66m-1.86-.86a1.46 1.46 0 0 0-1.59-1.4 1.64 1.64 0 0 0-1.8 1.4zM2 2H0v10h6v-2H2zm36 0h2v10h-1.89v-.7a2.44 2.44 0 0 1-2 .9 3.41 3.41 0 0 1-3.31-3.7 3.36 3.36 0 0 1 3.3-3.7 2.62 2.62 0 0 1 1.9.7zm.15 6.5a1.63 1.63 0 0 0-1.62-1.85A1.76 1.76 0 0 0 34.9 8.5a1.76 1.76 0 0 0 1.63 1.85 1.63 1.63 0 0 0 1.62-1.85M8 1.8A1.27 1.27 0 0 0 6.75 3a1.25 1.25 0 0 0 2.5 0A1.27 1.27 0 0 0 8 1.8M7 12h2V5H7zM56 1v12a1 1 0 0 1-1 1H43a1 1 0 0 1-1-1V1a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1M46 5h-2v7h2zm.25-2a1.25 1.25 0 0 0-2.5 0 1.25 1.25 0 0 0 2.5 0M54 8.29c0-2.2-.73-3.49-2.86-3.49A2.71 2.71 0 0 0 48.89 6V5H47v7h2V8.73a1.74 1.74 0 0 1 1.66-1.93C51.82 6.8 52 7.94 52 8.73V12h2z"/></svg>';

    // EVERY LINK IN AN ANSWER WAS MADE BY THE SERVICE, from its one list:
    // a page of this site as /ar/<page>, WhatsApp, LinkedIn, or one of the
    // few addresses elsewhere it lists. A page of the site opens here, through
    // the site's own router; anything else in a new tab, with its host shown.
    var PAGE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 ' +
        '2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';
    var GO_ICON = '<svg class="ghx-link-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    var OUT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
        'stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 ' +
        '1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';

    function link(label, url) {
        var page = /^\/(?:ar|en)\/([a-z0-9-]+)$/.exec(url);
        if (page) {
            return '<a class="ghx-link ghx-link-page" href="' + url + '" data-page="' + page[1] + '">' + PAGE_ICON +
                '<span>' + label + '</span>' + GO_ICON + '</a>';
        }
        var kind = /^https:\/\/wa\.me\//.test(url) ? 'wa' : /^https:\/\/([a-z]+\.)?linkedin\.com\//.test(url) ? 'in' : 'web';
        if (kind === 'web') {
            var host = (/^https:\/\/(?:www\.)?([^\/?#]+)/.exec(url) || [])[1] || '';
            return '<a class="ghx-link ghx-link-out" href="' + url + '" target="_blank" rel="noopener noreferrer">' +
                '<span>' + label + '</span><small dir="ltr">' + host + '</small>' + OUT_ICON + '</a>';
        }
        // The LinkedIn mark already says where it goes: «... على لينكدإن» is not
        // written twice beside it.
        if (kind === 'in') label = label.replace(/\s*(على|في)\s+لينكد\s*[إا]ن\s*$|\s*on\s+linkedin\s*$/i, '');
        return '<a class="ghx-link ghx-link-' + kind + '" href="' + url + '" target="_blank" rel="noopener noreferrer">' +
            (kind === 'in' ? LINKEDIN : kind === 'wa' ? WHATSAPP : '') + '<span>' + label + '</span></a>';
    }

    function render(text) {
        // A button taken out of the text leaves no empty lines behind it.
        return escapeHtml(text.replace(/\n[ \t]*(?:\n[ \t]*){2,}/g, '\n\n').trim())
            // A link stands as a button of its own: a full stop after it is dropped.
            .replace(/\[([^\]\n]{1,120})\]\((https:\/\/[^\s)]{1,3000}|\/(?:ar|en)\/[a-z0-9-]{1,40})\)[.\u06D4]?/g,
                function (_m, label, url) { return link(label, url); })
            .replace(/\*\*([^*\n]{1,200})\*\*/g, '<b>$1</b>')
            .replace(/\n/g, '<br>');
    }

    // The size of the window is the visitor's choice and is remembered. The
    // small window leaves the page in view and stays open from page to page;
    // the full one takes the page's place, as it always does on a small screen.
    var expanded = false;
    try { expanded = window.localStorage.getItem(WIDE) === '1'; } catch (e) { /* private window */ }

    function fit() {
        var roomy = !!(ROOMY && ROOMY.matches);
        document.body.classList.toggle('ghx-full', !roomy || expanded);
        if (!sizeBtn) return;
        sizeBtn.hidden = !roomy;
        sizeBtn.classList.toggle('is-wide', expanded);
        sizeBtn.setAttribute('aria-label', expanded ? T.shrink : T.grow);
        sizeBtn.title = expanded ? T.shrink : T.grow;
    }

    // THE PAGE STEPS BACK while the pointer rests on the small window, and
    // comes back as softly when it leaves. A pass across the window on the way
    // somewhere else does nothing (VEIL_IN), and a slip just outside its edge
    // does not flicker (VEIL_OUT). The stylesheet shows it only on the small
    // window; closing clears it, changing size follows the pointer.
    var VEIL_IN = 120, VEIL_OUT = 160, veilTimer = null;

    function veil(on) {
        clearTimeout(veilTimer);
        veilTimer = setTimeout(function () { veilEl.classList.toggle('is-on', on); }, on ? VEIL_IN : VEIL_OUT);
    }

    function unveil() {
        clearTimeout(veilTimer);
        veilEl.classList.remove('is-on');
    }

    function resize() {
        expanded = !expanded;
        try { window.localStorage.setItem(WIDE, expanded ? '1' : '0'); } catch (e) { /* private window */ }
        fit();
        var row = hello && hello.querySelector('.ghx-chips');
        if (row) row.outerHTML = chips();
        // The size button is inside the window, so the pointer never left it:
        // no pointerenter will come. Follow where the pointer is now (the
        // stylesheet keeps the veil off while the window is full).
        veil(win.matches(':hover'));
        log.scrollTop = log.scrollHeight;
    }

    // THE SUGGESTED QUESTIONS are the same every time, in the same order:
    // two while the window has not been expanded, all of them once it has.
    function chips() {
        var asks = expanded ? T.asks : T.asks.slice(0, 2);
        return '<div class="ghx-chips">' + asks.map(function (c) {
            return '<button type="button" class="ghx-chip">' + c + '</button>';
        }).join('') + '</div>';
    }

    /* ------------------------------------------- an answer nobody is watching */

    // AN ANSWER CAN TAKE HALF A MINUTE, and a visitor does not sit and watch
    // it: they close the window, or go to another tab. When the answer starts
    // to arrive and they are not looking, they are told three ways - two soft
    // rising notes, the tab's title, and a dot on Ghaith's button - and none
    // of the three happens when the window is open in front of them.
    // The notes are made in the browser, not played from a file. A browser
    // only lets a page make sound after the visitor has acted on it, so the
    // sound is prepared when they send the question.
    var sound = null, ownTitle = '', pageTitle = '';

    function prepareSound() {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        try {
            sound = sound || new Ctx();
            if (sound.state === 'suspended') sound.resume();
        } catch (e) { sound = null; }
    }

    function note(at, pitch, loud, length) {
        var osc = sound.createOscillator(), gain = sound.createGain();
        osc.frequency.setValueAtTime(pitch, at);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(loud, at + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
        osc.connect(gain).connect(sound.destination);
        osc.start(at);
        osc.stop(at + length + 0.05);
    }

    function chime() {
        if (!sound || sound.state !== 'running') return;
        var t = sound.currentTime + 0.02;
        // Each note with a faint octave above it, the second a fourth higher.
        note(t, 659, 0.16, 0.5);
        note(t, 1318, 0.04, 0.3);
        note(t + 0.13, 880, 0.16, 0.7);
        note(t + 0.13, 1760, 0.04, 0.35);
    }

    function watching() {
        return document.body.classList.contains('ghx-open') && !document.hidden &&
            (!document.hasFocus || document.hasFocus());
    }

    function answerArrived() {
        if (watching()) return;
        chime();
        if (!document.body.classList.contains('ghx-open')) btn.classList.add('ghx-unread');
        if (document.title !== ownTitle) pageTitle = document.title;
        ownTitle = '\u25CF ' + T.replied;
        document.title = ownTitle;
    }

    // Back in front of the page: the title is the page's again. The dot stays
    // until the window is opened and the answer is actually seen.
    function noticed() {
        if (document.hidden) return;
        if (ownTitle && document.title === ownTitle) document.title = pageTitle;
        ownTitle = '';
    }

    /* --------------------------------------------------------- his picture */

    // `whole` is him standing, for the greeting; otherwise his face.
    // The greeting: what he asks, his voice message, the suggestions. The same
    // on the first opening and after every new chat. HE SPEAKS IT: his face is
    // the play button and the ring around it fills as he talks; the language
    // of the note sits beside it, both named (EN | ع).
    function greeting() {
        return '<h3>' + T.hello + '</h3><p>' + T.lead + '</p>' +
            '<div class="ghx-voice"><button class="ghx-play-area" type="button" aria-label="' + T.play + '">' +
            '<span class="ghx-voice-av" aria-hidden="true"><img src="' + FACE + '" alt="" decoding="async">' +
            '<span class="ghx-play">' + PLAY + '</span></span>' +
            '<span class="ghx-voice-tx"><b class="ghx-voice-title"></b><span class="ghx-voice-sub">' +
            '<span class="ghx-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
            '<span class="ghx-time"></span></span></span></button>' +
            '<span class="ghx-langs" role="group" aria-label="' + T.voice + '">' +
            '<button type="button" data-l="en" lang="en">' + VOICE.en.mark + '</button>' +
            '<button type="button" data-l="ar" lang="ar">' + VOICE.ar.mark + '</button></span></div>' + chips();
    }

    // Brings a greeting to life: the voice player, from the start.
    function meet(node) {
        voiceEl = node.querySelector('.ghx-voice');
        playBtn = node.querySelector('.ghx-play-area');
        playIcon = node.querySelector('.ghx-play');
        ringEl = node.querySelector('.ghx-voice-av');
        titleEl = node.querySelector('.ghx-voice-title');
        timeEl = node.querySelector('.ghx-time');
        playBtn.addEventListener('click', toggleVoice);
        langBtns = node.querySelectorAll('.ghx-langs button');
        Array.prototype.forEach.call(langBtns, function (b) {
            // The other language, for a browser set to it: quietly marked.
            b.classList.toggle('is-near', b.getAttribute('data-l') !== voiceLang && wantsOther());
            b.setAttribute('aria-label', T.hear[b.getAttribute('data-l')]);
            b.addEventListener('click', function () { switchVoice(b.getAttribute('data-l')); });
        });
        paintLang();
        paintVoice();
        if (audio) {
            audio.pause();
            try { audio.currentTime = 0; } catch (e) { /* not loaded yet */ }
            paintVoice();
        }
        setPlaying(false);
    }

    function photo(host, whole) {
        host.innerHTML = '<img src="' + (whole ? SMILE : FACE) + '" alt="" decoding="async">';
    }

    /* ----------------------------------------------------------- the voice */

    function clock(sec) {
        if (!isFinite(sec) || sec < 0) sec = 0;
        var s = Math.floor(sec % 60);
        return Math.floor(sec / 60) + ':' + (s < 10 ? '0' : '') + s;
    }

    // The ring fills as he talks; under the title, how long the note is
    // until it starts, then where it stands.
    function paintVoice() {
        if (!timeEl) return;
        var dur = audio && isFinite(audio.duration) ? audio.duration : 0;
        var at = audio ? audio.currentTime : 0;
        timeEl.textContent = dur && at ? clock(at) + ' / ' + clock(dur) : VOICE[voiceLang].sub;
        // A clock reads left to right in either language.
        timeEl.dir = dur && at ? 'ltr' : 'auto';
        ringEl.style.setProperty('--p', (dur ? Math.min(100, 100 * at / dur) : 0) + '%');
    }

    // Nothing is fetched until the window is opened: the file's length is all
    // that is asked for then, and the sound itself only on play.
    function ensureAudio() {
        if (audio) return;
        audio = new Audio();
        audio.preload = 'metadata';
        audio.src = SOUND + voiceLang;
        ['loadedmetadata', 'timeupdate', 'ended'].forEach(function (ev) {
            audio.addEventListener(ev, paintVoice);
        });
        audio.addEventListener('play', function () { setPlaying(true); });
        audio.addEventListener('pause', function () { setPlaying(false); });
    }

    function paintLang() {
        Array.prototype.forEach.call(langBtns || [], function (b) {
            var on = b.getAttribute('data-l') === voiceLang;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        titleEl.textContent = VOICE[voiceLang].title;
        titleEl.lang = voiceLang;
        // The whole pill turns with the language it speaks: face, words and
        // the EN | ع switch read from the right in Arabic.
        voiceEl.dir = voiceLang === 'ar' ? 'rtl' : 'ltr';
        voiceEl.lang = voiceLang;
    }

    // To the other language, and it plays: whoever asks for it wants to hear it.
    function switchVoice(lang) {
        if (lang === voiceLang) return;
        voiceLang = lang === 'ar' ? 'ar' : 'en';
        paintLang();
        if (!audio) {
            ensureAudio();
        } else {
            audio.pause();
            audio.src = SOUND + voiceLang;
            audio.load();
            paintVoice();
        }
        var started = audio.play();
        if (started && started.catch) started.catch(function () { setPlaying(false); });
    }

    function setPlaying(on) {
        if (!playBtn) return;
        playIcon.innerHTML = on ? PAUSE : PLAY;
        playBtn.setAttribute('aria-label', on ? T.pause : T.play);
        voiceEl.classList.toggle('is-playing', !!on);
    }

    function toggleVoice() { window.clickPrototypeInfo(); return;
        ensureAudio();
        if (!audio.paused) { audio.pause(); return; }
        var started = audio.play();
        if (started && started.catch) started.catch(function () { setPlaying(false); });
    }

    /* ---------------------------------------------------------- the window */

    // The window stands exactly where the page stands: beside the rail (and
    // beside the drawer while it is pinned open), and from the top bar down -
    // its header lies over the top bar, same height, same line.
    //
    // THE DRAWER SWITCH IS NOT COPIED. The real button in the top bar is
    // lifted above the window by the stylesheet, so there is one switch, in
    // one place, looking and behaving as it always does. All this function
    // does for it is leave it room in the header.
    function place() {
        var app = document.getElementById('mnxApp');
        var rail = document.querySelector('.mnx-rail');
        var drawer = document.querySelector('.mnx-drawer');
        var bar = document.querySelector('.mnx-topbar');
        var toggle = document.getElementById('mnxToggleBtn');
        // The drawer takes its place in the row both when pinned open and
        // when it slides out on hover: either way the page moves aside for
        // it, and so does the window. Read from the classes, not measured,
        // because the drawer is still mid-slide when this runs.
        var out = !!(app && (!app.classList.contains('drawer-closed') ||
                             app.classList.contains('drawer-hovered')));
        var side = 0;
        if (rail && rail.offsetWidth && rail.offsetHeight > window.innerHeight / 2) {
            side = rail.offsetWidth + (out && drawer ? drawer.offsetWidth : 0);
        }
        // Room for the switch, from where it sits inside its own bar - which
        // holds still while the bar itself is sliding.
        var room = 20;
        if (toggle && toggle.offsetWidth && bar) {
            var r = toggle.getBoundingClientRect();
            var br = bar.getBoundingClientRect();
            var edge = isAR ? br.right - r.left : r.right - br.left;
            if (edge > 0 && edge < 200) room = Math.round(edge) + 12;
        }
        win.style.setProperty('--ghx-side', side + 'px');
        win.style.setProperty('--ghx-top', (bar ? Math.max(0, Math.round(bar.getBoundingClientRect().top)) : 0) + 'px');
        win.style.setProperty('--ghx-switch', room + 'px');
    }

    // The conversation lives on the server, so a new page, a new tab or a
    // return visit opens on what was already said instead of an empty window.
    // Asked for once, the first time the window is opened.
    var restored = false;
    function restore() {
        if (restored) return;
        restored = true;
        window.clickPreviewFetch('/api/ai/history', { credentials: 'same-origin' })
            .then(function (res) { return res.ok ? res.json() : { messages: [] }; })
            .then(function (data) {
                allowance(data.quota);
                if (log.querySelector('.ghx-row')) return;
                (data.messages || []).forEach(function (m) {
                    if (m.role === 'user') bubble('me', escapeHtml(m.content));
                    else offer(bubble('him', render(m.content)), m.actions);
                });
            })
            .catch(function () {});
    }

    /* ------------------------------------------------- today's allowance */

    var METER = '<svg viewBox="0 0 20 20" aria-hidden="true">' +
        '<circle class="ghx-quota-track" cx="10" cy="10" r="8" pathLength="100"/>' +
        '<circle class="ghx-quota-fill" cx="10" cy="10" r="8" pathLength="100"/></svg><b></b>';

    // TODAY'S ALLOWANCE: a small ring beside the send button, with the number
    // left inside it, that empties with each message; only the last three are
    // also said in words, with what signing in would give.
    function allowance(q) {
        if (!q || !q.max) return;
        var meter = form.querySelector('.ghx-quota');
        if (!meter) {
            meter = el('span', 'ghx-quota', METER);
            sendBtn.parentNode.insertBefore(meter, sendBtn);
        }
        var n = Math.max(0, q.left);
        meter.hidden = n <= 0;
        meter.style.setProperty('--left', Math.round(n / q.max * 100));
        meter.querySelector('b').textContent = n;
        meter.title = T.left.replace('{n}', n);
        sendBtn.classList.toggle('is-spent', q.left <= 0);
        // Nothing left today: the box gives way to when he is back - no
        // message is sent only to be refused.
        input.disabled = q.left <= 0;
        try {
            if (q.left <= 0 && q.reset) window.localStorage.setItem(RESTING, JSON.stringify(q));
            else window.localStorage.removeItem(RESTING);
        } catch (e) { /* private window */ }
        if (q.left <= 0) { rest(q); return; }
        unrest();
        var line = win.querySelector('.ghx-left');
        if (q.left > 3) { line.hidden = true; line.textContent = ''; return; }
        line.textContent = q.left ? T.left.replace('{n}', q.left) : T.none;
        if (q.more === 'signin') {
            line.appendChild(document.createTextNode(' \u00b7 '));
            var more = el('button', 'ghx-more');
            more.type = 'button';
            more.textContent = T.more;
            more.addEventListener('click', function () { signIn(null); });
            line.appendChild(more);
        }
        line.hidden = false;
    }

    // NOTHING LEFT TODAY. The box and the suggestions give way to one line:
    // when he is back, a thin bar filling from the moment the messages ran
    // out to the moment they renew (both from the server), and the sales team
    // on WhatsApp for whoever cannot wait. At the renewal the box comes back.
    var restEl = null, restTimer = null, HOURGLASS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M6 2h12M6 22h12M7 2c0 5 10 5 10 10S7 17 7 22M17 2c0 5-10 5-10 10s10 5 10 10"/></svg>';
    var WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 ' +
        '22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5' +
        '-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.1.3.6 1.1 ' +
        '1.4 1.8 1 .9 1.8 1.1 2.1 1.3.3.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';

    // "ساعتين", "3 ساعات", "11 ساعة": the wait as it is said.
    function waitWords(ms) {
        var mins = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(mins / 60);
        if (!isAR) return h ? h + (h === 1 ? ' hour' : ' hours') : mins + (mins === 1 ? ' minute' : ' minutes');
        function say(n, one, two, few, many) {
            return n === 1 ? one : n === 2 ? two : n <= 10 ? n + ' ' + few : n + ' ' + many;
        }
        return h ? say(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : say(mins, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
    }

    function renewWords(reset) {
        if (reset.getHours() === 0 && reset.getMinutes() === 0) return T.rest.midnight;
        var clock = reset.toLocaleTimeString(isAR ? 'ar-EG-u-nu-latn' : 'en-US', { hour: 'numeric', minute: '2-digit' });
        return T.rest.at.replace('{c}', clock);
    }

    function rest(q) {
        var reset = new Date(q.reset || 0), since = new Date(q.since || Date.now());
        if (isNaN(reset.getTime())) {
            // An older server says nothing about the renewal: midnight here.
            reset = new Date(); reset.setHours(24, 0, 0, 0);
        }
        if (isNaN(since.getTime()) || since >= reset) since = new Date();
        win.classList.add('is-resting');
        if (!restEl) {
            restEl = el('div', 'ghx-rest',
                '<div class="ghx-rest-row"><span class="ghx-rest-icon">' + HOURGLASS + '</span>' +
                '<span class="ghx-rest-txt"><b></b><span></span></span>' +
                '<a class="ghx-rest-go" target="_blank" rel="noopener">' + WA + '<span></span></a></div>' +
                '<p class="ghx-rest-more" hidden></p>');
            form.parentNode.insertBefore(restEl, form);
        }
        var go = restEl.querySelector('.ghx-rest-go');
        go.querySelector('span').textContent = T.rest.go;
        go.setAttribute('aria-label', T.rest.go);
        if (q.contact) go.href = q.contact; else go.removeAttribute('href');
        go.hidden = !q.contact;
        var more = restEl.querySelector('.ghx-rest-more');
        more.hidden = q.more !== 'signin';
        if (!more.hidden) {
            more.textContent = T.rest.has + ' ';
            var b = el('button', '');
            b.type = 'button';
            b.textContent = T.rest.signin;
            b.addEventListener('click', function () { signIn(null); });
            more.appendChild(b);
            more.appendChild(document.createTextNode(' ' + T.rest.tail));
        }
        restEl.querySelector('.ghx-rest-txt span').textContent = T.rest.renew.replace('{at}', renewWords(reset));
        clearInterval(restTimer);
        function tick() {
            var now = Date.now(), left = reset.getTime() - now;
            if (left <= 0) {
                unrest();
                input.disabled = false;
                sendBtn.classList.remove('is-spent');
                var meter = form.querySelector('.ghx-quota');
                if (meter) meter.hidden = true;
                return;
            }
            restEl.querySelector('.ghx-rest-txt b').textContent = T.rest.back.replace('{t}', waitWords(left));
            var span = reset.getTime() - since.getTime();
            restEl.style.setProperty('--p', span > 0 ? Math.min(100, Math.max(0, (now - since.getTime()) / span * 100)) : 0);
        }
        tick();
        restTimer = setInterval(tick, 30000);
    }

    function unrest() {
        clearInterval(restTimer);
        win.classList.remove('is-resting');
    }

    function open() {
        // The router can change the site's language without a page load. The
        // window is then rebuilt in that language; a conversation in progress
        // is kept as it is.
        if (pageIsArabic() !== isAR && !log.querySelector('.ghx-row')) {
            if (audio) { audio.pause(); audio = null; }
            isAR = pageIsArabic();
            voiceLang = isAR ? 'ar' : 'en';
            T = COPY[isAR ? 'ar' : 'en'];
            dock.remove();
            win.remove();
            build();
        }
        untease();
        place();
        restore();
        // Every opening is reported: the team counts them per visitor.
        window.clickPreviewFetch('/api/ai/opened', {
            method: 'POST', credentials: 'same-origin', keepalive: true,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ page: location.pathname })
        }).catch(function () {});
        if (hello) {
            ensureAudio();
            paintVoice();
            var row = hello.querySelector('.ghx-chips');
            if (row) row.outerHTML = chips();
        }
        document.body.classList.add('ghx-open');
        btn.classList.remove('ghx-unread');
        noticed();
        win.setAttribute('aria-hidden', 'false');
        btn.setAttribute('aria-expanded', 'true');
        setTimeout(focusBox, 60);
    }

    function close(keepFocus) {
        if (!document.body.classList.contains('ghx-open')) return;
        if (audio) audio.pause();
        unveil();
        document.body.classList.remove('ghx-open');
        win.setAttribute('aria-hidden', 'true');
        btn.setAttribute('aria-expanded', 'false');
        if (keepFocus !== true) btn.focus();
    }

    // Choosing somewhere to go means leaving the conversation: the window
    // steps out of the way and the page is there. The conversation itself is
    // kept - opening Ghaith again shows it as it was. The small window is
    // not in the page's way, so it stays where it is.
    function leave() {
        if (document.body.classList.contains('ghx-full')) close(true);
    }

    function bubble(who, html) {
        if (hello) {
            if (audio) audio.pause();
            hello.remove();
            hello = null;
        }
        win.classList.add('ghx-talking');
        var row = el('div', 'ghx-row ghx-row-' + who);
        if (who === 'him') {
            var face = el('span', 'ghx-row-av');
            photo(face);
            row.appendChild(face);
        }
        var b = el('div', 'ghx-bubble', html);
        // An Arabic answer on the English site, or the other way round, reads
        // in its own direction rather than the page's.
        b.setAttribute('dir', 'auto');
        row.appendChild(b);
        log.appendChild(row);
        log.scrollTop = log.scrollHeight;
        return b;
    }

    function fail(target, text, contact) {
        var html = escapeHtml(text);
        if (contact) {
            html += '<br><a class="ghx-link ghx-link-wa" href="' + escapeHtml(contact) +
                '" target="_blank" rel="noopener noreferrer">' + WHATSAPP + escapeHtml(T.team) + '</a>';
        }
        target.classList.remove('ghx-typing');
        target.innerHTML = html;
    }

    // The next step, as buttons under the answer. Ghaith proposes them and
    // the service has already decided which may be shown; where each one
    // goes is this site's to know (MANI_BOOT), except the team's links,
    // which arrive complete with the visitor's message written.
    /* ----------------------------------------------------- signing in here */

    // THE CONSOLE OF THE DOMAIN THEY ARE ON: managely.cloud -> console.managely.cloud,
    // a backup domain -> its own console. Derived here, not read from the page,
    // because the page is cached for every domain alike.
    function consoleBase() {
        var parts = (location.hostname || '').toLowerCase().split('.');
        if (parts.length >= 2) return 'https://console.' + parts.slice(-2).join('.');
        return ((window.MANI_BOOT || {}).consoleBase || '').replace(/\/+$/, '');
    }

    // Whether this browser is signed in now, from the server - the one source
    // that cannot be talked into it.
    function whoAmI() {
        return window.clickPreviewFetch('/api/auth-state', { credentials: 'same-origin', cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : {}; })
            .catch(function () { return {}; });
    }

    // SIGNING IN WITHOUT LEAVING. The console's own Google sign-in, in a window
    // laid exactly over this one - Google refuses to be shown inside a page, so
    // it is a window of its own, in the chat's place. It reports back to this
    // page only (the console posts to the origin it was opened from), and its
    // word is never taken for it: the server is asked. `next` is where they
    // were going (the order page) - they go there once signed in; without it
    // they stay here and he carries on. A blocked window falls back to the
    // ordinary sign-in, with where they were going remembered for the console.
    var signing = null;
    function signIn(next) { window.clickPrototypeInfo(); return;
        if (signing && !signing.closed) { signing.focus(); return; }
        var base = consoleBase();
        var url = base + '/login/google?mode=popup&origin=' + encodeURIComponent(location.origin);
        var r = win.getBoundingClientRect();
        var w = Math.max(380, Math.round(r.width)), h = Math.max(520, Math.round(r.height));
        var x = Math.round((window.screenX || 0) + r.left + ((window.outerWidth || 0) - (window.innerWidth || 0)) / 2);
        var y = Math.round((window.screenY || 0) + ((window.outerHeight || 0) - (window.innerHeight || 0)) + r.top);
        var pop = window.open(url, 'managelyChatSignIn',
            'popup=yes,width=' + w + ',height=' + h + ',left=' + x + ',top=' + y);
        if (!pop) {
            if (next && window.MGLSite) window.MGLSite.remember('mgl_intent', 'create', window.MGLSite.TTL_INTENT);
            location.href = (window.MANI_BOOT || {}).launchUrl || (base + '/login/google');
            return;
        }
        signing = pop;
        var settled = false;
        function finish() {
            if (settled) return;
            settled = true;
            stop();
            if (next) { location.href = next; return; }
            catchUp();
            ask('', 'signed_in');
        }
        // The site keeps its own copy of the sign-in (a host-only cookie): once
        // the console has signed in, the site fetches it in a hidden frame through
        // /sso/adopt, which asks the console for the session this browser holds.
        var adopted = null;
        function adopt() {
            if (adopted) return adopted;
            adopted = new Promise(function (resolve) {
                var host = '';
                try { host = new URL(base).hostname; } catch (e) { resolve(); return; }
                var f = document.createElement('iframe');
                f.hidden = true;
                var settle = function () { clearTimeout(t); setTimeout(function () { f.remove(); }, 0); resolve(); };
                var t = setTimeout(settle, 8000);
                f.onload = settle;
                f.src = '/sso/adopt?from=' + encodeURIComponent(host) + '&next=' + encodeURIComponent('/api/auth-state');
                document.body.appendChild(f);
            });
            return adopted;
        }
        function check() {
            whoAmI().then(function (me) {
                if (me.is_logged_in) { finish(); return; }
                adopted = null;
                adopt().then(whoAmI).then(function (again) { if (again.is_logged_in) finish(); });
            });
        }
        function heard(e) {
            if (e.origin !== base) return;
            var d = e.data || {};
            if (d.source === 'managely-auth') check();
        }
        // The sign-in window may lose its link to this page on the way through
        // Google, and then it can neither report back nor be seen closing. So
        // the server is also asked when it closes and whenever this page gets
        // the focus back - for a few minutes, then the attempt is let go.
        var closedSeen = false;
        var watch = setInterval(function () {
            if (pop.closed && !closedSeen) { closedSeen = true; check(); }
        }, 700);
        var giveUp = setTimeout(stop, 180000);
        function stop() {
            signing = null;
            clearInterval(watch);
            clearTimeout(giveUp);
            window.removeEventListener('message', heard);
            window.removeEventListener('focus', check);
        }
        window.addEventListener('message', heard);
        window.addEventListener('focus', check);
    }

    // THE PAGE CATCHES UP, without a reload. The same page is asked for again
    // and only what depends on the account is put in place - the rail, the
    // account menu, the drawer's foot, the top button - exactly as the server
    // draws it, so nothing is drawn twice. Links that started a sign-in now
    // go where a signed-in visitor goes.
    function catchUp() {
        window.clickPreviewFetch(location.href, { credentials: 'same-origin', cache: 'no-store' })
            .then(function (r) { return r.ok ? r.text() : ''; })
            .then(function (html) {
                if (!html) return;
                var doc = new DOMParser().parseFromString(html, 'text/html');
                ['mnxRailBottom', 'mnxNavAccount', 'mnxDrawerFoot', 'shellCtaBtn'].forEach(function (id) {
                    var now = document.getElementById(id), fresh = doc.getElementById(id);
                    if (now && fresh) now.replaceWith(document.importNode(fresh, true));
                });
                var boot = window.MANI_BOOT || {};
                var m = html.match(/launchUrl:\s*("(?:[^"\\]|\\.)*")/);
                var launch = m ? JSON.parse(m[1]) : '';
                if (launch && boot.launchUrl && launch !== boot.launchUrl) {
                    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (a) {
                        if (a.getAttribute('href') === boot.launchUrl) a.setAttribute('href', launch);
                    });
                    boot.launchUrl = launch;
                }
                document.dispatchEvent(new CustomEvent('managely:signed-in'));
            })
            .catch(function () { /* the next page load shows it */ });
    }

    var FOUNDER_PHOTO = '/static/img/ghaith/founder.webp?v=1';
    var FOUNDER_LINK = 'https://www.linkedin.com/in/ahmedbadawi-menasaas/';

    function founderCard(said) {
        var card = el('div', 'ghx-person');
        var img = el('img');
        img.src = FOUNDER_PHOTO;
        img.alt = said.founder.name;
        img.decoding = 'async';
        card.appendChild(img);
        card.appendChild(el('b', '', escapeHtml(said.founder.name)));
        card.appendChild(el('span', '', escapeHtml(said.founder.role)));
        var link = el('a', '', 'LinkedIn');
        link.href = FOUNDER_LINK;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        card.appendChild(link);
        return card;
    }

    function offer(target, actions) {
        var boot = window.MANI_BOOT || {};
        var base = consoleBase();
        // The demo is this site's own: /demo opens its form on any page, and
        // where the form is already on the page it opens in place.
        var where = { demo: location.origin + '/demo',
                      trial: base + '/portal/order', order: base + '/portal/order',
                      wallet: base + '/portal/wallet', systems: base + '/portal/launches',
                      subscriptions: base + '/portal/subscriptions', customapps: base + '/portal/custom-apps',
                      addons: base + '/portal/addons', aiagents: base + '/portal/ai-agents',
                      profile: base + '/portal/serviceBeneficiaries',
                      login: boot.launchUrl || '' };
        // Pages of an account: someone not signed in signs in first, here, and
        // then goes on to the page.
        var ACCOUNT = { trial: 1, order: 1, wallet: 1, systems: 1, subscriptions: 1, customapps: 1, profile: 1,
                        addons: 1, aiagents: 1 };
        // His answers in a WhatsApp verification (managely_ai/whatsapp_verify.py):
        // a tap SENDS the label as their reply, as if they had typed it.
        var REPLY = { numberyes: 1, numberno: 1, coderesend: 1, numberchange: 1 };
        // The buttons speak the answer's language, not the page's: an Arabic
        // conversation on the English site gets Arabic buttons.
        var said = /[\u0600-\u06FF]/.test(target.textContent) ? COPY.ar
            : /[a-z]/i.test(target.textContent) ? COPY.en : T;
        var row = el('div', 'ghx-actions');
        (actions || []).forEach(function (a) {
            if (a.kind === 'founder') {
                // Who founded and runs Click: his photo and name, under
                // the answer that names him.
                target.appendChild(founderCard(said));
                return;
            }
            if (a.kind === 'fresh') {
                // His suggestion to start over, when a chat has grown long:
                // the window's own new chat, from under his answer.
                if (!said.actions.fresh) return;
                var again = el('button', 'ghx-action ghx-action-fresh', escapeHtml(said.actions.fresh));
                again.type = 'button';
                again.addEventListener('click', startOver);
                row.appendChild(again);
                return;
            }
            if (REPLY[a.kind]) {
                if (!a.label) return;
                var reply = el('button', 'ghx-action ghx-action-reply', escapeHtml(a.label));
                reply.type = 'button';
                reply.addEventListener('click', function () { ask(a.label); });
                row.appendChild(reply);
                return;
            }
            var url = a.url || where[a.kind] || '';
            // The label is the service's own; the window's copy is
            // only for an answer stored before it sent one.
            var text = a.label || said.actions[a.kind];
            // The hotline is a CALL: its link is tel:, the only one allowed besides https.
            var call = a.kind === 'hotline' && /^tel:\+?\d{6,20}$/.test(url);
            if (!text || !(call || /^https:\/\//.test(url))) return;
            var link = el('a', 'ghx-action ghx-action-' + a.kind);
            link.href = url;
            link.textContent = text;
            // A team's button opens WhatsApp: it says so with the mark, not
            // with a colour that fights the one button that matters.
            if (a.kind === 'ghaith') {
                /* Ghaith himself on WhatsApp: the one button that is an AI, and looks it -
                   a slowly turning ring, his spark, WhatsApp's mark on it. */
                link.className = 'ghx-action ghx-ai';
                link.textContent = '';
                var inner = el('span', 'ghx-ai-in');
                inner.innerHTML = '<span class="ghx-ai-ic">' + SPARK + '<span class="ghx-ai-wa">' + WHATSAPP + '</span></span>';
                var words = el('span', 'ghx-ai-t');
                var big = document.createElement('b'); big.textContent = text;
                var small = document.createElement('small');
                small.textContent = isAR ? 'وكيل ذكي، يرد فورًا على مدار الساعة' : 'AI agent, instant replies around the clock';
                words.appendChild(big); words.appendChild(small); inner.appendChild(words); link.appendChild(inner);
            } else if (a.kind === 'sales' || a.kind === 'support' || a.kind === 'management' || a.kind === 'walink') link.insertAdjacentHTML('afterbegin', WHATSAPP);
            if (a.url && !call) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
            if (call) link.insertAdjacentHTML('afterbegin', PHONE);
            if (a.kind === 'login') {
                link.addEventListener('click', function (e) {
                    e.preventDefault();
                    signIn(null);
                });
            } else if (ACCOUNT[a.kind]) {
                link.addEventListener('click', function (e) {
                    e.preventDefault();
                    var to = link.href;
                    whoAmI().then(function (me) {
                        if (me.is_logged_in) location.href = to;
                        else signIn(to);
                    });
                });
            }
            if (a.kind === 'demo' && typeof window.openDemoModal === 'function') {
                link.addEventListener('click', function (e) {
                    e.preventDefault();
                    window.openDemoModal(said.demoApp, '');
                });
            }
            row.appendChild(link);
        });
        if (!row.firstChild) return;
        target.appendChild(row);
        log.scrollTop = log.scrollHeight;
    }

    function setBusy(state) {
        busy = state;
        sendBtn.disabled = state;
        win.classList.toggle('ghx-busy', state);
        // If the window is closed meanwhile, his button shows he is working.
        document.body.classList.toggle('ghx-working', state);
    }

    // A NEW CHAT. The conversation leaves the window at once and the service
    // is told to put it away; there is no way back - a new chat is new. Ghaith's
    // profile of the visitor is not touched: he still knows who they are.
    // A question asked before the service has answered waits for it, so it
    // never lands in the chat just put away.
    var newChat = null;

    function startOver() {
        if (busy || !log.querySelector('.ghx-row')) return;
        if (audio) audio.pause();
        log.innerHTML = '';
        win.classList.remove('ghx-talking');
        // A new chat opens on the same greeting as the first one: him, his
        // voice, the suggestions.
        hello = el('div', 'ghx-hello', greeting());
        log.appendChild(hello);
        log.scrollTop = 0;
        meet(hello);
        newChat = window.clickPreviewFetch('/api/ai/new', { method: 'POST', credentials: 'same-origin', keepalive: true })
            .catch(function () {})
            .then(function () { newChat = null; });
        focusBox();
    }

    // `event` is something that happened rather than words of theirs - they
    // signed in here: no bubble of theirs, and he answers it.
    // `from`: the tag of the box on the site it was typed into
    // (data-ghx-from), so he knows what they had just been looking at.
    function ask(text, event, deeper, from) {
        text = (text || '').trim();
        // Out of messages for today: a suggestion clicked is not sent either.
        if ((!text && !event) || busy || (input.disabled && !event)) return;
        if (newChat) {
            newChat.then(function () { ask(text, event, deeper, from); });
            return;
        }
        if (!event) {
            input.value = '';
            input.dispatchEvent(new Event('input'));
            bubble('me', escapeHtml(text));
        }
        // Two stages, both real. "Thinking" from the moment the question is
        // sent until the model writes its first word; "answering" from then
        // until the first whole sentence is ready to show.
        // In the language of the question, not of the page: an Arabic
        // question asked on the English page waits in Arabic. The face beside
        // it already says who is thinking, so the line is only the verb.
        var said_in = event ? T : /[\u0600-\u06FF]/.test(text) ? COPY.ar
            : /[a-z]/i.test(text) ? COPY.en : T;
        // This message only: the button switches itself off once it is sent.
        var deep = !event && (deeper || deepOn);
        if (deepOn) setDeep(false);
        var out = bubble('him', '<span class="ghx-think" dir="auto">' +
            (deep ? said_in.thinkingDeep : said_in.thinking) + '</span>');
        out.classList.add('ghx-typing');
        function stage(ev) {
            var line = out.querySelector('.ghx-think');
            if (!line) return;
            if (ev.name === 'reviewing') line.textContent = said_in.reviewing;
            else if (ev.name === 'answering') line.textContent = said_in.answering;
        }
        // THE WORK, AS IT HAPPENS. Each thing he does for this answer -
        // working out a plan, looking something up, preparing the demo - is
        // a line above his answer: turning while it runs, ticked once done.
        // When his words start the lines fold into one ticked summary, which
        // opens again on a click.
        var steps = null, stepLines = {};
        function step(ev) {
            if (!ev.id || !ev.label) return;
            if (!steps) {
                steps = el('div', 'ghx-steps');
                steps.setAttribute('dir', 'auto');
                steps.setAttribute('aria-live', 'polite');
                var row = out.parentNode;
                row.parentNode.insertBefore(steps, row);
            }
            var line = stepLines[ev.id];
            if (!line) {
                line = stepLines[ev.id] = el('div', 'ghx-step');
                steps.appendChild(line);
            }
            var done = ev.state === 'done';
            line.className = 'ghx-step ' + (done ? 'is-done' : 'is-run');
            line.innerHTML = (done ? TICK : '<span class="ghx-step-spin" aria-hidden="true"></span>') +
                '<span>' + escapeHtml(ev.label) + '</span>';
            log.scrollTop = log.scrollHeight;
        }
        function foldSteps() {
            if (!steps || steps.classList.contains('is-folded')) return;
            var done = [].map.call(steps.querySelectorAll('.ghx-step.is-done span:last-child'),
                function (s) { return s.textContent; });
            if (!done.length) { steps.remove(); steps = null; return; }
            steps.classList.add('is-folded');
            var fold = el('button', 'ghx-steps-fold', TICK + '<span>' + escapeHtml(done.join(' · ')) + '</span>');
            fold.type = 'button';
            fold.setAttribute('aria-expanded', 'false');
            fold.addEventListener('click', function () {
                fold.setAttribute('aria-expanded', steps.classList.toggle('is-open') ? 'true' : 'false');
            });
            steps.insertBefore(fold, steps.firstChild);
        }
        setBusy(true);
        prepareSound();

        var said = '';
        window.clickPreviewFetch('/api/ai/agent', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(event ? { event: event, lang: isAR ? 'ar' : 'en', page: location.pathname }
                : { message: text, lang: isAR ? 'ar' : 'en', page: location.pathname, deep: deep, from: from || '' })
        }).then(function (res) {
            if (res.status === 429) { fail(out, T.limit); return null; }
            if (res.status === 413) { fail(out, T.long); return null; }
            if (!res.ok || !res.body) {
                return res.json().catch(function () { return {}; }).then(function (j) {
                    if (j.code === 'warming_up') { fail(out, T.warming); return null; }
                    fail(out, j.code === 'busy' ? T.busy : T.down, j.contact);
                    return null;
                });
            }
            var reader = res.body.getReader();
            var decoder = new TextDecoder();
            var pending = '';
            // NOTHING FOR A MINUTE: the service is restarting or the link
            // dropped. The answer is given up on and the visitor told, rather
            // than left watching him type.
            var quiet = null;
            function hush() {
                clearTimeout(quiet);
                quiet = setTimeout(function () {
                    try { reader.cancel(); } catch (e) { /* already closed */ }
                    if (!said) fail(out, T.down);
                }, 60000);
            }
            hush();
            function pump() {
                return reader.read().then(function (step) {
                    hush();
                    if (step.done) { clearTimeout(quiet); return; }
                    pending += decoder.decode(step.value, { stream: true });
                    var parts = pending.split('\n\n');
                    pending = parts.pop();
                    parts.forEach(function (part) {
                        if (part.indexOf('data: ') !== 0) return;
                        var ev;
                        try { ev = JSON.parse(part.slice(6)); } catch (e) { return; }
                        if (ev.type === 'stage') {
                            stage(ev);
                        } else if (ev.type === 'step') {
                            step(ev);
                        } else if (ev.type === 'restart') {
                            // The service withdrew what it had written and is
                            // writing the answer again: back to waiting.
                            said = '';
                            out.innerHTML = '<span class="ghx-think" dir="auto">' + said_in.answering + '</span>';
                            out.classList.add('ghx-typing');
                        } else if (ev.type === 'delta') {
                            if (!said) { answerArrived(); foldSteps(); }
                            said += ev.text;
                            out.classList.remove('ghx-typing');
                            out.innerHTML = render(said);
                            out.lang = /[\u0600-\u06FF]/.test(said) ? 'ar' : 'en';
                            log.scrollTop = log.scrollHeight;
                        } else if (ev.type === 'done') {
                            // A WhatsApp number he just proved with a code:
                            // this browser keeps it, so nothing on the site
                            // asks for a code again (ghaith_chat.py /proven).
                            if (ev.proven && ev.proven.number) {
                                window.clickPreviewFetch('/api/ai/proven', {
                                    method: 'POST', credentials: 'same-origin', keepalive: true,
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(ev.proven)
                                }).catch(function () {});
                            }
                            offer(out, ev.actions);
                            allowance(ev.quota);
                            // A hard question answered the quick way: one
                            // click asks it again, thought through.
                            if (ev.deep_offer && !deep && said) {
                                var again = el('button', 'ghx-deep-again');
                                again.type = 'button';
                                again.innerHTML = SPARK + '<span>' + said_in.deepAgain + '</span>';
                                again.addEventListener('click', function () {
                                    if (busy || input.disabled) return;
                                    again.remove();
                                    ask(text, null, true);
                                });
                                out.appendChild(again);
                            }
                        } else if (ev.type === 'error' && !said) {
                            fail(out, T.down);
                        }
                    });
                    return pump();
                });
            }
            return pump();
        }).catch(function () {
            if (!said) fail(out, T.down);
        }).then(function () {
            setBusy(false);
            focusBox();
        });
    }

    // HE SPEAKS FIRST, ONCE. A while into the visit - after the first scroll
    // and TEASE_WAIT, or TEASE_PATIENCE on a page too short to scroll - a
    // line from Ghaith himself appears beside his button, worded for the page
    // the visitor is on. Once per visit (sessionStorage). It stays until the
    // visitor closes it or opens the window: it never leaves on its own, and
    // moving to another page rewords it for that page. The legal pages get
    // none.
    //
    // FIRST HE LOOKS UP. A person catches your eye before speaking to you, so
    // he does: his eyes light (the GLOW photograph fades in over his own),
    // and only then, LOOK_FIRST later, does his line appear. While it waits
    // the light breathes, slowly; when he is quiet again it fades back out.
    var TEASE_WAIT = 6000, TEASE_PATIENCE = 20000, LOOK_FIRST = 900;
    var settled = false, waited = false, teaseTimer = null;
    document.addEventListener('scroll', function () { settled = true; },
        { capture: true, passive: true, once: true });
    setTimeout(function () { settled = true; }, TEASE_PATIENCE);
    setTimeout(function () { waited = true; }, TEASE_WAIT);

    var TOPICS = {
        pricing: 'pricing', 'compare-erp': 'compare', 'why-switch': 'compare',
        integrations: 'tech', security: 'tech', sla: 'tech', customization: 'tech',
        implementation: 'tech', whatsapp: 'tech', 'business-email': 'tech', 'team-chat': 'tech', 'ai-agents': 'tech',
        industries: 'trade', restaurant: 'trade', pos: 'trade', 'use-cases': 'trade',
        delivery: 'trade', store: 'trade',
        privacy: '', terms: '', refund: '', nda: '', agreements: ''
    };

    function topic() {
        var page = location.pathname.replace(/^\/(?:ar|en)(?=\/|$)/, '').split('/').filter(Boolean)[0] || '';
        return Object.prototype.hasOwnProperty.call(TOPICS, page) ? TOPICS[page] : 'home';
    }

    function teased() {
        try { return window.sessionStorage.getItem(TEASED) === '1'; } catch (e) { return true; }
    }

    function untease() {
        clearTimeout(teaseTimer);
        if (dock) dock.classList.remove('is-teasing', 'is-looking');
        try { window.sessionStorage.setItem(TEASED, '1'); } catch (e) { /* private window */ }
    }

    function tease() {
        if (teased()) return;
        var line = T.tease[topic()];
        if (!settled || !waited || !line || busy || document.body.classList.contains('ghx-open')) {
            teaseTimer = setTimeout(tease, 1000);
            return;
        }
        word();
        try { window.sessionStorage.setItem(TEASED, '1'); } catch (e) { /* private window */ }
        var glow = dock.querySelector('.ghx-glow');
        // The lit photograph is decoded before it is asked to fade in, so the
        // look is one smooth change, never a blank frame.
        var ready = glow && glow.decode ? glow.decode().catch(function () {}) : Promise.resolve();
        ready.then(function () {
            dock.classList.add('is-looking');
            teaseTimer = setTimeout(function () { dock.classList.add('is-teasing'); }, LOOK_FIRST);
        });
    }

    // His line and its two questions, for the page the visitor is on now.
    function word() {
        var line = T.tease[topic()];
        sayEl.querySelector('.ghx-say-line').textContent = line || '';
        var asks = sayEl.querySelector('.ghx-say-asks');
        asks.innerHTML = '';
        ((T.teaseAsks || {})[topic()] || []).forEach(function (q) {
            asks.appendChild(el('button', 'ghx-say-ask', '')).textContent = q;
        });
        return !!line;
    }

    // HE STARTS SMALL: his button is his face alone until the visitor makes
    // him bigger, and that choice is remembered. On a phone it is always the
    // small one.
    var shrunk = true;
    try { shrunk = window.localStorage.getItem(SMALL) !== '0'; } catch (e) { /* private window */ }

    function shape() {
        dock.classList.toggle('is-small', shrunk || !!(PHONE && PHONE.matches));
        minBtn.setAttribute('aria-label', shrunk ? T.big : T.small);
        minBtn.title = shrunk ? T.big : T.small;
    }

    // Bringing him back is asking for him: the window opens with him.
    function shrink() {
        // A phone has only the small button: there it opens the window.
        if (PHONE && PHONE.matches) { untease(); open(); return; }
        shrunk = !shrunk;
        try { window.localStorage.setItem(SMALL, shrunk ? '1' : '0'); } catch (e) { /* private window */ }
        untease();
        shape();
        if (!shrunk) open();
    }

    function build() {
        dock = el('div', 'ghx-dock');
        btn = el('button', 'ghx-launch',
            '<span class="ghx-card"></span><span class="ghx-cut"><img src="' + PHOTO +
            '" alt="" decoding="async"><img class="ghx-glow" src="' + GLOW +
            '" alt="" decoding="async"></span><span class="ghx-tag"><i></i>' + T.ask + '</span>' +
            '<span class="ghx-ai" aria-hidden="true">AI</span>');
        btn.type = 'button';
        btn.setAttribute('aria-haspopup', 'dialog');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', T.ask);
        minBtn = el('button', 'ghx-min', HIDE + PLUS);
        minBtn.type = 'button';
        sayEl = el('div', 'ghx-say',
            '<button class="ghx-say-go" type="button"><span class="ghx-say-who"><b>' + T.hi + '</b>' +
            '<span class="ghx-say-role" dir="ltr"><span>AI</span> Advisor</span></span>' +
            '<span class="ghx-say-line"></span></button>' +
            '<button class="ghx-say-x" type="button" aria-label="' + T.close + '">' + CROSS + '</button>' +
            '<div class="ghx-say-asks"></div>');
        sayEl.setAttribute('role', 'status');
        dock.appendChild(btn);
        dock.appendChild(minBtn);
        dock.appendChild(sayEl);

        win = el('section', 'ghx-win');
        win.setAttribute('role', 'dialog');
        win.setAttribute('aria-label', T.name);
        win.setAttribute('aria-hidden', 'true');
        win.innerHTML =
            '<header class="ghx-head"><span class="ghx-here"><span class="ghx-av"></span></span>' +
            '<div class="ghx-id"><div class="ghx-name">' + T.name + '</div>' +
            '<div class="ghx-sub" dir="ltr">' + T.role.replace(/^AI\b/, '<b>AI</b>') + '</div></div>' +
            '<button class="ghx-new" type="button" aria-label="' + T.fresh + '">' + FRESH + '<span>' + T.fresh + '</span></button>' +
            '<button class="ghx-size" type="button">' + GROW + SHRINK + '</button>' +
            '<button class="ghx-x" type="button" aria-label="' + T.close + '">' + CROSS + '</button></header>' +
            '<div class="ghx-log" aria-live="polite"><div class="ghx-hello">' + greeting() + '</div></div>' +
            '<form class="ghx-foot"><div class="ghx-box"><textarea class="ghx-in" rows="1" maxlength="' + MAX +
            '" autocomplete="off" enterkeyhint="send" placeholder="' + T.placeholder + '" aria-label="' +
            T.placeholder + '"></textarea>' +
            '<span class="ghx-count" aria-hidden="true"></span>' +
            '<button class="ghx-send" type="submit" aria-label="' + T.send + '">' + ENTER + '</button>' +
            '<div class="ghx-tools"><button class="ghx-deep" type="button" aria-pressed="false">' + SPARK +
            '<span>' + T.deep + '</span></button><span class="ghx-deep-hint">' + T.deepHint + '</span></div>' +
            '</div></form>' +
            '<p class="ghx-left" aria-live="polite" hidden></p>' +
            '';

        document.body.appendChild(dock);
        // The window goes INSIDE the app shell, not beside it. The shell is a
        // stacking context of its own (its reveal animation holds an opacity),
        // so from outside it nothing in it - the drawer switch, the rail, the
        // drawer - could ever be raised above the window, whatever z-index
        // they were given. Inside it, they are ordinary siblings.
        (document.getElementById('mnxApp') || document.body).appendChild(win);
        veilEl = el('div', 'ghx-veil');
        veilEl.setAttribute('aria-hidden', 'true');
        win.parentNode.insertBefore(veilEl, win);
        win.addEventListener('pointerenter', function () { veil(true); });
        win.addEventListener('pointerleave', function () { veil(false); });

        log = win.querySelector('.ghx-log');
        hello = win.querySelector('.ghx-hello');
        form = win.querySelector('.ghx-foot');
        input = win.querySelector('.ghx-in');
        deepBtn = win.querySelector('.ghx-deep');
        deepBtn.addEventListener('click', function () { setDeep(!deepOn); input.focus(); });
        sendBtn = win.querySelector('.ghx-send');
        sizeBtn = win.querySelector('.ghx-size');
        sizeBtn.addEventListener('click', resize);
        fit();

        photo(win.querySelector('.ghx-av'));
        meet(hello);
        // Messages already spent today: the window opens on the waiting card,
        // not on a box that turns into it a moment later. The server's answer
        // still decides once it comes.
        try {
            var spent = JSON.parse(window.localStorage.getItem(RESTING) || 'null');
            if (spent && new Date(spent.reset).getTime() > Date.now()) allowance(spent);
            else if (spent) window.localStorage.removeItem(RESTING);
        } catch (e) { /* private window, or nothing stored */ }

        btn.addEventListener('click', function () { open(); });
        minBtn.addEventListener('click', shrink);
        sayEl.querySelector('.ghx-say-go').addEventListener('click', function () { open(); });
        sayEl.querySelector('.ghx-say-x').addEventListener('click', untease);
        // A question under his line is asked as it stands.
        sayEl.querySelector('.ghx-say-asks').addEventListener('click', function (e) {
            var q = e.target.closest ? e.target.closest('.ghx-say-ask') : null;
            if (!q) return;
            untease();
            open();
            ask(q.textContent);
        });
        shape();
        win.querySelector('.ghx-x').addEventListener('click', function () { close(); });
        win.querySelector('.ghx-new').addEventListener('click', startOver);
        form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
        var count = win.querySelector('.ghx-count');
        input.addEventListener('input', function () {
            // An empty box follows the page, so the Arabic prompt reads from
            // the right; once there is text, the text decides.
            if (input.value) input.dir = 'auto';
            else input.removeAttribute('dir');
            input.parentNode.classList.toggle('has-text', !!input.value.trim());
            // Shown only once it matters: from 80% of the limit on.
            var n = input.value.length;
            count.textContent = n >= MAX * 0.8 ? n + ' / ' + MAX : '';
            count.classList.toggle('is-full', n >= MAX);
            // THE BOX GROWS WITH WHAT IS WRITTEN, line by line, up to the
            // height the stylesheet allows; past it, it scrolls.
            input.style.height = 'auto';
            input.style.height = input.scrollHeight + 'px';
            input.classList.toggle('is-scroll', input.scrollHeight > input.clientHeight + 1);
        });
        // Enter sends; Shift+Enter starts a new line. A keyboard still
        // composing a word (Arabic, Japanese) is never interrupted by it.
        input.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            ask(input.value);
        });
        win.addEventListener('click', function (e) {
            var chip = e.target.closest ? e.target.closest('.ghx-chip') : null;
            if (chip) ask(chip.textContent);
            // A page of this site opens here, as any link on the site does.
            var page = e.target.closest ? e.target.closest('.ghx-link-page') : null;
            if (page && window.ManiRouter && window.ManiRouter.navigate && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                window.ManiRouter.navigate(page.getAttribute('data-page'), true);
            }
        });
        place();
    }

    function start() {
        build();
        // A QUESTION TYPED ANYWHERE ON THE SITE GOES STRAIGHT TO HIM. Any form
        // marked data-ghx-ask (the AI Team box on the home page) opens his
        // window on Enter and asks what was typed, as the box inside does.
        // Delegated on the document, so a page the router swaps in later works
        // without wiring of its own.
        document.addEventListener('submit', function (e) {
            var form = e.target.closest ? e.target.closest('[data-ghx-ask]') : null;
            if (!form) return;
            e.preventDefault();
            var field = form.querySelector('input, textarea');
            var q = field ? field.value.trim() : '';
            // A box that offers a question in its placeholder
            // (data-ghx-suggested) asks it when Enter is pressed on it empty.
            if (!q && field && form.hasAttribute('data-ghx-suggested')) q = field.placeholder.trim();
            if (!q) { if (field) field.focus(); return; }
            field.value = '';
            untease();
            open();
            ask(q.slice(0, MAX), null, false, form.getAttribute('data-ghx-from') || '');
        });
        document.addEventListener('keydown', function (e) {
            // A page's modal open beside the window (the demo form) is the one
            // Escape closes; the window stays. Whichever listener runs first:
            // the modal marks the key as taken once it has closed.
            if (e.key === 'Escape' && !e.defaultPrevented && document.body.classList.contains('ghx-open') &&
                !document.querySelector('.app-modal-overlay.is-active')) close();
        });
        // The router says when a page is being left - by a link anywhere, by
        // the back button. A link to the page already open changes nothing
        // for the router, so a click on any link in the rail or the drawer
        // closes the window as well.
        window.addEventListener('fragment-unmount', leave);
        document.addEventListener('click', function (e) {
            if (!document.body.classList.contains('ghx-open') || !e.target.closest) return;
            if (e.target.closest('.mnx-drawer a, .mnx-drawer [data-page], .mnx-rail a[href]')) leave();
        }, true);
        window.addEventListener('resize', place);
        document.addEventListener('visibilitychange', noticed);
        window.addEventListener('focus', noticed);
        if (ROOMY && ROOMY.addEventListener) ROOMY.addEventListener('change', fit);
        var app = document.getElementById('mnxApp');
        if (app && window.MutationObserver) {
            new MutationObserver(place).observe(app, { attributes: true, attributeFilter: ['class'] });
        }
        // The promo banner above the top bar can be closed, which moves the bar.
        var bar = document.querySelector('.mnx-topbar');
        if (bar && window.ResizeObserver) new ResizeObserver(place).observe(bar.parentNode);
        // Arrived through managely.cloud/ai: the server left a short-lived
        // note asking for the window to be open. Used once, then removed.
        var asked = /(?:^|; )ghx_open=(1|full)/.exec(document.cookie);
        if (asked) {
            document.cookie = 'ghx_open=; Max-Age=0; path=/';
            // managely.cloud/ai opens him in full, for this visit only: the
            // size the visitor chooses is still theirs to keep.
            if (asked[1] === 'full' && !expanded) { expanded = true; fit(); }
            open();
        }
        if (PHONE && PHONE.addEventListener) PHONE.addEventListener('change', shape);
        // A line written for one page is not left beside the next: it is
        // reworded for the page that opens, and goes only where there is
        // nothing to say (the legal pages).
        window.addEventListener('fragment-mount', function () {
            if (dock.classList.contains('is-looking') && !word()) untease();
        });
        tease();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
}());
