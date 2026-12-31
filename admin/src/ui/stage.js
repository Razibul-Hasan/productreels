/**
 * The dark room around the live preview, with one screen in it: a browser
 * window, a tablet or a phone. What is on the screen comes from the caller.
 */

import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { desktop, fullscreen, mobile, sidebar, tablet } from '@wordpress/icons';
import { INK, Picture } from './art';
import { Sheet, Tone } from './kit';
import {
	Button,
	Card,
	Circle,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	IconButton,
	Pad,
	Rect,
	useResizeObserver,
	useViewportMatch,
} from './wp';

export const DEVICES = [
	{
		id: 'desktop',
		label: __( 'Desktop', 'productreels' ),
		icon: desktop,
	},
	{
		id: 'tablet',
		label: __( 'Tablet', 'productreels' ),
		icon: tablet,
	},
	{
		id: 'mobile',
		label: __( 'Phone', 'productreels' ),
		icon: mobile,
	},
];

/**
 * The icon of a screen, for settings kept per screen.
 *
 * @param {string} device The screen's id.
 * @return {Object} The icon.
 */
export const deviceIcon = ( device ) =>
	DEVICES.find( ( item ) => item.id === device ).icon;

/** How wide a page is on each screen, at least and at most. */
const PAGE = {
	desktop: [ 1040, 1280 ],
	tablet: [ 768, 834 ],
	mobile: [ 390, 430 ],
};
/** How much of its height should show: a wider page, drawn smaller, has more. */
const VIEW = { desktop: 600, tablet: 560, mobile: 410 };
/** The frame around a tablet or phone (line, edge, line) and a window. */
const EDGE = { desktop: 2, tablet: 10, mobile: 10 };
/** The bar on top of the page: a window's dots, or the camera. */
const TOP = { desktop: 28, tablet: 20, mobile: 34 };

/** Less height than this, and the open player's parts would overlap. */
const PLAYER = 480;

/**
 * How wide the page on a screen is.
 *
 * @param {string} device "desktop", "tablet" or "mobile".
 * @param {number} w      The width it is shown at.
 * @param {number} h      The height it is shown at.
 * @return {number} The width of the page itself.
 */
const pageWidth = ( device, w, h ) => {
	const [ least, most ] = PAGE[ device ];
	const own = device === 'desktop' ? w : least;

	return Math.round(
		Math.min( most, Math.max( least, own, ( w * VIEW[ device ] ) / h ) )
	);
};

/**
 * How big a screen can be in the room there is.
 *
 * @param {string}   device     "desktop", "tablet" or "mobile".
 * @param {number[]} room       The width and height there is.
 * @param {Object}   more       How to draw it.
 * @param {boolean}  more.small Thinner bars.
 * @param {number}   more.needs Less of the page's height than this won't do.
 * @return {Object} Its size, and the height of the bars above and below.
 */
const fit = ( device, [ w, h ], { small, needs = 0 } ) => {
	const edges = 2 * EDGE[ device ];
	const end = device === 'mobile' && ! small ? 18 : 0;
	const top = small ? Math.min( 24, TOP[ device ] ) : TOP[ device ];
	const most = needs
		? ( ( h - edges - top - end ) * PAGE[ device ][ 0 ] ) / needs
		: Infinity;

	if ( device === 'desktop' ) {
		const width = Math.round( Math.min( w, 1240, most ) );

		return {
			width,
			height: Math.round(
				Math.min( h, width * ( width < 640 ? 0.92 : 0.76 ) )
			),
			top,
			end,
		};
	}

	const [ ratio, widest, legible, least ] =
		device === 'tablet' ? [ 1.36, 640, 320, 220 ] : [ 2.06, 336, 236, 144 ];
	// In a low room the screen is wider than its shape says, to stay legible,
	// but not so wide that the widget wouldn't fit in what is left of it.
	const showing =
		( ( h - edges - top - end ) * PAGE[ device ][ 1 ] ) / VIEW[ device ];
	const inner = Math.round(
		Math.min(
			widest,
			most,
			w - edges,
			Math.max(
				( h - edges ) / ratio,
				least,
				Math.min( legible, showing )
			)
		)
	);

	// Its own shape, or as long as it takes to show what has to show.
	const tall = Math.max(
		inner * ratio,
		( inner * needs ) / PAGE[ device ][ 0 ] + top + end
	);

	return {
		width: inner + edges,
		height: Math.round( Math.min( h, tall + edges ) ),
		top,
		end,
	};
};

// A strip above or below the page, in the page's own colour.
const Strip = ( { w, h, dark, children } ) => (
	<Picture
		display="block"
		viewBox={ `0 0 ${ w } ${ h }` }
		width={ w }
		height={ h }
		role="presentation"
	>
		<Rect width={ w } height={ h } fill={ dark ? '#0a0c1a' : '#ffffff' } />
		{ children }
	</Picture>
);

// What tells the screens apart: three dots, or a camera.
const Top = ( { device, w, h, dark } ) => (
	<Strip w={ w } h={ h } dark={ dark && device !== 'desktop' }>
		{ device === 'desktop' &&
			[ 0, 1, 2 ].map( ( dot ) => (
				<Circle
					key={ dot }
					cx={ 18 + dot * 14 }
					cy={ h / 2 }
					r="4"
					fill="#dfe2ea"
				/>
			) ) }
		{ device === 'tablet' && (
			<Circle cx={ w / 2 } cy={ h / 2 } r="3" fill="#c5cada" />
		) }
		{ device === 'mobile' && (
			<Rect
				x={ w / 2 - 34 }
				y={ h / 2 - 8 }
				width="68"
				height="18"
				rx="9"
				fill="#05060f"
			/>
		) }
	</Strip>
);

/**
 * One screen.
 *
 * Whatever the screen, the parts sit inside each other the same way: a frame
 * that moves to another place in the page would load all over again.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.device   "desktop", "tablet" or "mobile".
 * @param {number[]} props.room     The width and height there is.
 * @param {boolean}  props.small    Thinner bars: there is little room.
 * @param {boolean}  props.dark     What is on the screen is dark.
 * @param {number}   props.needs    How much of the page's height has to show.
 * @param {Function} props.children Gets `{ width, w, h, touch }`: the page's
 *                                  own width, and the size it is shown at.
 * @return {Object} The screen.
 */
export const Device = ( { device, room, small, dark, needs, children } ) => {
	const { width, height, top, end } = fit( device, room, { small, needs } );
	const big = device === 'desktop';
	const edges = 2 * EDGE[ device ];
	const w = width - edges;
	const h = height - edges - top - end;

	return (
		<Grid templateColumns={ `${ width }px` } justify="center">
			<Tone of="bezel" pill={ ! big } radius={ big ? 'moderate' : '' }>
				<Card.Root>
					<Pad size={ big ? 'none' : 'xSmall' }>
						<Tone
							of={ dark && ! big ? 'bezel' : 'white' }
							radius="moderate"
						>
							<Card.Root>
								<Grid
									templateColumns={ `${ w }px` }
									templateRows={ `${ top }px ${ h }px ${ end }px` }
									gap={ 0 }
								>
									<Top
										device={ device }
										w={ w }
										h={ top }
										dark={ dark }
									/>
									<FlexItem key="screen">
										{ children( {
											width: pageWidth( device, w, h ),
											w,
											h,
											touch: ! big,
										} ) }
									</FlexItem>
									{ end > 0 && (
										<Strip w={ w } h={ end } dark={ dark }>
											<Rect
												x={ w / 2 - 48 }
												y={ end / 2 - 2 }
												width="96"
												height="4"
												rx="2"
												fill={ dark ? '#ffffff' : INK }
											/>
										</Strip>
									) }
								</Grid>
							</Card.Root>
						</Tone>
					</Pad>
				</Card.Root>
			</Tone>
		</Grid>
	);
};

// Buttons that belong together, in one rounded bar.
const Group = ( { label, children } ) => (
	<Tone of="raised" pill>
		<Card.Root role="group" aria-label={ label }>
			<Flex gap={ 0 } expanded={ false }>
				{ children }
			</Flex>
		</Card.Root>
	</Tone>
);

/**
 * The whole preview: which screen, what to show on it, and the screen.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.device   The screen.
 * @param {Function} props.onDevice Called with another screen.
 * @param {string}   props.seeing   "page" or "player".
 * @param {Function} props.onSeeing Called with the other one.
 * @param {boolean}  props.canPlay  Whether there is a reel to open.
 * @param {boolean}  props.stacked  The settings are under the preview, not beside it.
 * @param {boolean}  props.full     The preview has the whole window.
 * @param {Function} props.onFull   Turns that on and off.
 * @param {Function} props.children Draws what is on the screen; see Device.
 * @return {Object} The preview.
 */
export const Stage = ( {
	device,
	onDevice,
	seeing,
	onSeeing,
	canPlay,
	stacked,
	full,
	onFull,
	children,
} ) => {
	const [ room, setRoom ] = useState( null );
	const ref = useResizeObserver( ( [ entry ] ) => {
		const { width, height } = entry.contentRect;

		setRoom( [ Math.floor( width ), Math.floor( height ) ] );
	} );
	const roomy = useViewportMatch( 'small' );
	const small = stacked && ! full;
	const side = stacked ? 8 : 24;
	const inner = room && [ room[ 0 ] - 2 * side, room[ 1 ] - side ];
	const now = seeing === 'player' && canPlay ? 'player' : 'page';
	const playing = now === 'player';

	const views = [
		{
			id: 'page',
			label: roomy
				? __( 'On the page', 'productreels' )
				: __( 'Page', 'productreels' ),
			help: __( 'Show the page', 'productreels' ),
		},
		{
			id: 'player',
			label: roomy
				? __( 'When tapped', 'productreels' )
				: __( 'Tapped', 'productreels' ),
			help: __(
				'Show what opens when a shopper taps a reel',
				'productreels'
			),
		},
	];

	return (
		<Tone of="dark">
			<Sheet
				role="region"
				aria-label={ __( 'Live preview', 'productreels' ) }
			>
				<Flex
					direction="column"
					gap={ 0 }
					expanded
					justify="flex-start"
					align="stretch"
				>
					<FlexItem>
						<Pad size={ stacked ? 'xSmall' : 'small' }>
							<Flex justify="center" gap={ 2 }>
								<Group label={ __( 'Screen', 'productreels' ) }>
									{ DEVICES.map( ( { id, label, icon } ) => (
										<IconButton
											key={ id }
											size="compact"
											tone="neutral"
											variant={
												device === id
													? 'solid'
													: 'minimal'
											}
											icon={ icon }
											label={ label }
											aria-pressed={ device === id }
											onClick={ () => onDevice( id ) }
										/>
									) ) }
								</Group>
								<Group
									label={ __(
										'What to show',
										'productreels'
									) }
								>
									{ views.map( ( { id, label, help } ) => (
										<Button
											key={ id }
											size="compact"
											tone="neutral"
											variant={
												now === id ? 'solid' : 'minimal'
											}
											aria-label={ `${ label }. ${ help }` }
											aria-pressed={ now === id }
											disabled={
												id === 'player' && ! canPlay
											}
											onClick={ () => onSeeing( id ) }
										>
											{ label }
										</Button>
									) ) }
								</Group>
								<Group
									label={ __(
										'Preview size',
										'productreels'
									) }
								>
									<IconButton
										size="compact"
										variant={ full ? 'solid' : 'minimal' }
										tone="neutral"
										icon={ full ? sidebar : fullscreen }
										label={
											full
												? __(
														'Show the settings',
														'productreels'
													)
												: __(
														'Bigger preview',
														'productreels'
													)
										}
										onClick={ onFull }
									/>
								</Group>
							</Flex>
						</Pad>
					</FlexItem>
					<FlexBlock ref={ ref }>
						{ room && inner[ 1 ] > 60 && (
							<Flex
								direction="column"
								expanded
								justify={ small ? 'flex-start' : 'center' }
							>
								<Device
									device={ device }
									room={ inner }
									small={ small }
									dark={ playing }
									needs={ playing ? PLAYER : 0 }
								>
									{ ( box ) =>
										children( { ...box, scene: now } )
									}
								</Device>
							</Flex>
						) }
					</FlexBlock>
				</Flex>
			</Sheet>
		</Tone>
	);
};
