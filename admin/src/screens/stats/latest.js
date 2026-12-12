/**
 * Keep only the newest of overlapping requests.
 *
 * Switching the range quickly starts a request per step, and they can come
 * back in any order. Wrapped, an answer (or a failure) arrives only if no
 * later request has started since; a stale one never settles.
 *
 * @return {Function} Wraps a promise: ( promise ) => promise.
 */
export const latestOnly = () => {
	let newest = 0;

	return ( promise ) => {
		const ticket = ++newest;

		return new Promise( ( resolve, reject ) => {
			promise.then(
				( value ) => ticket === newest && resolve( value ),
				( error ) => ticket === newest && reject( error )
			);
		} );
	};
};
