import { showsNothing } from '../../admin/src/screens/editor/reel-check';

describe( 'showsNothing', () => {
	it( 'is true for picked reels with none picked', () => {
		expect( showsNothing( { reelSource: 'chosen' }, [] ) ).toBe( true );
	} );

	it( 'treats a missing source as picked reels', () => {
		expect( showsNothing( {}, [] ) ).toBe( true );
	} );

	it( 'is false when reels come from the product', () => {
		expect( showsNothing( { reelSource: 'product' }, [] ) ).toBe( false );
	} );

	it( 'is true for it without WooCommerce, which has the product pages', () => {
		expect( showsNothing( { reelSource: 'product' }, [], false ) ).toBe(
			true
		);
		expect(
			showsNothing( { reelSource: 'product' }, [ { id: 1 } ], false )
		).toBe( false );
	} );

	it( 'is false once a reel is picked', () => {
		expect( showsNothing( {}, [ { id: 1 } ] ) ).toBe( false );
	} );
} );
