/**
 * Things that stay at the bottom of the window: the dark bar ("You have
 * unsaved changes") and, above it, the messages.
 */

import { useEffect, useMemo, useSyncExternalStore } from '@wordpress/element';
import {
	Card,
	Circle,
	Grid,
	Pad,
	Popover,
	SVG,
	Text,
	useViewportMatch,
} from './wp';
import { Tone } from './kit';

/** Room between the window's edge and what sits on it, and one bar's height. */
const EDGE = 20;
const BAR = 64;

/** How many dark bars are open, so the messages can sit above them. */
let bars = 0;
const listeners = new Set();
const subscribe = ( listener ) => {
	listeners.add( listener );

	return () => listeners.delete( listener );
};
const count = ( change ) => {
	bars += change;
	listeners.forEach( ( listener ) => listener() );
};

export const useBarOpen = () =>
	useSyncExternalStore( subscribe, () => bars > 0 );

/**
 * Pin something to the middle of the app's bottom edge, wherever the admin
 * menu leaves it.
 *
 * @param {Object}  props          Props.
 * @param {boolean} props.above    Leave room for the dark bar.
 * @param {Object}  props.children What to pin.
 * @return {Object} The pinned part.
 */
export const AtBottom = ( { above, children } ) => {
	const anchor = useMemo(
		() => ( {
			getBoundingClientRect: () => {
				const app = document
					.getElementById( 'productreels-admin-app' )
					?.getBoundingClientRect();

				return new window.DOMRect(
					app ? app.left + app.width / 2 : window.innerWidth / 2,
					window.innerHeight - EDGE - ( above ? BAR : 0 ),
					0,
					0
				);
			},
		} ),
		[ above ]
	);

	return (
		<Popover
			variant="unstyled"
			placement="top"
			focusOnMount={ false }
			anchor={ anchor }
		>
			{ children }
		</Popover>
	);
};

/**
 * The dark bar: "2 reels selected", "You have unsaved changes".
 *
 * @param {Object}  props          Props.
 * @param {string}  props.label    The bar's name, when not its text.
 * @param {string}  props.text     What it says.
 * @param {string}  props.short    What it says on a phone.
 * @param {boolean} props.dot      Show the unsaved dot.
 * @param {Object}  props.children Two buttons.
 * @return {Object} The bar.
 */
export const DarkBar = ( { label, text, short, dot, children } ) => {
	const wide = useViewportMatch( 'mobile' );

	useEffect( () => {
		count( 1 );

		return () => count( -1 );
	}, [] );

	return (
		<AtBottom>
			<Tone of="ink" pill>
				<Card.Root role="region" aria-label={ label || text }>
					<Pad size="xSmall">
						<Grid
							templateColumns="8px max-content max-content"
							gap={ wide ? 3 : 2 }
							align="center"
						>
							<SVG width="8" height="8" viewBox="0 0 8 8">
								{ dot && (
									<Circle
										cx="4"
										cy="4"
										r="4"
										fill="#ff5c93"
									/>
								) }
							</SVG>
							<Text weight={ 600 } role="status">
								{ wide ? text : short || text }
							</Text>
							<Grid
								templateColumns="max-content max-content"
								gap={ wide ? 2 : 1 }
								align="center"
							>
								{ children }
							</Grid>
						</Grid>
					</Pad>
				</Card.Root>
			</Tone>
		</AtBottom>
	);
};
