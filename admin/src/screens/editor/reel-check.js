/**
 * Whether a widget would show nothing on the store.
 *
 * A widget that shows reels you pick needs at least one. One that shows each
 * product's own reels may have none picked: on product pages it still shows.
 *
 * @param {Object} styles   The widget's styles.
 * @param {Array}  attached The reels picked for it.
 * @return {boolean} True when it would render nothing.
 */
export const showsNothing = ( styles, attached ) =>
	attached.length === 0 && styles.reelSource !== 'product';
