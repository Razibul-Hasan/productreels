/**
 * Pictures of reels and widgets: tall covers, small stacks, the layout
 * drawings and the cards people choose between.
 */

import { cloneElement, useId, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { BLUE, Glyph, INK, Photo, Picture, Press, T, Views } from './art';
import { PictureButton, Tone } from './kit';
import { useCover } from './still';
import { Card, Circle, G, Grid, Pad, Rect, SVG, Text, VStack } from './wp';

/**
 * A tall cover: the rank, the views, the play button and the tick are drawn
 * on the picture.
 *
 * @param {Object}   props        Props.
 * @param {Object}   props.reel   The reel.
 * @param {number}   props.h      Its height; it is 180 wide.
 * @param {number}   props.rank   A number in the corner.
 * @param {number}   props.views  The views, when they should show.
 * @param {boolean}  props.play   Show a play button on hover.
 * @param {Function} props.onPlay Plays the reel; without it the play button is
 *                                part of the picture.
 * @param {string}   props.tick   "hide" shows the tick on hover and focus only.
 * @param {Function} props.onTick Selects the reel.
 * @param {Function} props.onOpen Opens the reel.
 * @param {boolean}  props.plus   Show a plus, or a check when chosen.
 * @param {boolean}  props.on     Whether it is chosen.
 * @param {string}   props.label  What opening it does.
 * @return {Object} The cover.
 */
export const Cover = ( {
	reel,
	h = 270,
	rank,
	views,
	play,
	onPlay,
	tick,
	onTick,
	onOpen,
	plus,
	on,
	label,
} ) => {
	const [ over, setOver ] = useState( false );
	const id = useId().replace( /:/g, '' );
	const alone = ! onOpen && ! onTick;
	const title = reel.title || __( 'Untitled reel', 'productreels' );
	const cover = useCover( reel );

	return (
		<Picture
			viewBox={ `-1 -2 182 ${ h + 20 }` }
			width="100%"
			role={ alone ? 'presentation' : 'group' }
			aria-label={ alone ? undefined : title }
			// Room for the focus ring of the buttons on it.
			overflow="visible"
			onMouseEnter={ () => setOver( true ) }
			onMouseLeave={ () => setOver( false ) }
			onFocus={ () => setOver( true ) }
			onBlur={ ( event ) =>
				// Still on it: the next of its buttons.
				! event.currentTarget.contains( event.relatedTarget ) &&
				setOver( false )
			}
		>
			<defs>
				<filter id={ id } x="-20%" y="-20%" width="140%" height="150%">
					<feGaussianBlur stdDeviation="6" />
				</filter>
			</defs>
			<Rect
				x="8"
				y="14"
				width="164"
				height={ h - 8 }
				rx="16"
				fill={ INK }
				fillOpacity={ over ? 0.34 : 0.2 }
				filter={ `url(#${ id })` }
			/>
			<Photo
				{ ...cover }
				x={ 0 }
				y={ 0 }
				w={ 180 }
				h={ h }
				r={ 16 }
				zoom={ over ? 1.05 : 1 }
			/>
			{ onOpen && (
				// As large as the cover, so its focus ring is too; the picture
				// itself is larger than what shows of it.
				<Press label={ label } onPress={ onOpen }>
					<Rect
						width="180"
						height={ h }
						rx="16"
						fill={ INK }
						fillOpacity="0"
					/>
				</Press>
			) }
			<Rect
				x="0.5"
				y="0.5"
				width="179"
				height={ h - 1 }
				rx="16"
				fill="none"
				stroke={ INK }
				strokeOpacity="0.08"
			/>
			{ on && (
				<Rect
					x="1.5"
					y="1.5"
					width="177"
					height={ h - 3 }
					rx="15"
					fill={ BLUE }
					fillOpacity="0.12"
					stroke={ BLUE }
					strokeWidth="4"
					pointerEvents="none"
				/>
			) }
			{ rank && (
				<G>
					<Circle cx="24" cy="24" r="14" fill="#ffffff" />
					<T
						x="24"
						y="28.5"
						size={ 13 }
						weight={ 600 }
						anchor="middle"
					>
						{ rank }
					</T>
				</G>
			) }
			{ views !== undefined && (
				<G pointerEvents="none">
					<Views
						x={ 10 }
						y={ h - 34 }
						n={ views }
						bg="#0a0c1a99"
						fg="#ffffff"
					/>
				</G>
			) }
			{ play && ( over || onPlay ) && (
				<Press
					label={ sprintf(
						/* translators: %s: a reel title. */
						__( 'Preview %s', 'productreels' ),
						title
					) }
					onPress={ onPlay }
					opacity={ over ? 1 : 0 }
					pointerEvents={ onPlay ? undefined : 'none' }
				>
					<Circle cx="90" cy={ h / 2 } r="26" fill="#ffffff" />
					<path d={ `M83 ${ h / 2 - 11 }v22l19-11z` } fill={ INK } />
				</Press>
			) }
			{ plus && (
				<G pointerEvents="none">
					<Circle
						cx="150"
						cy={ h - 30 }
						r="19"
						fill={ on ? BLUE : '#ffffff' }
					/>
					<Glyph
						name={ on ? 'check' : 'plus' }
						x={ 150 }
						y={ h - 30 }
						size={ 24 }
						color={ on ? '#ffffff' : INK }
						width={ on ? 2.6 : 2 }
					/>
				</G>
			) }
			{ onTick && (
				<Press
					label={ sprintf(
						/* translators: %s: a reel title. */
						__( 'Select %s', 'productreels' ),
						title
					) }
					onPress={ onTick }
					aria-pressed={ !! on }
					opacity={ over || on || tick !== 'hide' ? 1 : 0 }
				>
					<Rect
						x="6"
						y="6"
						width="38"
						height="38"
						fill="#ffffff"
						fillOpacity="0"
					/>
					<Rect
						x="12"
						y="12"
						width="24"
						height="24"
						rx="6"
						fill={ on ? BLUE : '#ffffff' }
						stroke={ on ? BLUE : '#878da5' }
						strokeWidth="1.5"
					/>
					{ on && (
						<Glyph
							name="check"
							x={ 24 }
							y={ 24 }
							size={ 18 }
							width={ 2.8 }
						/>
					) }
				</Press>
			) }
		</Picture>
	);
};

// The first three covers of a widget, one behind the other.
export const Covers = ( { list, round } ) => {
	const shown = ( list?.length ? list : [ '' ] ).slice( 0, 3 );

	return (
		<SVG viewBox="0 0 76 56" width="76" height="56">
			{ shown
				.map( ( src, index ) => {
					const scale = 1 - index * 0.12;
					const w = ( round ? 40 : 32 ) * scale;
					const h = round ? w : 54 * scale;
					const x = index * ( round ? 19 : 20 );
					const y = ( 56 - h ) / 2;

					return (
						<G key={ index }>
							<Rect
								x={ x - 1 }
								y={ y - 1 }
								width={ w + 2 }
								height={ h + 2 }
								rx={ round ? w : 8 }
								fill="#ffffff"
							/>
							<Photo
								src={ src }
								x={ x }
								y={ y }
								w={ w }
								h={ h }
								r={ round ? w : 7 }
							/>
						</G>
					);
				} )
				.reverse() }
		</SVG>
	);
};

// A small picture with round corners.
export const Thumb = ( { src, w = 32, h = 56, r = 6 } ) => (
	<SVG viewBox={ `0 0 ${ w } ${ h }` } width={ w } height={ h }>
		<Photo src={ src } x={ 0 } y={ 0 } w={ w } h={ h } r={ r } />
	</SVG>
);

// The same, of a reel.
export const ReelThumb = ( { reel, w = 32, h = 56, r = 6 } ) => {
	const cover = useCover( reel );

	return (
		<SVG viewBox={ `0 0 ${ w } ${ h }` } width={ w } height={ h }>
			<Photo { ...cover } x={ 0 } y={ 0 } w={ w } h={ h } r={ r } />
		</SVG>
	);
};

/** The five layouts: their name and one line about them. */
export const LAYOUTS = {
	grid: {
		label: __( 'Grid', 'productreels' ),
		text: __( 'Rows of reels that wrap', 'productreels' ),
	},
	carousel: {
		label: __( 'Carousel', 'productreels' ),
		text: __( 'One row people swipe through', 'productreels' ),
	},
	marquee: {
		label: __( 'Marquee', 'productreels' ),
		text: __( 'A row that scrolls by itself', 'productreels' ),
	},
	stacked: {
		label: __( 'Stacked', 'productreels' ),
		text: __( 'A fanned deck of cards', 'productreels' ),
	},
	popup: {
		label: __( 'Popup', 'productreels' ),
		text: __( 'Floats in a corner of the page', 'productreels' ),
	},
};

export const layoutName = ( id ) => LAYOUTS[ id ]?.label || id;

/** [ x, y, width, height, "main" or "soft", radius, transform ] */
const DRAWINGS = {
	grid: [
		[ 26, 6, 13, 22, 'main' ],
		[ 26, 32, 13, 22, 'soft' ],
		[ 41, 6, 13, 22, 'main' ],
		[ 41, 32, 13, 22, 'soft' ],
		[ 56, 6, 13, 22, 'main' ],
		[ 56, 32, 13, 22, 'soft' ],
	],
	carousel: [
		[ 4, 13, 12, 28, 'soft' ],
		[ 20, 9, 17, 36, 'main' ],
		[ 40, 9, 17, 36, 'main' ],
		[ 60, 9, 17, 36, 'main' ],
		[ 81, 13, 12, 28, 'soft' ],
		[ 41, 51, 15, 3, 'main', 1.5 ],
	],
	marquee: [
		[ -4, 11, 14, 30, 'soft' ],
		[ 14, 11, 14, 30, 'main' ],
		[ 32, 11, 14, 30, 'main' ],
		[ 50, 11, 14, 30, 'main' ],
		[ 68, 11, 14, 30, 'main' ],
		[ 86, 11, 14, 30, 'soft' ],
		[ 30, 48, 36, 3, 'soft', 1.5 ],
		[ 52, 48, 14, 3, 'main', 1.5 ],
	],
	stacked: [
		[ 28, 14, 18, 32, 'soft', 4, 'rotate(-12 37 30)' ],
		[ 50, 14, 18, 32, 'soft', 4, 'rotate(12 59 30)' ],
		[ 38, 9, 21, 42, 'main' ],
	],
	popup: [
		[ 16, 7, 64, 46, 'page' ],
		[ 22, 14, 30, 3, 'soft', 1.5 ],
		[ 22, 21, 22, 3, 'soft', 1.5 ],
		[ 60, 24, 15, 25, 'main' ],
	],
	modern: [
		[ 33, 4, 30, 52, 'soft' ],
		[ 24, 37, 48, 13, 'main' ],
		[ 27, 40, 7, 7, 'back', 2 ],
		[ 38, 42, 20, 3, 'back', 1.5 ],
	],
	classic: [
		[ 16, 4, 30, 52, 'soft' ],
		[ 50, 4, 30, 52, 'main' ],
		[ 54, 8, 22, 18, 'back', 2 ],
		[ 54, 31, 16, 3, 'back', 1.5 ],
		[ 54, 44, 22, 7, 'back', 3.5 ],
	],
};

/**
 * A layout or a card style as a small drawing: blue when chosen, else grey.
 *
 * @param {Object}  props      Props.
 * @param {string}  props.kind A key of DRAWINGS.
 * @param {boolean} props.on   Whether it is chosen.
 * @param {boolean} props.tick Draw the tick in its corner.
 * @return {Object} The drawing.
 */
export const Diagram = ( { kind, on, tick } ) => {
	const fills = {
		back: on ? '#ffffff' : '#eceef4',
		main: on ? BLUE : '#878da5',
		soft: on ? '#c5ceff' : '#d3d7e4',
		page: on ? '#eef1ff' : '#ffffff',
	};
	const id = useId().replace( /:/g, '' );

	return (
		<SVG viewBox="0 0 96 60" width="100%">
			<defs>
				<clipPath id={ id }>
					<rect width="96" height="60" rx="8" />
				</clipPath>
			</defs>
			<G clipPath={ `url(#${ id })` }>
				<Rect width="96" height="60" fill={ fills.back } />
				{ ( DRAWINGS[ kind ] || [] ).map(
					( [ x, y, w, h, fill, rx = 4, transform ] ) => (
						<Rect
							key={ `${ x }-${ y }` }
							x={ x }
							y={ y }
							width={ w }
							height={ h }
							rx={ rx }
							fill={ fills[ fill ] }
							transform={ transform }
						/>
					)
				) }
			</G>
			{ tick && on && (
				<G>
					<Circle cx="86" cy="10" r="7.5" fill={ BLUE } />
					<Glyph
						name="check"
						x={ 86 }
						y={ 10 }
						size={ 10 }
						width={ 3.4 }
					/>
				</G>
			) }
		</SVG>
	);
};

// The blue tick on something chosen.
export const Tick = ( { size = 22 } ) => (
	<Picture
		viewBox="0 0 24 24"
		width={ size }
		height={ size }
		role="img"
		aria-label={ __( 'Chosen', 'productreels' ) }
	>
		<Circle cx="12" cy="12" r="12" fill={ BLUE } />
		<Glyph name="check" x={ 12 } y={ 12 } size={ 15 } width={ 3 } />
	</Picture>
);

// A choice as a small tile: a picture and its name.
export const Tile = ( { on, art, title, onClick } ) => (
	<Tone of={ on ? 'tint' : '' }>
		<Card.Root>
			<PictureButton aria-pressed={ !! on } onClick={ onClick }>
				<Pad size="xSmall">
					<VStack spacing={ 1 }>
						{ art }
						<Text align="center" weight={ on ? 600 : 500 }>
							{ title }
						</Text>
					</VStack>
				</Pad>
			</PictureButton>
		</Card.Root>
	</Tone>
);

// A choice as a card: a big picture, its name, one line of text.
export const TallChoice = ( { on, art, title, text, onClick } ) => (
	<Tone of={ on ? 'tint' : '' }>
		<Card.Root>
			<PictureButton aria-pressed={ !! on } onClick={ onClick }>
				<Pad size="xSmall">
					<VStack spacing={ 2 }>
						{ art }
						<Pad
							size={ {
								blockStart: 'none',
								blockEnd: 'xSmall',
								inlineStart: 'xSmall',
								inlineEnd: 'xSmall',
							} }
						>
							<VStack spacing={ 1 }>
								<Text align="start" weight={ 600 } size={ 14 }>
									{ title }
								</Text>
								<Text
									align="start"
									variant="muted"
									lineHeight="1.45"
								>
									{ text }
								</Text>
							</VStack>
						</Pad>
					</VStack>
				</Pad>
			</PictureButton>
		</Card.Root>
	</Tone>
);

/** Three small pictures in a row beside the preview, five under it. */
export const TILES = 'repeat(auto-fill, minmax(clamp(80px, 26%, 100px), 1fr))';

/**
 * The layouts as small choices, and what the chosen one does.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.value    The chosen layout.
 * @param {Function} props.onChange Called with another one.
 * @return {Object} The choices.
 */
export const Layouts = ( { value, onChange } ) => (
	<VStack spacing={ 2 }>
		<Grid
			templateColumns={ TILES }
			gap={ 2 }
			role="group"
			aria-label={ __( 'Layout', 'productreels' ) }
		>
			{ Object.entries( LAYOUTS ).map( ( [ id, { label } ] ) => (
				<Tile
					key={ id }
					on={ value === id }
					art={ <Diagram kind={ id } on={ value === id } /> }
					title={ label }
					onClick={ () => onChange( id ) }
				/>
			) ) }
		</Grid>
		<Text variant="muted" role="status">
			{ LAYOUTS[ value ]?.text }
		</Text>
	</VStack>
);

// A numbered step marker: blue now, green when done, grey later.
export const Marker = ( { n, state } ) => {
	const fill = { now: BLUE, done: '#d5f2e4' }[ state ] || '#ffffff';

	return (
		<SVG viewBox="0 0 28 28" width="28" height="28">
			<Circle
				cx="14"
				cy="14"
				r="13.2"
				fill={ fill }
				stroke={ state ? 'none' : '#c5cada' }
				strokeWidth="1.4"
			/>
			{ state === 'done' ? (
				<Glyph
					name="check"
					x={ 14 }
					y={ 14 }
					size={ 15 }
					color="#0b7650"
					width={ 2.8 }
				/>
			) : (
				<T
					x="14"
					y="18.5"
					size={ 13 }
					weight={ 600 }
					anchor="middle"
					fill={ state === 'now' ? '#ffffff' : '#565c76' }
				>
					{ n }
				</T>
			) }
		</SVG>
	);
};

// An icon with a small blue number on its corner.
export const IconCount = ( { icon, count } ) => (
	<SVG viewBox="0 0 44 26" width="44" height="26">
		<G transform="translate(10 2)">
			{ cloneElement( icon, {
				width: 24,
				height: 24,
				fill: 'currentColor',
			} ) }
		</G>
		{ count > 0 && (
			<G>
				<Circle cx="35" cy="9" r="8.5" fill={ BLUE } />
				<T
					x="35"
					y="13"
					size={ count > 99 ? 8 : 11 }
					weight={ 600 }
					anchor="middle"
					fill="#ffffff"
				>
					{ count > 99 ? '99+' : count }
				</T>
			</G>
		) }
	</SVG>
);
