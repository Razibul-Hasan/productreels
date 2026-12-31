/**
 * Give focus back to the button on a cover that opened a dialog.
 *
 * Those buttons are drawn (SVG), and a dialog only gives focus back to HTML
 * elements. Any other button already has it by the time this looks.
 */

import { useEffect, useState } from '@wordpress/element';

export const useReturnFocus = () => {
	// eslint-disable-next-line @wordpress/no-global-active-element -- Before anything is drawn there is no node to ask.
	const [ from ] = useState( () => document.activeElement );

	useEffect(
		() => () => {
			setTimeout( () => {
				const page = from?.ownerDocument;

				if (
					from?.isConnected &&
					( ! page.activeElement || page.activeElement === page.body )
				) {
					from.focus();
				}
			} );
		},
		[ from ]
	);
};
