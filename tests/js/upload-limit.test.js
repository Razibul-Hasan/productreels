import {
	splitBySize,
	tooBigMessage,
	uploadFailureMessage,
} from '../../admin/src/upload-limit';

describe( 'splitBySize', () => {
	const files = [
		{ name: 'small.mp4', size: 50 },
		{ name: 'exact.mp4', size: 100 },
		{ name: 'big.mp4', size: 101 },
	];

	it( 'keeps files up to the limit and names the rest', () => {
		const { fits, tooBig } = splitBySize( files, 100 );

		expect( fits.map( ( file ) => file.name ) ).toEqual( [
			'small.mp4',
			'exact.mp4',
		] );
		expect( tooBig ).toEqual( [ 'big.mp4' ] );
	} );

	it( 'lets everything through when there is no limit', () => {
		expect( splitBySize( files, 0 ).tooBig ).toEqual( [] );
	} );
} );

describe( 'tooBigMessage', () => {
	it( 'is empty when nothing was too big', () => {
		expect( tooBigMessage( [], '64 MB' ) ).toBe( '' );
	} );

	it( 'names the file and the limit', () => {
		const message = tooBigMessage( [ 'big.mp4' ], '64 MB' );

		expect( message ).toContain( 'big.mp4' );
		expect( message ).toContain( '64 MB' );
	} );

	it( 'counts several files', () => {
		expect( tooBigMessage( [ 'a.mp4', 'b.mp4' ], '64 MB' ) ).toContain(
			'2'
		);
	} );
} );

describe( 'uploadFailureMessage', () => {
	it( 'explains a 413 as a size problem', () => {
		expect( uploadFailureMessage( 413, 'x' ) ).toContain(
			'larger than your server accepts'
		);
	} );

	it( 'passes the server message through', () => {
		expect( uploadFailureMessage( 500, 'Disk full' ) ).toBe( 'Disk full' );
	} );

	it( 'falls back to the generic message', () => {
		expect( uploadFailureMessage( 500 ) ).toBe(
			'The upload failed. Please try again.'
		);
	} );
} );
