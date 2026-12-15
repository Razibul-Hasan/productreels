/**
 * What happens once a product is in the cart: the shopper stays on the reel
 * with a link to the cart, or goes to the cart page, as the widget says.
 */

import { __ } from '@wordpress/i18n';

/**
 * @param {Object}   options
 * @param {boolean}  options.redirect  The widget's `cartRedirect`.
 * @param {string}   options.cartUrl   The cart page; empty when the store has none.
 * @param {boolean}  [options.preview] In the editor, where leaving the page would lose the owner's work.
 * @param {Function} [options.onToast] (tone, message, link) => void.
 * @param {Function} [options.go]      Opens a URL in this tab.
 */
export const afterAdd = ( {
	redirect,
	cartUrl,
	preview = false,
	onToast = () => {},
	go = ( url ) => window.location.assign( url ),
} ) => {
	if ( redirect && cartUrl && ! preview ) {
		onToast( 'success', __( 'Added! Opening your cart…', 'productreels' ) );
		go( cartUrl );

		return;
	}

	if ( redirect && cartUrl ) {
		onToast(
			'success',
			__(
				'Added to cart. On your site, the cart page opens now.',
				'productreels'
			)
		);

		return;
	}

	onToast(
		'success',
		__( 'Product added to cart!', 'productreels' ),
		cartUrl
			? {
					href: cartUrl,
					text: __( 'View cart', 'productreels' ),
					newTab: preview,
				}
			: undefined
	);
};
