/**
 * Small drawings the building blocks share: photos with round corners, line
 * icons and text inside an SVG. Everything is an SVG attribute.
 */

import { forwardRef, useId } from '@wordpress/element';
import { viewCount } from '@shared/format';
import { G, Path, Rect } from './wp';

export const BLUE = '#3044f2';
export const DARK = '#161a33';
export const INK = '#141629';
export const MUTED = '#565c76';

const FONT =
	'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

/**
 * Shorten a text so it fits a width in a drawing.
 *
 * @param {string} text  The text.
 * @param {number} width The room, in drawing units.
 * @param {number} size  The font size.
 * @return {string} The text, with an ellipsis when it was cut.
 */
export const cut = ( text, width, size = 12 ) => {
	const count = Math.max( 3, Math.floor( width / ( size * 0.54 ) ) );

	return text.length > count
		? text.slice( 0, count - 1 ).trimEnd() + '…'
		: text;
};

/**
 * WordPress's own SVG component always hides itself from screen readers.
 * This one is for pictures that say something, or that can be pressed.
 *
 * The drawings are laid out from the left, in every language; text in them
 * still reads in its own direction.
 */
export const Picture = forwardRef( ( props, ref ) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		direction="ltr"
		ref={ ref }
		{ ...props }
	/>
) );

export const T = ( {
	size = 12,
	weight = 400,
	fill = INK,
	anchor = 'start',
	children,
	...rest
} ) => (
	<text
		fontSize={ size }
		fontWeight={ weight }
		fill={ fill }
		textAnchor={ anchor }
		fontFamily={ FONT }
		{ ...rest }
	>
		{ children }
	</text>
);

const GLYPHS = {
	plus: 'M12 5v14M5 12h14',
	check: 'M5 12.5l4.5 4.5L19 7.5',
	menu: 'M4 7h16M4 12h16M4 17h16',
	cart: 'M3 4h2.4l2 11h10.2l2-7.6H6.3M9 19.4a.6.6 0 100 .1M16.6 19.4a.6.6 0 100 .1',
	film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4',
	eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.3a2.7 2.7 0 110 5.4 2.7 2.7 0 010-5.4z',
};

export const Glyph = ( {
	name,
	x,
	y,
	size = 18,
	color = '#ffffff',
	width = 2,
} ) => (
	<Path
		transform={ `translate(${ x - size / 2 } ${ y - size / 2 }) scale(${
			size / 24
		})` }
		d={ GLYPHS[ name ] }
		fill="none"
		stroke={ color }
		strokeWidth={ width }
		strokeLinecap="round"
		strokeLinejoin="round"
	/>
);

/**
 * A photo with round corners that fills its box. Without a photo (a reel
 * whose cover is missing) the box shows a film icon instead of a gap.
 *
 * @param {Object} props         Props.
 * @param {string} props.src     The picture's address.
 * @param {string} props.video   A video to show the first moment of instead.
 * @param {number} props.x       Left.
 * @param {number} props.y       Top.
 * @param {number} props.w       Width.
 * @param {number} props.h       Height.
 * @param {number} props.r       Corner radius.
 * @param {number} props.zoom    How far to zoom in; 1 is the whole picture.
 * @param {number} props.opacity How solid it is.
 * @return {Object} The photo.
 */
export const Photo = ( {
	src,
	video,
	x,
	y,
	w,
	h,
	r = 0,
	zoom = 1,
	opacity = 1,
} ) => {
	const id = useId().replace( /:/g, '' );
	const radius = Math.min( r, w / 2 );

	if ( ! src && ! video ) {
		return (
			<G opacity={ opacity }>
				<Rect
					x={ x }
					y={ y }
					width={ w }
					height={ h }
					rx={ radius }
					fill="#e4e7f1"
				/>
				<Glyph
					name="film"
					x={ x + w / 2 }
					y={ y + h / 2 }
					size={ Math.min( 40, w * 0.45 ) }
					color="#878da5"
					width={ 1.6 }
				/>
			</G>
		);
	}

	return (
		<G opacity={ opacity }>
			<defs>
				<clipPath id={ id }>
					<rect
						x={ x }
						y={ y }
						width={ w }
						height={ h }
						rx={ radius }
					/>
				</clipPath>
			</defs>
			<G clipPath={ `url(#${ id })` }>
				<Rect x={ x } y={ y } width={ w } height={ h } fill="#e4e7f1" />
				{ src ? (
					<image
						href={ src }
						x={ x - ( w * ( zoom - 1 ) ) / 2 }
						y={ y - ( h * ( zoom - 1 ) ) / 2 }
						width={ w * zoom }
						height={ h * zoom }
						preserveAspectRatio="xMidYMid slice"
					/>
				) : (
					<foreignObject
						x={ x }
						y={ y - ( Math.max( h, ( w * 16 ) / 9 ) - h ) / 2 }
						width={ w }
						height={ Math.max( h, ( w * 16 ) / 9 ) }
					>
						<video
							src={ video }
							width={ w }
							height={ Math.max( h, ( w * 16 ) / 9 ) }
							preload="metadata"
							muted
							playsInline
							tabIndex={ -1 }
							aria-hidden="true"
						/>
					</foreignObject>
				) }
			</G>
		</G>
	);
};

/**
 * A real button inside a drawing: mouse, Enter and Space.
 *
 * @param {Object}   props          Props, passed on to the group.
 * @param {string}   props.label    Its name for assistive technology.
 * @param {Function} props.onPress  What it does; without it, a plain group.
 * @param {Object}   props.children The drawing.
 * @return {Object} The button.
 */
export const Press = ( { label, onPress, children, ...rest } ) =>
	onPress ? (
		<G
			role="button"
			tabIndex={ 0 }
			aria-label={ label }
			cursor="pointer"
			onClick={ onPress }
			onKeyDown={ ( event ) => {
				if ( event.key === 'Enter' || event.key === ' ' ) {
					event.preventDefault();
					onPress( event );
				}
			} }
			{ ...rest }
		>
			{ children }
		</G>
	) : (
		<G { ...rest }>{ children }</G>
	);

/**
 * The view count as a pill on a picture.
 *
 * @param {Object} props    Props.
 * @param {number} props.x  Left.
 * @param {number} props.y  Top.
 * @param {number} props.n  The views.
 * @param {string} props.bg The pill's colour.
 * @param {string} props.fg The text colour.
 * @return {Object} The pill.
 */
export const Views = ( { x, y, n, bg, fg } ) => {
	const text = viewCount( n );

	return (
		<G>
			<Rect
				x={ x }
				y={ y }
				width={ 34 + text.length * 7 }
				height={ 22 }
				rx={ 11 }
				fill={ bg }
			/>
			<Glyph
				name="eye"
				x={ x + 14 }
				y={ y + 11 }
				size={ 12 }
				color={ fg }
			/>
			<T x={ x + 24 } y={ y + 15 } fill={ fg } weight={ 500 }>
				{ text }
			</T>
		</G>
	);
};
