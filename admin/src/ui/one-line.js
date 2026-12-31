/**
 * One line of somebody's own words: a reel, widget or product name. The name
 * is read and shortened in its own direction, so an English name in an Arabic
 * admin loses its end and not its start. It stays on the side the page reads
 * from.
 */

import { isRTL } from '@wordpress/i18n';

export const oneLine = {
	truncate: true,
	numberOfLines: 1,
	dir: 'auto',
	align: isRTL() ? 'right' : 'left',
};
