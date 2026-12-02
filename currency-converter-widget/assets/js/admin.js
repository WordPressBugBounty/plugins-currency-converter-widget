/**
 * Currency Converter Widget - Admin JavaScript
 * Version: 3.0.0
 */

(function($) {
    'use strict';

    // Preset configurations
    const presets = {
        simple: {
            style: 'compact',
            theme: 'light',
            accent: '2563eb',
            show_flags: true,
            show_labels: true,
            show_swap: true
        },
        minimal: {
            style: 'mini',
            theme: 'light',
            accent: '475569',
            show_flags: false,
            show_labels: false,
            show_swap: false
        },
        sidebar: {
            style: 'tall',
            theme: 'light',
            accent: '059669',
            show_flags: true,
            show_labels: true,
            show_swap: true
        },
        multi: {
            style: 'multi-fixed',
            theme: 'light',
            accent: '7c3aed',
            show_flags: true,
            show_labels: false,
            show_swap: false
        },
        chart: {
            style: 'mini-chart',
            theme: 'light',
            accent: '2563eb',
            show_flags: true,
            show_labels: true,
            show_swap: true
        },
        dark: {
            style: 'compact',
            theme: 'dark',
            accent: '7c3aed',
            show_flags: true,
            show_labels: true,
            show_swap: true
        }
    };

    // Currency presets for dropdown menu
    const currencyPresets = {
        top10: ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR', 'MXN'],
        top20: ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR', 'MXN', 'BRL', 'KRW', 'SGD', 'HKD', 'NOK', 'SEK', 'DKK', 'NZD', 'ZAR', 'RUB'],
        all: [] // Will be populated with all currencies
    };

    // Current embed type (script is now default/primary, iframe is fallback)
    let currentEmbedType = 'script';

    // Styles that take the site's own colours and show symbols instead of flags.
    // Their height follows their content, so the preview sizes itself to the widget.
    const designStyles = ['split', 'card', 'pocket', 'rate-list', 'bar'];
    const gradientStyles = ['card', 'rate-list'];

    function isDesignStyle(style) {
        return designStyles.indexOf(style) !== -1;
    }

    // Colour parameters for the colour styles (empty for every other style)
    function designParams(style) {
        if (!isDesignStyle(style)) return {};
        const p = {};
        const bg = ($('#cwc_bg').val() || '').toLowerCase();
        if (/^[0-9a-f]{6}$/.test(bg)) p.bg = bg;
        const text = ($('#cwc_text_color').val() || 'auto').toLowerCase();
        p.text = /^[0-9a-f]{6}$/.test(text) ? text : 'auto';
        p.radius = $('#cwc_radius').val() || '12';
        p.font = $('#cwc_font').val() || 'sans';
        p.shadow = $('input[name="cwc_widget_options[shadow]"]').is(':checked') ? '1' : '0';
        p.border = $('input[name="cwc_widget_options[border]"]').is(':checked') ? '1' : '0';
        p.gradient = $('input[name="cwc_widget_options[gradient]"]').is(':checked') ? '1' : '0';
        return p;
    }

    // Initialize when DOM is ready
    $(document).ready(function() {
        initStyleSelection();
        initSizeSelection();
        initThemeSelection();
        initColorSelection();
        initPresets();
        initDecimalSlider();
        initCopyButton();
        initLivePreview();
        initFormChanges();
        initReviewNotice();
        initSearchableCurrencyDropdowns();
        initDropdownCurrencies();
        initDisplayCurrencies();
        initEmbedCodeToggle();
        initChartPeriodButtons();
        initCurrencyDisplayMode();
        initAddCurrencyDropdown();
        initToastNotifications();
        initDesignColors();
        initPreviewHeight();
        initFloatPreview();

        $('.cwc-offset input[type="range"]').on('input', function () {
            $(this).closest('.cwc-offset').find('output').text($(this).val());
        });
    });

    // Review Notice Handlers
    // Review request modal: opens a moment after the page loads, once per page view
    function initReviewNotice() {
        const $modal = $('#cwc-review-modal');
        if (!$modal.length) return;
        let lastFocus = null;

        function close(action) {
            $modal.prop('hidden', true);
            $(document).off('keydown.cwcReview');
            if (lastFocus) lastFocus.focus();
            $.post(cwcAdmin.ajaxUrl, { action: 'cwc_dismiss_review', dismiss_action: action, nonce: cwcAdmin.nonce });
        }

        setTimeout(function () {
            lastFocus = document.activeElement;
            $modal.prop('hidden', false);
            $modal.find('[data-review="rated"]').trigger('focus');
            $(document).on('keydown.cwcReview', function (e) {
                if (e.key === 'Escape') close('remind');
            });
        }, 1200);

        // The review link opens normally in a new tab; record the answer either way
        $modal.on('click', '[data-review]', function (e) {
            const action = $(this).data('review');
            if (action !== 'rated') e.preventDefault();
            close(action);
        });
    }

    // Style Selection
    function initStyleSelection() {
        $('.cwc-style-option').on('click', function() {
            $('.cwc-style-option').removeClass('selected');
            $(this).addClass('selected');
            $(this).find('input[type="radio"]').prop('checked', true);

            // Update size dropdown options when style changes - reset to default size
            updateSizeOptions(true);

            // Show/hide Display Currencies section for multi-converter style
            updateDisplayCurrenciesVisibility();

            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });

        // Initial visibility check
        updateDisplayCurrenciesVisibility();
    }

    // Show/hide Display Currencies section based on style
    function updateDisplayCurrenciesVisibility() {
        const style = $('input[name="cwc_widget_options[style]"]:checked').val() || 'compact';
        // Styles that use Display Currencies instead of Dropdown Menu Currencies
        const displayCurrencyStyles = ['multi-expandable', 'multi-fixed', 'rates-compact', 'rates-viewer', 'rates-viewer-compact', 'rate-list'];
        // Styles that have chart settings
        const chartStyles = ['mini-chart', 'rates-viewer', 'rates-viewer-compact'];
        // Styles that use Show Labels (only "+ Classic" widgets)
        const labelStyles = ['tall', 'multi-fixed'];
        // Styles that have 10 currency limit (multi-expandable and Display Charts styles)
        const limitedStyles = ['multi-expandable', 'rates-viewer', 'rates-viewer-compact'];
        // Styles that don't need "To Currency" dropdown (they use Display Currencies for results)
        const viewerStyles = ['multi-expandable', 'multi-fixed', 'rates-compact', 'rates-viewer', 'rates-viewer-compact', 'rate-list'];

        // Colour styles: own colour panel instead of Light/Dark, symbols instead of flags
        const design = isDesignStyle(style);
        $('#cwc-design-colors').toggle(design);
        $('#cwc-theme-row').toggle(!design);
        $('#cwc-show-flags-option').toggle(!design);
        $('.cwc-currency-display-section').toggle(!design);
        $('#cwc-gradient-option').toggle(gradientStyles.includes(style));
        $('#cwc_custom_height').closest('.cwc-form-group').toggle(!design);

        if (displayCurrencyStyles.includes(style)) {
            $('#cwc-display-currencies-section').slideDown(200);
            // Hide Dropdown Menu Currencies for these styles
            $('.cwc-dropdown-currencies-section').slideUp(200);

            // Show "Max 10" label and info message for limited styles (multi-expandable, rates-viewer, rates-viewer-compact)
            if (limitedStyles.includes(style)) {
                $('#cwc-max-currencies-label').show();
                $('#cwc-display-currencies-info').show();
                $('#cwc-display-preset-all').hide();
                // Show "Add Currency Dropdown" section only for multi-expandable (it has add/remove feature)
                if (style === 'multi-expandable') {
                    $('#cwc-add-currency-dropdown-section').slideDown(200);
                } else {
                    $('#cwc-add-currency-dropdown-section').slideUp(200);
                }
            } else {
                // For other viewer styles (multi-fixed, rates-compact) - no limit, show "All" button
                $('#cwc-max-currencies-label').hide();
                $('#cwc-display-currencies-info').hide();
                $('#cwc-display-preset-all').show();
                // Hide "Add Currency Dropdown" section for non-expandable multi styles
                $('#cwc-add-currency-dropdown-section').slideUp(200);
            }
        } else {
            $('#cwc-display-currencies-section').slideUp(200);
            // Hide "Add Currency Dropdown" section for non-multi styles
            $('#cwc-add-currency-dropdown-section').slideUp(200);
            // Show Dropdown Menu Currencies for other styles
            $('.cwc-dropdown-currencies-section').slideDown(200);
        }

        // Show/hide "To Currency" for viewer styles
        // Viewer styles show a list of currencies from Display Currencies, so "To Currency" is not needed
        if (viewerStyles.includes(style)) {
            $('#cwc-to-currency-group').slideUp(200);
        } else {
            $('#cwc-to-currency-group').slideDown(200);
        }

        // Show/hide Chart Settings section
        if (chartStyles.includes(style)) {
            $('#cwc-chart-settings-section').slideDown(200);
        } else {
            $('#cwc-chart-settings-section').slideUp(200);
        }

        // Show/hide Show Labels option (only for + Classic widgets: tall, multi-fixed)
        if (labelStyles.includes(style) && !design) {
            $('#cwc-show-labels-option').show();
        } else {
            $('#cwc-show-labels-option').hide();
        }
    }

    // Size Selection
    function initSizeSelection() {
        // Handle size dropdown change
        $('#cwc_size').on('change', function() {
            const size = $(this).val();
            const $selected = $(this).find('option:selected');

            // Show/hide custom dimensions
            if (size === 'custom') {
                $('#cwc-custom-dimensions').slideDown(200);
            } else {
                $('#cwc-custom-dimensions').slideUp(200);
                // Update custom dimensions to preset values
                const width = $selected.data('width');
                const height = $selected.data('height');
                $('#cwc_custom_width').val(width);
                $('#cwc_custom_height').val(height);
            }

            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });

        // Handle custom width/height changes
        $('#cwc_custom_width, #cwc_custom_height').on('input change', function() {
            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });
    }

    // Update size dropdown options based on current style
    // resetToDefault: if true, always reset to default size (used when switching styles)
    function updateSizeOptions(resetToDefault = false) {
        const style = $('input[name="cwc_widget_options[style]"]:checked').val() || 'compact';
        const $sizeSelect = $('#cwc_size');
        const currentSize = $sizeSelect.val();

        // Get size options for current style from PHP-passed variable
        const sizeOptions = typeof cwcSizeOptions !== 'undefined' ? cwcSizeOptions[style] : null;

        if (!sizeOptions) return;

        // Clear current options
        $sizeSelect.empty();

        // Add new options
        let firstKey = null;
        for (const [key, data] of Object.entries(sizeOptions)) {
            if (!firstKey) firstKey = key;
            const $option = $('<option>')
                .val(key)
                .text(data.label)
                .attr('data-width', data.width)
                .attr('data-height', data.height);
            $sizeSelect.append($option);
        }

        // When switching styles, always reset to default (first option)
        // Otherwise try to keep the same size if available
        if (resetToDefault || !sizeOptions[currentSize]) {
            $sizeSelect.val(firstKey);
            // Hide custom dimensions if showing
            $('#cwc-custom-dimensions').slideUp(200);
        } else {
            $sizeSelect.val(currentSize);
        }

        // Trigger change to update custom dimensions display
        $sizeSelect.trigger('change');
    }

    // Theme Selection
    function initThemeSelection() {
        $('.cwc-theme-option').on('click', function() {
            $('.cwc-theme-option').removeClass('selected');
            $(this).addClass('selected');
            $(this).find('input[type="radio"]').prop('checked', true);
            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });
    }

    // Color Selection
    function initColorSelection() {
        // Preset swatches
        $('.cwc-color-option').not('.cwc-color-custom').on('click', function() {
            $('.cwc-color-option').removeClass('selected');
            $('.cwc-color-custom').removeAttr('style');
            $('.cwc-accent-custom-hex').val('');
            $(this).addClass('selected');
            $(this).find('input[type="radio"]').prop('checked', true);
            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });

        // Custom color (native picker + hex text input)
        $('.cwc-accent-custom-picker').on('input change', function() {
            applyCustomAccent($(this).val());
        });
        $('.cwc-accent-custom-hex').on('change', function() {
            applyCustomAccent($(this).val());
        });
    }

    // Normalize a hex string to lowercase #rrggbb / #rgb, or '' if invalid
    function normalizeAccentHex(value) {
        value = (value || '').trim();
        if (value && value.charAt(0) !== '#') value = '#' + value;
        if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) return value.toLowerCase();
        return '';
    }

    // Apply a custom accent: sync the hidden radio, swatch, picker and hex field
    function applyCustomAccent(value) {
        var hex = normalizeAccentHex(value);
        if (!hex) return;
        var bare = hex.replace('#', '');
        $('.cwc-color-option').removeClass('selected');
        $('.cwc-color-custom').addClass('selected').css({ 'background-color': hex, 'background-image': 'none' });
        $('.cwc-accent-custom-radio').val(bare).prop('checked', true);
        $('.cwc-accent-custom-picker').val(hex);
        $('.cwc-accent-custom-hex').val(hex.toUpperCase());
        updatePreview();
        updateShortcode();
        updateEmbedCode();
    }

    // Presets
    function initPresets() {
        $('.cwc-preset-btn').on('click', function() {
            const presetName = $(this).data('preset');
            const preset = presets[presetName];

            if (!preset) return;

            // Update style
            $('input[name="cwc_widget_options[style]"]').val([preset.style]);
            $('.cwc-style-option').removeClass('selected');
            $('.cwc-style-option input[value="' + preset.style + '"]').closest('.cwc-style-option').addClass('selected');

            // Update size options for new style - reset to default
            updateSizeOptions(true);

            // Update theme
            $('input[name="cwc_widget_options[theme]"]').val([preset.theme]);
            $('.cwc-theme-option').removeClass('selected');
            $('.cwc-theme-option input[value="' + preset.theme + '"]').closest('.cwc-theme-option').addClass('selected');

            // Update accent color
            $('input[name="cwc_widget_options[accent]"]').val([preset.accent]);
            $('.cwc-color-option').removeClass('selected');
            $('.cwc-color-custom').removeAttr('style');
            $('.cwc-accent-custom-hex').val('');
            $('.cwc-color-option input[value="' + preset.accent + '"]').closest('.cwc-color-option').addClass('selected');

            // Update checkboxes
            $('input[name="cwc_widget_options[show_flags]"]').prop('checked', preset.show_flags);
            $('input[name="cwc_widget_options[show_labels]"]').prop('checked', preset.show_labels);
            $('input[name="cwc_widget_options[show_swap]"]').prop('checked', preset.show_swap);

            // Highlight active preset button
            $('.cwc-preset-btn').removeClass('active');
            $(this).addClass('active');

            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });
    }

    // Decimal Slider
    function initDecimalSlider() {
        $('#cwc_decimals').on('input', function() {
            $('#cwc_decimals_val').text($(this).val());
            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });
    }

    // Copy Button
    function initCopyButton() {
        $(document).on('click', '.cwc-copy-btn', function() {
            const targetId = $(this).data('copy');
            const $target = $('#' + targetId);
            const text = $target.text();
            const $btn = $(this);
            const originalHtml = $btn.html();

            // Try modern clipboard API first, fall back to execCommand
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(function() {
                    $btn.html('<span class="dashicons dashicons-yes"></span> Copied!');
                    setTimeout(function() {
                        $btn.html(originalHtml);
                    }, 2000);
                }).catch(function() {
                    // Fallback if clipboard API fails
                    fallbackCopy(text, $btn, originalHtml);
                });
            } else {
                // Fallback for older browsers
                fallbackCopy(text, $btn, originalHtml);
            }
        });
    }

    // Fallback copy method using textarea
    function fallbackCopy(text, $btn, originalHtml) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            $btn.html('<span class="dashicons dashicons-yes"></span> Copied!');
            setTimeout(function() {
                $btn.html(originalHtml);
            }, 2000);
        } catch (err) {
            console.error('Copy failed:', err);
            alert('Copy failed. Please select and copy manually.');
        }
        document.body.removeChild(textarea);
    }

    // Live Preview
    function initLivePreview() {
        updatePreview();
    }

    // Form Changes
    function initFormChanges() {
        // Listen for change events (dropdowns, checkboxes, radio buttons)
        $('#cwc-settings-form').on('change', 'select, input', function() {
            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });

        // Listen for input events (real-time typing in text/number fields)
        $('#cwc-settings-form').on('input', 'input[type="text"], input[type="number"]', function() {
            updatePreview();
            updateShortcode();
            updateEmbedCode();
        });
    }

    // Get current dimensions based on size selection
    function getCurrentDimensions() {
        const size = $('#cwc_size').val() || 'medium';

        if (size === 'custom') {
            return {
                width: parseInt($('#cwc_custom_width').val()) || 300,
                height: parseInt($('#cwc_custom_height').val()) || 180
            };
        }

        const $selected = $('#cwc_size option:selected');
        return {
            width: parseInt($selected.data('width')) || 300,
            height: parseInt($selected.data('height')) || 180
        };
    }

    // Update Preview
    function updatePreview() {
        const $iframe = $('#cwc-preview-iframe');
        const style = $('input[name="cwc_widget_options[style]"]:checked').val() || 'compact';
        const theme = $('input[name="cwc_widget_options[theme]"]:checked').val() || 'auto';
        const accent = $('input[name="cwc_widget_options[accent]"]:checked').val() || '2563eb';
        const from = $('#cwc_from').val() || 'USD';
        const to = $('#cwc_to').val() || 'EUR';
        const amount = $('#cwc_amount').val() || '1';
        const language = $('#cwc_language').val() || 'en';
        const flags = $('input[name="cwc_widget_options[show_flags]"]').is(':checked') ? '1' : '0';
        const labels = $('input[name="cwc_widget_options[show_labels]"]').is(':checked') ? '1' : '0';
        const swap = $('input[name="cwc_widget_options[show_swap]"]').is(':checked') ? '1' : '0';
        // Branding is always shown (hidden field value=1), brandinglink is a toggle
        const branding = $('input[name="cwc_widget_options[show_branding]"]').val() || '1';
        const brandinglink = $('input[name="cwc_widget_options[show_branding_link]"]').is(':checked') ? '1' : '0';
        const lock = $('input[name="cwc_widget_options[lock_currencies]"]').is(':checked') ? '1' : '0';
        const format = $('#cwc_format').val() || 'auto';
        const decimals = $('#cwc_decimals').val() || '2';
        const dropdownCurrencies = $('#cwc_dropdown_currencies').val() || 'USD,EUR,GBP,JPY,CAD,AUD,CHF,CNY,INR,MXN';
        const displayCurrencies = $('#cwc_display_currencies').val() || 'EUR,GBP,JPY';
        const chartPeriod = $('#cwc_chart_period').val() || '7d';
        const currencyDisplay = $('input[name="cwc_widget_options[currency_display]"]:checked').val() || 'iso';
        const addDropdownCurrencies = $('#cwc_add_dropdown_currencies').val() || 'USD,EUR,GBP,JPY,CAD,AUD,CHF,CNY,INR,MXN';

        // Get dimensions based on size selection
        const dimensions = getCurrentDimensions();

        // Multi-currency styles - determine which currencies param to use
        const displayCurrencyStyles = ['multi-expandable', 'multi-fixed', 'rates-compact', 'rates-viewer', 'rates-viewer-compact', 'rate-list'];
        // Viewer styles (non multi-expandable) that should sync dropdown with display currencies
        const viewerStyles = ['multi-fixed', 'rates-compact', 'rates-viewer', 'rates-viewer-compact', 'rate-list'];
        let currenciesParam = dropdownCurrencies;
        let dropdownParam = dropdownCurrencies;

        if (displayCurrencyStyles.includes(style)) {
            // Multi-currency widgets use display currencies
            currenciesParam = displayCurrencies;

            if (style === 'multi-expandable') {
                // For multi-expandable, the "Dropdown Menu Currencies" section is hidden.
                // Use "Add Currency Dropdown" setting for the base currency selector instead.
                const addPreset = $('#cwc_add_dropdown_preset').val();
                if (addPreset === 'all') {
                    dropdownParam = 'all';
                } else {
                    dropdownParam = addDropdownCurrencies;
                }
            } else if (viewerStyles.includes(style)) {
                // For viewer styles, sync dropdown with display currencies selection
                // If "all" preset is selected, dropdown should also be "all"
                const displayPreset = $('#cwc_display_preset').val();
                if (displayPreset === 'all') {
                    dropdownParam = 'all';
                } else {
                    // Sync dropdown with display currencies for viewer styles
                    dropdownParam = displayCurrencies;
                }
            }
        }

        // Build URL
        const params = new URLSearchParams({
            preview: '1',
            style: style,
            theme: theme,
            accent: accent,
            from: from,
            to: to,
            amount: amount,
            lang: language,
            flags: flags,
            labels: labels,
            swap: swap,
            branding: branding,
            brandinglink: brandinglink,
            lock: lock,
            format: format,
            decimals: decimals,
            currencies: currenciesParam,
            dropdown: dropdownParam,
            chartperiod: chartPeriod,
            display: currencyDisplay,
            adddropdown: style === 'multi-expandable' ? addDropdownCurrencies : '',
            w: dimensions.width,
            h: dimensions.height
        });
        $.each(designParams(style), function (k, v) { params.set(k, v); });

        // Add cache-busting parameter to force iframe reload
        const url = 'https://widget.currency.wiki/v3/embed?' + params.toString() + '&_t=' + Date.now();

        // Update iframe dimensions - add extra height for dropdown visibility in preview
        // Colour styles use the browser's own currency list, so they need no extra
        // room; their exact height arrives from the widget (see initPreviewHeight).
        const previewHeight = isDesignStyle(style)
            ? ($iframe.data('cwcDesignStyle') === style && $iframe.data('cwcDesignHeight') ? $iframe.data('cwcDesignHeight') : dimensions.height)
            : dimensions.height + 150; // Extra space for dropdown

        // Scale down wide widgets (like inline 480px) to fit preview container
        const maxPreviewWidth = 400;
        let scale = 1;
        if (dimensions.width > maxPreviewWidth) {
            scale = maxPreviewWidth / dimensions.width;
        }

        // When the widget style/size changes, briefly hide the iframe so the old
        // widget isn't shown at the new size while the new one reloads. This
        // removes the "resize -> swap -> resize" flicker when switching styles.
        // Same-size updates (e.g. typing an amount) skip this so they don't blink.
        var sizeKey = style + '|' + dimensions.width + 'x' + previewHeight + '|' + scale;
        var sizeChanged = $iframe.data('cwcSizeKey') !== undefined && $iframe.data('cwcSizeKey') !== sizeKey;
        $iframe.data('cwcSizeKey', sizeKey);

        if (sizeChanged) {
            // Hide instantly (no transition) so the resize happens off-screen...
            $iframe[0].style.transition = 'none';
            $iframe[0].style.opacity = '0';
            // ...then fade back in once the new widget has loaded.
            $iframe.off('load._cwcPreview').on('load._cwcPreview', function () {
                this.style.transition = 'opacity 0.18s ease';
                this.style.opacity = '1';
            });
            // Safety net: never leave the preview hidden if load doesn't fire.
            clearTimeout(window._cwcPreviewFadeTimer);
            window._cwcPreviewFadeTimer = setTimeout(function () {
                $iframe[0].style.opacity = '1';
            }, 2000);
        }

        $iframe.attr({
            src: url,
            width: dimensions.width,
            height: previewHeight
        }).css({
            'transform': scale < 1 ? 'scale(' + scale + ')' : 'none',
            'transform-origin': 'top center'
        });

        // Update dimensions display text (show actual widget dimensions, not preview height)
        $('#cwc-preview-dimensions').text(isDesignStyle(style) ? dimensions.width + 'px wide' : dimensions.width + ' × ' + dimensions.height + 'px');

        if (floatPreview.src !== url) {
            floatPreview.src = url;
            floatPreview.w = dimensions.width;
            floatPreview.h = isDesignStyle(style) ? previewHeight : dimensions.height;
        }
        renderFloatPreview();
    }

    // Floating button preview in "Where it appears"
    const floatPreview = { src: '', loaded: '', w: 300, h: 250, open: false };

    function renderFloatPreview() {
        const $wrap = $('#cwc-float-preview');
        if (!$wrap.length) return;
        const on = $('input[name="floating"]').is(':checked');
        $wrap.prop('hidden', !on);
        if (!on) return;

        const style = $('input[name="cwc_widget_options[style]"]:checked').val() || 'compact';
        const theme = $('input[name="cwc_widget_options[theme]"]:checked').val() || 'auto';
        const design = isDesignStyle(style);
        const side = $('input[name="floating_side"]:checked').val() === 'left' ? 'left' : 'right';
        const other = side === 'left' ? 'right' : 'left';
        const y = parseInt($('#cwc-offset-y').val(), 10) || 0;
        const x = parseInt($('#cwc-offset-x').val(), 10) || 0;
        const accentVal = $('input[name="cwc_widget_options[accent]"]:checked').val() || '';
        const accent = '#' + (/^[0-9a-f]{6}$/i.test(accentVal) ? accentVal : '2563eb');
        const icon = contrastRatio(accent, '#ffffff') >= contrastRatio(accent, '#0f1512') ? '#ffffff' : '#0f1512';

        const $frame = $wrap.find('.cwc-float-preview-frame');
        const $btn = $wrap.find('.cwc-float-preview-btn');
        const $panel = $wrap.find('.cwc-float-preview-panel');
        const $iframe = $panel.find('iframe');

        const btnPos = { bottom: y + 'px', background: accent, color: icon };
        btnPos[side] = x + 'px';
        btnPos[other] = 'auto';
        $btn.css(btnPos).attr('aria-expanded', floatPreview.open ? 'true' : 'false');
        $wrap.toggleClass('is-open', floatPreview.open);

        // Panel: the colour styles are frameless; the classic styles sit in a white (or dark) frame
        const bgVal = $('#cwc_bg').val() || '';
        const dark = theme === 'dark';
        const panelBg = design ? '#' + (/^[0-9a-f]{6}$/i.test(bgVal) ? bgVal : (dark ? '141b24' : 'ffffff')) : (dark ? '#111827' : '#ffffff');
        const padX = design ? 0 : 10, padTop = design ? 0 : 34, padBottom = design ? 0 : 10;
        const avail = Math.max(160, $frame.innerWidth() - x - 16);
        const scale = Math.min(1, (avail - padX * 2) / floatPreview.w);
        const panelW = Math.round(floatPreview.w * scale) + padX * 2;
        const panelH = Math.round(floatPreview.h * scale) + padTop + padBottom;

        const panelPos = {
            bottom: (y + 68) + 'px',
            width: panelW + 'px',
            height: panelH + 'px',
            padding: padTop + 'px ' + padX + 'px ' + padBottom + 'px',
            background: panelBg,
            'border-radius': design ? (parseInt($('#cwc_radius').val(), 10) || 0) + 'px' : '16px'
        };
        panelPos[side] = x + 'px';
        panelPos[other] = 'auto';
        $panel.css(panelPos).prop('hidden', !floatPreview.open);
        $panel.find('.cwc-float-preview-close').toggle(!design).css('color', dark ? '#cbd5e1' : '#475569');
        $iframe.attr({ width: floatPreview.w, height: floatPreview.h }).css('transform', scale < 1 ? 'scale(' + scale + ')' : 'none');

        if (floatPreview.open && floatPreview.loaded !== floatPreview.src && floatPreview.src) {
            floatPreview.loaded = floatPreview.src;
            $iframe.attr('src', floatPreview.src);
        }

        const needed = floatPreview.open ? y + 68 + panelH + 50 : y + 56 + 40;
        $frame.css('height', Math.max(360, needed) + 'px');
    }

    function initFloatPreview() {
        const $wrap = $('#cwc-float-preview');
        if (!$wrap.length) return;
        $('input[name="floating"], input[name="floating_side"]').on('change', renderFloatPreview);
        $('#cwc-offset-y, #cwc-offset-x').on('input change', renderFloatPreview);
        $wrap.find('.cwc-float-preview-btn').on('click', function () {
            floatPreview.open = !floatPreview.open;
            renderFloatPreview();
        });
        $wrap.find('.cwc-float-preview-close').on('click', function () {
            floatPreview.open = false;
            renderFloatPreview();
        });
        $(window).on('resize', renderFloatPreview);
        renderFloatPreview();
    }

    // Update Shortcode
    function updateShortcode() {
        const style = $('input[name="cwc_widget_options[style]"]:checked').val() || 'compact';
        const theme = $('input[name="cwc_widget_options[theme]"]:checked').val() || 'auto';
        const accent = $('input[name="cwc_widget_options[accent]"]:checked').val() || '2563eb';
        const from = $('#cwc_from').val() || 'USD';
        const to = $('#cwc_to').val() || 'EUR';
        const size = $('#cwc_size').val() || 'medium';
        const dimensions = getCurrentDimensions();

        let shortcode = '[currencywiki_converter';
        let iframeShortcode = '[currencywiki_converter embed="iframe"';

        // Only add non-default values
        if (style !== 'compact') {
            shortcode += ' style="' + style + '"';
            iframeShortcode += ' style="' + style + '"';
        }
        if (theme !== 'auto') {
            shortcode += ' theme="' + theme + '"';
            iframeShortcode += ' theme="' + theme + '"';
        }
        if (from !== 'USD') {
            shortcode += ' from="' + from + '"';
            iframeShortcode += ' from="' + from + '"';
        }
        if (to !== 'EUR') {
            shortcode += ' to="' + to + '"';
            iframeShortcode += ' to="' + to + '"';
        }
        if (accent && accent !== '2563eb') {
            shortcode += ' accent="' + accent + '"';
            iframeShortcode += ' accent="' + accent + '"';
        }

        // Colour styles: add the colour settings that differ from the defaults
        if (isDesignStyle(style)) {
            const shortcodeDefaults = { text: 'auto', radius: '12', font: 'sans', shadow: '0', border: '0', gradient: '0' };
            $.each(designParams(style), function (k, v) {
                if (k === 'gradient' && !gradientStyles.includes(style)) return;
                if (shortcodeDefaults[k] !== undefined && String(shortcodeDefaults[k]) === String(v)) return;
                shortcode += ' ' + k + '="' + v + '"';
                iframeShortcode += ' ' + k + '="' + v + '"';
            });
        }

        // Only add custom dimensions if using custom size
        // Note: size attribute is not supported in shortcode, only width/height for custom
        if (size === 'custom') {
            shortcode += isDesignStyle(style) ? ' width="' + dimensions.width + '"' : ' width="' + dimensions.width + '" height="' + dimensions.height + '"';
            iframeShortcode += ' width="' + dimensions.width + '" height="' + dimensions.height + '"';
        }

        shortcode += ']';
        iframeShortcode += ']';

        $('#cwc-shortcode').text(shortcode);
        $('#cwc-iframe-shortcode').text(iframeShortcode);
    }

    // Searchable Currency Dropdowns with Flags
    function initSearchableCurrencyDropdowns() {
        // Initialize for both From and To currency selects
        initSearchableDropdown('#cwc_from', 'From Currency');
        initSearchableDropdown('#cwc_to', 'To Currency');
    }

    function initSearchableDropdown(selectId, label) {
        const $select = $(selectId);
        if (!$select.length) return;

        const currencies = typeof cwcCurrencies !== 'undefined' ? cwcCurrencies : {};
        const $wrapper = $select.parent();

        // Create custom dropdown HTML
        const $customDropdown = $(`
            <div class="cwc-searchable-dropdown">
                <button type="button" class="cwc-dropdown-toggle">
                    <span class="cwc-selected-currency">
                        <img class="cwc-flag" src="" alt="">
                        <span class="cwc-code"></span>
                        <span class="cwc-name"></span>
                    </span>
                    <svg class="cwc-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M6 9l6 6 6-6"/>
                    </svg>
                </button>
                <div class="cwc-dropdown-menu" style="display: none;">
                    <div class="cwc-search-wrapper">
                        <input type="text" class="cwc-currency-search" placeholder="Search currencies...">
                    </div>
                    <div class="cwc-currency-list"></div>
                </div>
            </div>
        `);

        // Hide original select
        $select.hide();
        $wrapper.append($customDropdown);

        const $toggle = $customDropdown.find('.cwc-dropdown-toggle');
        const $menu = $customDropdown.find('.cwc-dropdown-menu');
        const $search = $customDropdown.find('.cwc-currency-search');
        const $list = $customDropdown.find('.cwc-currency-list');

        // Populate currency list
        function populateList(filter = '') {
            $list.empty();
            const filterLower = filter.toLowerCase();

            $select.find('option').each(function() {
                const code = $(this).val();
                const currency = currencies[code] || {};
                const name = currency.name || code;
                const flag = currency.flag || code.substring(0, 2).toLowerCase();

                if (filter && !code.toLowerCase().includes(filterLower) && !name.toLowerCase().includes(filterLower)) {
                    return;
                }

                const $item = $(`
                    <div class="cwc-currency-item" data-code="${code}">
                        <img class="cwc-flag" src="https://cdn.currency.wiki/flags/${flag}.svg" alt="${code}" onerror="this.style.display='none'">
                        <span class="cwc-code">${code}</span>
                        <span class="cwc-name">${name}</span>
                    </div>
                `);

                if ($select.val() === code) {
                    $item.addClass('selected');
                }

                $list.append($item);
            });
        }

        // Update selected display
        function updateSelected() {
            const code = $select.val();
            const currency = currencies[code] || {};
            const name = currency.name || code;
            const flag = currency.flag || code.substring(0, 2).toLowerCase();

            $toggle.find('.cwc-code').text(code);
            $toggle.find('.cwc-name').text(name);
            $toggle.find('.cwc-flag').attr('src', `https://cdn.currency.wiki/flags/${flag}.svg`);
        }

        // Initial population and selection
        populateList();
        updateSelected();

        // Toggle dropdown
        $toggle.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();

            // Close other dropdowns
            $('.cwc-dropdown-menu').not($menu).hide();
            $('.cwc-searchable-dropdown').not($customDropdown).removeClass('open');

            $menu.toggle();
            $customDropdown.toggleClass('open');

            if ($menu.is(':visible')) {
                $search.val('').focus();
                populateList();
            }
        });

        // Search functionality
        $search.on('input', function() {
            populateList($(this).val());
        });

        // Select currency
        $list.on('click', '.cwc-currency-item', function() {
            const code = $(this).data('code');
            $select.val(code).trigger('change');
            $menu.hide();
            $customDropdown.removeClass('open');
            updateSelected();
            populateList();
        });

        // Close on outside click
        $(document).on('click', function(e) {
            if (!$customDropdown.is(e.target) && $customDropdown.has(e.target).length === 0) {
                $menu.hide();
                $customDropdown.removeClass('open');
            }
        });

        // Close on escape
        $(document).on('keydown', function(e) {
            if (e.key === 'Escape') {
                $menu.hide();
                $customDropdown.removeClass('open');
            }
        });
    }

    // Embed Code Toggle
    function initEmbedCodeToggle() {
        // Initialize embed code on page load
        updateEmbedCode();

        // Handle toggle button clicks
        $('.cwc-embed-type-btn').on('click', function() {
            const type = $(this).data('type');
            currentEmbedType = type;

            // Update button styles
            $('.cwc-embed-type-btn').removeClass('active').css({
                'background': 'transparent',
                'box-shadow': 'none'
            });
            $(this).addClass('active').css({
                'background': '#fff',
                'box-shadow': '0 1px 2px rgba(0,0,0,0.05)'
            });

            // Show/hide info boxes
            if (type === 'iframe') {
                $('#cwc-embed-info-iframe').css('display', 'flex');
                $('#cwc-embed-info-script').hide();
            } else {
                $('#cwc-embed-info-iframe').hide();
                $('#cwc-embed-info-script').css('display', 'flex');
            }

            // Update embed code
            updateEmbedCode();
        });
    }

    // Update Embed Code
    function updateEmbedCode() {
        const style = $('input[name="cwc_widget_options[style]"]:checked').val() || 'compact';
        const theme = $('input[name="cwc_widget_options[theme]"]:checked').val() || 'auto';
        const accent = $('input[name="cwc_widget_options[accent]"]:checked').val() || '2563eb';
        const from = $('#cwc_from').val() || 'USD';
        const to = $('#cwc_to').val() || 'EUR';
        const amount = $('#cwc_amount').val() || '1';
        const language = $('#cwc_language').val() || 'en';
        const flags = $('input[name="cwc_widget_options[show_flags]"]').is(':checked') ? '1' : '0';
        const labels = $('input[name="cwc_widget_options[show_labels]"]').is(':checked') ? '1' : '0';
        const swap = $('input[name="cwc_widget_options[show_swap]"]').is(':checked') ? '1' : '0';
        const branding = $('input[name="cwc_widget_options[show_branding]"]').val() || '1';
        const brandinglink = $('input[name="cwc_widget_options[show_branding_link]"]').is(':checked') ? '1' : '0';
        const lock = $('input[name="cwc_widget_options[lock_currencies]"]').is(':checked') ? '1' : '0';
        const format = $('#cwc_format').val() || 'auto';
        const decimals = $('#cwc_decimals').val() || '2';
        const dropdownCurrencies = $('#cwc_dropdown_currencies').val() || 'USD,EUR,GBP,JPY,CAD,AUD,CHF,CNY,INR,MXN';
        const displayCurrencies = $('#cwc_display_currencies').val() || 'EUR,GBP,JPY';
        const chartPeriod = $('#cwc_chart_period').val() || '7d';
        const currencyDisplay = $('input[name="cwc_widget_options[currency_display]"]:checked').val() || 'iso';
        const addDropdownCurrencies = $('#cwc_add_dropdown_currencies').val() || 'USD,EUR,GBP,JPY,CAD,AUD,CHF,CNY,INR,MXN';

        const dimensions = getCurrentDimensions();

        // Multi-currency styles - determine which currencies param to use
        const displayCurrencyStyles = ['multi-expandable', 'multi-fixed', 'rates-compact', 'rates-viewer', 'rates-viewer-compact', 'rate-list'];
        // Viewer styles (non multi-expandable) that should sync dropdown with display currencies
        const viewerStyles = ['multi-fixed', 'rates-compact', 'rates-viewer', 'rates-viewer-compact', 'rate-list'];
        let currenciesParam = dropdownCurrencies;
        let dropdownParam = dropdownCurrencies;

        if (displayCurrencyStyles.includes(style)) {
            // Multi-currency widgets use display currencies
            currenciesParam = displayCurrencies;

            if (style === 'multi-expandable') {
                // For multi-expandable, the "Dropdown Menu Currencies" section is hidden.
                // Use "Add Currency Dropdown" setting for the base currency selector instead.
                const addPreset = $('#cwc_add_dropdown_preset').val();
                if (addPreset === 'all') {
                    dropdownParam = 'all';
                } else {
                    dropdownParam = addDropdownCurrencies;
                }
            } else if (viewerStyles.includes(style)) {
                // For viewer styles, sync dropdown with display currencies selection
                // If "all" preset is selected, dropdown should also be "all"
                const displayPreset = $('#cwc_display_preset').val();
                if (displayPreset === 'all') {
                    dropdownParam = 'all';
                } else {
                    // Sync dropdown with display currencies for viewer styles
                    dropdownParam = displayCurrencies;
                }
            }
        }

        // Build params
        const params = new URLSearchParams({
            style: style,
            theme: theme,
            accent: accent,
            from: from,
            to: to,
            amount: amount,
            lang: language,
            flags: flags,
            labels: labels,
            swap: swap,
            branding: branding,
            brandinglink: brandinglink,
            lock: lock,
            format: format,
            decimals: decimals,
            currencies: currenciesParam,
            dropdown: dropdownParam,
            chartperiod: chartPeriod,
            display: currencyDisplay,
            width: dimensions.width,
            height: dimensions.height
        });

        // Add adddropdown parameter for multi-expandable style
        if (style === 'multi-expandable' && addDropdownCurrencies) {
            params.set('adddropdown', addDropdownCurrencies);
        }

        // Colour styles: drop the flag/label/height settings they don't use, add their colours
        if (isDesignStyle(style)) {
            ['flags', 'labels', 'display', 'chartperiod', 'height'].forEach(function (k) { params.delete(k); });
            $.each(designParams(style), function (k, v) { params.set(k, v); });
        }

        // Use production widget subdomain URL
        const baseUrl = 'https://widget.currency.wiki';

        let embedCode;

        if (currentEmbedType === 'script') {
            // Script embed
            const widgetId = 'cww-' + Math.random().toString(36).substr(2, 9);
            embedCode = `<div id="${widgetId}"></div>\n<script src="${baseUrl}/v3/script.js?${params.toString()}&container=${widgetId}"></script>`;
        } else {
            // Iframe embed
            embedCode = `<iframe
  src="${baseUrl}/v3/embed?${params.toString()}"
  width="${dimensions.width}"
  height="${isDesignStyle(style) ? ($('#cwc-preview-iframe').data('cwcDesignHeight') || dimensions.height) : dimensions.height}"
  frameborder="0"
  style="border-radius: 12px; overflow: hidden; color-scheme: normal;"
></iframe>`;
        }

        $('#cwc-embed-code').text(embedCode);
    }

    // Initialize Dropdown Menu Currencies
    function initDropdownCurrencies() {
        const $presetButtons = $('.cwc-dropdown-preset');
        const $currencyPills = $('.cwc-currency-pill');
        const $presetInput = $('#cwc_dropdown_preset');
        const $currenciesInput = $('#cwc_dropdown_currencies');
        const $infoText = $('#cwc-currency-info-text');
        const $pillsContainer = $('#cwc-currency-pills');
        const $pillsWrapper = $('#cwc-currency-pills-wrapper');
        const $searchContainer = $('#cwc-currency-search-container');
        const $searchInput = $('#cwc-currency-search');

        // Info text for different presets
        const infoTexts = {
            top10: 'Most popular currencies: USD, EUR, GBP, JPY, CAD, AUD, CHF, CNY, INR, MXN',
            top20: 'Top 20 currencies by trading volume',
            custom: 'Select currencies to show in the dropdown menu',
            all: 'All 170+ currencies will be available in the dropdown'
        };

        // Handle search input
        $searchInput.on('input', function() {
            const searchTerm = $(this).val().toLowerCase();
            $currencyPills.each(function() {
                const code = $(this).data('currency').toLowerCase();
                if (code.includes(searchTerm)) {
                    $(this).show();
                } else {
                    $(this).hide();
                }
            });
        });

        // Handle preset button clicks
        $presetButtons.on('click', function() {
            const preset = $(this).data('preset');

            // Update active state
            $presetButtons.removeClass('active');
            $(this).addClass('active');

            // Update hidden input
            $presetInput.val(preset);

            // Update info text
            $infoText.text(infoTexts[preset] || '');

            // Clear search
            $searchInput.val('');
            $currencyPills.show();

            // Update currency pills based on preset
            if (preset === 'top10') {
                $currencyPills.each(function() {
                    const code = $(this).data('currency');
                    if (currencyPresets.top10.includes(code)) {
                        $(this).addClass('selected');
                    } else {
                        $(this).removeClass('selected');
                    }
                });
                $currenciesInput.val(currencyPresets.top10.join(','));
                $pillsWrapper.hide();
                $searchContainer.hide();
            } else if (preset === 'top20') {
                $currencyPills.each(function() {
                    const code = $(this).data('currency');
                    if (currencyPresets.top20.includes(code)) {
                        $(this).addClass('selected');
                    } else {
                        $(this).removeClass('selected');
                    }
                });
                $currenciesInput.val(currencyPresets.top20.join(','));
                $pillsWrapper.hide();
                $searchContainer.hide();
            } else if (preset === 'custom') {
                // Keep current selection, show pills and search for custom editing
                $pillsWrapper.show();
                $searchContainer.show();
            } else if (preset === 'all') {
                // Select all and hide pills
                $currencyPills.addClass('selected');
                $currenciesInput.val('all');
                $pillsWrapper.hide();
                $searchContainer.hide();
            }

            // Trigger preview update
            updatePreview();
            updateEmbedCode();
        });

        // Handle currency pill clicks (only in custom mode)
        $currencyPills.on('click', function() {
            const currentPreset = $presetInput.val();

            // If not in custom mode, switch to custom
            if (currentPreset !== 'custom') {
                $presetButtons.removeClass('active');
                $presetButtons.filter('[data-preset="custom"]').addClass('active');
                $presetInput.val('custom');
                $infoText.text(infoTexts.custom);
                $searchContainer.show();
                $pillsWrapper.show();
            }

            // Toggle selection
            $(this).toggleClass('selected');

            // Update hidden input with selected currencies
            const selectedCurrencies = [];
            $currencyPills.filter('.selected').each(function() {
                selectedCurrencies.push($(this).data('currency'));
            });
            $currenciesInput.val(selectedCurrencies.join(','));

            // Trigger preview update
            updatePreview();
            updateEmbedCode();
        });
    }

    // Display Currencies Presets (for Multi-Converter and viewer styles)
    const displayCurrencyPresets = {
        top3: ['EUR', 'GBP', 'JPY'],
        top10: ['EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR', 'MXN', 'BRL'],
        all: [] // Will be populated dynamically with all available currencies
    };

    // Initialize Display Currencies
    function initDisplayCurrencies() {
        const $presetButtons = $('.cwc-display-preset');
        const $presetInput = $('#cwc_display_preset');
        const $currenciesInput = $('#cwc_display_currencies');
        const $pillsContainer = $('#cwc-display-currencies-pills');
        const $customSelection = $('#cwc-display-custom-selection');
        const $searchInput = $('#cwc-display-search');

        // Handle preset button clicks
        $presetButtons.on('click', function() {
            const preset = $(this).data('preset');

            // Update active state and styles
            $presetButtons.removeClass('active').css({
                'background': '#fff',
                'color': '#374151'
            });
            $(this).addClass('active').css({
                'background': '#3B82F6',
                'color': '#fff'
            });

            // Update hidden input
            $presetInput.val(preset);

            // Show/hide custom selection
            if (preset === 'custom') {
                $customSelection.slideDown(200);
            } else {
                $customSelection.slideUp(200);
            }

            // Update currencies based on preset
            let currencies = [];
            if (preset === 'top3') {
                currencies = displayCurrencyPresets.top3;
            } else if (preset === 'top10') {
                currencies = displayCurrencyPresets.top10;
            } else if (preset === 'all') {
                // Get all available currencies from cwcCurrencies
                if (typeof cwcCurrencies !== 'undefined') {
                    currencies = Object.keys(cwcCurrencies);
                }
            } else if (preset === 'custom') {
                // Keep current selection for custom
                currencies = $currenciesInput.val().split(',').filter(c => c);
            }

            if (preset !== 'custom') {
                $currenciesInput.val(currencies.join(','));
                updateDisplayPills(currencies);
                updateDisplayCurrencyPillsSelection(currencies);
            }

            // Trigger preview update
            updatePreview();
            updateEmbedCode();
        });

        // Handle custom currency pill clicks
        $(document).on('click', '.cwc-display-currency-pill', function() {
            const $pill = $(this);
            const currency = $pill.data('currency');
            let selectedCurrencies = $currenciesInput.val().split(',').filter(c => c);

            if ($pill.hasClass('selected')) {
                // Remove currency
                selectedCurrencies = selectedCurrencies.filter(c => c !== currency);
                $pill.removeClass('selected').css({
                    'background': '#fff',
                    'color': '#374151',
                    'border-color': '#e2e8f0'
                });
                $pill.find('span:last').text() === '✓' && $pill.find('span:last').remove();
            } else {
                // Add currency (max 10 for multi-expandable, rates-viewer, rates-viewer-compact styles)
                const currentStyle = $('input[name="cwc_widget_options[style]"]:checked').val() || 'compact';
                const limitedStyles = ['multi-expandable', 'rates-viewer', 'rates-viewer-compact'];
                if (limitedStyles.includes(currentStyle) && selectedCurrencies.length >= 10) {
                    alert('Maximum 10 currencies allowed for this widget style');
                    return;
                }
                selectedCurrencies.push(currency);
                $pill.addClass('selected').css({
                    'background': '#3B82F6',
                    'color': '#fff',
                    'border-color': '#3B82F6'
                });
                if ($pill.find('span:contains("✓")').length === 0) {
                    $pill.append('<span style="margin-left: 2px;">✓</span>');
                }
            }

            // Update hidden input and pills display
            $currenciesInput.val(selectedCurrencies.join(','));
            updateDisplayPills(selectedCurrencies);

            // Trigger preview update
            updatePreview();
            updateEmbedCode();
        });

        // Handle search filtering
        $searchInput.on('input', function() {
            const query = $(this).val().toLowerCase();
            $('.cwc-display-currency-pill').each(function() {
                const currency = $(this).data('currency').toLowerCase();
                const currencyData = typeof cwcCurrencies !== 'undefined' ? cwcCurrencies[$(this).data('currency')] : {};
                const name = (currencyData && currencyData.name ? currencyData.name : '').toLowerCase();

                if (currency.includes(query) || name.includes(query)) {
                    $(this).show();
                } else {
                    $(this).hide();
                }
            });
        });
    }

    // Update display currency pills selection state
    function updateDisplayCurrencyPillsSelection(selectedCurrencies) {
        $('.cwc-display-currency-pill').each(function() {
            const $pill = $(this);
            const currency = $pill.data('currency');
            const isSelected = selectedCurrencies.includes(currency);

            // Remove existing checkmark
            $pill.find('span').each(function() {
                if ($(this).text() === '✓') {
                    $(this).remove();
                }
            });

            if (isSelected) {
                $pill.addClass('selected').css({
                    'background': '#3B82F6',
                    'color': '#fff',
                    'border-color': '#3B82F6'
                });
                $pill.append('<span style="margin-left: 2px;">✓</span>');
            } else {
                $pill.removeClass('selected').css({
                    'background': '#fff',
                    'color': '#374151',
                    'border-color': '#e2e8f0'
                });
            }
        });
    }

    // Update display currency pills
    function updateDisplayPills(currencies) {
        const $container = $('#cwc-display-currencies-pills');
        const allCurrencies = typeof cwcCurrencies !== 'undefined' ? cwcCurrencies : {};

        $container.empty();

        currencies.forEach(code => {
            const currency = allCurrencies[code] || {};
            const flag = currency.flag || '';

            const $pill = $(`
                <span class="cwc-display-pill" data-currency="${code}" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; font-size: 12px;">
                    ${flag ? '<img src="https://cdn.currency.wiki/flags/' + flag + '.svg" alt="' + code + '" style="width: 16px; height: 12px; border-radius: 2px; object-fit: cover;">' : ''}
                    <span>${code}</span>
                </span>
            `);

            $container.append($pill);
        });
    }

    // Initialize Add Currency Dropdown (for multi-expandable)
    function initAddCurrencyDropdown() {
        const $presetButtons = $('.cwc-add-dropdown-preset');
        const $presetInput = $('#cwc_add_dropdown_preset');
        const $currenciesInput = $('#cwc_add_dropdown_currencies');
        const $infoText = $('#cwc-add-dropdown-info-text');
        const $customSelection = $('#cwc-add-dropdown-custom-selection');
        const $searchInput = $('#cwc-add-dropdown-search');
        const $currencyPills = $('.cwc-add-dropdown-currency-pill');

        // Info text for different presets
        const infoTexts = {
            top10: 'Top 10 currencies: USD, EUR, GBP, JPY, CAD, AUD, CHF, CNY, INR, MXN',
            top20: 'Top 20 currencies including BRL, KRW, SGD, HKD, NZD, etc.',
            all: 'All 170+ currencies with search functionality',
            custom: 'Custom selection of currencies'
        };

        // Handle preset button clicks
        $presetButtons.on('click', function() {
            const preset = $(this).data('preset');

            // Update active state and styles
            $presetButtons.removeClass('active').css({
                'background': '#fff',
                'color': '#374151',
                'border-color': '#e2e8f0'
            });
            $(this).addClass('active').css({
                'background': '#3B82F6',
                'color': '#fff',
                'border-color': '#3B82F6'
            });

            // Update hidden input
            $presetInput.val(preset);

            // Update info text
            $infoText.text(infoTexts[preset] || '');

            // Show/hide custom selection
            if (preset === 'custom') {
                $customSelection.slideDown(200);
            } else {
                $customSelection.slideUp(200);
            }

            // Update currencies based on preset
            if (preset === 'top10') {
                $currenciesInput.val(currencyPresets.top10.join(','));
                updateAddDropdownPillsSelection(currencyPresets.top10);
            } else if (preset === 'top20') {
                $currenciesInput.val(currencyPresets.top20.join(','));
                updateAddDropdownPillsSelection(currencyPresets.top20);
            } else if (preset === 'all') {
                $currenciesInput.val('all');
                // Select all pills visually
                $currencyPills.addClass('selected').each(function() {
                    $(this).css({
                        'background': '#3B82F6',
                        'color': '#fff',
                        'border-color': '#3B82F6'
                    });
                    if ($(this).find('span:contains("✓")').length === 0) {
                        $(this).append('<span style="margin-left: 2px;">✓</span>');
                    }
                });
            }
            // For 'custom', keep current selection

            // Trigger preview update
            updatePreview();
            updateEmbedCode();
        });

        // Handle currency pill clicks (for custom mode)
        $currencyPills.on('click', function() {
            const currentPreset = $presetInput.val();

            // If not in custom mode, switch to custom
            if (currentPreset !== 'custom') {
                $presetButtons.removeClass('active').css({
                    'background': '#fff',
                    'color': '#374151',
                    'border-color': '#e2e8f0'
                });
                $presetButtons.filter('[data-preset="custom"]').addClass('active').css({
                    'background': '#3B82F6',
                    'color': '#fff',
                    'border-color': '#3B82F6'
                });
                $presetInput.val('custom');
                $infoText.text(infoTexts.custom);
                $customSelection.slideDown(200);
            }

            // Toggle selection
            const $pill = $(this);
            const isSelected = $pill.hasClass('selected');

            // Remove existing checkmark
            $pill.find('span').each(function() {
                if ($(this).text() === '✓') {
                    $(this).remove();
                }
            });

            if (isSelected) {
                $pill.removeClass('selected').css({
                    'background': '#fff',
                    'color': '#374151',
                    'border-color': '#e2e8f0'
                });
            } else {
                $pill.addClass('selected').css({
                    'background': '#3B82F6',
                    'color': '#fff',
                    'border-color': '#3B82F6'
                });
                $pill.append('<span style="margin-left: 2px;">✓</span>');
            }

            // Update hidden input with selected currencies
            const selectedCurrencies = [];
            $currencyPills.filter('.selected').each(function() {
                selectedCurrencies.push($(this).data('currency'));
            });
            $currenciesInput.val(selectedCurrencies.join(','));

            // Trigger preview update
            updatePreview();
            updateEmbedCode();
        });

        // Handle search filtering
        $searchInput.on('input', function() {
            const query = $(this).val().toLowerCase();
            $currencyPills.each(function() {
                const currency = $(this).data('currency').toLowerCase();
                if (currency.includes(query)) {
                    $(this).show();
                } else {
                    $(this).hide();
                }
            });
        });
    }

    // Update add dropdown currency pills selection state
    function updateAddDropdownPillsSelection(selectedCurrencies) {
        $('.cwc-add-dropdown-currency-pill').each(function() {
            const $pill = $(this);
            const currency = $pill.data('currency');
            const isSelected = selectedCurrencies.includes(currency);

            // Remove existing checkmark
            $pill.find('span').each(function() {
                if ($(this).text() === '✓') {
                    $(this).remove();
                }
            });

            if (isSelected) {
                $pill.addClass('selected').css({
                    'background': '#3B82F6',
                    'color': '#fff',
                    'border-color': '#3B82F6'
                });
                $pill.append('<span style="margin-left: 2px;">✓</span>');
            } else {
                $pill.removeClass('selected').css({
                    'background': '#fff',
                    'color': '#374151',
                    'border-color': '#e2e8f0'
                });
            }
        });
    }

    // Chart Period Buttons
    function initChartPeriodButtons() {
        $('.cwc-period-btn').on('click', function() {
            const period = $(this).data('period');

            // Update hidden input
            $('#cwc_chart_period').val(period);

            // Update button styles
            $('.cwc-period-btn').removeClass('active').css({
                'background': '#fff',
                'color': '#374151',
                'border-color': '#e2e8f0'
            });
            $(this).addClass('active').css({
                'background': '#3B82F6',
                'color': '#fff',
                'border-color': '#3B82F6'
            });

            // Update preview
            updatePreview();
            updateEmbedCode();
        });
    }

    // Currency Display Mode (ISO vs Symbol)
    function initCurrencyDisplayMode() {
        $('.cwc-display-mode-option').on('click', function() {
            const $label = $(this);
            const value = $label.find('input[type="radio"]').val();

            // Update visual selection
            $('.cwc-display-mode-option').removeClass('selected').css({
                'border-color': '#e2e8f0',
                'background': '#fff'
            });
            $label.addClass('selected').css({
                'border-color': '#3B82F6',
                'background': '#eff6ff'
            });

            // Check the radio button
            $label.find('input[type="radio"]').prop('checked', true);

            // Update preview and embed code
            updatePreview();
            updateEmbedCode();
        });
    }

    // Toast Notification System
    // Colour panel for the colour styles (background, text, theme swatches)
    function initDesignColors() {
        if (!$('#cwc-design-colors').length) return;

        function refresh() {
            updatePreview();
            updateShortcode();
            updateEmbedCode();
            showContrast();
        }

        let autoAccent = null;

        // Pick an accent that goes with the background, unless the user chose one that still reads well
        function matchAccent(bg) {
            const current = $('input[name="cwc_widget_options[accent]"]:checked').val() || '';
            const chosen = /^[0-9a-f]{6}$/i.test(current) && current !== '2563eb' && current !== autoAccent;
            if (chosen && contrastRatio('#' + current, bg) >= 3) return;
            const palette = $('.cwc-site-swatch').map(function () { return String($(this).data('hex')); }).get();
            const bare = suggestAccent(bg, palette).slice(1);
            autoAccent = bare;
            const $preset = $('.cwc-color-option').not('.cwc-color-custom').find('input[value="' + bare + '"]');
            $('.cwc-color-option').removeClass('selected');
            if ($preset.length) {
                $('.cwc-color-custom').removeAttr('style');
                $('.cwc-accent-custom-hex').val('');
                $preset.prop('checked', true).closest('.cwc-color-option').addClass('selected');
            } else {
                $('.cwc-color-custom').addClass('selected').css({ 'background-color': '#' + bare, 'background-image': 'none' });
                $('.cwc-accent-custom-radio').val(bare).prop('checked', true);
                $('.cwc-accent-custom-picker').val('#' + bare);
                $('.cwc-accent-custom-hex').val('#' + bare.toUpperCase());
            }
        }

        function setBg(value) {
            const hex = normalizeAccentHex(value);
            if (!hex || hex.length !== 7) return;
            $('#cwc_bg').val(hex.slice(1));
            $('#cwc_bg_picker').val(hex);
            $('#cwc_bg_hex').val(hex.toUpperCase());
            $('.cwc-site-swatch').removeClass('selected').filter('[data-hex="' + hex.slice(1) + '"]').addClass('selected');
            matchAccent(hex);
            refresh();
        }

        function setText(value) {
            const hex = normalizeAccentHex(value);
            if (!hex || hex.length !== 7) return;
            $('#cwc_text_color').val(hex.slice(1));
            $('#cwc_text_picker').val(hex);
            $('#cwc_text_hex').val(hex.toUpperCase());
            refresh();
        }

        $('#cwc_bg_picker').on('input change', function () { setBg($(this).val()); });
        $('#cwc_bg_hex').on('change', function () { setBg($(this).val()); });
        $('.cwc-site-swatch').on('click', function () { setBg(String($(this).data('hex'))); });
        $('.cwc-site-swatch[data-hex="' + ($('#cwc_bg').val() || '') + '"]').addClass('selected');

        $('#cwc_text_picker').on('input change', function () { setText($(this).val()); });
        $('#cwc_text_hex').on('change', function () { setText($(this).val()); });
        $('#cwc_text_auto').on('change', function () {
            const auto = $(this).is(':checked');
            $('#cwc_text_picker, #cwc_text_hex').prop('disabled', auto);
            if (auto) {
                $('#cwc_text_color').val('auto');
                refresh();
            } else {
                setText($('#cwc_text_picker').val());
            }
        });

        $('#cwc_font').on('change', function () {
            $('#cwc-font-site-hint').toggle($(this).val() === 'site');
        });

        // Accent changes affect the contrast check too
        $(document).on('change', 'input[name="cwc_widget_options[accent]"], .cwc-accent-custom-picker, .cwc-accent-custom-hex', function () { setTimeout(showContrast, 0); });
        $('.cwc-color-option').on('click', function () { setTimeout(showContrast, 0); });
        showContrast();
    }

    // Same contrast maths as the widget, so the warning matches what visitors see
    function luminance(hex) {
        const n = parseInt(hex.replace('#', ''), 16);
        const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }

    function contrastRatio(a, b) {
        const x = luminance(a), y = luminance(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    }

    function hslHex(h, s, l) {
        const k = function (n) { return (n + h / 30) % 12; };
        const a = s * Math.min(l, 1 - l);
        const f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
        return '#' + [f(0), f(8), f(4)].map(function (v) { return ('0' + Math.round(v * 255).toString(16)).slice(-2); }).join('');
    }

    // A theme colour that reads on the background, else one derived from it:
    // gold on dark backgrounds (sky blue on gold/brown ones), a deeper shade of the same hue on light ones
    // (navy on yellow and orange)
    function suggestAccent(bgHex, palette) {
        const bg = '#' + bgHex.replace('#', '').toLowerCase();
        const dark = luminance(bg) < 0.25;
        const rgb = function (hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
        for (let i = 0; i < palette.length; i++) {
            const p = '#' + String(palette[i]).replace('#', '').toLowerCase();
            if (!/^#[0-9a-f]{6}$/.test(p) || p === bg) continue;
            const pc = rgb(p);
            if (Math.max.apply(null, pc) - Math.min.apply(null, pc) >= 60 && contrastRatio(p, bg) >= 3) return p;
        }
        const c = rgb(bg).map(function (v) { return v / 255; });
        const mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), d = mx - mn;
        const neutral = d * 255 < 16;
        if (neutral && !dark && contrastRatio('#2563eb', bg) >= 3) return '#2563eb';
        let hue = 217;
        if (!neutral) {
            hue = 60 * (mx === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4);
        }
        const walk = function (h, s, from, step, min) {
            for (let l = from; l > 0.04 && l < 0.96; l += step) {
                const out = hslHex(h, s, l);
                if (contrastRatio(out, bg) >= min) return out;
            }
            return null;
        };
        const brightHue = !neutral && hue >= 20 && hue <= 75 ? 200 : 42;
        const deepHue = !neutral && hue >= 30 && hue <= 75 ? 245 : hue;
        const bright = walk(brightHue, 0.9, 0.55, 0.02, 3.5) || walk(brightHue, 0.9, 0.55, 0.02, 3);
        const deep = walk(deepHue, neutral ? 0.85 : 0.75, 0.45, -0.02, 3.5) || walk(deepHue, neutral ? 0.85 : 0.75, 0.45, -0.02, 3);
        return (dark ? (bright || deep) : (deep || bright)) || (dark ? '#ffffff' : '#0f1512');
    }

    function showContrast() {
        const $box = $('#cwc-design-contrast');
        if (!$box.length) return;
        const bgVal = $('#cwc_bg').val() || '';
        const bg = '#' + (/^[0-9a-f]{6}$/i.test(bgVal) ? bgVal : 'ffffff');
        const accentVal = $('input[name="cwc_widget_options[accent]"]:checked').val() || '2563eb';
        const accent = '#' + (/^[0-9a-f]{6}$/i.test(accentVal) ? accentVal : '2563eb');
        const textVal = $('#cwc_text_color').val() || 'auto';
        const text = (typeof cwcDesignText !== 'undefined') ? cwcDesignText : {};

        // With Automatic on, show the colour the widget will actually use
        if (!/^[0-9a-f]{6}$/i.test(textVal)) {
            const auto = contrastRatio(bg, '#0f1512') >= contrastRatio(bg, '#ffffff') ? '#0f1512' : '#ffffff';
            $('#cwc_text_picker').val(auto);
            $('#cwc_text_hex').val(auto.toUpperCase());
        }
        const notes = [];
        if (/^[0-9a-f]{6}$/i.test(textVal) && contrastRatio('#' + textVal, bg) < 4.5) {
            notes.push(text.textLow || 'This text color may be hard to read on this background.');
        }
        if (contrastRatio(accent, bg) < 3) {
            notes.push(text.accentLow || 'The accent is close to the background, so results use the text color instead.');
        }
        $box.text(notes.join(' ')).toggle(notes.length > 0);
    }

    // The colour styles report their height, so the preview fits them exactly
    function initPreviewHeight() {
        window.addEventListener('message', function (e) {
            if (e.origin !== 'https://widget.currency.wiki' || !e.data) return;
            const floatFrame = $('#cwc-float-preview iframe')[0];
            if (e.data.type === 'cwc-embed-height') {
                const ch = parseInt(e.data.height, 10);
                if (floatFrame && e.source === floatFrame.contentWindow && ch && ch <= 2000 && ch !== floatPreview.h) {
                    floatPreview.h = ch;
                    renderFloatPreview();
                }
                return;
            }
            if (e.data.type !== 'cwd-height') return;
            if (floatFrame && e.source === floatFrame.contentWindow) {
                const fh = parseInt(e.data.height, 10);
                if (fh && fh <= 2000 && fh !== floatPreview.h) {
                    floatPreview.h = fh;
                    renderFloatPreview();
                }
                return;
            }
            const $iframe = $('#cwc-preview-iframe');
            if (!$iframe.length || e.source !== $iframe[0].contentWindow) return;
            const h = parseInt(e.data.height, 10);
            if (!h || h > 2000) return;
            $iframe.data('cwcDesignHeight', h).data('cwcDesignStyle', e.data.style);
            $iframe.attr('height', h);
            const key = $iframe.data('cwcSizeKey');
            if (key) {
                $iframe.data('cwcSizeKey', key.replace(/\|\d+x\d+\|/, '|' + $iframe.attr('width') + 'x' + h + '|'));
            }
            updateEmbedCode();
        });
    }

    function initToastNotifications() {
        // Create toast container if it doesn't exist
        if ($('#cwc-toast-container').length === 0) {
            $('body').append(`
                <div id="cwc-toast-notification" class="cwc-toast-notification">
                    <div class="cwc-toast-icon">
                        <span class="dashicons dashicons-yes-alt"></span>
                    </div>
                    <div class="cwc-toast-content">
                        <p class="cwc-toast-title">Settings Saved</p>
                        <p class="cwc-toast-message">Your widget settings have been updated successfully.</p>
                    </div>
                    <button type="button" class="cwc-toast-close">
                        <span class="dashicons dashicons-no-alt"></span>
                    </button>
                </div>
            `);
        }

        // Check for WordPress admin notices on page load and show toast
        const $wpNotices = $('.cwc-admin-wrap').siblings('.notice, .updated, .error').add($('.cwc-admin-wrap .notice, .cwc-admin-wrap .updated, .cwc-admin-wrap .error'));

        if ($wpNotices.length > 0) {
            $wpNotices.each(function() {
                const $notice = $(this);
                const isError = $notice.hasClass('notice-error') || $notice.hasClass('error');
                const message = $notice.find('p').text() || $notice.text();

                // Only show toast for settings-related messages
                if (message.toLowerCase().includes('saved') || message.toLowerCase().includes('updated') || message.toLowerCase().includes('settings')) {
                    showToast(isError ? 'error' : 'success', message);
                }

                // Hide the original WordPress notice
                $notice.hide();
            });
        }

        // Also check for URL parameter (for settings saved redirect)
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('settings-updated') === 'true') {
            showToast('success', 'Your widget settings have been saved successfully.');
        }

        // Close button handler
        $(document).on('click', '.cwc-toast-close', function() {
            hideToast();
        });

        // Auto-hide after clicking outside
        $(document).on('click', function(e) {
            const $toast = $('#cwc-toast-notification');
            if ($toast.hasClass('show') && !$(e.target).closest('#cwc-toast-notification').length) {
                // Don't auto-hide on outside click, let it auto-dismiss
            }
        });
    }

    // Show toast notification
    function showToast(type, message) {
        const $toast = $('#cwc-toast-notification');

        // Update toast content based on type
        $toast.removeClass('success error').addClass(type);

        if (type === 'success') {
            $toast.find('.cwc-toast-icon .dashicons').attr('class', 'dashicons dashicons-yes-alt');
            $toast.find('.cwc-toast-title').text('Settings Saved');
        } else {
            $toast.find('.cwc-toast-icon .dashicons').attr('class', 'dashicons dashicons-warning');
            $toast.find('.cwc-toast-title').text('Error');
        }

        $toast.find('.cwc-toast-message').text(message || (type === 'success' ? 'Your settings have been saved.' : 'Something went wrong.'));

        // Show toast with animation
        setTimeout(function() {
            $toast.addClass('show');
        }, 100);

        // Auto-hide after 4 seconds
        setTimeout(function() {
            hideToast();
        }, 4000);
    }

    // Hide toast notification
    function hideToast() {
        $('#cwc-toast-notification').removeClass('show');
    }

})(jQuery);
