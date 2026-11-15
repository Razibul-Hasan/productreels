<?php
/**
 * Theme compatibility loader.
 *
 * Some themes style every <button> on the site with selectors strong enough
 * to override the plugin's own button styles. For each such theme there is a
 * small stylesheet in public/compat/<theme-slug>.css that puts the plugin's
 * buttons back. This class loads the right one, and only when it is needed.
 *
 * To add a theme: drop public/compat/<theme-slug>.css next to elastra.css.
 * The slug is the theme's folder name. Child themes use their parent's file.
 *
 * @link       https://bestwebexpert.com/productreels/
 * @since      1.1.5
 *
 * @package    Productreels
 * @subpackage Productreels/includes/compat
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Enqueues a per-theme compatibility stylesheet after the public bundle.
 *
 * @since 1.1.5
 */
class Productreels_Theme_Compat {

	/**
	 * Handle of the compatibility stylesheet.
	 *
	 * @var string
	 */
	const HANDLE = 'productreels-theme-compat';

	/**
	 * Hook the loader.
	 *
	 * Runs on wp_footer at priority 6, one step after the public bundle
	 * decides whether the page needs it (priority 5), so the stylesheet is
	 * printed only on pages that show a reel, and after the bundle's CSS.
	 *
	 * @since  1.1.5
	 * @param  Productreels_Loader $loader The plugin's hook loader.
	 * @return void
	 */
	public static function register( $loader ) {
		$loader->add_action( 'wp_footer', 'Productreels_Theme_Compat', 'maybe_enqueue', 6 );
	}

	/**
	 * The slugs to look for, active theme first, then its parent.
	 *
	 * @since  1.1.5
	 * @return string[] Theme folder names.
	 */
	public static function theme_slugs() {
		$slugs = array_unique( array_filter( array( get_stylesheet(), get_template() ) ) );

		/**
		 * Filters the theme slugs ProductReels looks up a compat file for.
		 *
		 * @since 1.1.5
		 * @param string[] $slugs Theme folder names, most specific first.
		 */
		return (array) apply_filters( 'productreels_theme_compat_slugs', $slugs );
	}

	/**
	 * Enqueue the active theme's compat stylesheet, if there is one.
	 *
	 * @since  1.1.5
	 * @return void
	 */
	public static function maybe_enqueue() {
		if ( ! wp_style_is( Productreels_Public::HANDLE, 'enqueued' ) ) {
			return;
		}

		foreach ( self::theme_slugs() as $slug ) {
			$slug = sanitize_file_name( $slug );
			$path = PRODUCTREELS_PATH . 'public/compat/' . $slug . '.css';

			if ( ! is_readable( $path ) ) {
				continue;
			}

			wp_enqueue_style(
				self::HANDLE,
				PRODUCTREELS_URL . 'public/compat/' . $slug . '.css',
				array( Productreels_Public::HANDLE ),
				(string) filemtime( $path )
			);

			wp_style_add_data( self::HANDLE, 'rtl', 'replace' );
			return;
		}
	}
}
