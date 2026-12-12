/**
 * The server's upload limit, checked before a video is sent.
 *
 * A file over the limit would upload for minutes and then fail; checking
 * first says so at once, with the limit, and the rest of the drop still
 * uploads.
 */

import { __, _n, sprintf } from '@wordpress/i18n';

/**
 * Split files into those within the limit and the names of the rest.
 *
 * @param {Array<{name: string, size: number}>} files The files.
 * @param {number}                              max   Bytes; 0 or less for no limit.
 * @return {{fits: Array, tooBig: string[]}} The split.
 */
export const splitBySize = ( files, max ) => {
	if ( ! ( max > 0 ) ) {
		return { fits: files, tooBig: [] };
	}

	return {
		fits: files.filter( ( file ) => file.size <= max ),
		tooBig: files
			.filter( ( file ) => file.size > max )
			.map( ( file ) => file.name ),
	};
};

/**
 * What to say about files that were over the limit.
 *
 * @param {string[]} names    The files' names.
 * @param {string}   maxLabel The limit, formatted ("64 MB").
 * @return {string} The message, or '' when there were none.
 */
export const tooBigMessage = ( names, maxLabel ) => {
	if ( names.length === 0 ) {
		return '';
	}

	if ( names.length === 1 ) {
		return sprintf(
			/* translators: 1: file name, 2: upload limit, e.g. "64 MB". */
			__(
				'“%1$s” is larger than the %2$s upload limit.',
				'productreels'
			),
			names[ 0 ],
			maxLabel
		);
	}

	return sprintf(
		/* translators: 1: number of files, 2: upload limit, e.g. "64 MB". */
		_n(
			'%1$s video is larger than the %2$s upload limit and was not added.',
			'%1$s videos are larger than the %2$s upload limit and were not added.',
			names.length,
			'productreels'
		),
		names.length,
		maxLabel
	);
};

/**
 * What to say when an upload request failed.
 *
 * @param {number} status        The HTTP status.
 * @param {string} serverMessage The server's own message, if it sent one.
 * @return {string} The message.
 */
export const uploadFailureMessage = ( status, serverMessage = '' ) => {
	if ( status === 413 ) {
		return __(
			'This video is larger than your server accepts. Ask your host to raise the upload limit, or upload a smaller file.',
			'productreels'
		);
	}

	return (
		serverMessage ||
		__( 'The upload failed. Please try again.', 'productreels' )
	);
};
