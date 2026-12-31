/**
 * Admin bundle entry point.
 */

import { createRoot } from '@wordpress/element';
// The only stylesheet the admin loads: WordPress's own, for its table.
import '@dataviews-style';
import { boot } from './api/client';
import App from './App';

// The table is a file of its own; tell webpack where the plugin's files are.
if ( boot.pluginUrl ) {
	__webpack_public_path__ = boot.pluginUrl; // eslint-disable-line no-undef, camelcase
}

const mount = document.getElementById( 'productreels-admin-app' );

if ( mount ) {
	// WordPress's footer line is empty on this screen, but its box would
	// still cover the bottom of the app.
	const footer = document.getElementById( 'wpfooter' );

	if ( footer ) {
		footer.hidden = true;
	}

	createRoot( mount ).render( <App /> );
}
