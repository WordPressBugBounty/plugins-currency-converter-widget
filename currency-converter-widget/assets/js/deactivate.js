(function () {
    'use strict';

    var data = window.cwcDeactivate;
    if (!data) {
        return;
    }
    var row = document.querySelector('tr[data-plugin="' + data.basename + '"]');
    var link = row ? row.querySelector('.deactivate a') : null;
    if (!link) {
        return;
    }

    var t = data.i18n;
    var modal = null;
    var lastFocus = null;

    function build() {
        var wrap = document.createElement('div');
        wrap.className = 'cwc-deact';
        wrap.hidden = true;

        var dialog = document.createElement('div');
        dialog.className = 'cwc-deact-dialog';
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', 'cwc-deact-title');

        var title = document.createElement('h2');
        title.id = 'cwc-deact-title';
        title.textContent = t.title;

        var intro = document.createElement('p');
        intro.className = 'cwc-deact-intro';
        intro.textContent = t.intro;

        var list = document.createElement('div');
        list.className = 'cwc-deact-reasons';
        Object.keys(data.reasons).forEach(function (key) {
            var label = document.createElement('label');
            var input = document.createElement('input');
            input.type = 'radio';
            input.name = 'cwc_deact_reason';
            input.value = key;
            label.appendChild(input);
            label.appendChild(document.createTextNode(' ' + data.reasons[key]));
            list.appendChild(label);
        });

        var detailsLabel = document.createElement('label');
        detailsLabel.className = 'cwc-deact-details-label';
        detailsLabel.setAttribute('for', 'cwc-deact-details');
        detailsLabel.textContent = t.details;

        var details = document.createElement('textarea');
        details.id = 'cwc-deact-details';
        details.rows = 3;
        details.maxLength = 1000;

        var privacy = document.createElement('p');
        privacy.className = 'cwc-deact-privacy';
        privacy.textContent = t.privacy;

        var actions = document.createElement('div');
        actions.className = 'cwc-deact-actions';

        var cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.className = 'button-link cwc-deact-cancel';
        cancel.textContent = t.cancel;

        var skip = document.createElement('button');
        skip.type = 'button';
        skip.className = 'button';
        skip.textContent = t.skip;

        var send = document.createElement('button');
        send.type = 'button';
        send.className = 'button button-primary';
        send.textContent = t.send;
        send.disabled = true;

        actions.appendChild(cancel);
        actions.appendChild(skip);
        actions.appendChild(send);

        dialog.appendChild(title);
        dialog.appendChild(intro);
        dialog.appendChild(list);
        dialog.appendChild(detailsLabel);
        dialog.appendChild(details);
        dialog.appendChild(privacy);
        dialog.appendChild(actions);
        wrap.appendChild(dialog);
        document.body.appendChild(wrap);

        list.addEventListener('change', function () {
            var picked = list.querySelector('input:checked');
            send.disabled = !picked;
            if (picked && picked.value === 'missing_feature') {
                details.placeholder = t.featurePlaceholder;
            } else {
                details.placeholder = '';
            }
        });

        wrap.addEventListener('click', function (e) {
            if (e.target === wrap) {
                hide();
            }
        });
        cancel.addEventListener('click', hide);
        skip.addEventListener('click', deactivate);
        send.addEventListener('click', function () {
            var picked = list.querySelector('input:checked');
            if (!picked) {
                return;
            }
            send.disabled = true;
            skip.disabled = true;
            send.textContent = t.sending;

            var body = new URLSearchParams();
            body.append('action', 'cwc_deactivation_feedback');
            body.append('nonce', data.nonce);
            body.append('reason', picked.value);
            body.append('details', details.value);

            // Deactivate whatever happens; never hold the user up on the survey.
            var fallback = setTimeout(deactivate, 6000);
            fetch(data.ajaxUrl, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
                body: body.toString()
            }).catch(function () {}).then(function () {
                clearTimeout(fallback);
                deactivate();
            });
        });

        dialog.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                hide();
                return;
            }
            if (e.key !== 'Tab') {
                return;
            }
            var focusable = dialog.querySelectorAll('input, textarea, button:not([disabled])');
            var first = focusable[0];
            var last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });

        return wrap;
    }

    function show() {
        if (!modal) {
            modal = build();
        }
        lastFocus = document.activeElement;
        modal.hidden = false;
        document.body.classList.add('cwc-deact-open');
        var first = modal.querySelector('input');
        if (first) {
            first.focus();
        }
    }

    function hide() {
        if (!modal) {
            return;
        }
        modal.hidden = true;
        document.body.classList.remove('cwc-deact-open');
        if (lastFocus) {
            lastFocus.focus();
        }
    }

    function deactivate() {
        window.location.href = link.href;
    }

    link.addEventListener('click', function (e) {
        e.preventDefault();
        show();
    });
})();
