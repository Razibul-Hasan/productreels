/**
 * Unsaved state from several screens at once.
 *
 * The reel sheet can sit over the widget editor, each with its own unsaved
 * work. Every guard registers under its own key; the app is unsaved while
 * any of them is, and the leave dialog names the one dirtied most recently
 * (the one on top). Callers keep the Map in that order by deleting a key
 * before setting it again.
 *
 * @param {Map<string,{dirty:boolean,label:string}>} entries Each guard's state.
 * @return {{dirty: boolean, label: string}} The app's state.
 */
export const mergeUnsaved = ( entries ) => {
	let merged = { dirty: false, label: '' };

	entries.forEach( ( { dirty, label } ) => {
		if ( dirty ) {
			merged = { dirty: true, label: label || '' };
		}
	} );

	return merged;
};
