/**
 * One reel the way a shopper sees it after tapping it: the storefront's own
 * player, as on a computer, or as on a phone when there is no room for that.
 */

import { useMemo, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { boot } from '../../api';
import { useReturnFocus } from '../../hooks/use-return-focus';
import { editorServices } from '../../preview-services';
import { Tone } from '../../ui/kit';
import { Live } from '../../ui/live';
import { Device } from '../../ui/stage';
import {
	Card,
	Dialog,
	FlexItem,
	Grid,
	useResizeObserver,
	useViewportMatch,
} from '../../ui/wp';

export const Watch = ( { reel, onClose } ) => {
	useReturnFocus();

	const wide = useViewportMatch( 'medium' );
	const [ width, setWidth ] = useState( 0 );
	const popup = useRef( null );
	const ref = useResizeObserver( ( [ entry ] ) =>
		setWidth( Math.floor( entry.contentRect.width ) )
	);
	const name = reel.title || __( 'Untitled reel', 'productreels' );
	const state = useMemo(
		() => ( {
			scene: 'player',
			widget: { id: 0, name: reel.title, reels: [ reel ] },
			styles: boot.defaults,
			services: editorServices,
			store: boot.siteName || '',
			place: '',
			startReel: 0,
			onOpen: () => {},
			onClose,
		} ),
		[ reel, onClose ]
	);
	// What the dialog's own bar and the room around it leave.
	const height = Math.max( 300, Math.min( 640, window.innerHeight - 180 ) );
	const title = sprintf(
		/* translators: %s: a reel title. */
		__( 'Preview of %s', 'productreels' ),
		name
	);

	return (
		<Dialog.Root open onOpenChange={ ( open ) => ! open && onClose() }>
			{ /* On the close button, its tooltip would take the first Escape. */ }
			<Dialog.Popup ref={ popup } size="large" initialFocus={ popup }>
				<Dialog.Header>
					<Dialog.Title>{ name }</Dialog.Title>
					<Dialog.CloseIconButton />
				</Dialog.Header>
				<Dialog.Content>
					<Grid columns={ 1 } templateRows={ `${ height }px` }>
						<FlexItem ref={ ref }>
							{ width > 0 && wide && (
								<Tone of="dark">
									<Card.Root>
										<Grid
											columns={ 1 }
											templateRows={ `${ height - 2 }px` }
										>
											<Live
												width={ Math.max(
													1040,
													width - 2
												) }
												w={ width - 2 }
												h={ height - 2 }
												title={ title }
												state={ state }
											/>
										</Grid>
									</Card.Root>
								</Tone>
							) }
							{ width > 0 && ! wide && (
								<Device
									device="mobile"
									room={ [ width, height ] }
									dark
									playing
								>
									{ ( box ) => (
										<Live
											{ ...box }
											title={ title }
											state={ state }
										/>
									) }
								</Device>
							) }
						</FlexItem>
					</Grid>
				</Dialog.Content>
			</Dialog.Popup>
		</Dialog.Root>
	);
};
