/**
 * Whether a widget has never had anything counted, as far as a range shows.
 *
 * All time with nothing says so directly. A day range with nothing says so
 * only when it reaches back to the day the widget was made; for an older
 * widget it is just a quiet stretch, not a widget waiting to be placed.
 *
 * @param {string} range     `all` or a number of days.
 * @param {Object} totals    { views, clicks, orders } for the range.
 * @param {string} createdAt The widget's creation time, "Y-m-d H:i:s".
 * @param {Date}   now       Today (for tests).
 * @return {boolean} True when nothing has been counted yet.
 */
export const nothingYet = ( range, totals, createdAt, now = new Date() ) => {
	if ( totals.views || totals.clicks || totals.orders ) {
		return false;
	}

	if ( range === 'all' ) {
		return true;
	}

	if ( ! createdAt ) {
		return false;
	}

	const start = new Date( now );

	start.setDate( start.getDate() - ( Number( range ) - 1 ) );

	return createdAt.slice( 0, 10 ) >= start.toISOString().slice( 0, 10 );
};
