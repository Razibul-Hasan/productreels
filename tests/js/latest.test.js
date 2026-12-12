import { latestOnly } from '../../admin/src/screens/stats/latest';

const deferred = () => {
	let resolve;
	let reject;
	const promise = new Promise( ( yes, no ) => {
		resolve = yes;
		reject = no;
	} );

	return { promise, resolve, reject };
};

const flush = () => new Promise( ( done ) => setTimeout( done, 0 ) );

describe( 'latestOnly', () => {
	it( 'drops an earlier answer that arrives last', async () => {
		const latest = latestOnly();
		const slow = deferred();
		const fast = deferred();
		const seen = [];

		latest( slow.promise ).then( ( value ) => seen.push( value ) );
		latest( fast.promise ).then( ( value ) => seen.push( value ) );

		fast.resolve( '7 days' );
		await flush();
		slow.resolve( 'all time' );
		await flush();

		expect( seen ).toEqual( [ '7 days' ] );
	} );

	it( 'drops a stale failure too', async () => {
		const latest = latestOnly();
		const old = deferred();
		const current = deferred();
		const errors = [];

		latest( old.promise ).catch( ( error ) => errors.push( error ) );
		latest( current.promise ).catch( () => {} );

		old.reject( new Error( 'stale' ) );
		await flush();

		expect( errors ).toEqual( [] );
	} );

	it( 'passes the latest failure through', async () => {
		const latest = latestOnly();
		const only = deferred();
		const errors = [];

		latest( only.promise ).catch( ( error ) =>
			errors.push( error.message )
		);
		only.reject( new Error( 'gone' ) );
		await flush();

		expect( errors ).toEqual( [ 'gone' ] );
	} );
} );
