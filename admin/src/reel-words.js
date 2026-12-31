/**
 * The words that describe a reel, the same on every screen.
 */

import { __, _n, sprintf } from '@wordpress/i18n';
import { formatNumber } from './format';

/** Where a reel's first video comes from; uploads need no word. */
export const SOURCE_NAMES = {
	youtube: __( 'YouTube Shorts', 'productreels' ),
	vimeo: __( 'Vimeo', 'productreels' ),
	hosted: __( 'Video link', 'productreels' ),
};

const linksOf = ( reel, type ) =>
	( Array.isArray( reel.links ) ? reel.links : [] ).filter(
		( link ) => link.btn_type === type
	);

/**
 * Tagged products and buttons on a reel.
 *
 * @param {Object} reel A reel.
 * @return {{products: number, buttons: number}} The counts.
 */
export const linkCounts = ( reel ) => ( {
	products: linksOf( reel, 'product' ).length,
	buttons: linksOf( reel, 'custom' ).length,
} );

export const productsLabel = ( count ) =>
	sprintf(
		/* translators: %s: number of tagged products. */
		_n( '%s product', '%s products', count, 'productreels' ),
		formatNumber( count )
	);

export const buttonsLabel = ( count ) =>
	sprintf(
		/* translators: %s: number of custom buttons. */
		_n( '%s button', '%s buttons', count, 'productreels' ),
		formatNumber( count )
	);

export const widgetsLabel = ( count ) =>
	count > 0
		? sprintf(
				/* translators: %s: number of widgets the reel is in. */
				_n( 'In %s widget', 'In %s widgets', count, 'productreels' ),
				formatNumber( count )
			)
		: __( 'Not used yet', 'productreels' );

/**
 * What a reel sells, in a few words.
 *
 * @param {Object} reel A reel.
 * @return {string} The words.
 */
export const sells = ( reel ) => {
	const products = linksOf( reel, 'product' );

	if ( products.length ) {
		const first =
			products[ 0 ].buttonText || __( 'Product', 'productreels' );

		return products.length === 1
			? first
			: sprintf(
					/* translators: 1: a product name, 2: how many more products are tagged. */
					_n(
						'%1$s and %2$d more',
						'%1$s and %2$d more',
						products.length - 1,
						'productreels'
					),
					first,
					products.length - 1
				);
	}

	const buttons = linksOf( reel, 'custom' );

	return buttons.length
		? _n(
				'Custom button',
				'Custom buttons',
				buttons.length,
				'productreels'
			)
		: __( 'No links', 'productreels' );
};
