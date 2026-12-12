/**
 * Sort the reel sheet's link checks into what to tell the person.
 *
 * A link the server didn't recognise is the link's fault: its line is named
 * so it can be fixed. A check that never came back (a dropped connection, an
 * expired session) is not, and saying "not a YouTube link" about a good link
 * would send them fixing the wrong thing.
 *
 * @param {Array<Object>} rows One per link: { ok }, { refused } or { failed }.
 * @return {{refused: number[], failed: boolean}} Refused indexes, and whether any check failed.
 */
export const sortLinkResults = ( rows ) => ( {
	refused: rows
		.map( ( row, index ) => ( row.refused ? index : -1 ) )
		.filter( ( index ) => index >= 0 ),
	failed: rows.some( ( row ) => row.failed ),
} );

/**
 * A link check that threw: turned down, or never answered?
 *
 * The server turns an unrecognised link down with a 400. Anything else (no
 * connection, an expired session, a server fault) says nothing about the link.
 *
 * @param {{status?: number}} error The request's error (see api/client.js).
 * @return {Object} { refused: true } or { failed: true }.
 */
export const rowForError = ( error ) =>
	error?.status === 400 ? { refused: true } : { failed: true };
