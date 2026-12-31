<?php

/**
 * The admin-specific functionality of the plugin.
 *
 * @link       https://bestwebexpert.com/productreels
 * @since      1.0.0
 *
 * @package    Productreels
 * @subpackage Productreels/admin
 */

// If this file is called directly, abort.
if (! defined('WPINC')) {
	die;
}

/**
 * Owns the admin menu, the single mount node and the admin bundle.
 *
 * The whole admin is one React app on one WordPress screen. The extra menu
 * items are real WordPress submenus whose only job is to redirect to a hash
 * route on that screen, which is what lets a single-page app appear in the
 * sidebar as three separate destinations: Widgets, Reels and Settings.
 *
 * @since      1.0.0
 * @package    Productreels
 * @subpackage Productreels/admin
 * @author     bestwpexpert <https://bestwebexpert.com/>
 */
class Productreels_Admin
{

	/**
	 * The one admin page slug the app lives on.
	 *
	 * @since 1.0.0
	 * @var   string
	 */
	const PAGE = 'productreels';

	/**
	 * Submenu slug => the hash route it sends the browser to.
	 *
	 * `productreels-new-widget` was the 1.0.0 "Create Widget" item. Since
	 * 1.1.0 it is a hidden page, kept so old links and bookmarks still land
	 * on the create screen.
	 *
	 * @since 1.0.0
	 * @var   array<string,string>
	 */
	const REDIRECTS = array(
		'productreels-reels'      => '#/reels',
		'productreels-new-widget' => '#/widgets/new',
		'productreels-settings'   => '#/settings',
	);

	/**
	 * Transient set on activation: send the admin to the dashboard next.
	 *
	 * @since 1.1.0
	 * @var   string
	 */
	const ACTIVATION_REDIRECT = 'productreels_activation_redirect';

	/**
	 * Option recording that the welcome redirect has happened, so it is
	 * only ever done on the first activation.
	 *
	 * @since 1.1.0
	 * @var   string
	 */
	const ACTIVATION_REDIRECTED = 'productreels_activation_redirected';

	/**
	 * The ID of this plugin.
	 *
	 * @since    1.0.0
	 * @access   private
	 * @var      string    $plugin_name    The ID of this plugin.
	 */
	private $plugin_name;

	/**
	 * The admin title WordPress printed, split around the screen name.
	 *
	 * Filled by admin_title(), which runs before the scripts are enqueued, so
	 * the app can rename the tab per route in the site's own format.
	 *
	 * @since 1.1.0
	 * @var   array<string,string>|null
	 */
	private $title_parts = null;

	/**
	 * The current version of the plugin.
	 *
	 * @since    1.0.0
	 * @access   private
	 * @var      string    $version    The current version of this plugin.
	 */
	private $version;

	/**
	 * Initialize the class and set its properties.
	 *
	 * @since 1.0.0
	 * @param string $plugin_name The name of this plugin.
	 * @param string $version     The version of this plugin.
	 */
	public function __construct($plugin_name, $version)
	{
		$this->plugin_name = $plugin_name;
		$this->version     = $version;
	}

	/**
	 * Register the ProductReels menu: Widgets, Reels and Settings.
	 *
	 * @since  1.0.0
	 * @since  1.1.0 Labels are Widgets, Reels and Settings; Create Widget is
	 *               a hidden page that still redirects.
	 * @return void
	 */
	public function register_menu()
	{
		add_menu_page(
			__('ProductReels', 'productreels'),
			__('ProductReels', 'productreels'),
			Productreels_Rest_Controller::CAPABILITY,
			self::PAGE,
			array($this, 'render_app'),
			$this->menu_icon()
		);

		// Replaces the duplicate of the parent WordPress adds automatically.
		add_submenu_page(
			self::PAGE,
			__('Widgets', 'productreels'),
			__('Widgets', 'productreels'),
			Productreels_Rest_Controller::CAPABILITY,
			self::PAGE,
			array($this, 'render_app')
		);

		// Parent '' registers a page without a menu item: the 1.0.0 create
		// link keeps working with the same capability check.
		$pages = array(
			'productreels-reels'      => array(self::PAGE, __('Reels', 'productreels')),
			'productreels-settings'   => array(self::PAGE, __('Settings', 'productreels')),
			'productreels-new-widget' => array('', __('Create widget', 'productreels')),
		);

		foreach ($pages as $slug => $page) {
			list($parent, $label) = $page;

			$hook = add_submenu_page(
				$parent,
				$label,
				$label,
				Productreels_Rest_Controller::CAPABILITY,
				$slug,
				'__return_null'
			);

			if ($hook) {
				// Redirect on load, before a single byte of markup is sent.
				add_action('load-' . $hook, array($this, 'redirect_to_route'));
			}
		}
	}

	/**
	 * The menu icon as an SVG data URI, so WordPress tints it with the admin
	 * colour scheme like its own icons.
	 *
	 * @since  1.2.0
	 * @return string
	 */
	private function menu_icon()
	{
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- A file shipped with the plugin, not a remote request.
		$svg = file_get_contents(__DIR__ . '/images/menu-icon.svg');

		// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- The format add_menu_page() expects for an SVG icon.
		return 'data:image/svg+xml;base64,' . base64_encode($svg);
	}

	/**
	 * Send a submenu request on to its hash route on the app screen.
	 *
	 * @since  1.0.0
	 * @return void
	 */
	public function redirect_to_route()
	{
		$screen = get_current_screen();

		if (! $screen instanceof WP_Screen) {
			return;
		}

		foreach (self::REDIRECTS as $slug => $route) {
			if (false === strpos($screen->id, $slug)) {
				continue;
			}

			wp_safe_redirect(admin_url('admin.php?page=' . self::PAGE) . $route);
			exit;
		}
	}

	/**
	 * Add "Dashboard" before "Deactivate" on the Plugins screen.
	 *
	 * @since  1.1.0
	 * @param  string[] $links The plugin's action links.
	 * @return string[]
	 */
	public function plugin_action_links($links)
	{
		if (! current_user_can(Productreels_Rest_Controller::CAPABILITY)) {
			return $links;
		}

		$dashboard = sprintf(
			'<a href="%s">%s</a>',
			esc_url(admin_url('admin.php?page=' . self::PAGE)),
			esc_html__('Dashboard', 'productreels')
		);

		return array_merge(array('dashboard' => $dashboard), $links);
	}

	/**
	 * Open the dashboard once, right after the first activation.
	 *
	 * Skipped when several plugins were activated together, in the network
	 * admin and for users who can't open the dashboard; the redirect is then
	 * left for a later activation.
	 *
	 * @since  1.1.0
	 * @return void
	 */
	public function redirect_after_activation()
	{
		if (! get_transient(self::ACTIVATION_REDIRECT)) {
			return;
		}

		delete_transient(self::ACTIVATION_REDIRECT);

		// Only reads WordPress's own bulk-activation flag; nothing is changed from it.
		$bulk = isset($_GET['activate-multi']); // phpcs:ignore WordPress.Security.NonceVerification.Recommended

		if ($bulk || wp_doing_ajax() || is_network_admin() || ! current_user_can(Productreels_Rest_Controller::CAPABILITY)) {
			return;
		}

		update_option(self::ACTIVATION_REDIRECTED, 1, false);

		wp_safe_redirect(admin_url('admin.php?page=' . self::PAGE));
		exit;
	}

	/**
	 * Render the single mount node the React app takes over.
	 *
	 * @since  1.0.0
	 * @return void
	 */
	public function render_app()
	{
		require PRODUCTREELS_PATH . 'admin/partials/productreels-admin-display.php';
	}

	/**
	 * Load the admin bundle, but only on a ProductReels screen.
	 *
	 * @since  1.0.0
	 * @return void
	 */
	public function enqueue_assets()
	{
		if (! $this->is_productreels_screen()) {
			return;
		}

		// The screens are drawn with WordPress's own components, and the ones
		// they need arrived in 7.1. The storefront works without them.
		if (! wp_script_is('wp-theme', 'registered')) {
			add_action('admin_notices', array($this, 'render_old_wordpress_notice'));

			return;
		}

		$asset_file = PRODUCTREELS_PATH . 'admin/dist/productreels-admin.asset.php';

		if (! file_exists($asset_file)) {
			add_action('admin_notices', array($this, 'render_missing_build_notice'));

			return;
		}

		$asset = require $asset_file;

		wp_enqueue_script(
			'productreels-admin',
			PRODUCTREELS_URL . 'admin/dist/productreels-admin.js',
			$asset['dependencies'],
			$asset['version'],
			true
		);

		wp_set_script_translations('productreels-admin', 'productreels', PRODUCTREELS_PATH . 'languages');

		wp_add_inline_script(
			'productreels-admin',
			'window.productreelsAdmin = ' . wp_json_encode($this->bootstrap()) . ';',
			'before'
		);

		// WordPress's own component styles, plus the ones its table brings
		// along. The plugin adds none of its own to the admin.
		wp_enqueue_style(
			'productreels-admin',
			PRODUCTREELS_URL . 'admin/dist/style-productreels-admin.css',
			array('wp-components'),
			$asset['version']
		);

		// The build emits a mirrored stylesheet; WordPress swaps it in for RTL locales.
		wp_style_add_data('productreels-admin', 'rtl', 'replace');

		// The reel editor picks videos and posters out of the media library.
		wp_enqueue_media();
	}

	/**
	 * Print the page the live preview shows in its frame.
	 *
	 * The preview is a page of its own rather than a part of the admin screen:
	 * at a phone's width the storefront's own media queries answer, so a
	 * widget, its popup and its player look the way shoppers get them. The
	 * admin screen hands over what to show; nothing is read or saved here.
	 *
	 * @since  1.2.0
	 * @return void
	 */
	public function render_preview()
	{
		if (! current_user_can(Productreels_Rest_Controller::CAPABILITY)) {
			wp_die(esc_html__('Sorry, you are not allowed to see this preview.', 'productreels'), '', array('response' => 403));
		}

		$asset_file = PRODUCTREELS_PATH . 'admin/dist/productreels-preview.asset.php';

		if (! file_exists($asset_file) || ! file_exists(PRODUCTREELS_PATH . 'public/dist/productreels-public.asset.php')) {
			wp_die(esc_html__('The ProductReels admin bundle is missing. Run "npm install && npm run build" in the plugin folder.', 'productreels'));
		}

		$asset  = require $asset_file;
		$public = require PRODUCTREELS_PATH . 'public/dist/productreels-public.asset.php';

		wp_register_script(
			'productreels-preview',
			PRODUCTREELS_URL . 'admin/dist/productreels-preview.js',
			$asset['dependencies'],
			$asset['version'],
			true
		);

		wp_set_script_translations('productreels-preview', 'productreels', PRODUCTREELS_PATH . 'languages');

		// The storefront's own stylesheet, on WordPress's plain page.
		wp_register_style(
			'productreels-preview',
			PRODUCTREELS_URL . 'public/dist/style-productreels-public.css',
			array('common'),
			$public['version']
		);

		wp_style_add_data('productreels-preview', 'rtl', 'replace');

		require PRODUCTREELS_PATH . 'admin/partials/productreels-preview-display.php';

		exit;
	}

	/**
	 * Drop the "Thank you for creating with WordPress" footer on our screens.
	 *
	 * The app draws its own chrome to the bottom edge; the core footer line
	 * underneath it reads as a stray. Every other admin screen keeps it.
	 *
	 * @since  1.0.0
	 * @param  string $text The footer text WordPress would print.
	 * @return string The text, or an empty string on a ProductReels screen.
	 */
	public function admin_footer_text($text)
	{
		return $this->is_productreels_screen() ? '' : $text;
	}

	/**
	 * Name the browser tab "Widgets ‹ ProductReels ‹ Site — WordPress".
	 *
	 * WordPress titles the tab after the submenu item alone, so nothing says
	 * which plugin the screen belongs to once a few tabs are open. The plugin
	 * name goes after the screen name, the way WordPress nests its own
	 * screens. The title is also kept split around the screen name, so the app
	 * can rename the tab per hash route without guessing the site's format.
	 *
	 * @since  1.0.0
	 * @since  1.1.0 "Screen ‹ ProductReels ‹ …" instead of "ProductReels - Screen ‹ …".
	 * @param  string $admin_title The full title WordPress would print.
	 * @param  string $title       The screen name alone.
	 * @return string The title, with the plugin name on a ProductReels screen.
	 */
	public function admin_title($admin_title, $title = '')
	{
		if (! $this->is_productreels_screen()) {
			return $admin_title;
		}

		$title = (string) $title;
		$at    = '' === $title ? false : strpos($admin_title, $title);

		// Another plugin rewrote the title: leave it as it is.
		if (false === $at) {
			return $admin_title;
		}

		$before = substr($admin_title, 0, $at);
		$after  = ' &lsaquo; ' . __('ProductReels', 'productreels') . substr($admin_title, $at + strlen($title));

		$this->title_parts = array(
			'before' => html_entity_decode($before, ENT_QUOTES, 'UTF-8'),
			'after'  => html_entity_decode($after, ENT_QUOTES, 'UTF-8'),
		);

		return $before . $title . $after;
	}

	/**
	 * Tell an administrator the bundle has not been built yet.
	 *
	 * @since  1.0.0
	 * @return void
	 */
	public function render_missing_build_notice()
	{
		printf(
			'<div class="notice notice-error"><p>%s</p></div>',
			esc_html__('The ProductReels admin bundle is missing. Run "npm install && npm run build" in the plugin folder.', 'productreels')
		);
	}

	/**
	 * Say plainly that this WordPress is too old for the admin screens.
	 *
	 * WordPress checks "Requires at least" before it installs or updates the
	 * plugin, but files copied over by hand or a WordPress rolled back skip
	 * that check, and the screen would stay blank.
	 *
	 * @since  1.2.0
	 * @return void
	 */
	public function render_old_wordpress_notice()
	{
		printf(
			'<div class="notice notice-error"><p><strong>%1$s</strong></p><p>%2$s</p>%3$s</div>',
			esc_html__('ProductReels needs WordPress 7.1 or newer', 'productreels'),
			esc_html__('Your reels still work on your store. Update WordPress to open these screens again.', 'productreels'),
			current_user_can('update_core')
				? '<p><a class="button button-primary" href="' . esc_url(self_admin_url('update-core.php')) . '">' . esc_html__('Update WordPress', 'productreels') . '</a></p>'
				: ''
		);
	}

	/**
	 * Whether the screen being rendered belongs to this plugin.
	 *
	 * @since  1.0.0
	 * @access private
	 * @return bool Whether it does.
	 */
	private function is_productreels_screen()
	{
		if (! function_exists('get_current_screen')) {
			return false;
		}

		$screen = get_current_screen();

		return $screen instanceof WP_Screen && false !== strpos($screen->id, self::PAGE);
	}

	/**
	 * Everything the React app needs to know before its first render.
	 *
	 * @since  1.0.0
	 * @access private
	 * @return array<string,mixed> The bootstrap payload.
	 */
	private function bootstrap()
	{
		return array_merge(
			array(
				'restUrl'       => esc_url_raw(rest_url()),
				'nonce'         => wp_create_nonce('wp_rest'),
				'defaults'      => Productreels_Settings::default_styles(),
				'settings'      => Productreels_Settings::all(),
				'version'       => PRODUCTREELS_VERSION,
				'logoUrl'       => PRODUCTREELS_URL . 'admin/images/logo.png',
				'pluginUrl'     => esc_url_raw(PRODUCTREELS_URL),
				'title'         => $this->title_parts,
				'siteName'      => html_entity_decode(get_bloginfo('name'), ENT_QUOTES, 'UTF-8'),
				'previewUrl'    => esc_url_raw(admin_url('admin-post.php?action=productreels_preview')),
				// The reel editor's "WooCommerce is turned off" notice links here.
				'pluginsUrl'    => current_user_can('activate_plugins') ? esc_url_raw(admin_url('plugins.php')) : '',
				// The Widgets screen's seasonal banner, or null once it ended or was dismissed.
				'promo'         => Productreels_Promo::bootstrap(),
				// Bytes; the reel sheet refuses bigger videos before uploading them.
				'maxUploadSize' => (int) wp_max_upload_size(),
				// The product picker's "Add a product" link when the store has none.
				'newProductUrl' => current_user_can('edit_products') ? esc_url_raw(admin_url('post-new.php?post_type=product')) : '',
			),
			Productreels_WooCommerce::bootstrap()
		);
	}
}
