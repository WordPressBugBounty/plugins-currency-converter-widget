(function () {
    'use strict';

    var root = document.querySelector('.cwc-setup');
    if (!root) {
        return;
    }
    var form = document.getElementById('cwc-setup-form');
    var steps = root.querySelectorAll('.cwc-setup-step');
    var labels = root.querySelectorAll('.cwc-setup-steps li');
    var back = root.querySelector('.cwc-setup-back');
    var next = root.querySelector('.cwc-setup-next');
    var finish = root.querySelector('.cwc-setup-finish');
    var iframe = document.getElementById('cwc-setup-iframe');
    var current = parseInt(root.getAttribute('data-start-step'), 10) || 1;
    var total = steps.length;

    var sizes = {
        'mini': [250, 140], 'square': [250, 250], 'tall': [200, 280], 'inline': [480, 56],
        'compact': [280, 200], 'mini-chart': [250, 260], 'multi-expandable': [300, 400],
        'multi-fixed': [300, 340], 'rates-compact': [220, 300], 'rates-viewer': [300, 500],
        'rates-viewer-compact': [300, 400],
        'split': [300, 270], 'card': [300, 350], 'pocket': [300, 510], 'rate-list': [300, 300], 'bar': [640, 92]
    };

    // The colour styles report their real height; fit the preview to it.
    window.addEventListener('message', function (e) {
        if (e.origin !== 'https://widget.currency.wiki' || !e.data || e.data.type !== 'cwd-height' || !iframe || e.source !== iframe.contentWindow) {
            return;
        }
        var h = parseInt(e.data.height, 10);
        if (h > 0 && h < 2000) {
            iframe.height = h;
            iframe.style.height = h + 'px';
        }
    });

    root.classList.add('is-enhanced');

    function show(step) {
        current = Math.max(1, Math.min(total, step));
        steps.forEach(function (el) {
            el.hidden = parseInt(el.getAttribute('data-step'), 10) !== current;
        });
        labels.forEach(function (el) {
            var n = parseInt(el.getAttribute('data-step-label'), 10);
            el.classList.toggle('is-current', n === current);
            el.classList.toggle('is-done', n < current);
            if (n === current) {
                el.setAttribute('aria-current', 'step');
            } else {
                el.removeAttribute('aria-current');
            }
        });
        back.hidden = current === 1;
        next.hidden = current === total;
        finish.hidden = current !== total;
        var heading = root.querySelector('.cwc-setup-step[data-step="' + current + '"] h3');
        if (heading) {
            heading.setAttribute('tabindex', '-1');
            heading.focus({ preventScroll: true });
        }
    }

    function value(name) {
        var el = form.querySelector('[name="' + name + '"]:checked') || form.querySelector('select[name="' + name + '"]');
        return el ? el.value : '';
    }

    var previewTimer = null;
    function updatePreview() {
        clearTimeout(previewTimer);
        previewTimer = setTimeout(function () {
            var style = value('style') || 'compact';
            var size = sizes[style] || [300, 200];
            var params = new URLSearchParams({
                preview: '1',
                style: style,
                theme: value('theme') || 'auto',
                accent: (value('accent') || '2563eb').replace('#', ''),
                from: value('from') || 'USD',
                to: value('to') || 'EUR',
                amount: '1',
                lang: iframe.getAttribute('data-lang') || 'en',
                flags: '1',
                labels: '1',
                swap: '1',
                branding: '1',
                brandinglink: '0',
                w: size[0],
                h: size[1]
            });
            if (style === 'mini-chart' || style === 'rates-viewer' || style === 'rates-viewer-compact') {
                params.set('chart', '1');
                params.set('chartperiod', '7d');
            }
            iframe.width = size[0];
            iframe.height = size[1];
            iframe.style.width = size[0] + 'px';
            iframe.style.height = size[1] + 'px';
            iframe.src = window.cwcSetup.previewUrl + '?' + params.toString();
        }, 150);
    }

    // Custom accent color: the color input sets the value of its radio.
    var customRadio = root.querySelector('.cwc-setup-custom-radio');
    var customPicker = root.querySelector('.cwc-setup-custom-picker');
    if (customRadio && customPicker) {
        customPicker.addEventListener('input', function () {
            customRadio.value = customPicker.value.replace('#', '').toLowerCase();
            customRadio.checked = true;
            customPicker.parentNode.style.setProperty('--swatch', customPicker.value);
            updatePreview();
        });
        customPicker.addEventListener('click', function () {
            customRadio.value = customPicker.value.replace('#', '').toLowerCase();
            customRadio.checked = true;
            updatePreview();
        });
    }

    form.addEventListener('change', updatePreview);

    next.addEventListener('click', function () { show(current + 1); });
    back.addEventListener('click', function () { show(current - 1); });

    // Enter moves forward instead of submitting before the last step.
    form.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && current < total && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') {
            e.preventDefault();
            show(current + 1);
        }
    });

    root.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var target = root.querySelector(btn.getAttribute('data-copy'));
            if (!target) {
                return;
            }
            var text = target.textContent;
            var done = function () {
                btn.textContent = window.cwcSetup.copied;
                setTimeout(function () { btn.textContent = window.cwcSetup.copy; }, 1500);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done, function () { selectText(target); });
            } else {
                selectText(target);
            }
        });
    });

    function selectText(el) {
        var range = document.createRange();
        range.selectNodeContents(el);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    }

    show(current);
    updatePreview();
})();
