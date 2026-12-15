<?php
/**
 * Widgets placed on every WooCommerce product page.
 *
 * @link       https://bestwebexpert.com/productreels
 * @since      1.1.1
 *
 * @package    Productreels
 * @subpackage Productreels/includes/frontend
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Prints a widget's mount node at a chosen spot on every product page.
 *
 * A widget opts in with its `productPage` style (show, position). Which
 * widgets did is kept in one small option, rebuilt whenever a widget is
 * saved or deleted, so a product page reads one autoloaded option instead
 * of every widget's styles. The hooks are WooCommerce's own single-product
 * actions, which block themes fire too through WooCommerce's template
 * compatibility layer. Without WooCommerce they never fire.
 *
 * @since      1.1.1
 * @package    Productreels
 * @subpackage Productreels/includes/frontend
 * @author     bestwpexpert <https://bestwebexpert.com/>
 */
class Productreels_Product_Pages {

	/**
	 * The option holding the placed widgets: a list of { id, position }.
	 *
	 * @since 1.1.1
	 * @var   string
	 */
	const OPTION = 'productreels_product_page_widgets';

	/**
	 * Each position and the WooCommerce action and priority it prints at.
	 *
	 * @since 1.1.1
	 * @var   array<string,array{0:string,1:int}>
	 */
	const POSITIONS = array(
		'before_product' => array( 'woocommerce_before_single_product', 20 ),
		'after_cart'     => array( 'woocommerce_single_product_summary', 35 ),
		'before_tabs'    => array( 'woocommerce_after_single_product_summary', 5 ),
		'after_tabs'     => array( 'woocommerce_after_single_product_summary', 12 ),
		'after_product'  => array( 'woocommerce_after_single_product', 20 ),
	);

	/**
	 * Widgets already printed on this request, so a theme that fires a hook
	 * twice still shows each widget once.
	 *
	 * @since  1.1.1
	 * @access private
	 * @var    array<int,bool>
	 */
	private static $printed = array();

	/**
	 * Hook every position, and the index rebuild to every widget write.
	 *
	 * @since  1.1.1
	 * @param  Productreels_Loader $loader The hook collector.
	 * @return void
	 */
	public static function register( $loader ) {
		foreach ( self::POSITIONS as $position => $hook ) {
			$loader->add_action( $hook[0], 'Productreels_Product_Pages', 'print_' . $position, $hook[1] );
		}

		// A product page built in Woodmart's layout builder fires none of those.
		$loader->add_action( 'woocommerce_before_main_content', 'Productreels_Product_Pages', 'print_layout_start', 15 );
		$loader->add_action( 'woocommerce_after_main_content', 'Productreels_Product_Pages', 'print_layout_end', 5 );
		$loader->add_filter( 'do_shortcode_tag', 'Productreels_Product_Pages', 'print_beside_layout_element', 10, 2 );

		foreach ( array( 'productreels_widget_created', 'productreels_widget_updated', 'productreels_widget_deleted' ) as $event ) {
			$loader->add_action( $event, 'Productreels_Product_Pages', 'rebuild' );
		}
	}

	/**
	 * Above the product.
	 *
	 * @since  1.1.1
	 * @return void
	 */
	public static function print_before_product() {
		self::print_position( 'before_product' );
	}

	/**
	 * In the summary, under Add to cart.
	 *
	 * @since  1.1.1
	 * @return void
	 */
	public static function print_after_cart() {
		self::print_position( 'after_cart' );
	}

	/**
	 * Below the product, above the tabs.
	 *
	 * @since  1.1.1
	 * @return void
	 */
	public static function print_before_tabs() {
		self::print_position( 'before_tabs' );
	}

	/**
	 * Below the tabs, above related products.
	 *
	 * @since  1.1.1
	 * @return void
	 */
	public static function print_after_tabs() {
		self::print_position( 'after_tabs' );
	}

	/**
	 * At the end of the product page.
	 *
	 * @since  1.1.1
	 * @return void
	 */
	public static function print_after_product() {
		self::print_position( 'after_product' );
	}

	/**
	 * Whether this product page comes from Woodmart's layout builder.
	 *
	 * @since  1.1.8
	 * @access private
	 * @return bool Whether it does.
	 */
	private static function in_woodmart_layout() {
		return class_exists( 'XTS\\Modules\\Layouts\\Main' )
			&& function_exists( 'is_product' ) && is_product()
			&& ! post_password_required()
			&& XTS\Modules\Layouts\Main::get_instance()->has_custom_layout( 'single_product' );
	}

	/**
	 * Above a product built in Woodmart's layout builder.
	 *
	 * @since  1.1.8
	 * @return void
	 */
	public static function print_layout_start() {
		if ( self::in_woodmart_layout() ) {
			self::print_position( 'before_product' );
		}
	}

	/**
	 * Beside the layout's own Add to cart and Tabs elements.
	 *
	 * @since  1.1.8
	 * @param  string $output What the shortcode printed.
	 * @param  string $tag    The shortcode.
	 * @return string The same, with any reels placed there.
	 */
	public static function print_beside_layout_element( $output, $tag ) {
		$around = array(
			'woodmart_single_product_add_to_cart' => array( '', 'after_cart' ),
			'woodmart_single_product_tabs'        => array( 'before_tabs', 'after_tabs' ),
		);

		if ( ! isset( $around[ $tag ] ) || ! self::in_woodmart_layout() ) {
			return $output;
		}

		ob_start();
		self::print_position( $around[ $tag ][0] );
		$before = ob_get_clean();

		ob_start();
		self::print_position( $around[ $tag ][1] );
		$after = ob_get_clean();

		return $before . $output . $after;
	}

	/**
	 * Under a product built in Woodmart's layout builder: the widgets placed
	 * there, and any whose spot the layout does not have.
	 *
	 * @since  1.1.8
	 * @return void
	 */
	public static function print_layout_end() {
		if ( ! self::in_woodmart_layout() ) {
			return;
		}

		foreach ( array_keys( self::POSITIONS ) as $position ) {
			self::print_position( $position, 'after_product' );
		}
	}

	/**
	 * Print the widgets placed at one position.
	 *
	 * @since  1.1.1
	 * @access private
	 * @param  string $position A key of POSITIONS.
	 * @param  string $spot     Where it really prints, when that is elsewhere.
	 * @return void
	 */
	private static function print_position( $position, $spot = '' ) {
		if ( ! function_exists( 'is_product' ) || ! is_product() ) {
			return;
		}

		foreach ( self::placed() as $placed ) {
			if ( $placed['position'] !== $position || isset( self::$printed[ $placed['id'] ] ) ) {
				continue;
			}

			self::$printed[ $placed['id'] ] = true;

			$markup = Productreels_Shortcodes::widget_markup( $placed['id'] );

			if ( '' === $markup ) {
				continue;
			}

			printf(
				'<div class="prs-product-page prs-product-page--%1$s">%2$s</div>',
				esc_attr( str_replace( '_', '-', '' === $spot ? $position : $spot ) ),
				$markup // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- widget_markup() escapes every value it prints.
			);
		}
	}

	/**
	 * The widgets placed on product pages, from the option or rebuilt into it.
	 *
	 * @since  1.1.1
	 * @return array<int,array{id:int,position:string}> The placements.
	 */
	public static function placed() {
		$placed = get_option( self::OPTION, null );

		return is_array( $placed ) ? $placed : self::rebuild();
	}

	/**
	 * Read every widget's `productPage` style and store the ones that show.
	 *
	 * @since  1.1.1
	 * @return array<int,array{id:int,position:string}> The placements.
	 */
	public static function rebuild() {
		global $wpdb;

		$table = Productreels_Schema::table( 'widgets' );

		// Every widget that mentions the key; the JSON decides the rest.
		$rows = $wpdb->get_results( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare( 'SELECT id, styles_json FROM %i WHERE styles_json LIKE %s ORDER BY id ASC', $table, '%' . $wpdb->esc_like( '"productPage"' ) . '%' ),
			ARRAY_A
		);

		$placed = array();

		foreach ( (array) $rows as $row ) {
			$styles = json_decode( (string) $row['styles_json'], true );
			$page   = is_array( $styles ) && isset( $styles['productPage'] ) && is_array( $styles['productPage'] ) ? $styles['productPage'] : array();

			if ( empty( $page['show'] ) ) {
				continue;
			}

			$placed[] = array(
				'id'       => (int) $row['id'],
				'position' => Productreels_Validator::enum(
					isset( $page['position'] ) ? $page['position'] : '',
					array_keys( self::POSITIONS ),
					'before_tabs'
				),
			);
		}

		update_option( self::OPTION, $placed, true );

		return $placed;
	}
}
