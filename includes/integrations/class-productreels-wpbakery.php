<?php
/**
 * WPBakery Page Builder integration.
 *
 * @link       https://bestwebexpert.com/productreels
 * @since      1.1.8
 *
 * @package    Productreels
 * @subpackage Productreels/includes/integrations
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Maps both ProductReels shortcodes as WPBakery elements.
 *
 * The elements save the plugin's own [productreels] and [productreels_reel]
 * shortcodes, so a page keeps working when WPBakery is switched off, and a
 * shortcode typed by hand opens as an element. The mapping is lean: the lists
 * of widgets and reels are read only when an editor asks for the settings,
 * never on a visitor's page view.
 *
 * Everything hangs off WPBakery's own hooks, so without WPBakery nothing runs.
 *
 * @since      1.1.8
 * @package    Productreels
 * @subpackage Productreels/includes/integrations
 * @author     bestwpexpert <https://bestwebexpert.com/>
 */
class Productreels_WPBakery {

	/**
	 * The stylesheet that draws the element icon.
	 *
	 * @since 1.1.8
	 * @var   string
	 */
	const ICON_CSS = 'admin/css/productreels-wpbakery.css';

	/**
	 * The longest list offered as a dropdown. Above it the ID is typed in:
	 * a dropdown missing the saved choice would lose it on the next save.
	 *
	 * @since 1.1.8
	 * @var   int
	 */
	const MAX_OPTIONS = 500;

	/**
	 * Hook the integration.
	 *
	 * @since  1.1.8
	 * @param  Productreels_Loader $loader The plugin's hook loader.
	 * @return void
	 */
	public static function register( $loader ) {
		$loader->add_action( 'vc_before_init', 'Productreels_WPBakery', 'map' );
		$loader->add_action( 'wp_enqueue_scripts', 'Productreels_WPBakery', 'load_assets_in_editor', 20 );
	}

	/**
	 * Register both elements.
	 *
	 * @since  1.1.8
	 * @return void
	 */
	public static function map() {
		if ( ! function_exists( 'vc_lean_map' ) ) {
			return;
		}

		vc_lean_map( 'productreels', array( __CLASS__, 'widget_settings' ) );
		vc_lean_map( 'productreels_reel', array( __CLASS__, 'reel_settings' ) );
	}

	/**
	 * Whether this request draws a page inside WPBakery's frontend editor.
	 *
	 * @since  1.1.8
	 * @return bool
	 */
	public static function is_editing() {
		return function_exists( 'vc_is_page_editable' ) && vc_is_page_editable();
	}

	/**
	 * Load the public bundle in the frontend editor from the start.
	 *
	 * A page with no reels loads no ProductReels assets, so a reel element
	 * added to it in the editor would have nothing to draw it.
	 *
	 * @since  1.1.8
	 * @return void
	 */
	public static function load_assets_in_editor() {
		if ( self::is_editing() ) {
			Productreels_Public::request_assets();
		}
	}

	/**
	 * The "ProductReels" element: a widget.
	 *
	 * @since  1.1.8
	 * @return array<string,mixed> WPBakery element settings.
	 */
	public static function widget_settings() {
		$params = array(
			self::id_param(
				new Productreels_Widgets(),
				'name',
				__( 'Widget', 'productreels' ),
				__( '— Choose a widget —', 'productreels' ),
				__( 'Create widgets and change their layout, colours and player in ProductReels → Widgets.', 'productreels' )
			),
		);

		if ( class_exists( 'WooCommerce' ) ) {
			$params[] = array(
				'type'        => 'textfield',
				'heading'     => __( 'Product ID', 'productreels' ),
				'param_name'  => 'product',
				'description' => __( 'Optional. Only for widgets that show the current product’s reels: the product to use on a page that is not a product page.', 'productreels' ),
			);
		}

		return self::element(
			'productreels',
			__( 'ProductReels', 'productreels' ),
			__( 'Shoppable video reels widget', 'productreels' ),
			$params
		);
	}

	/**
	 * The "ProductReels: single reel" element.
	 *
	 * @since  1.1.8
	 * @return array<string,mixed> WPBakery element settings.
	 */
	public static function reel_settings() {
		return self::element(
			'productreels_reel',
			__( 'ProductReels: single reel', 'productreels' ),
			__( 'One shoppable video reel', 'productreels' ),
			array(
				self::id_param(
					new Productreels_Reels(),
					'title',
					__( 'Reel', 'productreels' ),
					__( '— Choose a reel —', 'productreels' ),
					__( 'Add reels in ProductReels → Reels.', 'productreels' )
				),
			)
		);
	}

	/**
	 * The settings both elements share, around their own params.
	 *
	 * @since  1.1.8
	 * @access private
	 * @param  string  $tag         Shortcode tag.
	 * @param  string  $name        Element name.
	 * @param  string  $description One line under the name.
	 * @param  array[] $params      The element's own params.
	 * @return array<string,mixed> WPBakery element settings.
	 */
	private static function element( $tag, $name, $description, $params ) {
		$params[] = array(
			'type'        => 'textfield',
			'heading'     => __( 'Extra class name', 'productreels' ),
			'param_name'  => 'el_class',
			'description' => __( 'Optional. A class for your own CSS.', 'productreels' ),
		);

		$params[] = array(
			'type'       => 'css_editor',
			'heading'    => __( 'CSS box', 'productreels' ),
			'param_name' => 'css',
			'group'      => __( 'Design Options', 'productreels' ),
		);

		return array(
			'name'              => $name,
			'base'              => $tag,
			'description'       => $description,
			'icon'              => 'productreels-wpbakery-icon',
			'category'          => __( 'ProductReels', 'productreels' ),
			'admin_enqueue_css' => PRODUCTREELS_URL . self::ICON_CSS,
			'front_enqueue_css' => PRODUCTREELS_URL . self::ICON_CSS,
			'params'            => $params,
		);
	}

	/**
	 * The "which one" param: a dropdown by name, or an ID field on a site
	 * with more items than a dropdown can sensibly hold.
	 *
	 * @since  1.1.8
	 * @access private
	 * @param  Productreels_Widgets|Productreels_Reels $repository  Where the items live.
	 * @param  string                                  $name_key    The item's name column.
	 * @param  string                                  $heading     Param label.
	 * @param  string                                  $placeholder The empty option.
	 * @param  string                                  $description Help text.
	 * @return array<string,mixed> The param.
	 */
	private static function id_param( $repository, $name_key, $heading, $placeholder, $description ) {
		$param = array(
			'type'        => 'dropdown',
			'heading'     => $heading,
			'param_name'  => 'id',
			'description' => $description,
			'admin_label' => true,
		);

		// WPBakery's dropdown values are label => value.
		$options = array( $placeholder => '' );
		$page    = 1;

		do {
			$result = $repository->paginate(
				array(
					'page'     => $page,
					'per_page' => 100,
					'orderby'  => $name_key,
					'order'    => 'ASC',
				)
			);

			if ( $result['total'] > self::MAX_OPTIONS ) {
				$param['type']    = 'textfield';
				$param['heading'] = sprintf(
					/* translators: %s: "Widget" or "Reel". */
					__( '%s ID', 'productreels' ),
					$heading
				);

				return $param;
			}

			foreach ( $result['items'] as $item ) {
				$label = sprintf(
					/* translators: 1: widget name, 2: widget id. */
					__( '%1$s (#%2$d)', 'productreels' ),
					'' !== (string) $item[ $name_key ] ? $item[ $name_key ] : __( 'Untitled', 'productreels' ),
					$item['id']
				);

				$options[ $label ] = (string) $item['id'];
			}

			++$page;
		} while ( $page <= $result['pages'] );

		$param['value'] = $options;
		$param['std']   = '';

		return $param;
	}
}
