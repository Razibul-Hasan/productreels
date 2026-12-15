/**
 * Add to cart through the WooCommerce Store API.
 *
 * One POST to /wc/store/v1/cart/add-item with the Store API nonce, then the
 * two things a theme needs to notice: a DOM event anyone can listen for, and
 * the classic `wc_fragment_refresh` trigger that updates header cart counts.
 *
 * And one read: the product as the Store API describes it — its gallery, its
 * attributes and its variations — for the classic card's product panel. The
 * route is public, so it needs no nonce and adds no route of our own.
 */

import { __ } from '@wordpress/i18n';

/**
 * Trigger a classic WooCommerce event on the body.
 *
 * jQuery lets a listener's error out of trigger(). By now the product is in
 * the cart, so an error in someone else's script is logged and never turned
 * into a failed add.
 *
 * @param {string} name   The event name.
 * @param {Array}  [args] What its listeners are passed.
 */
const announce = ( name, args ) => {
	try {
		window.jQuery( document.body ).trigger( name, args );
	} catch ( error ) {
		// eslint-disable-next-line no-console
		console.error( error );
	}
};

/**
 * @param {Response} response What fetch answered.
 * @return {Promise<any>} Its JSON, or null when it is not JSON.
 */
const readJson = async ( response ) => {
	try {
		return await response.json();
	} catch ( error ) {
		return null;
	}
};

/**
 * Tell the theme, and any cart or checkout on this page, that a product is in.
 *
 * Woodmart answers `added_to_cart` by opening its side cart or a popup. Both
 * sit behind the player and take the keyboard with them, so it is told not to
 * in its own words, `stop_reload`: the player has its own message. Woodmart
 * then keeps the event from WooCommerce's cart page script, which is called
 * directly instead.
 */
const announceAdded = () => {
	const body = document.body;
	const woodmart = !! window.woodmart_settings;

	announce( 'wc_fragment_refresh' );
	// Listeners expect the clicked button and read $button[ 0 ] unchecked
	// (Bricks does). They get one that is not on the page, so nothing they do
	// to it reaches the button React renders.
	announce( 'added_to_cart', [
		woodmart ? { stop_reload: true } : {},
		'',
		window.jQuery( '<button type="button"></button>' ),
	] );

	if ( woodmart && body.classList.contains( 'woocommerce-cart' ) ) {
		announce( 'wc_update_cart', [ true ] );
	}

	// The classic checkout redraws its order only when asked.
	if ( document.querySelector( 'form.checkout' ) ) {
		announce( 'update_checkout' );
	}
};

/**
 * Build the add-to-cart function for a given site.
 *
 * With a `widgetId` (the storefront's, never the editor preview's), the
 * request also names the reel and widget the product was added from, so the
 * order it ends up in counts as a sale from that reel.
 *
 * @param {Object} config            Site details.
 * @param {string} config.restUrl    The REST root, e.g. https://site/wp-json/.
 * @param {string} config.nonce      The wc_store_api nonce.
 * @param {number} [config.widgetId] The widget, 0 for a standalone reel; omit to send no attribution.
 * @return {Function} (product, link, quantity, variation, reel) => Promise<Object> resolving to the cart.
 *                    `variation` is the chosen attributes of a variable product,
 *                    as [ { attribute, value } ], with `product.id` the variation's.
 */
export const createAddToCart = ( { restUrl, nonce: printed, widgetId } ) => {
	let nonce = printed || '';

	return async ( product, link, quantity = 1, variation, reel ) => {
		if ( ! restUrl ) {
			throw new Error(
				__( 'WooCommerce is not available.', 'productreels' )
			);
		}

		let url = `${ restUrl }wc/store/v1/cart/add-item`;

		if ( widgetId !== undefined && reel && reel.id ) {
			// Plain permalinks put the route in ?rest_route=, so join with &.
			url += `${ url.includes( '?' ) ? '&' : '?' }productreels_reel=${ Number(
				reel.id
			) }&productreels_widget=${ Number( widgetId ) }`;
		}

		const send = () =>
			fetch( url, {
				method: 'POST',
				credentials: 'same-origin',
				headers: {
					'Content-Type': 'application/json',
					Nonce: nonce,
				},
				body: JSON.stringify( {
					id: Number( product.id ),
					quantity,
					...( variation && variation.length ? { variation } : {} ),
				} ),
			} );

		let response = await send();
		let body = await readJson( response );

		// A cached page can be older than the nonce printed in it. The refusal
		// carries a fresh one: take it and ask once more.
		if (
			! response.ok &&
			body &&
			body.code === 'woocommerce_rest_invalid_nonce' &&
			response.headers.get( 'Nonce' )
		) {
			nonce = response.headers.get( 'Nonce' );
			response = await send();
			body = await readJson( response );
		}

		if ( ! response.ok ) {
			const message =
				body && typeof body.message === 'string'
					? stripTags( body.message )
					: '';

			throw new Error( message );
		}

		// Let the theme know. The classic hook keeps mini-cart counters honest.
		document.dispatchEvent(
			new CustomEvent( 'productreels:added-to-cart', {
				bubbles: true,
				detail: { product, link, cart: body },
			} )
		);

		if ( window.jQuery ) {
			announceAdded();
		}

		return body;
	};
};

/** Product lookups by REST root and id, kept for the life of the page. */
const details = new Map();

/**
 * Build the product-details lookup for a given site.
 *
 * @param {Object} config         Site details.
 * @param {string} config.restUrl The REST root, e.g. https://site/wp-json/.
 * @return {Function} (id) => Promise<Object> resolving to the Store API product.
 */
export const createGetProduct =
	( { restUrl } ) =>
	( id ) => {
		if ( ! restUrl ) {
			return Promise.reject( new Error( '' ) );
		}

		const key = `${ restUrl }|${ Number( id ) }`;

		if ( ! details.has( key ) ) {
			const promise = fetch(
				`${ restUrl }wc/store/v1/products/${ Number( id ) }`,
				{ credentials: 'same-origin' }
			).then( ( response ) => {
				if ( ! response.ok ) {
					throw new Error( `HTTP ${ response.status }` );
				}

				return response.json();
			} );

			// A failed lookup is not kept, so the next open tries again.
			promise.catch( () => details.delete( key ) );
			details.set( key, promise );
		}

		return details.get( key );
	};

const stripTags = ( html ) => {
	const box = document.createElement( 'div' );

	box.innerHTML = html;

	return ( box.textContent || '' ).trim();
};
