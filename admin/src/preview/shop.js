/**
 * The page around the widget in the live preview: the store's name on top and
 * quiet grey shapes for the rest, so the widget is all there is to look at.
 *
 * The shapes are cut off where the screen ends. They never make the page
 * longer than the screen, so there is nothing to scroll past.
 */

import { __, isRTL } from '@wordpress/i18n';
import { G, Rect } from '@wordpress/primitives';
import { BLUE, Glyph, INK, MUTED, Picture, Press, T, cut } from '../ui/art';

const SOFT = '#f4f5f8';
const LINE = '#e9ebf1';

/** The header's height. */
export const HEADER = 60;

/** A product's picture on a wide page, and the room beside it. */
const PICTURE = 270;
const BESIDE = 38;

/**
 * Where the second column of a product page starts.
 *
 * @param {number} m The page's margin.
 * @return {number} Its left edge.
 */
export const secondColumn = ( m ) => m + PICTURE + BESIDE;

/**
 * One drawing at real size: 180 units are 180 pixels of the page.
 *
 * @param {Object} props          Props, passed on to the picture.
 * @param {number} props.W        Its width.
 * @param {number} props.h        Its height.
 * @param {number} props.from     How much of its top is cut off.
 * @param {Object} props.children The shapes.
 * @return {Object} The drawing.
 */
const Part = ( { W, h, from = 0, children, ...rest } ) => (
	<Picture
		display="block"
		role="presentation"
		width={ W }
		height={ h }
		viewBox={ `0 ${ from } ${ W } ${ h }` }
		{ ...rest }
	>
		{ children }
	</Picture>
);

// Drawn from the left; a page that reads from the right gets it mirrored.
const mirror = ( W ) =>
	isRTL() ? `translate(${ W } 0) scale(-1 1)` : undefined;

export const Header = ( { W, m, phone, name } ) => {
	const rtl = isRTL();
	const at = ( x ) => ( rtl ? W - x : x );

	return (
		<Part W={ W } h={ HEADER }>
			<Rect width={ W } height={ HEADER } fill="#ffffff" />
			<Rect y={ HEADER - 1 } width={ W } height="1" fill={ LINE } />
			<T
				x={ at( m ) }
				y="36"
				size={ 18 }
				weight={ 600 }
				anchor={ rtl ? 'end' : 'start' }
			>
				{ cut( name, W - 2 * m - 100, 18 ) }
			</T>
			{ [ 'cart', 'menu' ].slice( 0, phone ? 2 : 1 ).map( ( icon, n ) => (
				<Glyph
					key={ icon }
					name={ icon }
					x={ at( W - m - 11 - ( phone ? 1 - n : 0 ) * 40 ) }
					y={ 30 }
					size={ 21 }
					color={ INK }
					width={ 1.6 }
				/>
			) ) }
		</Part>
	);
};

/**
 * The parts of a page: their height, and their shapes as
 * [ x, y, width, height, radius, colour ].
 */
const PARTS = {
	hero: ( { W, m } ) => [
		248,
		[
			[ m, 24, W - 2 * m, 200, 20, SOFT ],
			[ m + 32, 84, Math.min( 260, W * 0.5 ), 18, 9, LINE ],
			[ m + 32, 116, Math.min( 170, W * 0.36 ), 10, 5, LINE ],
			[ m + 32, 146, 104, 32, 16, LINE ],
		],
	],
	product: ( { W, m, phone } ) => {
		const x = phone ? m : secondColumn( m );
		const top = phone ? 244 : 8;
		const room = W - x - m;

		return [
			phone ? 376 : PICTURE + 24,
			[
				[
					m,
					0,
					phone ? W - 2 * m : PICTURE,
					phone ? 220 : PICTURE,
					16,
					SOFT,
				],
				[ x, top, Math.min( 280, room * 0.8 ), 18, 9, LINE ],
				[ x, top + 34, 96, 12, 6, LINE ],
				...( phone
					? []
					: [ 0.9, 1, 0.55 ].map( ( part, row ) => [
							x,
							top + 72 + row * 20,
							Math.min( 420, room ) * part,
							9,
							4.5,
							SOFT,
						] ) ),
				[
					x,
					top + ( phone ? 66 : 216 ),
					phone ? room : 200,
					46,
					23,
					LINE,
				],
			],
		];
	},
	tabs: ( { W, m } ) => [
		136,
		[
			[ m, 12, 84, 10, 5, LINE ],
			[ m + 116, 12, 64, 10, 5, SOFT ],
			[ m, 38, W - 2 * m, 1, 0, LINE ],
			...[ 1, 0.95, 0.6 ].map( ( part, row ) => [
				m,
				58 + row * 20,
				Math.min( W - 2 * m, 760 ) * part,
				9,
				4.5,
				SOFT,
			] ),
		],
	],
	tiles: ( { W, m, phone } ) => {
		const count = phone ? 2 : 4;
		const gap = phone ? 14 : 20;
		const w = ( W - 2 * m - ( count - 1 ) * gap ) / count;

		return [
			w + 76,
			Array.from( { length: count }, ( _, index ) => {
				const x = m + index * ( w + gap );

				return [
					[ x, 0, w, w, 16, SOFT ],
					[ x, w + 16, w * 0.62, 9, 4.5, LINE ],
					[ x, w + 34, w * 0.3, 9, 4.5, SOFT ],
				];
			} ).flat(),
		];
	},
};

/**
 * How high these parts are together.
 *
 * @param {string[]} parts Keys of PARTS.
 * @param {Object}   box   `{ W, m, phone }`.
 * @return {number} The height.
 */
export const heightOf = ( parts, box ) =>
	parts.reduce( ( sum, part ) => sum + PARTS[ part ]( box )[ 0 ], 0 );

/**
 * Some parts of the page, one under the other, in exactly this much height.
 *
 * @param {Object}   props       Props.
 * @param {string[]} props.parts Keys of PARTS.
 * @param {number}   props.h     The height there is.
 * @param {boolean}  props.end   Keep the end of the parts instead of the start.
 * @param {Object}   props.box   `{ W, m, phone }`.
 * @return {Object|null} The drawing, or nothing when there is no room.
 */
export const Quiet = ( { parts, h, end, ...box } ) => {
	if ( h < 1 ) {
		return null;
	}

	let y = 0;
	const shapes = parts.flatMap( ( part ) => {
		const [ height, list ] = PARTS[ part ]( box );
		const top = y;

		y += height;

		return list.map( ( [ x, at, ...rest ] ) => [ x, top + at, ...rest ] );
	} );

	return (
		<Part W={ box.W } h={ h } from={ end ? y - h : 0 }>
			<G transform={ mirror( box.W ) }>
				{ shapes.map( ( [ x, top, w, height, rx, fill ], index ) => (
					<Rect
						key={ index }
						x={ x }
						y={ top }
						width={ w }
						height={ height }
						rx={ rx }
						fill={ fill }
					/>
				) ) }
			</G>
		</Part>
	);
};

/**
 * A blue frame around the widget, to show where it lands on the page. The
 * drawing takes no room itself and reaches over what comes after it.
 *
 * @param {Object} props   Props.
 * @param {number} props.x How far from the page's edge.
 * @param {number} props.w The frame's width.
 * @param {number} props.h The frame's height.
 * @return {Object} The frame.
 */
export const Mark = ( { x, w, h } ) => {
	const text = __( 'Your widget', 'productreels' );
	const wide = 28 + text.length * 7;

	return (
		// A drawing with no size at all isn’t shown.
		<Part W={ 1 } h={ 1 } overflow="visible" pointerEvents="none">
			<Rect
				x={ x }
				width={ w }
				height={ h }
				rx="18"
				fill={ BLUE }
				fillOpacity="0.03"
				stroke={ BLUE }
				strokeWidth="1.5"
			/>
			<Rect
				x={ x + 20 }
				y="-12"
				width={ wide }
				height="24"
				rx="12"
				fill={ BLUE }
			/>
			<T
				x={ x + 20 + wide / 2 }
				y="4"
				size={ 12 }
				weight={ 600 }
				fill="#ffffff"
				anchor="middle"
			>
				{ text }
			</T>
		</Part>
	);
};

/**
 * Where the reels will go, before any is chosen.
 *
 * @param {Object}   props          Props.
 * @param {number}   props.W        Its width.
 * @param {boolean}  props.phone    Whether it is a phone's page.
 * @param {boolean}  props.circle   Whether the reels are circles.
 * @param {number}   props.size     One reel's width.
 * @param {number}   props.gap      The room between two reels.
 * @param {string}   props.title    The message.
 * @param {string[]} props.lines    The text under it, line by line.
 * @param {Function} props.onChoose Opens the reels step; without it, no button.
 * @return {Object} The drawing.
 */
export const Empty = ( {
	W,
	phone,
	circle,
	size,
	gap,
	title,
	lines,
	onChoose,
} ) => {
	const w = Math.min( size, W );
	const tall = circle ? w : ( w * 16 ) / 9;
	const deep = 62 + lines.length * 19 + ( onChoose ? 60 : 14 );
	const h = Math.max( tall, deep + 32 );
	const count = Math.max( 1, Math.floor( ( W + gap ) / ( w + gap ) ) );
	const start = ( W - count * ( w + gap ) + gap ) / 2;
	const card = Math.min( W, 420 );
	const y = ( h - deep ) / 2;
	const button = 140;

	return (
		<Part W={ W } h={ h } role="group" aria-label={ title }>
			{ Array.from( { length: count }, ( _, index ) => (
				<Rect
					key={ index }
					x={ start + index * ( w + gap ) }
					y={ ( h - tall ) / 2 }
					width={ w }
					height={ tall }
					rx={ circle ? w / 2 : 16 }
					fill={ SOFT }
				/>
			) ) }
			<Rect
				x={ ( W - card ) / 2 + 0.5 }
				y={ y }
				width={ card - 1 }
				height={ deep }
				rx="18"
				fill="#ffffff"
				stroke={ LINE }
			/>
			<T
				x={ W / 2 }
				y={ y + 40 }
				size={ phone ? 17 : 19 }
				weight={ 600 }
				anchor="middle"
			>
				{ title }
			</T>
			{ lines.map( ( line, index ) => (
				<T
					key={ index }
					x={ W / 2 }
					y={ y + 66 + index * 19 }
					size={ 14 }
					fill={ MUTED }
					anchor="middle"
				>
					{ line }
				</T>
			) ) }
			{ onChoose && (
				<Press
					label={ __( 'Choose reels', 'productreels' ) }
					onPress={ onChoose }
				>
					<Rect
						x={ ( W - button ) / 2 }
						y={ y + deep - 54 }
						width={ button }
						height="36"
						rx="18"
						fill={ BLUE }
					/>
					<T
						x={ W / 2 }
						y={ y + deep - 31 }
						size={ 14 }
						weight={ 600 }
						fill="#ffffff"
						anchor="middle"
					>
						{ cut(
							__( 'Choose reels', 'productreels' ),
							button - 20,
							14
						) }
					</T>
				</Press>
			) }
		</Part>
	);
};

// A dark note over the page, this far from the bottom of what is above it.
export const Note = ( { W, up, children } ) => {
	const w = Math.min( W - 24, 40 + children.length * 7.6 );

	return (
		// A drawing with no size at all isn’t shown.
		<Part W={ 1 } h={ 1 } overflow="visible">
			<Rect
				x={ ( W - w ) / 2 }
				y={ -up }
				width={ w }
				height="44"
				rx="22"
				fill={ INK }
			/>
			<T
				x={ W / 2 }
				y={ 27 - up }
				size={ 14 }
				weight={ 600 }
				fill="#ffffff"
				anchor="middle"
			>
				{ children }
			</T>
		</Part>
	);
};
