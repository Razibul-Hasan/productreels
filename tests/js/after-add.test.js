/**
 * Where a shopper ends up after Add to cart.
 */

import { afterAdd } from '../../src/shared/after-add';

const run = ( options ) => {
	const go = jest.fn();
	const onToast = jest.fn();

	afterAdd( { cartUrl: '/cart', go, onToast, ...options } );

	return { go, onToast };
};

describe( 'afterAdd', () => {
	it( 'stays on the reel with a link to the cart when off', () => {
		const { go, onToast } = run( { redirect: false } );

		expect( go ).not.toHaveBeenCalled();
		expect( onToast.mock.calls[ 0 ][ 2 ] ).toMatchObject( {
			href: '/cart',
			newTab: false,
		} );
	} );

	it( 'stays when the widget was saved before the setting existed', () => {
		expect( run( {} ).go ).not.toHaveBeenCalled();
	} );

	it( 'opens the cart page when on', () => {
		expect( run( { redirect: true } ).go ).toHaveBeenCalledWith( '/cart' );
	} );

	it( 'never leaves the editor', () => {
		const { go, onToast } = run( { redirect: true, preview: true } );

		expect( go ).not.toHaveBeenCalled();
		expect( onToast ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'stays, without a link, when the store has no cart page', () => {
		const { go, onToast } = run( { redirect: true, cartUrl: '' } );

		expect( go ).not.toHaveBeenCalled();
		expect( onToast.mock.calls[ 0 ][ 2 ] ).toBeUndefined();
	} );
} );
