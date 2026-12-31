/**
 * Copy text: the Clipboard API, or execCommand and its copy event where the
 * API is missing or refused (a plain-http admin, older browsers).
 *
 * @param {string}      text    What to copy.
 * @param {HTMLElement} [owner] The control that asked; it gets focus back
 *                              after the fallback ran.
 * @return {Promise<boolean>} Whether it was copied.
 */
export const copyText = async ( text, owner ) => {
	try {
		await window.navigator.clipboard.writeText( text );

		return true;
	} catch ( error ) {
		// The event carries the text, so nothing has to be drawn on the page.
		const onCopy = ( event ) => {
			event.preventDefault();
			event.stopPropagation();
			event.clipboardData.setData( 'text/plain', text );
		};

		let copied = false;

		// Safari only copies when something is selected; what it is doesn't
		// matter, and whatever was selected before comes back.
		const page = owner?.ownerDocument || document;
		const selection = page.defaultView.getSelection();
		const before = selection.rangeCount ? selection.getRangeAt( 0 ) : null;

		selection.selectAllChildren( document.body );
		document.addEventListener( 'copy', onCopy, true );

		try {
			copied = document.execCommand( 'copy' );
		} catch ( fallbackError ) {
			copied = false;
		}

		document.removeEventListener( 'copy', onCopy, true );
		selection.removeAllRanges();

		if ( before ) {
			selection.addRange( before );
		}

		owner?.focus();

		return copied;
	}
};
