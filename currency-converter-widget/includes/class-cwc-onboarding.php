<?php
/**
 * First-run setup, one-click placement, the "not on your site yet" reminder,
 * and the optional uninstall survey.
 *
 * @package Currency_Wiki_Converter
 */

if (!defined('ABSPATH')) {
    exit;
}

class CWC_Onboarding {

    const PAGE = 'currency-converter-widget-kit';
    const FEEDBACK_URL = 'https://currency.wiki/api/wp-plugin/feedback';
    // Renamed in 4.3.1 so results cached by 4.3.0's narrower scan are ignored.
    const SCAN_CACHE = 'cwc_placed_scan_v2';

    /** @var Currency_Wiki_Converter */
    private static $plugin;

    public static function init($plugin) {
        self::$plugin = $plugin;

        add_filter('the_content', [__CLASS__, 'append_after_content'], 20);
        add_action('wp_enqueue_scripts', [__CLASS__, 'enqueue_floating_assets']);
        add_action('wp_footer', [__CLASS__, 'render_floating']);
        add_action('save_post', [__CLASS__, 'clear_placed_cache']);

        if (is_admin()) {
            add_action('admin_init', [__CLASS__, 'maybe_redirect_to_setup']);
            add_action('admin_post_cwc_finish_setup', [__CLASS__, 'handle_finish_setup']);
            add_action('admin_post_cwc_save_placement', [__CLASS__, 'handle_save_placement']);
            add_action('admin_post_cwc_dismiss_unplaced', [__CLASS__, 'handle_dismiss_unplaced']);
            add_action('admin_post_cwc_review', [__CLASS__, 'handle_review_action']);
            add_action('admin_notices', [__CLASS__, 'render_admin_notices']);
            add_action('admin_enqueue_scripts', [__CLASS__, 'enqueue_deactivation_assets']);
            add_action('wp_ajax_cwc_deactivation_feedback', [__CLASS__, 'ajax_deactivation_feedback']);
        }
    }

    /* ---------------------------------------------------------------------
     * Placement settings
     * ------------------------------------------------------------------- */

    public static function get_placement() {
        $saved = get_option('cwc_placement', []);
        return wp_parse_args(is_array($saved) ? $saved : [], [
            'floating' => false,
            'floating_side' => 'right',
            'floating_offset_y' => 20,
            'floating_offset_x' => 20,
            'after_content' => false,
            'after_content_types' => 'post',
        ]);
    }

    /**
     * A posted offset in px, clamped; forms without the slider (the setup screen) keep the saved value.
     */
    private static function offset_from_request($key, $max) {
        if (!isset($_POST[$key])) {
            $saved = self::get_placement();
            return max(0, min($max, (int) $saved[$key]));
        }
        return max(0, min($max, (int) wp_unslash($_POST[$key])));
    }

    private static function placement_from_request() {
        return [
            'floating' => !empty($_POST['floating']),
            'floating_side' => (isset($_POST['floating_side']) && $_POST['floating_side'] === 'left') ? 'left' : 'right',
            'floating_offset_y' => self::offset_from_request('floating_offset_y', 300),
            'floating_offset_x' => self::offset_from_request('floating_offset_x', 200),
            'after_content' => !empty($_POST['after_content']),
            'after_content_types' => (isset($_POST['after_content_types']) && $_POST['after_content_types'] === 'post_page') ? 'post_page' : 'post',
        ];
    }

    /**
     * Widget areas the setup screen can add the converter to. Block themes
     * have no classic widget areas, so this is empty for them.
     */
    /**
     * Block themes have no widget areas: the sidebar and footer are edited in the Site Editor.
     */
    public static function needs_site_editor_hint() {
        return function_exists('wp_is_block_theme') && wp_is_block_theme() && current_user_can('edit_theme_options');
    }

    public static function get_sidebars() {
        global $wp_registered_sidebars;
        if (function_exists('wp_is_block_theme') && wp_is_block_theme()) {
            return [];
        }
        $out = [];
        foreach ((array) $wp_registered_sidebars as $id => $sidebar) {
            if ($id === 'wp_inactive_widgets') {
                continue;
            }
            $out[$id] = !empty($sidebar['name']) ? $sidebar['name'] : $id;
        }
        return $out;
    }

    /**
     * Append a shortcode block, which renders with the dashboard settings, to a widget area.
     */
    private static function add_to_sidebar($sidebar_id) {
        $sidebars = self::get_sidebars();
        if (!isset($sidebars[$sidebar_id])) {
            return false;
        }

        $blocks = get_option('widget_block', []);
        if (!is_array($blocks)) {
            $blocks = [];
        }
        $numbers = array_filter(array_keys($blocks), 'is_int');
        $next = $numbers ? max($numbers) + 1 : 2;
        $blocks[$next] = ['content' => '<!-- wp:shortcode -->[currencywiki_converter]<!-- /wp:shortcode -->'];
        $blocks['_multiwidget'] = 1;
        update_option('widget_block', $blocks);

        $areas = get_option('sidebars_widgets', []);
        if (!is_array($areas)) {
            $areas = [];
        }
        if (!isset($areas[$sidebar_id]) || !is_array($areas[$sidebar_id])) {
            $areas[$sidebar_id] = [];
        }
        $areas[$sidebar_id][] = 'block-' . $next;
        update_option('sidebars_widgets', $areas);

        return true;
    }

    /* ---------------------------------------------------------------------
     * Front end: below posts and floating button
     * ------------------------------------------------------------------- */

    public static function append_after_content($content) {
        $placement = self::get_placement();
        if (empty($placement['after_content']) || is_admin() || is_feed()) {
            return $content;
        }

        static $done = false;
        $types = $placement['after_content_types'] === 'post_page' ? ['post', 'page'] : ['post'];
        if ($done || !is_singular($types) || !is_main_query() || doing_action('wp_head')) {
            return $content;
        }
        // Only the page's own post. Classic themes run it inside the loop; block
        // themes before WordPress 6.4 render post content outside it.
        $in_loop = in_the_loop() || (function_exists('wp_is_block_theme') && wp_is_block_theme());
        if (!$in_loop || (int) get_the_ID() !== (int) get_queried_object_id()) {
            return $content;
        }

        // Skip posts that already contain the converter.
        $post = get_post();
        if ($post && (
            has_shortcode($post->post_content, 'currencywiki_converter') ||
            has_shortcode($post->post_content, 'currencywiki') ||
            has_block('currency-wiki/converter', $post)
        )) {
            return $content;
        }

        $done = true;
        return $content . '<div class="cwc-after-content">' . self::$plugin->render_shortcode([]) . '</div>';
    }

    public static function enqueue_floating_assets() {
        $placement = self::get_placement();
        if (empty($placement['floating'])) {
            return;
        }
        wp_enqueue_script('cwc-floating', CWC_PLUGIN_URL . 'assets/js/floating.js', [], CWC_VERSION, true);
    }

    public static function render_floating() {
        $placement = self::get_placement();
        if (empty($placement['floating']) || is_admin()) {
            return;
        }

        $options = get_option('cwc_widget_options', []);
        $accent = sanitize_hex_color_no_hash(is_array($options) && isset($options['accent']) ? $options['accent'] : '');
        if (!$accent) {
            $accent = '2563eb';
        }
        $side = $placement['floating_side'] === 'left' ? 'left' : 'right';
        $theme = is_array($options) && isset($options['theme']) && in_array($options['theme'], ['light', 'dark'], true) ? $options['theme'] : 'auto';
        $src = self::$plugin->get_saved_widget_script_url('cwc-float-box');

        // Icon colour that stays visible on any accent (a yellow accent needs dark arrows).
        $style = '--cwc-float-accent:#' . $accent . ';--cwc-float-icon:' . self::readable_on($accent)
            . ';--cwc-float-y:' . max(0, min(300, (int) $placement['floating_offset_y'])) . 'px'
            . ';--cwc-float-x:' . max(0, min(200, (int) $placement['floating_offset_x'])) . 'px';
        $classes = 'cwc-float cwc-float--' . $side . ' cwc-float--theme-' . $theme;

        // The colour styles are their own card: the popup is the widget itself, no frame around it.
        $saved_style = is_array($options) && isset($options['style']) ? $options['style'] : '';
        if (in_array($saved_style, Currency_Wiki_Converter::DESIGN_STYLES, true)) {
            $bg = sanitize_hex_color_no_hash(isset($options['bg']) ? (string) $options['bg'] : '');
            if (!$bg || strlen($bg) !== 6) {
                $bg = $theme === 'dark' ? '141b24' : 'ffffff';
            }
            $radius = isset($options['radius']) ? max(0, min(24, (int) $options['radius'])) : 12;
            $style .= ';--cwc-float-panel-bg:#' . $bg . ';--cwc-float-radius:' . $radius . 'px';
            $classes .= ' cwc-float--custom';
        }
        ?>
        <div class="<?php echo esc_attr($classes); ?>" style="<?php echo esc_attr($style); ?>" data-src="<?php echo esc_url($src); ?>">
            <div class="cwc-float-panel" id="cwc-float-panel" role="dialog" aria-label="<?php esc_attr_e('Currency converter', 'currency-converter-widget'); ?>" hidden>
                <button type="button" class="cwc-float-close" aria-label="<?php esc_attr_e('Close currency converter', 'currency-converter-widget'); ?>">&times;</button>
                <div id="cwc-float-box"></div>
            </div>
            <button type="button" class="cwc-float-btn" aria-expanded="false" aria-controls="cwc-float-panel" aria-label="<?php esc_attr_e('Open currency converter', 'currency-converter-widget'); ?>" data-label-open="<?php esc_attr_e('Open currency converter', 'currency-converter-widget'); ?>" data-label-close="<?php esc_attr_e('Close currency converter', 'currency-converter-widget'); ?>">
                <svg class="cwc-float-icon-open" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 7h11l-3-3M17 17H6l3 3"/></svg>
                <svg class="cwc-float-icon-close" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>
            </button>
        </div>
        <?php
    }

    /**
     * White or near-black, whichever reads better on the given 6-digit hex colour.
     */
    private static function readable_on($hex) {
        $hex = strlen((string) $hex) === 6 ? $hex : '2563eb';
        $channels = [hexdec(substr($hex, 0, 2)), hexdec(substr($hex, 2, 2)), hexdec(substr($hex, 4, 2))];
        $lin = array_map(function ($v) {
            $v /= 255;
            return $v <= 0.03928 ? $v / 12.92 : pow(($v + 0.055) / 1.055, 2.4);
        }, $channels);
        $lum = 0.2126 * $lin[0] + 0.7152 * $lin[1] + 0.0722 * $lin[2];
        $on_white = 1.05 / ($lum + 0.05);
        $on_dark = ($lum + 0.05) / 0.0574;
        return $on_white >= $on_dark ? '#ffffff' : '#0f1512';
    }

    /* ---------------------------------------------------------------------
     * Setup screen
     * ------------------------------------------------------------------- */

    public static function is_setup_request() {
        return is_admin()
            && isset($_GET['page'], $_GET['setup'])
            && $_GET['page'] === self::PAGE;
    }

    public static function setup_url($step = 1) {
        return admin_url('admin.php?page=' . self::PAGE . '&setup=1' . ($step > 1 ? '&step=' . (int) $step : ''));
    }

    public static function maybe_redirect_to_setup() {
        if (wp_doing_ajax() || wp_doing_cron() || (defined('WP_CLI') && WP_CLI)) {
            return;
        }
        if (!get_transient('cwc_activation_redirect')) {
            return;
        }
        delete_transient('cwc_activation_redirect');

        if (is_network_admin() || isset($_GET['activate-multi']) || !current_user_can('manage_options') || get_option('cwc_setup_done')) {
            return;
        }

        wp_safe_redirect(self::setup_url());
        exit;
    }

    public static function enqueue_setup_assets() {
        wp_enqueue_style('cwc-setup', CWC_PLUGIN_URL . 'assets/css/setup.css', ['cwc-admin-styles'], CWC_VERSION);
        wp_enqueue_script('cwc-setup', CWC_PLUGIN_URL . 'assets/js/setup.js', [], CWC_VERSION, true);
        wp_localize_script('cwc-setup', 'cwcSetup', [
            'previewUrl' => 'https://widget.currency.wiki/v3/embed',
            'copied' => __('Copied', 'currency-converter-widget'),
            'copy' => __('Copy', 'currency-converter-widget'),
        ]);
    }

    /**
     * Colors from the active theme's palette (block themes and classic themes
     * with theme.json), offered as background swatches for the colour styles.
     */
    public static function get_theme_colors() {
        if (!function_exists('wp_get_global_settings')) {
            return [];
        }
        $palette = wp_get_global_settings(['color', 'palette', 'theme']);
        if (!is_array($palette)) {
            return [];
        }
        $out = [];
        foreach ($palette as $entry) {
            $hex = isset($entry['color']) ? sanitize_hex_color($entry['color']) : '';
            if (!$hex) {
                continue;
            }
            if (strlen($hex) === 4) {
                $hex = '#' . $hex[1] . $hex[1] . $hex[2] . $hex[2] . $hex[3] . $hex[3];
            }
            $hex = strtolower(ltrim($hex, '#'));
            $out[$hex] = isset($entry['name']) ? $entry['name'] : '#' . $hex;
            if (count($out) >= 10) {
                break;
            }
        }
        return $out;
    }

    /**
     * Theme palette colors suited to being an accent (pale and near-black
     * colors are skipped because white text sits on the accent).
     */
    public static function get_theme_palette() {
        if (!function_exists('wp_get_global_settings')) {
            return [];
        }
        $palette = wp_get_global_settings(['color', 'palette', 'theme']);
        if (!is_array($palette)) {
            return [];
        }
        $out = [];
        foreach ($palette as $entry) {
            $hex = isset($entry['color']) ? sanitize_hex_color($entry['color']) : '';
            if (!$hex) {
                continue;
            }
            if (strlen($hex) === 4) {
                $hex = '#' . $hex[1] . $hex[1] . $hex[2] . $hex[2] . $hex[3] . $hex[3];
            }
            $hex = strtolower(ltrim($hex, '#'));
            // Pale and near-black colors make poor accents (white text sits on the accent); skip them.
            $r = hexdec(substr($hex, 0, 2));
            $g = hexdec(substr($hex, 2, 2));
            $b = hexdec(substr($hex, 4, 2));
            $lum = (0.299 * $r + 0.587 * $g + 0.114 * $b);
            if ($lum > 200 || $lum < 20) {
                continue;
            }
            $out[$hex] = isset($entry['name']) ? $entry['name'] : '#' . $hex;
            if (count($out) >= 8) {
                break;
            }
        }
        return $out;
    }

    public static function handle_finish_setup() {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('You do not have permission to do this.', 'currency-converter-widget'));
        }
        check_admin_referer('cwc_finish_setup');

        if (!empty($_GET['skip'])) {
            update_option('cwc_setup_done', time());
            wp_safe_redirect(admin_url('admin.php?page=' . self::PAGE));
            exit;
        }

        $data = self::$plugin->get_setup_data();

        $style = isset($_POST['style']) ? sanitize_key(wp_unslash($_POST['style'])) : 'compact';
        if (!isset($data['styles'][$style])) {
            $style = 'compact';
        }
        $theme = isset($_POST['theme']) ? sanitize_key(wp_unslash($_POST['theme'])) : 'auto';
        if (!in_array($theme, ['auto', 'light', 'dark'], true)) {
            $theme = 'auto';
        }
        $accent = isset($_POST['accent']) ? sanitize_hex_color_no_hash(ltrim(sanitize_text_field(wp_unslash($_POST['accent'])), '#')) : '';
        if (!$accent) {
            $accent = '2563eb';
        }
        $from = isset($_POST['from']) ? strtoupper(sanitize_text_field(wp_unslash($_POST['from']))) : 'USD';
        $to = isset($_POST['to']) ? strtoupper(sanitize_text_field(wp_unslash($_POST['to']))) : 'EUR';
        if (!preg_match('/^[A-Z]{3}$/', $from)) {
            $from = 'USD';
        }
        if (!preg_match('/^[A-Z]{3}$/', $to)) {
            $to = 'EUR';
        }

        $chosen = [
            'style' => $style,
            'theme' => $theme,
            'accent' => $accent,
            'from' => $from,
            'to' => $to,
            'size' => '',
            'custom_width' => '',
            'custom_height' => '',
        ];
        if (in_array($style, Currency_Wiki_Converter::DESIGN_STYLES, true)) {
            $bg = isset($_POST['bg']) ? sanitize_hex_color_no_hash(ltrim(sanitize_text_field(wp_unslash($_POST['bg'])), '#')) : '';
            if ($bg) {
                $chosen['bg'] = strtolower($bg);
                $chosen['text_color'] = 'auto';
            }
        }

        $options = get_option('cwc_widget_options', []);
        $options = array_merge($data['defaults'], is_array($options) ? $options : [], $chosen);
        update_option('cwc_widget_options', $options);

        update_option('cwc_placement', self::placement_from_request());

        $sidebar_added = false;
        if (!empty($_POST['sidebar'])) {
            $sidebar_added = self::add_to_sidebar(sanitize_text_field(wp_unslash($_POST['sidebar'])));
        }

        update_option('cwc_setup_done', time());
        self::clear_placed_cache();

        wp_safe_redirect(add_query_arg([
            'page' => self::PAGE,
            'cwc-setup-complete' => 1,
            'cwc-sidebar' => $sidebar_added ? 1 : 0,
        ], admin_url('admin.php')));
        exit;
    }

    public static function handle_save_placement() {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('You do not have permission to do this.', 'currency-converter-widget'));
        }
        check_admin_referer('cwc_save_placement');

        update_option('cwc_placement', self::placement_from_request());

        $sidebar_added = false;
        if (!empty($_POST['sidebar'])) {
            $sidebar_added = self::add_to_sidebar(sanitize_text_field(wp_unslash($_POST['sidebar'])));
        }
        self::clear_placed_cache();

        wp_safe_redirect(add_query_arg([
            'page' => self::PAGE,
            'cwc-placement-saved' => 1,
            'cwc-sidebar' => $sidebar_added ? 1 : 0,
        ], admin_url('admin.php')) . '#cwc-placement');
        exit;
    }

    /* ---------------------------------------------------------------------
     * "Not on your site yet" reminder
     * ------------------------------------------------------------------- */

    public static function clear_placed_cache() {
        delete_transient(self::SCAN_CACHE);
    }

    /**
     * Whether the converter appears anywhere on the site: a placement option,
     * a recorded front-end render, or the shortcode/block in content or widgets.
     */
    public static function is_placed() {
        $placement = self::get_placement();
        if (!empty($placement['floating']) || !empty($placement['after_content'])) {
            return true;
        }
        if ((int) get_option('cwc_usage_count', 0) > 0) {
            return true;
        }

        $cached = get_transient(self::SCAN_CACHE);
        if ($cached !== false) {
            return $cached === 'yes';
        }

        $found = self::scan_for_widget();
        set_transient(self::SCAN_CACHE, $found ? 'yes' : 'no', $found ? WEEK_IN_SECONDS : 12 * HOUR_IN_SECONDS);
        return $found;
    }

    /**
     * Text that means this converter is on the page: its shortcodes and block,
     * the legacy v2 shortcode, and the embed addresses of the script/iframe code
     * (the world clock and crypto widgets live under /time/ and /crypto/).
     */
    private static function converter_markers() {
        return [
            '[currencywiki',
            'currency-wiki/converter',
            '[currency_bcc',
            'widget.currency.wiki/v3/',
            'currency.wiki/widget/v3/',
            'currency.wiki/widget/embed',
            'currency.wiki/widget/loader.js',
        ];
    }

    private static function mentions_converter($text) {
        if (!is_string($text) || $text === '') {
            return false;
        }
        // Builders store layouts as JSON, where "/" is often written "\/".
        $text = strtolower(str_replace('\\', '', $text));
        foreach (self::converter_markers() as $marker) {
            if (strpos($text, $marker) !== false) {
                return true;
            }
        }
        return false;
    }

    /**
     * Loose SQL pre-filter; mentions_converter() does the exact check.
     * "_" is a one-character LIKE wildcard on purpose: it matches both
     * currency.wiki and currency-wiki.
     */
    private static function loose_match($column) {
        return "{$column} LIKE '%currencywiki%' OR {$column} LIKE '%currency_wiki%' OR {$column} LIKE '%currency_bcc%'";
    }

    private static function scan_for_widget() {
        global $wpdb;

        $post_where = self::loose_match('post_content');
        $rows = $wpdb->get_col(
            // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- no user input
            "SELECT post_content FROM {$wpdb->posts} WHERE post_status IN ('publish','private','future') AND post_type NOT IN ('revision','nav_menu_item') AND ({$post_where}) LIMIT 50"
        );
        foreach ((array) $rows as $content) {
            if (self::mentions_converter($content)) {
                return true;
            }
        }

        // Page builders that keep their layouts in post meta.
        $builder_keys = [
            '_elementor_data', '_fl_builder_data', 'panels_data', '_themify_builder_settings_json', '_cornerstone_data',
            '_bricks_page_content_2', '_bricks_page_header_2', '_bricks_page_footer_2',
            'ct_builder_shortcodes', 'ct_builder_json', '_breakdance_data',
        ];
        $keys_sql = "'" . implode("','", $builder_keys) . "'";
        $meta_where = self::loose_match('meta_value');
        $rows = $wpdb->get_col(
            // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- no user input
            "SELECT meta_value FROM {$wpdb->postmeta} WHERE meta_key IN ({$keys_sql}) AND ({$meta_where}) LIMIT 50"
        );
        foreach ((array) $rows as $value) {
            if (self::mentions_converter($value)) {
                return true;
            }
        }

        // Widget areas, and header/footer code from "Insert Headers and Footers".
        $legacy = get_option('widget_bcc_currency_widget_class');
        if (is_array($legacy) && array_filter(array_keys($legacy), 'is_int')) {
            return true;
        }
        foreach (['widget_block', 'widget_text', 'widget_custom_html', 'ihaf_insert_header', 'ihaf_insert_body', 'ihaf_insert_footer'] as $option) {
            $value = get_option($option);
            if (!$value) {
                continue;
            }
            if (self::mentions_converter(is_string($value) ? $value : wp_json_encode($value))) {
                return true;
            }
        }

        return false;
    }

    public static function handle_dismiss_unplaced() {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('You do not have permission to do this.', 'currency-converter-widget'));
        }
        check_admin_referer('cwc_dismiss_unplaced');
        update_option('cwc_unplaced_dismissed', time());
        $back = wp_get_referer();
        wp_safe_redirect($back ? $back : admin_url());
        exit;
    }

    public static function render_admin_notices() {
        if (!current_user_can('manage_options') || self::is_setup_request()) {
            return;
        }
        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        // The plugin's own page hides WordPress notices and shows render_page_banner() instead.
        if (!$screen || !in_array($screen->id, ['dashboard', 'plugins'], true)) {
            return;
        }
        if (!self::should_remind()) {
            if (self::review_eligible()) {
                self::render_review_notice();
            }
            return;
        }
        ?>
        <div class="notice notice-info">
            <p><strong><?php esc_html_e('Your currency converter isn’t on your site yet.', 'currency-converter-widget'); ?></strong>
            <?php esc_html_e('Add it in one click: a floating button on every page, below your blog posts, or in your sidebar.', 'currency-converter-widget'); ?></p>
            <p>
                <a class="button button-primary" href="<?php echo esc_url(self::setup_url(3)); ?>"><?php esc_html_e('Choose where it appears', 'currency-converter-widget'); ?></a>
                <a class="button-link" style="margin-left:12px" href="<?php echo esc_url(self::dismiss_url()); ?>"><?php esc_html_e('I’ll add it myself', 'currency-converter-widget'); ?></a>
            </p>
        </div>
        <?php
    }

    private static function should_remind() {
        if (get_option('cwc_unplaced_dismissed')) {
            return false;
        }
        $activated = (int) get_option('cwc_activation_date', time());
        if (time() - $activated < DAY_IN_SECONDS) {
            return false;
        }
        return !self::is_placed();
    }

    private static function dismiss_url() {
        return wp_nonce_url(admin_url('admin-post.php?action=cwc_dismiss_unplaced'), 'cwc_dismiss_unplaced');
    }

    /* ---------------------------------------------------------------------
     * Review request
     * ------------------------------------------------------------------- */

    const REVIEW_URL = 'https://wordpress.org/support/plugin/currency-converter-widget/reviews/#new-post';
    const SUPPORT_URL = 'https://wordpress.org/support/plugin/currency-converter-widget/';

    /**
     * Ask for a review only when the converter is on the site and has been for a while:
     * 7 days after activation, then again 30 days after "Maybe later", never after a review or "I already did".
     */
    public static function review_eligible() {
        if (!current_user_can('manage_options')) {
            return false;
        }
        $status = get_option('cwc_review_status', []);
        $status = is_array($status) ? $status : [];
        if (!empty($status['dismissed'])) {
            return false;
        }
        if (!empty($status['remind_later'])) {
            if (time() < (int) ($status['remind_date'] ?? 0)) {
                return false;
            }
        } else {
            $activated = (int) get_option('cwc_activation_date', time());
            if (time() - $activated < 7 * DAY_IN_SECONDS) {
                return false;
            }
        }
        return self::is_placed();
    }

    public static function set_review_status($action) {
        $status = get_option('cwc_review_status', []);
        $status = is_array($status) ? $status : [];
        if ($action === 'remind') {
            $status['dismissed'] = false;
            $status['remind_later'] = true;
            $status['remind_date'] = time() + 30 * DAY_IN_SECONDS;
        } else {
            $status['dismissed'] = true;
            $status['remind_later'] = false;
            $status['answer'] = $action === 'rated' ? 'rated' : 'dismissed';
        }
        update_option('cwc_review_status', $status);
    }

    private static function review_action_url($action) {
        return wp_nonce_url(admin_url('admin-post.php?action=cwc_review&do=' . $action), 'cwc_review');
    }

    /**
     * Notice links work without JavaScript: record the answer, then go to the review form or back.
     */
    public static function handle_review_action() {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('You are not allowed to do that.', 'currency-converter-widget'));
        }
        check_admin_referer('cwc_review');
        $do = isset($_GET['do']) ? sanitize_key(wp_unslash($_GET['do'])) : '';
        if (!in_array($do, ['rated', 'remind', 'done'], true)) {
            $do = 'remind';
        }
        self::set_review_status($do);
        if ($do === 'rated') {
            wp_redirect(self::REVIEW_URL);
            exit;
        }
        $back = wp_get_referer();
        wp_safe_redirect($back ? $back : admin_url());
        exit;
    }

    private static function render_review_notice() {
        ?>
        <div class="notice notice-info cwc-review-admin-notice">
            <p><strong><?php esc_html_e('Thanks for using Currency Converter Widget.', 'currency-converter-widget'); ?></strong>
            <?php esc_html_e('If it’s been useful on your site, a short review on WordPress.org helps other site owners find it. It takes about a minute.', 'currency-converter-widget'); ?></p>
            <p>
                <a class="button button-primary" href="<?php echo esc_url(self::review_action_url('rated')); ?>" target="_blank" rel="noopener"><?php esc_html_e('Leave a review', 'currency-converter-widget'); ?></a>
                <a class="button" style="margin-left:6px" href="<?php echo esc_url(self::review_action_url('remind')); ?>"><?php esc_html_e('Maybe later', 'currency-converter-widget'); ?></a>
                <a class="button-link" style="margin-left:12px" href="<?php echo esc_url(self::review_action_url('done')); ?>"><?php esc_html_e('I already did', 'currency-converter-widget'); ?></a>
                <span style="margin-left:12px;color:#646970"><?php esc_html_e('Something not working?', 'currency-converter-widget'); ?> <a href="<?php echo esc_url(self::SUPPORT_URL); ?>" target="_blank" rel="noopener"><?php esc_html_e('Ask on the support forum', 'currency-converter-widget'); ?></a></span>
            </p>
        </div>
        <?php
    }

    /**
     * Banner at the top of the plugin's settings page: setup finished,
     * placement saved, or the "not on your site yet" reminder.
     */
    public static function render_page_banner() {
        if (isset($_GET['cwc-setup-complete']) || isset($_GET['cwc-placement-saved'])) {
            $placement = self::get_placement();
            $sidebar = !empty($_GET['cwc-sidebar']);
            $live = !empty($placement['floating']) || !empty($placement['after_content']) || $sidebar;
            ?>
            <div class="cwc-banner cwc-banner--success" role="status">
                <span class="dashicons dashicons-yes-alt" aria-hidden="true"></span>
                <div class="cwc-banner-text">
                    <?php if ($live) : ?>
                        <strong><?php esc_html_e('Your currency converter is live.', 'currency-converter-widget'); ?></strong>
                        <?php if ($sidebar) : ?>
                            <?php esc_html_e('It was added to the widget area you chose; move or remove it under Appearance → Widgets.', 'currency-converter-widget'); ?>
                        <?php endif; ?>
                    <?php else : ?>
                        <strong><?php esc_html_e('Your settings are saved.', 'currency-converter-widget'); ?></strong>
                        <?php esc_html_e('Add the Currency Converter block to any page, or paste the shortcode shown below.', 'currency-converter-widget'); ?>
                    <?php endif; ?>
                </div>
                <?php if ($live) : ?>
                    <a class="button button-primary" href="<?php echo esc_url(home_url('/')); ?>" target="_blank" rel="noopener"><?php esc_html_e('View your site', 'currency-converter-widget'); ?></a>
                <?php endif; ?>
            </div>
            <?php
            return;
        }

        if (!self::should_remind()) {
            return;
        }
        ?>
        <div class="cwc-banner cwc-banner--info">
            <span class="dashicons dashicons-info" aria-hidden="true"></span>
            <div class="cwc-banner-text">
                <strong><?php esc_html_e('Your currency converter isn’t on your site yet.', 'currency-converter-widget'); ?></strong>
                <?php esc_html_e('Turn on a floating button or show it below your posts under “Where it appears” below, or add the block to any page.', 'currency-converter-widget'); ?>
            </div>
            <a class="button-link" href="<?php echo esc_url(self::dismiss_url()); ?>"><?php esc_html_e('Hide', 'currency-converter-widget'); ?></a>
        </div>
        <?php
    }

    /* ---------------------------------------------------------------------
     * Uninstall survey (plugins screen)
     * ------------------------------------------------------------------- */

    public static function deactivation_reasons() {
        return [
            'missing_feature' => __('It’s missing a feature I need', 'currency-converter-widget'),
            'design' => __('It doesn’t match my site’s design', 'currency-converter-widget'),
            'placement' => __('I couldn’t work out how to add it to my site', 'currency-converter-widget'),
            'not_working' => __('It didn’t work or showed an error', 'currency-converter-widget'),
            'price_switcher' => __('I wanted to convert my store’s prices, not show a converter', 'currency-converter-widget'),
            'temporary' => __('I’m only deactivating it for a while', 'currency-converter-widget'),
            'other' => __('Something else', 'currency-converter-widget'),
        ];
    }

    public static function enqueue_deactivation_assets($hook) {
        if ($hook !== 'plugins.php' || !current_user_can('activate_plugins')) {
            return;
        }
        wp_enqueue_style('cwc-deactivate', CWC_PLUGIN_URL . 'assets/css/deactivate.css', [], CWC_VERSION);
        wp_enqueue_script('cwc-deactivate', CWC_PLUGIN_URL . 'assets/js/deactivate.js', [], CWC_VERSION, true);
        wp_localize_script('cwc-deactivate', 'cwcDeactivate', [
            'ajaxUrl' => admin_url('admin-ajax.php'),
            'nonce' => wp_create_nonce('cwc_deactivation_feedback'),
            'basename' => CWC_PLUGIN_BASENAME,
            'reasons' => self::deactivation_reasons(),
            'i18n' => [
                'title' => __('Before you go, what made you deactivate it?', 'currency-converter-widget'),
                'intro' => __('One click helps us fix what matters. This is optional.', 'currency-converter-widget'),
                'details' => __('Anything you’d like to add? (optional)', 'currency-converter-widget'),
                'featurePlaceholder' => __('Which feature, or what should it look like?', 'currency-converter-widget'),
                'privacy' => __('Sending shares your answer, how long the plugin was installed, whether the converter was on your site, and your plugin, WordPress and site-language versions with Currency.Wiki. No site address, email or personal details.', 'currency-converter-widget'),
                'send' => __('Send and deactivate', 'currency-converter-widget'),
                'skip' => __('Skip and deactivate', 'currency-converter-widget'),
                'cancel' => __('Cancel', 'currency-converter-widget'),
                'sending' => __('Deactivating…', 'currency-converter-widget'),
            ],
        ]);
    }

    public static function ajax_deactivation_feedback() {
        check_ajax_referer('cwc_deactivation_feedback', 'nonce');
        if (!current_user_can('activate_plugins')) {
            wp_send_json_error();
        }

        $reason = isset($_POST['reason']) ? sanitize_key(wp_unslash($_POST['reason'])) : '';
        if (!array_key_exists($reason, self::deactivation_reasons())) {
            wp_send_json_error();
        }
        $details = isset($_POST['details']) ? sanitize_textarea_field(wp_unslash($_POST['details'])) : '';
        if (function_exists('mb_substr')) {
            $details = mb_substr($details, 0, 1000);
        } else {
            $details = substr($details, 0, 1000);
        }

        $activated = (int) get_option('cwc_activation_date', 0);

        wp_remote_post(self::FEEDBACK_URL, [
            'timeout' => 5,
            'user-agent' => 'CurrencyConverterWidget/' . CWC_VERSION,
            'body' => [
                'plugin' => 'currency-converter-widget',
                'reason' => $reason,
                'details' => $details,
                'plugin_version' => CWC_VERSION,
                'wp_version' => get_bloginfo('version'),
                'locale' => get_locale(),
                'days_active' => $activated ? (int) floor((time() - $activated) / DAY_IN_SECONDS) : '',
                'was_placed' => self::is_placed() ? 1 : 0,
                'setup_done' => get_option('cwc_setup_done') ? 1 : 0,
            ],
        ]);

        wp_send_json_success();
    }
}
