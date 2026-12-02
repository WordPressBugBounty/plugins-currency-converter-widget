<?php
/**
 * First-run setup screen: style, look, and where the converter appears.
 *
 * Included from Currency_Wiki_Converter::render_admin_page(), so $this is the plugin.
 *
 * @package Currency_Wiki_Converter
 */

if (!defined('ABSPATH')) {
    exit;
}

$cwc_data = $this->get_setup_data();
$cwc_saved = get_option('cwc_widget_options', []);
$cwc_opts = array_merge($cwc_data['defaults'], is_array($cwc_saved) ? $cwc_saved : []);
$cwc_placement = CWC_Onboarding::get_placement();
$cwc_sidebars = CWC_Onboarding::get_sidebars();
$cwc_palette = CWC_Onboarding::get_theme_palette();
$cwc_start = isset($_GET['step']) ? max(1, min(3, (int) $_GET['step'])) : 1;

$cwc_accents = [
    '2563eb' => __('Blue', 'currency-converter-widget'),
    '7c3aed' => __('Purple', 'currency-converter-widget'),
    '059669' => __('Green', 'currency-converter-widget'),
    'ea580c' => __('Orange', 'currency-converter-widget'),
    'dc2626' => __('Red', 'currency-converter-widget'),
    'db2777' => __('Pink', 'currency-converter-widget'),
    '475569' => __('Slate', 'currency-converter-widget'),
];
// Theme colors first: they are the ones most likely to match the site.
$cwc_all_accents = $cwc_palette + $cwc_accents;
$cwc_accent = strtolower((string) $cwc_opts['accent']);
$cwc_accent_known = isset($cwc_all_accents[$cwc_accent]);

// Background swatches for the colour styles: the theme's own colors first, then a few presets.
$cwc_site_colors = CWC_Onboarding::get_theme_colors();
$cwc_bg_presets = [
    'ffffff' => __('Light', 'currency-converter-widget'),
    'f6f1e7' => '#F6F1E7',
    '14213d' => '#14213D',
    '0f3d2e' => '#0F3D2E',
    '141b24' => __('Dark', 'currency-converter-widget'),
];
$cwc_all_bgs = $cwc_site_colors + $cwc_bg_presets;
$cwc_bg = preg_match('/^[0-9a-f]{6}$/', strtolower((string) ($cwc_opts['bg'] ?? ''))) ? strtolower($cwc_opts['bg']) : '';
if ($cwc_bg === '') {
    $cwc_bg = $cwc_opts['theme'] === 'dark' ? '141b24' : 'ffffff';
}
$cwc_bg_known = isset($cwc_all_bgs[$cwc_bg]);

// New colour styles first, then the classic styles, most-used first.
$cwc_new_styles = Currency_Wiki_Converter::DESIGN_STYLES;
$cwc_style_order = ['split', 'card', 'pocket', 'rate-list', 'bar', 'compact','mini', 'square', 'inline', 'mini-chart', 'multi-fixed', 'multi-expandable', 'tall', 'rates-compact', 'rates-viewer', 'rates-viewer-compact'];
$cwc_styles = [];
foreach ($cwc_style_order as $cwc_key) {
    if (isset($cwc_data['styles'][$cwc_key])) {
        $cwc_styles[$cwc_key] = $cwc_data['styles'][$cwc_key];
    }
}
$cwc_styles += $cwc_data['styles'];
?>
<div class="wrap cwc-admin-wrap cwc-setup" data-start-step="<?php echo esc_attr($cwc_start); ?>">
    <h1 class="screen-reader-text"><?php esc_html_e('Set up your currency converter', 'currency-converter-widget'); ?></h1>

    <div class="cwc-setup-head">
        <div>
            <p class="cwc-setup-kicker"><?php esc_html_e('Currency Converter Widget', 'currency-converter-widget'); ?></p>
            <h2 class="cwc-setup-title"><?php esc_html_e('Set up your converter in three steps', 'currency-converter-widget'); ?></h2>
        </div>
        <ol class="cwc-setup-steps" aria-label="<?php esc_attr_e('Setup progress', 'currency-converter-widget'); ?>">
            <li data-step-label="1"><span>1</span> <?php esc_html_e('Style', 'currency-converter-widget'); ?></li>
            <li data-step-label="2"><span>2</span> <?php esc_html_e('Look', 'currency-converter-widget'); ?></li>
            <li data-step-label="3"><span>3</span> <?php esc_html_e('Where it appears', 'currency-converter-widget'); ?></li>
        </ol>
    </div>

    <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" class="cwc-setup-form" id="cwc-setup-form">
        <input type="hidden" name="action" value="cwc_finish_setup">
        <?php wp_nonce_field('cwc_finish_setup'); ?>

        <div class="cwc-setup-layout">
            <div class="cwc-setup-main">

                <!-- Step 1: style -->
                <section class="cwc-setup-step" data-step="1">
                    <h3><?php esc_html_e('Pick a style', 'currency-converter-widget'); ?></h3>
                    <p class="cwc-setup-lead"><?php esc_html_e('You can change this at any time. The live preview shows your choice with real rates.', 'currency-converter-widget'); ?></p>
                    <div class="cwc-setup-styles">
                        <?php foreach ($cwc_styles as $cwc_key => $cwc_style) : ?>
                            <label class="cwc-setup-style">
                                <input type="radio" name="style" value="<?php echo esc_attr($cwc_key); ?>" <?php checked($cwc_opts['style'], $cwc_key); ?>>
                                <span class="cwc-setup-style-name"><?php echo esc_html($cwc_style['name']); ?><?php if (in_array($cwc_key, $cwc_new_styles, true)) : ?> <span class="cwc-setup-style-new"><?php esc_html_e('New', 'currency-converter-widget'); ?></span><?php endif; ?></span>
                                <span class="cwc-setup-style-desc"><?php echo esc_html($cwc_style['description']); ?></span>
                            </label>
                        <?php endforeach; ?>
                    </div>
                </section>

                <!-- Step 2: look -->
                <section class="cwc-setup-step" data-step="2">
                    <h3><?php esc_html_e('Match it to your site', 'currency-converter-widget'); ?></h3>

                    <fieldset class="cwc-setup-field" data-design-only>
                        <legend><?php esc_html_e('Background', 'currency-converter-widget'); ?></legend>
                        <?php if ($cwc_site_colors) : ?>
                            <p class="cwc-setup-hint"><?php esc_html_e('Colors from your theme', 'currency-converter-widget'); ?></p>
                        <?php endif; ?>
                        <div class="cwc-setup-swatches cwc-setup-bgs">
                            <?php foreach ($cwc_all_bgs as $cwc_hex => $cwc_name) : ?>
                                <label class="cwc-setup-swatch cwc-setup-swatch--bg<?php echo isset($cwc_site_colors[$cwc_hex]) ? ' is-theme' : ''; ?>" style="--swatch:#<?php echo esc_attr($cwc_hex); ?>" title="<?php echo esc_attr($cwc_name); ?>">
                                    <input type="radio" name="bg" value="<?php echo esc_attr($cwc_hex); ?>" <?php checked($cwc_bg, $cwc_hex); ?>>
                                    <span class="screen-reader-text"><?php echo esc_html($cwc_name); ?></span>
                                </label>
                            <?php endforeach; ?>
                            <label class="cwc-setup-swatch cwc-setup-swatch--bg cwc-setup-swatch--custom" title="<?php esc_attr_e('Custom color', 'currency-converter-widget'); ?>" style="--swatch:#<?php echo esc_attr($cwc_bg_known ? 'ffffff' : $cwc_bg); ?>">
                                <input type="radio" name="bg" value="<?php echo esc_attr($cwc_bg_known ? '' : $cwc_bg); ?>" class="cwc-setup-bg-radio" <?php checked(!$cwc_bg_known); ?>>
                                <input type="color" class="cwc-setup-bg-picker" value="#<?php echo esc_attr($cwc_bg_known ? 'ffffff' : $cwc_bg); ?>" aria-label="<?php esc_attr_e('Custom color', 'currency-converter-widget'); ?>">
                            </label>
                        </div>
                        <p class="cwc-setup-hint"><?php esc_html_e('Picking a background also picks an accent that goes with it. You can still change the accent below.', 'currency-converter-widget'); ?></p>
                    </fieldset>

                    <fieldset class="cwc-setup-field" data-classic-only>
                        <legend><?php esc_html_e('Background', 'currency-converter-widget'); ?></legend>
                        <div class="cwc-setup-segmented">
                            <label><input type="radio" name="theme" value="auto" <?php checked($cwc_opts['theme'], 'auto'); ?>> <?php esc_html_e('Follow visitor’s device', 'currency-converter-widget'); ?></label>
                            <label><input type="radio" name="theme" value="light" <?php checked($cwc_opts['theme'], 'light'); ?>> <?php esc_html_e('Light', 'currency-converter-widget'); ?></label>
                            <label><input type="radio" name="theme" value="dark" <?php checked($cwc_opts['theme'], 'dark'); ?>> <?php esc_html_e('Dark', 'currency-converter-widget'); ?></label>
                        </div>
                    </fieldset>

                    <fieldset class="cwc-setup-field">
                        <legend><?php esc_html_e('Accent color', 'currency-converter-widget'); ?></legend>
                        <?php if ($cwc_palette) : ?>
                            <p class="cwc-setup-hint"><?php esc_html_e('The first colors come from your theme.', 'currency-converter-widget'); ?></p>
                        <?php endif; ?>
                        <div class="cwc-setup-swatches">
                            <?php foreach ($cwc_all_accents as $cwc_hex => $cwc_name) : ?>
                                <label class="cwc-setup-swatch<?php echo isset($cwc_palette[$cwc_hex]) ? ' is-theme' : ''; ?>" style="--swatch:#<?php echo esc_attr($cwc_hex); ?>" title="<?php echo esc_attr($cwc_name); ?>">
                                    <input type="radio" name="accent" value="<?php echo esc_attr($cwc_hex); ?>" <?php checked($cwc_accent, $cwc_hex); ?>>
                                    <span class="screen-reader-text"><?php echo esc_html($cwc_name); ?></span>
                                </label>
                            <?php endforeach; ?>
                            <label class="cwc-setup-swatch cwc-setup-swatch--custom" title="<?php esc_attr_e('Custom color', 'currency-converter-widget'); ?>" style="--swatch:#<?php echo esc_attr($cwc_accent_known ? '2563eb' : $cwc_accent); ?>">
                                <input type="radio" name="accent" value="<?php echo esc_attr($cwc_accent_known ? '' : $cwc_accent); ?>" class="cwc-setup-custom-radio" <?php checked(!$cwc_accent_known); ?>>
                                <input type="color" class="cwc-setup-custom-picker" value="#<?php echo esc_attr($cwc_accent_known ? '2563eb' : $cwc_accent); ?>" aria-label="<?php esc_attr_e('Custom color', 'currency-converter-widget'); ?>">
                            </label>
                        </div>
                    </fieldset>

                    <div class="cwc-setup-field cwc-setup-pair">
                        <label>
                            <span><?php esc_html_e('Convert from', 'currency-converter-widget'); ?></span>
                            <select name="from">
                                <?php foreach ($cwc_data['currencies'] as $cwc_cur) : ?>
                                    <option value="<?php echo esc_attr($cwc_cur['iso']); ?>" <?php selected($cwc_opts['from'], $cwc_cur['iso']); ?>><?php echo esc_html($cwc_cur['iso'] . ' – ' . $cwc_cur['name']); ?></option>
                                <?php endforeach; ?>
                            </select>
                        </label>
                        <label>
                            <span><?php esc_html_e('Convert to', 'currency-converter-widget'); ?></span>
                            <select name="to">
                                <?php foreach ($cwc_data['currencies'] as $cwc_cur) : ?>
                                    <option value="<?php echo esc_attr($cwc_cur['iso']); ?>" <?php selected($cwc_opts['to'], $cwc_cur['iso']); ?>><?php echo esc_html($cwc_cur['iso'] . ' – ' . $cwc_cur['name']); ?></option>
                                <?php endforeach; ?>
                            </select>
                        </label>
                    </div>
                    <p class="cwc-setup-hint"><?php esc_html_e('Visitors can still pick any of 170+ currencies. More options (language, number format, chart period) are on the settings page.', 'currency-converter-widget'); ?></p>
                </section>

                <!-- Step 3: placement -->
                <section class="cwc-setup-step" data-step="3">
                    <h3><?php esc_html_e('Where should it appear?', 'currency-converter-widget'); ?></h3>
                    <p class="cwc-setup-lead"><?php esc_html_e('Pick one or more. You can turn these off later on the settings page.', 'currency-converter-widget'); ?></p>

                    <div class="cwc-setup-places">
                        <div class="cwc-setup-place">
                            <label class="cwc-setup-place-toggle">
                                <input type="checkbox" name="floating" value="1" <?php checked(!empty($cwc_placement['floating'])); ?>>
                                <span>
                                    <strong><?php esc_html_e('Floating button on every page', 'currency-converter-widget'); ?></strong>
                                    <small><?php esc_html_e('A small round button in the corner. Visitors tap it to open the converter.', 'currency-converter-widget'); ?></small>
                                </span>
                            </label>
                            <div class="cwc-setup-place-extra">
                                <label><input type="radio" name="floating_side" value="right" <?php checked($cwc_placement['floating_side'], 'right'); ?>> <?php esc_html_e('Bottom right', 'currency-converter-widget'); ?></label>
                                <label><input type="radio" name="floating_side" value="left" <?php checked($cwc_placement['floating_side'], 'left'); ?>> <?php esc_html_e('Bottom left', 'currency-converter-widget'); ?></label>
                            </div>
                        </div>

                        <div class="cwc-setup-place">
                            <label class="cwc-setup-place-toggle">
                                <input type="checkbox" name="after_content" value="1" <?php checked(!empty($cwc_placement['after_content'])); ?>>
                                <span>
                                    <strong><?php esc_html_e('Below every blog post', 'currency-converter-widget'); ?></strong>
                                    <small><?php esc_html_e('Shown at the end of the post text. Posts that already include the converter are skipped.', 'currency-converter-widget'); ?></small>
                                </span>
                            </label>
                            <div class="cwc-setup-place-extra">
                                <label><input type="radio" name="after_content_types" value="post" <?php checked($cwc_placement['after_content_types'], 'post'); ?>> <?php esc_html_e('Posts only', 'currency-converter-widget'); ?></label>
                                <label><input type="radio" name="after_content_types" value="post_page" <?php checked($cwc_placement['after_content_types'], 'post_page'); ?>> <?php esc_html_e('Posts and pages', 'currency-converter-widget'); ?></label>
                            </div>
                        </div>

                        <?php if ($cwc_sidebars) : ?>
                            <div class="cwc-setup-place">
                                <label class="cwc-setup-place-toggle cwc-setup-place-toggle--select">
                                    <span>
                                        <strong><?php esc_html_e('In a widget area', 'currency-converter-widget'); ?></strong>
                                        <small><?php esc_html_e('Adds it once to the area you choose, such as your sidebar or footer.', 'currency-converter-widget'); ?></small>
                                    </span>
                                </label>
                                <div class="cwc-setup-place-extra">
                                    <select name="sidebar" aria-label="<?php esc_attr_e('Widget area', 'currency-converter-widget'); ?>">
                                        <option value=""><?php esc_html_e('Don’t add to a widget area', 'currency-converter-widget'); ?></option>
                                        <?php foreach ($cwc_sidebars as $cwc_sid => $cwc_sname) : ?>
                                            <option value="<?php echo esc_attr($cwc_sid); ?>"><?php echo esc_html($cwc_sname); ?></option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>
                            </div>
                        <?php elseif (CWC_Onboarding::needs_site_editor_hint()) : ?>
                            <div class="cwc-setup-place cwc-setup-place--manual">
                                <strong><?php esc_html_e('In a sidebar or footer', 'currency-converter-widget'); ?></strong>
                                <small><?php esc_html_e('Your theme builds its sidebar and footer in the Site Editor. Open it, choose the footer or the template that has a sidebar, and add the “Currency Converter” block.', 'currency-converter-widget'); ?></small>
                                <div class="cwc-setup-code">
                                    <a class="button button-small" href="<?php echo esc_url(admin_url('site-editor.php')); ?>" target="_blank" rel="noopener"><?php esc_html_e('Open the Site Editor', 'currency-converter-widget'); ?></a>
                                </div>
                            </div>
                        <?php endif; ?>

                        <div class="cwc-setup-place cwc-setup-place--manual">
                            <strong><?php esc_html_e('On a specific page', 'currency-converter-widget'); ?></strong>
                            <small><?php esc_html_e('In the editor, add the “Currency Converter” block, or paste this shortcode:', 'currency-converter-widget'); ?></small>
                            <div class="cwc-setup-code">
                                <code id="cwc-setup-shortcode">[currencywiki_converter]</code>
                                <button type="button" class="button button-small" data-copy="#cwc-setup-shortcode"><?php esc_html_e('Copy', 'currency-converter-widget'); ?></button>
                            </div>
                        </div>
                    </div>
                </section>

                <div class="cwc-setup-nav">
                    <a class="cwc-setup-skip" href="<?php echo esc_url(wp_nonce_url(admin_url('admin-post.php?action=cwc_finish_setup&skip=1'), 'cwc_finish_setup')); ?>"><?php esc_html_e('Skip setup', 'currency-converter-widget'); ?></a>
                    <div class="cwc-setup-nav-buttons">
                        <button type="button" class="button button-large cwc-setup-back"><?php esc_html_e('Back', 'currency-converter-widget'); ?></button>
                        <button type="button" class="button button-primary button-large cwc-setup-next"><?php esc_html_e('Next', 'currency-converter-widget'); ?></button>
                        <button type="submit" class="button button-primary button-large cwc-setup-finish"><?php esc_html_e('Finish setup', 'currency-converter-widget'); ?></button>
                    </div>
                </div>
            </div>

            <aside class="cwc-setup-preview" aria-label="<?php esc_attr_e('Live preview', 'currency-converter-widget'); ?>">
                <p class="cwc-setup-preview-label"><?php esc_html_e('Live preview', 'currency-converter-widget'); ?></p>
                <div class="cwc-setup-preview-frame">
                    <iframe id="cwc-setup-iframe" title="<?php esc_attr_e('Widget preview', 'currency-converter-widget'); ?>" src="about:blank" scrolling="no" loading="eager" data-lang="<?php echo esc_attr($cwc_opts['language']); ?>"></iframe>
                </div>
                <div class="cwc-float-preview cwc-setup-float" id="cwc-setup-float" hidden>
                    <div class="cwc-float-preview-frame">
                        <div class="cwc-float-preview-page" aria-hidden="true">
                            <span class="cwc-fp-bar"></span>
                            <span class="cwc-fp-title"></span>
                            <span class="cwc-fp-line"></span>
                            <span class="cwc-fp-line"></span>
                            <span class="cwc-fp-line cwc-fp-short"></span>
                            <span class="cwc-fp-block"></span>
                            <span class="cwc-fp-line"></span>
                            <span class="cwc-fp-line cwc-fp-short"></span>
                        </div>
                        <div class="cwc-float-preview-panel" hidden>
                            <button type="button" class="cwc-float-preview-close" aria-label="<?php esc_attr_e('Close currency converter', 'currency-converter-widget'); ?>">&times;</button>
                            <iframe title="<?php esc_attr_e('Currency converter', 'currency-converter-widget'); ?>" scrolling="no"></iframe>
                        </div>
                        <button type="button" class="cwc-float-preview-btn" aria-expanded="false" aria-label="<?php esc_attr_e('Open currency converter', 'currency-converter-widget'); ?>">
                            <svg class="cwc-fp-icon-open" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 7h11l-3-3M17 17H6l3 3"/></svg>
                            <svg class="cwc-fp-icon-close" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>
                        </button>
                    </div>
                    <small><?php esc_html_e('Preview of the button on your pages. Click it to try the converter.', 'currency-converter-widget'); ?></small>
                </div>
            </aside>
        </div>
    </form>
</div>
