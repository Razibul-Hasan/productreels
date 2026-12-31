/**
 * The spans of time Statistics can show, and what to say about them.
 */

import { __, sprintf } from '@wordpress/i18n';
import { formatNumber } from '../../format';

/** The choices, as [ value, label ]: `all`, or a number of days. */
export const RANGES = [
	[ 'all', __( 'All time', 'productreels' ) ],
	[ '90', __( '90 days', 'productreels' ) ],
	[ '30', __( '30 days', 'productreels' ) ],
	[ '7', __( '7 days', 'productreels' ) ],
];

/**
 * The line under the title.
 *
 * @param {string} name  The widget's name.
 * @param {string} range `all` or a number of days.
 * @return {string} The line.
 */
export const rangeText = ( name, range ) =>
	range === 'all'
		? sprintf(
				/* translators: %s: widget name. */
				__( '%s, all time.', 'productreels' ),
				name
			)
		: sprintf(
				/* translators: 1: widget name; 2: number of days. */
				__( '%1$s, last %2$s days.', 'productreels' ),
				name,
				formatNumber( Number( range ) )
			);

/**
 * Whether a day range reaches back before dated numbers were kept.
 *
 * @param {string} range `all` or a number of days.
 * @param {string} since First dated day, Y-m-d.
 * @return {boolean} Whether it does.
 */
export const startsBeforeSince = ( range, since ) => {
	if ( range === 'all' || ! since ) {
		return false;
	}

	const start = new Date();

	start.setDate( start.getDate() - ( Number( range ) - 1 ) );

	return start.toISOString().slice( 0, 10 ) < since;
};

/**
 * A day in the admin's language. Days are calendar days: read at noon UTC
 * and printed as UTC, no time zone can move them.
 *
 * @param {string} day     Y-m-d.
 * @param {Object} options How to print it, for Intl.
 * @return {string} The day.
 */
export const formatDay = (
	day,
	options = { month: 'short', day: 'numeric' }
) => {
	const date = new Date( `${ day }T12:00:00Z` );
	const how = { ...options, timeZone: 'UTC' };

	try {
		return new Intl.DateTimeFormat(
			document.documentElement.lang || undefined,
			how
		).format( date );
	} catch ( error ) {
		return new Intl.DateTimeFormat( undefined, how ).format( date );
	}
};
