import { mergeUnsaved } from '../../admin/src/hooks/unsaved-registry';

const entries = ( ...rows ) =>
	new Map(
		rows.map( ( [ key, dirty, label ] ) => [ key, { dirty, label } ] )
	);

describe( 'mergeUnsaved', () => {
	it( 'is clean with no screens registered', () => {
		expect( mergeUnsaved( new Map() ) ).toEqual( {
			dirty: false,
			label: '',
		} );
	} );

	it( 'is dirty when any screen is dirty, with its label', () => {
		expect(
			mergeUnsaved(
				entries( [ 'a', true, 'Homepage' ], [ 'b', false, '' ] )
			)
		).toEqual( { dirty: true, label: 'Homepage' } );
	} );

	it( 'names the most recently dirtied screen', () => {
		expect(
			mergeUnsaved(
				entries(
					[ 'a', true, 'Homepage' ],
					[ 'b', true, 'Summer reel' ]
				)
			)
		).toEqual( { dirty: true, label: 'Summer reel' } );
	} );

	it( 'keeps the editor dirty when the reel sheet on top becomes clean', () => {
		expect(
			mergeUnsaved(
				entries(
					[ 'a', true, 'Homepage' ],
					[ 'b', false, 'Summer reel' ]
				)
			)
		).toEqual( { dirty: true, label: 'Homepage' } );
	} );
} );
