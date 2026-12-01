(function () {
    'use strict';

    var root = document.querySelector('.cwc-float');
    if (!root) {
        return;
    }
    var button = root.querySelector('.cwc-float-btn');
    var panel = root.querySelector('.cwc-float-panel');
    var close = root.querySelector('.cwc-float-close');
    var loaded = false;

    function setOpen(open) {
        panel.hidden = !open;
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        var label = button.getAttribute(open ? 'data-label-close' : 'data-label-open');
        if (label) {
            button.setAttribute('aria-label', label);
        }
        root.classList.toggle('is-open', open);

        // The widget loads only the first time someone opens it, so the
        // button adds nothing to page load for visitors who never use it.
        if (open && !loaded) {
            loaded = true;
            var script = document.createElement('script');
            script.src = root.getAttribute('data-src');
            script.async = true;
            document.body.appendChild(script);
        }
        if (open && close.offsetParent !== null) {
            close.focus();
        }
    }

    button.addEventListener('click', function () {
        setOpen(panel.hidden);
    });

    close.addEventListener('click', function () {
        setOpen(false);
        button.focus();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !panel.hidden) {
            setOpen(false);
            button.focus();
        }
    });
})();
