<?php
/**
 * Everything the plugin asks of WooCommerce, in one place.
 *
 * @link       https://bestwebexpert.com/productreels
 * @since      1.0.0
 *
 * @package    Productreels
 * @subpackage Productreels/includes/integrations
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Guards and small helpers around WooCommerce.
 *
 * ProductReels works without WooCommerce — reels, widgets, custom links and
 * analytics all function — and only product tagging and add to cart need
 * the store. Every WooCommerce call in the plugin goes through here, so the
 * "is it there?" check lives in exactly one file.
 *
 * @since      1.0.0
 * @package    Productreels
 * @subpackage Productreels/includes/integrations
 * @author     bestwpexpert <https://bestwebexpert.com/>
 */
class Productreels_WooCommerce {

	/**
	 * Whether WooCommerce is active and its product API is loaded.
	 *
	 * @since  1.0.0
	 * @return bool Whether it is.
	 */
	public static function is_active() {
		return class_exists( 'WooCommerce' ) && function_exists( 'wc_get_products' );
	}

	/**
	 * The store's currency, or a neutral default without WooCommerce.
	 *
	 * @since  1.0.0
	 * @return array{code:string,symbol:string,position:string,decimals:int} The currency.
	 */
	public static function currency() {
		if ( ! function_exists( 'get_woocommerce_currency' ) ) {
			return array(
				'code'     => 'USD',
				'symbol'   => '$',
				'position' => 'left',
				'decimals' => 2,
			);
		}

		return array(
			'code'     => (string) get_woocommerce_currency(),
			'symbol'   => html_entity_decode( (string) get_woocommerce_currency_symbol() ),
			'position' => (string) get_option( 'woocommerce_currency_pos', 'left' ),
			'decimals' => (int) wc_get_price_decimals(),
		);
	}

	/**
	 * Whether the store is selling to the current visitor.
	 *
	 * False in Woodmart's catalog mode, and for guests where Woodmart shows
	 * prices only to customers who log in: the theme takes its own Add to cart
	 * buttons away there, so the reels must not bring them back.
	 *
	 * @since  1.1.8
	 * @return bool Whether it is.
	 */
	public static function can_buy() {
		$can_buy = true;

		if ( function_exists( 'woodmart_get_opt' ) ) {
			$can_buy = ! woodmart_get_opt( 'catalog_mode' )
				&& ( is_user_logged_in() || ! woodmart_get_opt( 'login_prices' ) );
		}

		/**
		 * Filters whether reels offer Add to cart and Buy now to this visitor.
		 *
		 * When false, reels link to the product page instead.
		 *
		 * @since 1.1.8
		 * @param bool $can_buy Whether the store is selling to this visitor.
		 */
		return (bool) apply_filters( 'productreels_can_buy', $can_buy );
	}

	/**
	 * The Store API nonce the frontend sends with add-to-cart requests.
	 *
	 * @since  1.0.0
	 * @return string The nonce, or an empty string without WooCommerce.
	 */
	public static function store_api_nonce() {
		return self::is_active() ? wp_create_nonce( 'wc_store_api' ) : '';
	}

	/**
	 * Where "View cart" should send a visitor.
	 *
	 * @since  1.0.0
	 * @return string The cart URL, or an empty string without WooCommerce.
	 */
	public static function cart_url() {
		if ( ! self::is_active() || ! function_exists( 'wc_get_cart_url' ) ) {
			return '';
		}

		return (string) wc_get_cart_url();
	}

	/**
	 * Where a "Buy now" button sends a visitor once the product is in the cart.
	 *
	 * @since  1.0.0
	 * @return string The checkout URL, or an empty string without WooCommerce.
	 */
	public static function checkout_url() {
		if ( ! self::is_active() || ! function_exists( 'wc_get_checkout_url' ) ) {
			return '';
		}

		return (string) wc_get_checkout_url();
	}

	/**
	 * The WooCommerce facts both JS bootstraps carry.
	 *
	 * @since  1.0.0
	 * @return array<string,mixed> hasWoo, currency, storeApiNonce, cartUrl, checkoutUrl.
	 */
	public static function bootstrap() {
		return array(
			'hasWoo'        => self::is_active(),
			'currency'      => self::currency(),
			'storeApiNonce' => self::store_api_nonce(),
			'cartUrl'       => esc_url_raw( self::cart_url() ),
			'checkoutUrl'   => esc_url_raw( self::checkout_url() ),
		);
	}
}
