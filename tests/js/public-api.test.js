/**
 * A cached page outlives the REST nonce printed in it; the reels must not
 * vanish with it.
 */

jest.mock(
	'@shared/storeApi',
	() => ( { createAddToCart: () => {}, createGetProduct: () => {} } ),
	{ virtual: true }
);

const answer = ( status, body ) => ( {
	ok: status < 400,
	status,
	json: async () => body,
} );

const load = ( nonce ) => {
	window.productreelsPublic = { apiBase: '/api/', nonce };

	let services;

	jest.isolateModules( () => {
		services = require( '../../public/src/services' );
	} );

	return services;
};

afterEach( () => {
	delete window.fetch;
	delete window.productreelsPublic;
} );

describe( 'the public API', () => {
	it( 'reads without the nonce once WordPress says it has expired', async () => {
		window.fetch = jest.fn( async ( url, init ) =>
			init.headers[ 'X-WP-Nonce' ]
				? answer( 403, { code: 'rest_cookie_invalid_nonce' } )
				: answer( 200, { id: 3 } )
		);

		const { api } = load( 'old' );

		await expect( api( 'render/3' ) ).resolves.toEqual( { id: 3 } );
		expect( window.fetch ).toHaveBeenCalledTimes( 2 );

		// And does not ask with the dead nonce again.
		await api( 'render/4' );
		expect( window.fetch ).toHaveBeenCalledTimes( 3 );
	} );

	it( 'leaves any other refusal alone', async () => {
		window.fetch = jest.fn( async () =>
			answer( 403, { code: 'productreels_forbidden', message: 'Off' } )
		);

		await expect( load( 'good' ).api( 'render/3' ) ).rejects.toThrow(
			'Off'
		);
		expect( window.fetch ).toHaveBeenCalledTimes( 1 );
	} );
} );
