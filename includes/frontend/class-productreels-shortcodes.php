<?php
/**
 * The [productreels] and [productreels_reel] shortcodes.
 *
 * @link       https://bestwebexpert.com/productreels
 * @since      1.0.0
 *
 * @package    Productreels
 * @subpackage Productreels/includes/frontend
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Prints mount nodes; the public bundle does the rest.
 *
 * No server-rendered markup beyond the node — the React renderer paints the
 * widget from `GET /render/:id`, which is the same payload the editor's
 * preview is built from, so the two can never disagree. Printing a node also
 * flags the request, and that flag is what gets the public bundle enqueued:
 * a page with no reels loads no ProductReels assets at all.
 *
 * The block and the page builder elements all render through widget_markup(),
 * so every way of placing a widget produces exactly the same HTML.
 *
 * @since      1.0.0
 * @package    Productreels
 * @subpackage Productreels/includes/frontend
 * @author     bestwpexpert <https://bestwebexpert.com/>
 */
class Productreels_Shortcodes {

	/**
	 * Register both shortcodes.
	 *
	 * @since  1.0.0
	 * @return void
	 */
	public function register() {
		add_shortcode( 'productreels', array( $this, 'widget' ) );
		add_shortcode( 'productreels_reel', array( $this, 'reel' ) );
	}

	/**
	 * [productreels id="12"]
	 *
	 * Since 1.1.1 an optional `product` attribute names the product whose
	 * reels a "current product" widget shows, for a page that is not that
	 * product's own (a landing page, say).
	 *
	 * Since 1.1.8 `el_class` adds a class of the site's own, and `css` is what
	 * WPBakery's Design Options save.
	 *
	 * @since  1.0.0
	 * @param  array|string $atts Shortcode attributes.
	 * @return string The mount node, or nothing.
	 */
	public function widget( $atts ) {
		$atts = shortcode_atts(
			array(
				'id'       => 0,
				'product'  => 0,
				'el_class' => '',
				'css'      => '',
			),
			$atts,
			'productreels'
		);

		if ( absint( $atts['id'] ) < 1 && Productreels_WPBakery::is_editing() ) {
			return self::builder_hint( __( 'Choose a widget in the element’s settings.', 'productreels' ) );
		}

		$product_id = absint( $atts['product'] );

		return self::wrap(
			self::widget_markup( absint( $atts['id'] ), $product_id > 0 ? $product_id : null ),
			$atts
		);
	}

	/**
	 * [productreels_reel id="7"] — one reel, no widget chrome.
	 *
	 * @since  1.0.0
	 * @param  array|string $atts Shortcode attributes.
	 * @return string The mount node, or nothing.
	 */
	public function reel( $atts ) {
		$atts = shortcode_atts(
			array(
				'id'       => 0,
				'el_class' => '',
				'css'      => '',
			),
			$atts,
			'productreels_reel'
		);

		if ( absint( $atts['id'] ) < 1 && Productreels_WPBakery::is_editing() ) {
			return self::builder_hint( __( 'Choose a reel in the element’s settings.', 'productreels' ) );
		}

		return self::wrap( self::reel_markup( absint( $atts['id'] ) ), $atts );
	}

	/**
	 * Put the markup in a box carrying the page's own classes, if it has any.
	 *
	 * A plain shortcode prints exactly the mount node it always has. WPBakery
	 * saves Design Options as a whole CSS rule under a generated class and
	 * prints that rule itself; only the class name is wanted here.
	 *
	 * @since  1.1.8
	 * @access private
	 * @param  string $markup The mount node, a notice, or nothing.
	 * @param  array  $atts   Shortcode attributes with `el_class` and `css`.
	 * @return string The markup, boxed when there is a class to carry.
	 */
	private static function wrap( $markup, $atts ) {
		$classes = array_map( 'sanitize_html_class', preg_split( '/\s+/', (string) $atts['el_class'], -1, PREG_SPLIT_NO_EMPTY ) );

		if ( preg_match( '/\.(vc_custom_\d+)/', (string) $atts['css'], $match ) ) {
			$classes[] = $match[1];
		}

		$classes = array_filter( $classes );

		if ( '' === $markup || empty( $classes ) ) {
			return $markup;
		}

		return sprintf( '<div class="productreels-box %1$s">%2$s</div>', esc_attr( implode( ' ', $classes ) ), $markup );
	}

	/**
	 * What an element with nothing chosen shows inside a page builder.
	 *
	 * @since  1.1.8
	 * @access private
	 * @param  string $message What to do next.
	 * @return string The hint.
	 */
	private static function builder_hint( $message ) {
		return sprintf(
			'<div class="prs prs-builder-hint"><strong>%1$s</strong><span>%2$s</span></div>',
			esc_html__( 'ProductReels', 'productreels' ),
			esc_html( $message )
		);
	}

	/**
	 * The mount node for a widget.
	 *
	 * A widget that shows the current product's reels also carries that
	 * product's id: the one given, else the product page being viewed.
	 *
	 * @since  1.0.0
	 * @param  int      $widget_id  Widget id.
	 * @param  int|null $product_id The product, or null for the one being viewed.
	 * @return string The markup, an admin-only notice, or an empty string.
	 */
	public static function widget_markup( $widget_id, $product_id = null ) {
		$widget_id = absint( $widget_id );
		$widgets   = new Productreels_Widgets();
		$summary   = $widget_id > 0 ? $widgets->summary( $widget_id ) : null;

		if ( null === $summary ) {
			return self::missing_notice(
				$widget_id > 0
					/* translators: %d: widget id. */
					? sprintf( __( 'ProductReels: widget #%d was not found.', 'productreels' ), $widget_id )
					: __( 'ProductReels: the shortcode needs a widget id, e.g. [productreels id="1"].', 'productreels' )
			);
		}

		Productreels_Public::request_assets();

		$product_attr = '';

		if ( 'product' === Productreels_Widgets::reel_source( $summary['styles_json'] ) ) {
			$product_id = null === $product_id ? self::current_product_id() : absint( $product_id );

			if ( $product_id > 0 ) {
				$product_attr = sprintf( ' data-product-id="%d"', $product_id );
			}
		}

		return sprintf(
			'<div class="productreels-embed prs" data-widget-id="%1$d" data-version="%2$s" data-name="%3$s"%4$s></div>',
			$summary['id'],
			esc_attr( Productreels_Render_Cache::version( $summary['updated_at'] ) ),
			esc_attr( $summary['name'] ),
			$product_attr // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built above from an integer.
		);
	}

	/**
	 * The product page being viewed, if this request is one.
	 *
	 * @since  1.1.1
	 * @return int The product id, or 0.
	 */
	public static function current_product_id() {
		if ( ! function_exists( 'is_product' ) || ! is_product() ) {
			return 0;
		}

		return absint( get_queried_object_id() );
	}

	/**
	 * The mount node for a single reel.
	 *
	 * @since  1.0.0
	 * @param  int $reel_id Reel id.
	 * @return string The markup, an admin-only notice, or an empty string.
	 */
	public static function reel_markup( $reel_id ) {
		$reel_id = absint( $reel_id );
		$reels   = new Productreels_Reels();

		if ( $reel_id < 1 || ! $reels->exists( $reel_id ) ) {
			return self::missing_notice(
				$reel_id > 0
					/* translators: %d: reel id. */
					? sprintf( __( 'ProductReels: reel #%d was not found.', 'productreels' ), $reel_id )
					: __( 'ProductReels: the shortcode needs a reel id, e.g. [productreels_reel id="1"].', 'productreels' )
			);
		}

		Productreels_Public::request_assets();

		return sprintf(
			'<div class="productreels-embed productreels-embed--single prs" data-reel-id="%1$d" data-version="%2$s"></div>',
			$reel_id,
			esc_attr( Productreels_Render_Cache::version( 'reel' ) )
		);
	}

	/**
	 * Nothing for visitors; a short, plain note for someone who can fix it.
	 *
	 * @since  1.0.0
	 * @access private
	 * @param  string $message What went wrong.
	 * @return string The notice, or an empty string.
	 */
	private static function missing_notice( $message ) {
		if ( ! current_user_can( Productreels_Rest_Controller::CAPABILITY ) ) {
			return '';
		}

		return sprintf(
			'<p class="productreels-notice" style="padding:8px 12px;border:1px dashed #d1d5db;border-radius:6px;font-size:13px;color:#6b7280;">%s</p>',
			esc_html( $message )
		);
	}
}
