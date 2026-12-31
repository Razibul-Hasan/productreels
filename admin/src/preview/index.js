/**
 * The page inside the live preview's frame.
 *
 * The admin screen around it says what to show, through one function on the
 * window. Being a page of its own, it answers to the storefront's media
 * queries at the width of the screen it stands for, so nothing here has to
 * imitate a phone.
 */

import { createRoot, useEffect, useRef, useState } from '@wordpress/element';
import { CompactPlayer } from '@shared/player/CompactPlayer';
import { Player } from '@shared/player/Player';
import { Sheet, Tone } from '../ui/kit';
import { Grid } from '../ui/wp';
import { Page } from './Page';

const measure = () => ( {
	W: document.documentElement.clientWidth,
	view: window.innerHeight,
	screen: window.innerWidth,
} );

const Preview = ( state ) => {
	const { scene, widget, styles, services, startReel = 0 } = state;
	const [ size, setSize ] = useState( measure );
	const pressed = useRef( null );
	const saving = useRef( null );

	saving.current = state.onSave;

	useEffect( () => {
		const onResize = () => setSize( measure() );
		// A scrollbar comes and goes with the page's length.
		const watch = new window.ResizeObserver( onResize );
		const onKeyDown = ( event ) => {
			if (
				( event.ctrlKey || event.metaKey ) &&
				event.key.toLowerCase() === 's' &&
				saving.current
			) {
				event.preventDefault();
				saving.current();
			}
		};

		watch.observe( document.documentElement );
		window.addEventListener( 'resize', onResize );
		document.addEventListener( 'keydown', onKeyDown );

		return () => {
			watch.disconnect();
			window.removeEventListener( 'resize', onResize );
			document.removeEventListener( 'keydown', onKeyDown );
		};
	}, [] );

	if ( scene === 'reel' ) {
		return (
			<Tone of="bezel">
				<Sheet>
					<Grid
						columns={ 1 }
						templateRows={ `${ size.view }px` }
						align="center"
					>
						<CompactPlayer
							reel={ state.reel }
							styles={ styles }
							services={ services }
							label={ state.label }
						/>
					</Grid>
				</Sheet>
			</Tone>
		);
	}

	const open = ( reel, from ) => {
		pressed.current = from || null;
		state.onOpen( reel.id );
	};

	return (
		<>
			<Page { ...state } { ...size } onOpen={ open } />
			{ scene === 'player' && widget.reels.length > 0 && (
				<Player
					// A new start: another reel, or the sound turned on or off.
					key={ `${ startReel }-${ styles.playWithSound }-${ widget.reels
						.map( ( reel ) => reel.id )
						.join( '.' ) }` }
					widget={ widget }
					styles={ styles }
					startReel={ startReel }
					services={ services }
					returnFocusTo={ pressed.current }
					onClose={ state.onClose }
				/>
			) }
		</>
	);
};

const root = createRoot( document.getElementById( 'productreels-preview' ) );

window.productreelsPreview = {
	show: ( state ) => root.render( <Preview { ...state } /> ),
};
