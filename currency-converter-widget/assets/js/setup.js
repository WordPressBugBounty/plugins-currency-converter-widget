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

    var floatWrap = document.getElementById('cwc-setup-float');
    var floatFrame = floatWrap ? floatWrap.querySelector('.cwc-float-preview-panel iframe') : null;
    var floatState = { src: '', loaded: '', w: 300, h: 250, open: true };

    // The colour styles report their real height; fit the preview to it.
    window.addEventListener('message', function (e) {
        if (e.origin !== 'https://widget.currency.wiki' || !e.data) {
            return;
        }
        var h = parseInt(e.data.height, 10);
        if (!(h > 0 && h < 2000)) {
            return;
        }
        if (e.data.type === 'cwc-embed-height') {
            if (floatFrame && e.source === floatFrame.contentWindow && h !== floatState.h) {
                floatState.h = h;
                renderFloat();
            }
            return;
        }
        if (e.data.type !== 'cwd-height') {
            return;
        }
        if (iframe && e.source === iframe.contentWindow) {
            iframe.height = h;
            iframe.style.height = h + 'px';
            floatState.h = h;
            renderFloat();
        } else if (floatFrame && e.source === floatFrame.contentWindow) {
            floatState.h = h;
            renderFloat();
        }
    });

    root.classList.add('is-enhanced');

    var designStyles = ['split', 'card', 'pocket', 'rate-list', 'bar'];

    function isDesign(style) {
        return designStyles.indexOf(style) !== -1;
    }

    function hexRgb(hex) {
        var n = parseInt(hex.replace('#', ''), 16);
        return [n >> 16 & 255, n >> 8 & 255, n & 255];
    }
    function relLum(hex) {
        var c = hexRgb(hex).map(function (v) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }
    function contrast(a, b) {
        var x = relLum(a), y = relLum(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    }
    function hslHex(h, s, l) {
        var k = function (n) { return (n + h / 30) % 12; };
        var a = s * Math.min(l, 1 - l);
        var f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
        return '#' + [f(0), f(8), f(4)].map(function (v) { return ('0' + Math.round(v * 255).toString(16)).slice(-2); }).join('');
    }
    function suggestAccent(bgHex, palette) {
        var bg = '#' + bgHex.replace('#', '').toLowerCase();
        var dark = relLum(bg) < 0.25;
        for (var i = 0; i < palette.length; i++) {
            var p = '#' + String(palette[i]).replace('#', '').toLowerCase();
            if (!/^#[0-9a-f]{6}$/.test(p) || p === bg) {
                continue;
            }
            var pc = hexRgb(p);
            if (Math.max.apply(null, pc) - Math.min.apply(null, pc) >= 60 && contrast(p, bg) >= 3) {
                return p;
            }
        }
        var c = hexRgb(bg).map(function (v) { return v / 255; });
        var mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), d = mx - mn;
        var neutral = d * 255 < 16;
        if (neutral && !dark && contrast('#2563eb', bg) >= 3) {
            return '#2563eb';
        }
        var hue = 217;
        if (!neutral) {
            hue = 60 * (mx === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4);
        }
        var walk = function (h, s, from, step, min) {
            for (var l = from; l > 0.04 && l < 0.96; l += step) {
                var out = hslHex(h, s, l);
                if (contrast(out, bg) >= min) {
                    return out;
                }
            }
            return null;
        };
        var brightHue = !neutral && hue >= 20 && hue <= 75 ? 200 : 42;
        var deepHue = !neutral && hue >= 30 && hue <= 75 ? 245 : hue;
        var bright = walk(brightHue, 0.9, 0.55, 0.02, 3.5) || walk(brightHue, 0.9, 0.55, 0.02, 3);
        var deep = walk(deepHue, neutral ? 0.85 : 0.75, 0.45, -0.02, 3.5) || walk(deepHue, neutral ? 0.85 : 0.75, 0.45, -0.02, 3);
        return (dark ? (bright || deep) : (deep || bright)) || (dark ? '#ffffff' : '#0f1512');
    }

    var themeAccents = Array.prototype.map.call(
        root.querySelectorAll('.cwc-setup-swatch.is-theme:not(.cwc-setup-swatch--bg) input[name="accent"]'),
        function (el) { return el.value; }
    );
    var autoAccent = '';

    function setAccent(hex) {
        hex = hex.replace('#', '').toLowerCase();
        var match = form.querySelector('input[name="accent"][value="' + hex + '"]:not(.cwc-setup-custom-radio)');
        if (match) {
            match.checked = true;
            return;
        }
        var radio = root.querySelector('.cwc-setup-custom-radio');
        var picker = root.querySelector('.cwc-setup-custom-picker');
        if (radio && picker) {
            radio.value = hex;
            radio.checked = true;
            picker.value = '#' + hex;
            picker.parentNode.style.setProperty('--swatch', '#' + hex);
        }
    }

    function matchAccent() {
        var bg = value('bg');
        if (!/^[0-9a-f]{6}$/i.test(bg)) {
            return;
        }
        var current = (value('accent') || '').toLowerCase();
        var userPicked = current && current !== autoAccent && current !== '2563eb';
        if (userPicked && /^[0-9a-f]{6}$/.test(current) && contrast('#' + current, '#' + bg) >= 3) {
            return;
        }
        autoAccent = suggestAccent(bg, themeAccents).replace('#', '');
        setAccent(autoAccent);
    }

    function renderFloat() {
        if (!floatWrap) {
            return;
        }
        var box = root.querySelector('.cwc-setup-preview-frame');
        var toggle = form.querySelector('input[name="floating"]');
        var on = current === total && toggle && toggle.checked;
        floatWrap.hidden = !on;
        if (box) {
            box.hidden = on;
        }
        if (!on) {
            return;
        }
        var style = value('style') || 'compact';
        var design = isDesign(style);
        var side = value('floating_side') === 'left' ? 'left' : 'right';
        var other = side === 'left' ? 'right' : 'left';
        var accentVal = value('accent');
        var accent = '#' + (/^[0-9a-f]{6}$/i.test(accentVal) ? accentVal : '2563eb');
        var icon = contrast(accent, '#ffffff') >= contrast(accent, '#0f1512') ? '#ffffff' : '#0f1512';
        var dark = value('theme') === 'dark';
        var bgVal = value('bg');
        var offset = 16;

        var frame = floatWrap.querySelector('.cwc-float-preview-frame');
        var btn = floatWrap.querySelector('.cwc-float-preview-btn');
        var panel = floatWrap.querySelector('.cwc-float-preview-panel');

        btn.style.bottom = offset + 'px';
        btn.style[side] = offset + 'px';
        btn.style[other] = 'auto';
        btn.style.background = accent;
        btn.style.color = icon;
        btn.setAttribute('aria-expanded', floatState.open ? 'true' : 'false');
        floatWrap.classList.toggle('is-open', floatState.open);

        var padX = design ? 0 : 10, padTop = design ? 0 : 34, padBottom = design ? 0 : 10;
        var avail = Math.max(160, frame.clientWidth - offset - 16);
        var scale = Math.min(1, (avail - padX * 2) / floatState.w);
        var panelW = Math.round(floatState.w * scale) + padX * 2;
        var panelH = Math.round(floatState.h * scale) + padTop + padBottom;

        panel.style.bottom = (offset + 68) + 'px';
        panel.style[side] = offset + 'px';
        panel.style[other] = 'auto';
        panel.style.width = panelW + 'px';
        panel.style.height = panelH + 'px';
        panel.style.padding = padTop + 'px ' + padX + 'px ' + padBottom + 'px';
        panel.style.background = design ? '#' + (/^[0-9a-f]{6}$/i.test(bgVal) ? bgVal : 'ffffff') : (dark ? '#111827' : '#ffffff');
        panel.style.borderRadius = design ? '12px' : '16px';
        panel.hidden = !floatState.open;
        var close = panel.querySelector('.cwc-float-preview-close');
        close.style.display = design ? 'none' : '';
        close.style.color = dark ? '#cbd5e1' : '#475569';

        floatFrame.width = floatState.w;
        floatFrame.height = floatState.h;
        floatFrame.style.transform = scale < 1 ? 'scale(' + scale + ')' : 'none';
        if (floatState.open && floatState.src && floatState.loaded !== floatState.src) {
            floatState.loaded = floatState.src;
            floatFrame.src = floatState.src;
        }

        var needed = floatState.open ? offset + 68 + panelH + 40 : offset + 56 + 40;
        frame.style.height = Math.max(360, needed) + 'px';
    }

    if (floatWrap) {
        floatWrap.querySelector('.cwc-float-preview-btn').addEventListener('click', function () {
            floatState.open = !floatState.open;
            renderFloat();
        });
        floatWrap.querySelector('.cwc-float-preview-close').addEventListener('click', function () {
            floatState.open = false;
            renderFloat();
        });
        window.addEventListener('resize', renderFloat);
    }

    function syncLookFields() {
        var design = isDesign(value('style'));
        root.querySelectorAll('[data-design-only]').forEach(function (el) { el.hidden = !design; });
        root.querySelectorAll('[data-classic-only]').forEach(function (el) { el.hidden = design; });
    }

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
        renderFloat();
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
            if (isDesign(style) && /^[0-9a-f]{6}$/i.test(value('bg'))) {
                params.set('bg', value('bg').toLowerCase());
                params.set('text', 'auto');
            }
            if (style === 'mini-chart' || style === 'rates-viewer' || style === 'rates-viewer-compact') {
                params.set('chart', '1');
                params.set('chartperiod', '7d');
            }
            iframe.width = size[0];
            iframe.height = size[1];
            iframe.style.width = size[0] + 'px';
            iframe.style.height = size[1] + 'px';
            iframe.src = window.cwcSetup.previewUrl + '?' + params.toString();
            if (floatState.src !== iframe.src) {
                floatState.src = iframe.src;
                floatState.w = size[0];
                floatState.h = size[1];
            }
            renderFloat();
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

    var bgRadio = root.querySelector('.cwc-setup-bg-radio');
    var bgPicker = root.querySelector('.cwc-setup-bg-picker');
    if (bgRadio && bgPicker) {
        var pickBg = function () {
            bgRadio.value = bgPicker.value.replace('#', '').toLowerCase();
            bgRadio.checked = true;
            bgPicker.parentNode.style.setProperty('--swatch', bgPicker.value);
            matchAccent();
            updatePreview();
        };
        bgPicker.addEventListener('input', pickBg);
        bgPicker.addEventListener('click', pickBg);
    }

    form.addEventListener('change', function (e) {
        if (e.target && e.target.name === 'style') {
            syncLookFields();
            if (isDesign(e.target.value)) {
                matchAccent();
            }
        } else if (e.target && e.target.name === 'bg') {
            matchAccent();
        }
        updatePreview();
    });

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

    syncLookFields();
    show(current);
    updatePreview();
})();
