/**
 * The page in the live preview: the store owner's widget, drawn by the same
 * code as on the store, on a quiet page that fits the screen it stands for.
 * It only scrolls when the widget itself is taller than that screen.
 */

import {
	__experimentalGrid as Grid, // eslint-disable-line @wordpress/no-unsafe-wp-apis
	__experimentalSpacer as Spacer, // eslint-disable-line @wordpress/no-unsafe-wp-apis
	Card,
} from '@wordpress/components';
import { useResizeObserver } from '@wordpress/compose';
import { useLayoutEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { WidgetRenderer } from '@shared/WidgetRenderer';
import {
	Empty,
	HEADER,
	Header,
	Mark,
	Note,
	Quiet,
	heightOf,
	secondColumn,
} from './shop';

/**
 * What is above and below the widget, for each place it can have. Below it,
 * rows of products fill the rest of the screen; `null` is the page's end.
 */
const AROUND = {
	page: [ [ 'hero' ], [] ],
	product: [ [ 'product' ], [] ],
	before_product: [ [], [ 'product', 'tabs' ] ],
	after_cart: [ [ 'product' ], [ 'tabs' ] ],
	before_tabs: [ [ 'product' ], [ 'tabs' ] ],
	after_tabs: [ [ 'product', 'tabs' ], [] ],
	after_product: [ [ 'product', 'tabs', 'tiles' ], null ],
};

/** Less than this of a part says nothing: leave it out. */
const LEAST = 64;

/** The least room between the widget and what is around it. */
const LITTLE = 12;

/** The blue frame's room above, for its label, and below. */
const MARK = [ 32, 24 ];

const margin = ( width ) => {
	if ( width <= 600 ) {
		return 16;
	}

	return width <= 900 ? 32 : 40;
};

/**
 * The size a widget uses at this width; the same steps as the storefront.
 *
 * @param {Object} styles The widget's styles.
 * @param {number} width  The page's width.
 * @return {number[]} The size and the gap.
 */
const sizeAt = ( styles, width ) => {
	if ( width <= 600 ) {
		return [ styles.sizeOnMobile, styles.gapOnMobile ];
	}

	return width <= 1024
		? [ styles.sizeOnTab, styles.gapOnTab ]
		: [ styles.size, styles.gap ];
};

/**
 * Put text on lines of about this many letters.
 *
 * @param {string} text    The text.
 * @param {number} letters How many letters fit on a line.
 * @return {string[]} The lines.
 */
const wrap = ( text, letters ) =>
	text.split( ' ' ).reduce(
		( lines, word ) => {
			const last = lines[ lines.length - 1 ];

			if ( last && last.length + word.length + 1 > letters ) {
				return [ ...lines, word ];
			}

			return [
				...lines.slice( 0, -1 ),
				last ? `${ last } ${ word }` : word,
			];
		},
		[ '' ]
	);

/**
 * The page.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.widget   `{ id, name, reels }`.
 * @param {Object}   props.styles   The widget's settings.
 * @param {Object}   props.services What the widget needs from outside.
 * @param {string}   props.store    The store's name.
 * @param {string}   props.place    Where on a product page to mark the widget, if anywhere.
 * @param {number}   props.W        The page's width.
 * @param {number}   props.view     How much of the page fits on the screen.
 * @param {number}   props.screen   The screen's width, scrollbar included.
 * @param {Function} props.onOpen   Called with a reel and what was pressed.
 * @param {Function} props.onChoose Opens the reels step.
 * @return {Object} The page.
 */
export const Page = ( {
	widget,
	styles,
	services,
	store,
	place,
	W,
	view,
	screen,
	onOpen,
	onChoose,
} ) => {
	const phone = screen <= 600;
	const m = margin( screen );
	const box = { W, m, phone };
	const chosen = widget.reels.length > 0;
	const popup = styles.template === 'popup' && chosen;
	// Without WooCommerce there is no current product: the picked reels show.
	const fromProduct = services.hasWoo && styles.reelSource === 'product';
	const [ size, gap ] = sizeAt( styles, screen );

	const [ height, setHeight ] = useState( 0 );
	const measured = useResizeObserver( ( [ entry ] ) =>
		setHeight( Math.ceil( entry.contentRect.height ) )
	);

	// Something else to look at starts at its top.
	useLayoutEffect( () => {
		window.scrollTo( 0, 0 );
	}, [ screen, styles.template, place, chosen ] );

	// Under the button, on a wide page: the second column.
	const beside = place === 'after_cart' && ! phone && ! popup;
	const left = beside ? 0 : m;
	const column = beside ? W - secondColumn( m ) : W;
	const inset = place ? 16 : 0;
	const pickText = onChoose
		? __(
				'Pick reels from your library in the Reels step.',
				'productreels'
			)
		: __( 'Tap a cover in your library to add it.', 'productreels' );

	const reels = chosen ? (
		<WidgetRenderer
			widget={ widget }
			styles={ styles }
			services={ services }
			onOpen={ onOpen }
			live
		/>
	) : (
		<Empty
			W={ column - left - m - 2 * inset }
			phone={ phone }
			circle={ styles.shape === 'circle' }
			size={ size }
			gap={ gap }
			title={ __( 'Your widget shows here', 'productreels' ) }
			lines={ wrap(
				fromProduct
					? __(
							'Every product page shows its own reels. Choose some to see how it looks.',
							'productreels'
						)
					: pickText,
				phone ? 38 : 50
			) }
			onChoose={ onChoose }
		/>
	);

	const [ over, under ] =
		AROUND[ place || ( fromProduct ? 'product' : 'page' ) ];
	const room = view - HEADER;

	// Rows of products until the screen is full.
	const fill = ( parts, h ) => {
		const all = [ ...parts ];

		while ( heightOf( all, box ) < h ) {
			all.push( 'tiles' );
		}

		return all;
	};

	const page = ( children ) => (
		<Card isBorderless isRounded={ false } size="none">
			<Header { ...box } name={ store } />
			{ children }
		</Card>
	);

	// A popup sits in a corner, wherever on the page it is added.
	if ( popup ) {
		return page(
			<>
				<Quiet
					{ ...box }
					parts={ fill( [ ...over, ...( under || [] ) ], room ) }
					h={ room }
				/>
				{ reels }
				{ ! styles.popup.showOnMobile && screen <= 782 && (
					<Note W={ W } up={ 72 }>
						{ __(
							'The popup is hidden on phones',
							'productreels'
						) }
					</Note>
				) }
			</>
		);
	}

	const [ before, after ] = place ? MARK : [ 0, 0 ];
	// Around a marked widget the page itself matters more than air.
	const airy = phone ? 24 : 32;
	// Less air, too, when that makes all of the widget fit.
	const pad = Math.max(
		LITTLE,
		Math.min(
			place ? LITTLE : airy,
			( room - before - after - height ) / 2
		)
	);
	const spot = (
		<Spacer marginBottom={ 0 } paddingTop={ `${ before }px` }>
			{ place && (
				<Mark
					x={ left }
					w={ column - left - m }
					h={ height + 2 * pad }
				/>
			) }
			<Spacer
				// Without its padding, but with the margins inside it: some
				// layouts pull their row a little outside its own box.
				ref={ measured }
				marginBottom={ 0 }
				paddingY={ `${ pad }px` }
				paddingLeft={ `${ left + inset }px` }
				paddingRight={ `${ m + inset }px` }
			>
				{ reels }
			</Spacer>
			<Spacer marginBottom={ 0 } paddingTop={ `${ after }px` } />
		</Spacer>
	);
	const taken = before + height + 2 * pad + after;
	const free = Math.max( 0, room - taken );

	if ( beside ) {
		const natural = heightOf( over, box );
		const info = Math.max( 110, Math.min( natural, free ) );

		// The product's own column runs on beside the widget.
		return page(
			<>
				<Spacer marginBottom={ 0 } paddingTop={ 6 } />
				<Quiet { ...box } parts={ over } h={ info - 24 } end />
				<Grid
					templateColumns={ `${ secondColumn( m ) }px minmax(0, 1fr)` }
					gap={ 0 }
				>
					<Spacer marginBottom={ 0 } />
					{ spot }
				</Grid>
				<Quiet
					{ ...box }
					parts={ fill( under, free - info ) }
					h={ free - info }
				/>
			</>
		);
	}

	// Half above and half below; at the page's end, everything is above.
	const above = Math.min(
		heightOf( over, box ),
		under ? free * ( place ? 0.7 : 0.5 ) : free
	);
	const up = above < LEAST ? 0 : Math.round( above );

	return page(
		<>
			<Quiet { ...box } parts={ over } h={ up } end />
			{ spot }
			{ under ? (
				<Quiet
					{ ...box }
					parts={ fill( under, free - up ) }
					h={ free - up }
				/>
			) : (
				<Spacer marginBottom={ 0 } paddingTop={ `${ free - up }px` } />
			) }
		</>
	);
};
