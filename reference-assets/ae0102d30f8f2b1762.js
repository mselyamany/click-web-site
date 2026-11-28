(function () {
    'use strict';

    const i18n = {
        en: {
            noComments: 'No comments yet. Be the first to share your thoughts!',
            missingFields: 'Please provide your name, email, and comment.',
            invalidEmail: 'Please enter a valid email address.',
            pendingMsg: 'Thank you! Your comment is under review and will be published shortly.',
            approvedMsg: 'Your comment has been published successfully. Thank you!',
            rejectedMsg: 'Sorry, your comment was not approved.',
            duplicateMsg: 'You have already submitted a comment on this page.',
            errorMsg: 'An error occurred while submitting your comment.'
        },
        ar: {
            noComments: 'لا توجد تعليقات بعد — كن أول من يشارك رأيه.',
            missingFields: 'اكتب اسمك وإيميلك والتعليق.',
            invalidEmail: 'هذا البريد غير صحيح.',
            pendingMsg: 'شكرا لك! تعليقك تحت المراجعة وهينزل قريب.',
            approvedMsg: 'تم نشر تعليقك، شكرا لمشاركتك!',
            rejectedMsg: 'للأسف، تعليقك ما اتوافقش عليه.',
            duplicateMsg: 'سبق أن علقت على هذه الصفحة.',
            errorMsg: 'لم يصل التعليق، أعد المحاولة.'
        }
    };

    // Escape any server-supplied value before it reaches innerHTML.
    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function getLang() {
        return document.documentElement.lang === 'ar' ? 'ar' : 'en';
    }

    function getPageId() {
        const container = document.getElementById('mnx-page-interaction');
        return container ? container.getAttribute('data-page-id') : null;
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    window.loadPageStats = function () {
        const pageId = getPageId();
        if (!pageId) return;

        const lang = getLang();
        const t = i18n[lang];

        fetch(`/api/page-interaction/stats?page_id=${encodeURIComponent(pageId)}`)
            .then(res => res.json())
            .then(data => {
                const likeElem = document.getElementById('likeCount');
                const dislikeElem = document.getElementById('dislikeCount');
                const commentsContainer = document.getElementById('commentsContainer');
                const commentForm = document.querySelector('.blg-comment-form');
                const btnLike = document.getElementById('btn-like');
                const btnDislike = document.getElementById('btn-dislike');

                if (likeElem) likeElem.innerText = data.likes || 0;
                if (dislikeElem) dislikeElem.innerText = data.dislikes || 0;

                if (data.user_voted) {
                    if (btnLike && data.user_voted === 'like') btnLike.classList.add('is-active');
                    if (btnDislike && data.user_voted === 'dislike') btnDislike.classList.add('is-active');
                }

                if (data.user_comment_status && commentForm) {
                    if (data.user_comment_status === 'pending') {
                        commentForm.innerHTML = `<div class="blg-comment-note blg-comment-note--pending">${t.pendingMsg}</div>`;
                    } else if (data.user_comment_status === 'approved') {
                        commentForm.innerHTML = `<div class="blg-comment-note blg-comment-note--approved">${t.approvedMsg}</div>`;
                    } else {
                        commentForm.innerHTML = `<div class="blg-comment-note blg-comment-note--rejected">${t.rejectedMsg}</div>`;
                    }
                }

                if (commentsContainer) {
                    const commentsHtml = (data.comments || []).map(c => {
                        const country = /^[a-z]{2}$/i.test(c.country || '') ? String(c.country).toLowerCase() : '';
                        return `
                        <div class="blg-comment-item">
                            <div class="blg-comment-meta">
                                <strong>${esc(c.name)}</strong>
                                <span>
                                    ${country ? `<img src="https://flagcdn.com/16x12/${country}.png" alt="${country}" width="16" height="12">` : ''}
                                    ${esc(c.date)}
                                </span>
                            </div>
                            <p class="blg-comment-text">${esc(c.text)}</p>
                        </div>
                    `;
                    }).join('');

                    commentsContainer.innerHTML = commentsHtml || `<p class="blg-comments-empty">${t.noComments}</p>`;
                }
            })
            .catch(err => console.debug('[PageInteraction] Stats fetch failed:', err));
    };

    window.submitInteraction = function (type) {
        const pageId = getPageId();
        if (!pageId) return;

        const btnLike = document.getElementById('btn-like');
        const btnDislike = document.getElementById('btn-dislike');

        if (btnLike && btnDislike) {
            btnLike.classList.toggle('is-active', type === 'like');
            btnDislike.classList.toggle('is-active', type === 'dislike');
        }

        fetch('/api/page-interaction/vote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ page_id: pageId, type: type })
        })
            .then(res => {
                if (res.ok) window.loadPageStats();
            })
            .catch(err => console.debug('[PageInteraction] Vote submission failed:', err));
    };

    window.submitComment = function () {
        const pageId = getPageId();
        if (!pageId) return;

        const lang = getLang();
        const t = i18n[lang];

        const nameInput = document.getElementById('commentName');
        const emailInput = document.getElementById('commentEmail');
        const textInput = document.getElementById('commentText');

        if (!nameInput || !emailInput || !textInput) return;

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const text = textInput.value.trim();

        if (!name || !email || !text) {
            alert(t.missingFields);
            return;
        }

        if (!isValidEmail(email)) {
            alert(t.invalidEmail);
            return;
        }

        fetch('/api/page-interaction/comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ page_id: pageId, name: name, email: email, text: text })
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    const commentForm = document.querySelector('.blg-comment-form');
                    if (commentForm) {
                        commentForm.innerHTML = `<div class="blg-comment-note blg-comment-note--pending">${t.pendingMsg}</div>`;
                    }
                } else if (data.message === 'Duplicate comment blocked') {
                    const commentForm = document.querySelector('.blg-comment-form');
                    if (commentForm) {
                        commentForm.innerHTML = `<div class="blg-comment-note blg-comment-note--rejected">${t.duplicateMsg}</div>`;
                    }
                } else {
                    alert(data.message || t.errorMsg);
                }
            })
            .catch(err => {
                console.debug('[PageInteraction] Comment submission failed:', err);
                alert(t.errorMsg);
            });
    };

    window.addEventListener('fragment-mount', function () {
        window.loadPageStats();
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', window.loadPageStats);
    } else {
        window.loadPageStats();
    }

})();