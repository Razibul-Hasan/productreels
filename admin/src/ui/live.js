/**
 * The live preview's frame: a page of its own, at the true width of the
 * screen it stands for, shown smaller so it fits the room there is.
 */

import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { boot } from '../api/client';
import { Button, EmptyState, Flex, motion } from './wp';

/** Above this width the storefront shows its desktop popup and player. */
const TABLET = 782;

/**
 * The frame.
 *
 * @param {Object}  props       Props.
 * @param {number}  props.width The page's width.
 * @param {number}  props.w     The width it is shown at.
 * @param {number}  props.h     The height it is shown at.
 * @param {boolean} props.touch A phone or tablet.
 * @param {string}  props.title The frame's name for assistive technology.
 * @param {Object}  props.state What to show, see preview/index.js; null while
 *                              it isn't known yet.
 * @return {Object} The frame.
 */
export const Live = ( { width, w, h, touch, title, state } ) => {
	const frame = useRef( null );
	// Counts the loads: a frame that moved in the page loads again.
	const [ loads, setLoads ] = useState( 0 );
	const [ broken, setBroken ] = useState( false );
	const [ bar, setBar ] = useState( 0 );

	useEffect( () => {
		if ( ! loads || ! state ) {
			return undefined;
		}

		// A security plugin or the host may refuse to show the page in a frame;
		// then there is no window to talk to.
		try {
			frame.current.contentWindow.productreelsPreview.show( state );
		} catch ( error ) {
			setBroken( true );
		}

		return undefined;
	}, [ loads, state ] );

	// A computer may draw a scrollbar beside a page that is longer than the
	// screen. It comes and goes with the page's length.
	useEffect( () => {
		const page = loads && ! broken && frame.current?.contentWindow;

		if ( ! page?.productreelsPreview ) {
			return undefined;
		}

		const root = page.document.documentElement;
		const watch = new page.ResizeObserver( () =>
			setBar( page.innerWidth - root.clientWidth )
		);

		watch.observe( root );

		return () => watch.disconnect();
	}, [ loads, broken ] );

	if ( broken ) {
		return (
			<Flex justify="center" expanded>
				<EmptyState.Root>
					<EmptyState.Title>
						{ __( 'The preview didn’t load', 'productreels' ) }
					</EmptyState.Title>
					<EmptyState.Description>
						{ __(
							'You can still change and save everything. If it keeps happening, check whether a security plugin blocks frames.',
							'productreels'
						) }
					</EmptyState.Description>
					<EmptyState.Actions>
						<Button
							variant="outline"
							onClick={ () => {
								setLoads( 0 );
								setBroken( false );
							} }
						>
							{ __( 'Try again', 'productreels' ) }
						</Button>
					</EmptyState.Actions>
				</EmptyState.Root>
			</Flex>
		);
	}

	// The frame gets that much more room, and the card around it cuts the
	// scrollbar off.
	const screen = Math.min( width + bar, touch ? TABLET : Infinity );
	const scale = w / ( screen - bar );

	return (
		<motion.div
			initial={ false }
			animate={ {
				scale,
				originX: document.documentElement.dir === 'rtl' ? 1 : 0,
				originY: 0,
				opacity: loads && state ? 1 : 0,
			} }
			transition={ { duration: 0 } }
		>
			<iframe
				ref={ frame }
				title={ title }
				src={ boot.previewUrl }
				width={ Math.round( screen ) }
				height={ Math.round( h / scale ) }
				frameBorder="0"
				onLoad={ () => setLoads( ( count ) => count + 1 ) }
			/>
		</motion.div>
	);
};
