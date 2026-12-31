/**
 * A link as people say it: the path for this site's own pages, the host and
 * path for anywhere else.
 *
 * @param {string} url The link.
 * @return {string} The short form.
 */
export const shortUrl = ( url ) => {
	try {
		const parsed = new URL( url );
		const path = `${ parsed.pathname }${ parsed.search }`.replace(
			/\/$/,
			''
		);

		if ( parsed.host === window.location.host ) {
			return path || '/';
		}

		return `${ parsed.host.replace( /^www\./, '' ) }${ path }`;
	} catch ( error ) {
		return url;
	}
};
