/**
 * The unsaved-changes guard.
 *
 * A screen with unsaved work calls useUnsavedChanges( true, name ). The shell
 * then guards both ways out with one piece of state: closing or reloading the
 * tab raises the browser's own warning (useLeaveWarning), and navigating
 * inside the app is intercepted by the router so the shell can ask properly,
 * naming what would be lost, rather than through a browser confirm() box.
 */

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from '@wordpress/element';

export const UnsavedContext = createContext( {
	setDirty: () => {},
} );

let nextKey = 0;

/**
 * Report this screen's unsaved state to the shell.
 *
 * @param {boolean} dirty Whether there are unsaved changes.
 * @param {string}  label What would be lost, e.g. the widget's name.
 * @return {Function} Clears the unsaved state straight away.
 */
export const useUnsavedChanges = ( dirty, label = '' ) => {
	const { setDirty } = useContext( UnsavedContext );
	// Each guard reports under its own key, so the reel sheet over the
	// widget editor doesn't clear the editor's state when it closes.
	const [ key ] = useState( () => `guard-${ ++nextKey }` );

	useEffect( () => {
		setDirty( key, dirty, label );
	}, [ key, dirty, label, setDirty ] );

	// Leaving the screen takes its draft with it.
	useEffect( () => () => setDirty( key, false, '' ), [ key, setDirty ] );

	// For a screen that navigates straight after saving: clears the shell's
	// state now, before the hash changes, rather than on the next render.
	return useCallback( () => setDirty( key, false, '' ), [ key, setDirty ] );
};

/**
 * Ask before the tab closes or reloads while anything is unsaved.
 *
 * Used once, by the shell.
 *
 * @param {boolean} dirty Whether any screen has unsaved changes.
 */
export const useLeaveWarning = ( dirty ) => {
	useEffect( () => {
		if ( ! dirty ) {
			return undefined;
		}

		const onBeforeUnload = ( event ) => {
			event.preventDefault();
			event.returnValue = '';

			return '';
		};

		window.addEventListener( 'beforeunload', onBeforeUnload );

		return () =>
			window.removeEventListener( 'beforeunload', onBeforeUnload );
	}, [ dirty ] );
};
