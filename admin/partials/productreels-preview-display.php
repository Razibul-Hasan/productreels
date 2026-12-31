<?php
/**
 * The page inside the live preview's frame.
 *
 * Nothing but a place to draw in: what it shows comes from the admin screen
 * around it, so opened on its own it stays empty.
 *
 * @link       https://bestwebexpert.com/productreels
 * @since      1.2.0
 *
 * @package    Productreels
 * @subpackage Productreels/admin/partials
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<meta name="robots" content="noindex">
	<title><?php esc_html_e( 'Live preview', 'productreels' ); ?></title>
	<?php wp_print_styles( 'productreels-preview' ); ?>
</head>
<body>
	<div id="productreels-preview"></div>
	<?php wp_print_scripts( 'productreels-preview' ); ?>
</body>
</html>
