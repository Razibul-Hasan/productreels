/**
 * The picture of a reel: its own cover, the one its video came with, or the
 * first moment of the video itself.
 *
 * Most uploaded videos have no cover of their own, so the last one is common.
 * It is taken once per video and kept for as long as the page is open.
 */

import { useEffect, useState } from '@wordpress/element';
import { frameGrabber } from '../media';

/** How many videos load at the same time, only to take a picture. */
const AT_ONCE = 2;
/** A video that doesn't answer gives up its place after this long. */
const PATIENCE = 12000;

/** What was taken, by the video's address. */
const taken = new Map();
/** Videos in line, the next one first: `{ url, tell }`, who to tell. */
const waiting = [];
const loading = new Set();
/** How many were asked for just now, together. */
let together = 0;
let planned = false;

const load = ( entry ) => {
	const { url, tell } = entry;
	const grab = frameGrabber( url );
	let timer = 0;

	loading.add( entry );

	Promise.race( [
		grab.grab( 0.1, 360 ),
		new Promise( ( resolve, reject ) => {
			timer = setTimeout( reject, PATIENCE );
			entry.stop = reject;
		} ),
	] )
		.then( ( canvas ) => ( {
			src: canvas.toDataURL( 'image/jpeg', 0.82 ),
		} ) )
		// Another site's video may be shown, but not turned into a picture.
		.catch( () => ( { video: `${ url }#t=0.1` } ) )
		.then( ( result ) => {
			clearTimeout( timer );
			grab.destroy();
			loading.delete( entry );

			// Nobody left to tell: it was stopped, which says nothing about
			// the video.
			if ( tell.size > 0 ) {
				taken.set( url, result );
				tell.forEach( ( done ) => done( result ) );
			}

			plan();
		} );
};

// A moment later, when a whole screen has asked for its pictures, or let go
// of them.
const plan = () => {
	if ( planned ) {
		return;
	}

	planned = true;
	window.queueMicrotask( () => {
		planned = false;
		together = 0;

		while ( loading.size < AT_ONCE && waiting.length > 0 ) {
			load( waiting.shift() );
		}
	} );
};

/**
 * Ask for the first moment of a video.
 *
 * The newest go first, so a dialog doesn't wait for the page behind it; what
 * is asked for together keeps its order.
 *
 * @param {string}   url  The video's address.
 * @param {Function} done Gets a picture (`src`), or else the video (`video`).
 * @return {Function} Stops waiting. A video nobody waits for isn't loaded.
 */
const still = ( url, done ) => {
	if ( taken.has( url ) ) {
		done( taken.get( url ) );

		return () => {};
	}

	const same = ( entry ) => entry.url === url;
	const at = waiting.findIndex( same );
	const entry = [ ...loading ].find( same ) ||
		waiting[ at ] || { url, tell: new Set() };

	entry.tell.add( done );

	if ( ! loading.has( entry ) && ( at < 0 || at >= together ) ) {
		if ( at >= 0 ) {
			waiting.splice( at, 1 );
		}

		waiting.splice( together++, 0, entry );
	}

	plan();

	return () => {
		entry.tell.delete( done );

		if ( entry.tell.size > 0 ) {
			return;
		}

		if ( waiting.includes( entry ) ) {
			waiting.splice( waiting.indexOf( entry ), 1 );
		} else if ( loading.delete( entry ) ) {
			entry.stop();
		}

		plan();
	};
};

const ownVideo = ( file ) =>
	file?.url && ( file.source === 'native' || file.source === 'hosted' )
		? file.url
		: '';

/**
 * A reel's first file: a widget's reels carry all of them, the library's one.
 *
 * @param {Object} reel A reel.
 * @return {Object|undefined} The file.
 */
export const firstFile = ( reel ) => reel?.file || reel?.files?.[ 0 ];

/**
 * @param {Object} reel A reel.
 * @return {{src?: string, video?: string}} What to draw; empty while it loads.
 */
export const useCover = ( reel ) => {
	const file = firstFile( reel );
	const poster = reel?.thumbnail || file?.poster_url || '';
	const url = poster ? '' : ownVideo( file );
	const [ found, setFound ] = useState( { url: '' } );

	useEffect( () => {
		if ( ! url ) {
			return undefined;
		}

		return still( url, ( result ) => setFound( { url, ...result } ) );
	}, [ url ] );

	if ( poster ) {
		return { src: poster };
	}

	return url && found.url === url
		? { src: found.src, video: found.video }
		: {};
};
