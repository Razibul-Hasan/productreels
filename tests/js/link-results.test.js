import { rowForError, sortLinkResults } from '../../admin/src/link-results';

describe( 'sortLinkResults', () => {
	it( 'reports nothing when every link checked out', () => {
		expect(
			sortLinkResults( [ { ok: { url: 'a' } }, { ok: { url: 'b' } } ] )
		).toEqual( { refused: [], failed: false } );
	} );

	it( 'keeps refused lines apart from failed checks', () => {
		expect(
			sortLinkResults( [
				{ ok: { url: 'a' } },
				{ refused: true },
				{ failed: true },
			] )
		).toEqual( { refused: [ 1 ], failed: true } );
	} );
} );

describe( 'rowForError', () => {
	it( 'counts the server turning the link down as refused', () => {
		expect(
			rowForError( { status: 400, code: 'productreels_url_invalid' } )
		).toEqual( { refused: true } );
	} );

	it( 'counts a dropped connection as a failed check', () => {
		expect( rowForError( { status: 0, code: 'fetch_error' } ) ).toEqual( {
			failed: true,
		} );
	} );

	it( 'counts an expired session as a failed check', () => {
		expect(
			rowForError( { status: 403, code: 'rest_cookie_invalid_nonce' } )
		).toEqual( { failed: true } );
	} );
} );
