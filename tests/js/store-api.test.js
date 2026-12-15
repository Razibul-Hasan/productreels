/**
 * A cart add that WooCommerce accepted stays a success, whatever the theme's
 * own listeners do with the news.
 */

import { createAddToCart } from '../../src/shared/storeApi';

const CART = { items_count: 1 };

/**
 * Just enough jQuery: wraps elements, and lets a listener's error out of
 * trigger() the way the real one does.
 *
 * @param {Object} listeners Handlers by event name.
 * @return {Function} The stand-in for window.jQuery.
 */
const fakeJQuery = ( listeners ) => ( target ) => ( {
	0: typeof target === 'string' ? document.createElement( 'button' ) : target,
	length: 1,
	trigger: ( name, args = [] ) => {
		if ( listeners[ name ] ) {
			listeners[ name ]( {}, ...args );
		}
	},
} );

const add = () =>
	createAddToCart( { restUrl: 'https://shop.test/wp-json/', nonce: 'n' } )(
		{ id: 7 },
		{ id: 1 }
	);

beforeEach( () => {
	window.fetch = jest.fn( async () => ( {
		ok: true,
		json: async () => CART,
	} ) );
} );

afterEach( () => {
	delete window.jQuery;
	delete window.fetch;
	document.body.innerHTML = '';
	document.body.className = '';
} );

describe( 'createAddToCart', () => {
	it( 'gives added_to_cart listeners a button they can use', async () => {
		let button;

		window.jQuery = fakeJQuery( {
			// What the Bricks theme does.
			added_to_cart: ( event, fragments, hash, $button ) => {
				$button[ 0 ].removeAttribute( 'disabled' );
				button = $button[ 0 ];
			},
		} );

		await expect( add() ).resolves.toEqual( CART );
		expect( button ).toBeInstanceOf( window.HTMLElement );
		expect( button.isConnected ).toBe( false );
	} );

	it( 'still succeeds, and still fires the rest, when a listener throws', async () => {
		const added = jest.fn();

		window.jQuery = fakeJQuery( {
			wc_fragment_refresh: () => {
				throw new Error( 'theme bug' );
			},
			added_to_cart: added,
		} );

		await expect( add() ).resolves.toEqual( CART );
		expect( added ).toHaveBeenCalledTimes( 1 );
		expect( console ).toHaveErrored();
	} );

	it( 'still fails when WooCommerce refuses the product', async () => {
		window.fetch = jest.fn( async () => ( {
			ok: false,
			json: async () => ( { message: '<b>Out of stock</b>' } ),
		} ) );

		await expect( add() ).rejects.toThrow( 'Out of stock' );
	} );

	it( 'asks a classic checkout on the page to redraw its order', async () => {
		const redraw = jest.fn();

		window.jQuery = fakeJQuery( { update_checkout: redraw } );

		await add();
		expect( redraw ).not.toHaveBeenCalled();

		document.body.innerHTML = '<form class="checkout"></form>';

		await add();
		expect( redraw ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'keeps Woodmart from opening its cart behind the player', async () => {
		const seen = [];

		window.jQuery = fakeJQuery( {
			added_to_cart: ( event, fragments ) => seen.push( fragments ),
		} );

		await add();
		window.woodmart_settings = {};
		await add();
		delete window.woodmart_settings;

		expect( seen ).toEqual( [ {}, { stop_reload: true } ] );
	} );

	it( 'refreshes a cart page Woodmart kept the news from', async () => {
		const update = jest.fn();

		window.woodmart_settings = {};
		window.jQuery = fakeJQuery( { wc_update_cart: update } );
		document.body.className = 'woocommerce-cart';

		await add();
		delete window.woodmart_settings;

		expect( update ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'tries once more with the fresh nonce when the page’s has expired', async () => {
		const refused = {
			ok: false,
			status: 403,
			headers: { get: ( name ) => ( name === 'Nonce' ? 'new' : null ) },
			json: async () => ( { code: 'woocommerce_rest_invalid_nonce' } ),
		};

		window.fetch = jest
			.fn()
			.mockResolvedValueOnce( refused )
			.mockResolvedValue( { ok: true, json: async () => CART } );

		await expect( add() ).resolves.toEqual( CART );
		expect( window.fetch ).toHaveBeenCalledTimes( 2 );
		expect( window.fetch.mock.calls[ 1 ][ 1 ].headers.Nonce ).toBe( 'new' );

		window.fetch = jest.fn( async () => refused );

		await expect( add() ).rejects.toThrow();
		expect( window.fetch ).toHaveBeenCalledTimes( 2 );
	} );
} );
