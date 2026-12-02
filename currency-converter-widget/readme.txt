=== Currency Converter Widget ===
Contributors: currencywiki
Tags: currency converter, exchange rates, currency calculator, forex, money converter
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 4.4.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Free, fast, and beautiful currency converter widget with 170+ currencies, live exchange rates, and 16 widget styles.

== Description ==

**Currency Converter Widget** is the easiest way to add a professional currency converter to your WordPress site. Powered by [Currency.wiki](https://currency.wiki), it offers real-time exchange rates for 170+ world currencies.

[View Full Documentation](https://currency.wiki/tools/wordpress/doc)

Convert currencies on the go with our free apps: [Android app](https://play.google.com/store/apps/details?id=com.currencywiki.app) | [iOS app](https://apps.apple.com/app/currency-converter-ai-scanner/id6806923596)

Selling on Shopify? Show prices in each visitor's currency with our [Shopify app](https://apps.shopify.com/currency-wiki).

= Key Features =

* **16 Widget Styles** - Mini, Square, Tall, Inline, Compact, Mini Chart, Multi Currency, and more
* **Your Own Colors** - Five styles (Split, Classic Card, Pocket Table, Rate List, Inline Bar) take your site's background, text and accent colors, with currency symbols instead of flags
* **170+ Currencies** - All major world currencies with live exchange rates
* **Gutenberg Block** - Native WordPress block editor support
* **Shortcode Support** - Use [currencywiki_converter] anywhere
* **Customizable** - Themes, colors, languages, and display options
* **Responsive** - Works perfectly on all devices
* **Fast & Lightweight** - Loads asynchronously, no impact on page speed
* **Multi-language** - 78 languages supported
* **Historical Charts** - Show rate history (selected styles)

= Widget Styles =

1. **Mini** (250x140) - Minimal footprint
2. **Square** (250x250) - Perfect for sidebars
3. **Tall** (200x280) - Vertical layout
4. **Inline** (480x56) - Single line, great for headers
5. **Compact** (280x200) - Default balanced style
6. **Mini Chart** (250x260) - With historical rate chart
7. **Multi Expandable** (300x400) - Multiple currency converter
8. **Multi Fixed** (300x340) - Fixed multi-currency view
9. **Rates Compact** (220x300) - Exchange rates table
10. **Rates Viewer** (300x500) - Full rates display
11. **Rates Viewer Compact** (300x400) - Compact rates table

= Customization Options =

* **Theme** - Light, Dark, or Auto (system preference)
* **Accent Colors** - Blue, Green, Purple, Red, Orange, Slate
* **Default Currencies** - Set from/to currencies
* **Display Options** - Flags, labels, swap button, branding
* **Number Format** - US, European, French, Swiss styles
* **Decimal Places** - 0 to 6 decimal precision
* **Lock Currencies** - Prevent user changes
* **Language** - 78 languages including English, Spanish, French, German, Italian, Portuguese, Russian, Japanese, Korean, Chinese, Arabic, Hindi, Thai, Vietnamese, Turkish, Polish, Dutch, Swedish, and many more

= Usage =

**Gutenberg Block:**
Search for "Currency Converter" in the block inserter and customize in the sidebar.

**Shortcode:**
`[currencywiki_converter]`

**Short Alias:**
`[currencywiki]`

**With Options:**
`[currencywiki_converter style="compact" theme="light" from="USD" to="EUR" amount="100"]`

**All Shortcode Attributes:**

* `style` - Widget style (mini, square, tall, inline, compact, mini-chart, multi-expandable, multi-fixed, rates-compact, rates-viewer, rates-viewer-compact, split, card, pocket, rate-list, bar)
* `theme` - Theme (auto, light, dark)
* `accent` - Accent color hex without # (2563eb, 059669, 7c3aed, dc2626, ea580c, 475569)
* `from` - Source currency code (USD, EUR, GBP, etc.)
* `to` - Target currency code
* `amount` - Default amount
* `lang` - Language code - 78 supported (en, es, fr, de, it, pt, pt-br, ru, ja, ko, zh, zh-tw, ar, hi, th, vi, tr, pl, nl, sv, and more)
* `flags` - Show flags (1/0)
* `labels` - Show labels (1/0)
* `swap` - Show swap button (1/0)
* `branding` - Show branding (1/0)
* `lock` - Lock currency selection (1/0)
* `format` - Number format (auto, en-US, de-DE, fr-FR, de-CH)
* `decimals` - Decimal places (0-6)

**Colour styles only** (split, card, pocket, rate-list, bar):

* `bg` - Background color hex without # (for example 12284b)
* `text` - Text color hex without #, or auto (default) to pick dark or white text
* `radius` - Corner rounding in pixels, 0-24 (default 12)
* `font` - sans, serif, rounded, or site to use your theme's font
* `shadow` - Shadow (1/0)
* `border` - Border (1/0)
* `gradient` - Gradient background, card and rate-list only (1/0)

Example: `[currencywiki_converter style="split" bg="12284b" accent="ffc23d"]`

== External services ==

This plugin relies on an external service to render the widget and to supply live exchange rates: **Currency.Wiki**, operated by CurrencyWiki Technologies LLC.

**What the service is and what it is used for**

The widget is drawn by a small JavaScript embed hosted at `widget.currency.wiki`. Live exchange rates (and, for the chart styles, historical data) are read from `api.currency.wiki`, and currency flag images are loaded from `cdn.currency.wiki`. The plugin does not bundle the widget, the rates, or the flag images; it builds an embed URL and loads them from the service. This is what keeps the plugin small and lets exchange rates stay current without a plugin update.

**What data is sent, and when**

* **On every page view where the widget is displayed**, the visitor's browser loads the widget from `https://widget.currency.wiki/v3/` — either the `script.js` injector or the `/v3/embed` iframe, depending on the embed method you chose. To show live numbers it then requests current rates, and for chart styles historical data, from `https://api.currency.wiki`, and flag images from `https://cdn.currency.wiki/flags/`. These requests carry the display settings you configured — currency pair, amount, style, theme, accent color, language, and similar display options — as URL parameters. As with any web request, the visitor's IP address and user agent are visible to the server.
* **No personal data is collected, and no cookies are set.** Exchange rates and flags are public reference data; nothing about your visitor is sent beyond the ordinary contents of an HTTP request.
* **Optional uninstall survey.** When you click Deactivate on the Plugins screen, a short optional form asks why. Only if you click "Send and deactivate" does the plugin send a request to `https://currency.wiki/api/wp-plugin/feedback` containing: the reason you picked, any text you typed, the plugin version, the WordPress version, your site language, how many days the plugin was installed, and whether the converter was on your site. It does not send your site address, email or any personal details. Clicking "Skip and deactivate" sends nothing.
* **In the WordPress admin**, live previews are loaded from `https://widget.currency.wiki/v3/embed` (flagged `preview=1` so they are not counted as a site using the widget) on three screens: the setup screen shown after activation, the settings dashboard, which shows a live preview and an "All Widget Styles" gallery, and the block editor, which previews the block as you configure it. These send the same display settings listed above; no personal data is sent from the admin.

**Terms and privacy**

* Terms of Service: https://currency.wiki/terms-of-service
* Privacy Policy: https://currency.wiki/privacy-policy

== Installation ==

1. Install the plugin from Plugins → Add New, or upload the `currency-converter-widget` folder to `/wp-content/plugins/`
2. Activate it. A short setup screen opens: pick a style, match the colors to your site, and choose where the converter appears (a floating button, below your blog posts, or a widget area)
3. Change anything later under Currency Kit in the admin menu
4. To place it on a specific page, use the Currency Converter block or the `[currencywiki_converter]` shortcode

== Frequently Asked Questions ==

= Is this widget free? =

Yes! The widget is completely free to use with full functionality.

= How often are rates updated? =

Exchange rates are updated frequently from reliable financial data sources.

= Can I use multiple widgets on one page? =

Yes, you can add as many currency converter widgets as needed.

= Does it work with page builders? =

Yes! Use the shortcode [currencywiki_converter] or [currencywiki] in any page builder.

= Is the widget GDPR compliant? =

The widget does not collect any personal user data. It only fetches exchange rates.

= Can I disable the branding? =

You can disable the clickable link, but the branding text is always shown.

* **Settings**: Toggle "Branding Link" off
* **Shortcode**: `brandinglink="0"` (shows text only, no link)

== Screenshots ==

1. Widget Compact Style - Light Theme
2. Widget Mini Chart Style - With historical data
3. Multi Currency Converter
4. Admin Settings Dashboard
5. Gutenberg Block Editor - Block Selection
6. Gutenberg Block Editor - Settings Panel

== Changelog ==

= 4.4.2 =
* New: On block themes, setup and settings explain how to add the converter to your sidebar or footer, with a button that opens the Site Editor
* Fixed: The floating button preview now fits the widget exactly for every style, with no empty space under the classic styles
* Fixed: Spacing between the color hints and the swatches on the setup screen
* Fixed: Translations now use the block's own name, as shown in the block editor

= 4.4.1 =
* Improved: The setup screen lists the five new color styles first, marked New
* Improved: Picking a new color style in setup now lets you choose its background color, and an accent that goes with it is picked for you
* Improved: Ticking "Floating button" in setup shows how the button and converter will look on your pages
* Fixed: Iframe embeds no longer show a white box around the widget on sites with a dark color scheme

= 4.4.0 =
* New: Five styles that use your site's own colors - Split, Classic Card, Pocket Table (rate, 30-day chart and a table of common amounts), Rate List and Inline Bar
* New: Pick the background and text color as well as the accent, with swatches from your theme's color palette; borders, softer text and button text are worked out so everything stays readable
* New: Corner rounding, font (including your theme's own font), shadow, border and gradient options for these styles
* The new styles show currency symbols instead of flag images, and switching currencies needs no extra requests
* New: Picking a background also picks an accent color that goes with it (from your theme's palette when it has one); an accent you chose yourself is kept as long as it stays readable
* New: Floating button position sliders - move it up or in from the corner, so it doesn't cover a chat button or cookie banner
* New: Live preview of the floating button under "Where it appears" - click it to try the converter
* Improved: With the new styles, the floating button opens the converter itself, with no extra frame, and the button turns into a close button
* Improved: The floating button's icon switches to dark on light accent colors so it stays visible
* Fixed: The settings screens and block editor now appear in your site's language. Translations for 77 languages are included and complete
* Changed: The review request now waits until the converter has been on your site for a week, and appears on the Dashboard and Plugins screens as well as the settings page. It is easy to dismiss and never shows again after you answer
* Gutenberg block and shortcode support all of the new options

= 4.3.1 =
* Fixed: The "converter isn’t on your site yet" reminder no longer appears on sites that show the converter through pasted embed code, Insert Headers and Footers, Oxygen, Breakdance, or Bricks header and footer templates

= 4.3.0 =
* Added: Setup screen after activation — pick a style, match your theme's colors, and choose where the converter appears, with a live preview
* Added: One-click placement — a floating converter button on every page, the converter below every blog post, or in a widget area. Change it any time under "Where it appears"
* Added: Accent color suggestions taken from your theme's own color palette
* Added: A reminder on the Dashboard and Plugins screens if the converter isn't on your site yet
* Added: Optional one-question survey when you deactivate the plugin (nothing is sent unless you choose to send it)
* Improved: The floating button loads the converter only when a visitor opens it, so it adds nothing to page load
* Improved: The plugin no longer writes to the database on every page view that shows the widget

= 4.2.0 =
* Added: "All Widget Styles" live gallery on the settings dashboard — every style rendered with live rates, each shown in a different accent color so you can see all eleven at a glance and copy the shortcode for the one you want

= 4.1.2 =
* Fixed: Smoother live preview in the admin when switching widget styles (no more resize flicker)

= 4.1.1 =
* Fixed: Block editor preview now displays the widget at its true size (removed the extra empty space below the widget)

= 4.1.0 =
* Added: Custom accent color — choose any hex color in addition to the preset swatches, in both the Advanced Builder and the WordPress dashboard
* Improved: Generated shortcode now carries your accent color when it differs from the default

= 4.0.1 =
* Fixed: Embed code now properly reflects all settings changes (theme, accent color, style, size, decimals)
* Fixed: Currency flag images now display correctly in admin dashboard currency pills
* Fixed: Multi-Expandable base currency dropdown now syncs with Add Currency Dropdown setting
* Fixed: Widget flags no longer show blank for currencies outside the dropdown preset

= 4.0.0 =
* Complete rebuild with new modern widget engine
* Added 11 beautiful widget styles
* Added native Gutenberg block support
* Added multi-language support (78 languages)
* Added historical rate charts
* Added number format options
* Added decimal precision control
* New admin dashboard with live preview
* Performance improvements
* Backwards compatible with legacy [currency_bcc] shortcode
* Backwards compatible with legacy sidebar widget

= 3.0.3 =
* Bug fixes and improvements

= 2.0.0 =
* Added dark mode support
* Added more currency options
* Improved mobile responsiveness

= 1.0.0 =
* Initial release

== Upgrade Notice ==

= 4.4.2 =
Shows how to add the converter to a sidebar or footer on block themes, and fixes the floating button preview.

= 4.4.1 =
Setup now offers background colors for the new color styles and previews the floating button.

= 4.4.0 =
Adds five converter styles that take your site's own colors, floating button position controls, and complete translations of the settings screens in 77 languages.

= 4.3.1 =
Fixes a reminder that could wrongly say the converter isn’t on your site when it was added with embed code or a page builder.

= 4.3.0 =
Adds a setup screen and one-click placement: a floating converter button, below every blog post, or in a widget area.

= 4.2.0 =
Adds an "All Widget Styles" live gallery to the settings dashboard so you can preview every style at once.

= 4.0.0 =
Major update with completely redesigned widgets, Gutenberg block support, and many new features. Your existing widgets will continue to work - backwards compatibility included!
