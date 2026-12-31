/**
 * The two lists on Statistics: the widget's reels and what shoppers tapped.
 * A sortable table on a big screen, a list without cut-off columns on
 * anything smaller.
 */

import { useMemo, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { formatMoney, formatNumber, formatRate } from '../../format';
import { Box, Lines } from '../../ui/kit';
import { ReelThumb } from '../../ui/pictures';
import { DataTable } from '../../ui/table';
import {
	Badge,
	Button,
	ExternalLink,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	Meter,
	Pad,
	SelectControl,
	Text,
	VStack,
	VisuallyHidden,
	useViewportMatch,
} from '../../ui/wp';
import { shortUrl } from '../reel/short-url';

const PLAIN = {
	filterBy: false,
	enableHiding: false,
	enableGlobalSearch: false,
};

const compareText = ( a, b, direction ) =>
	new Intl.Collator( document.documentElement.lang || undefined, {
		sensitivity: 'base',
		numeric: true,
	} ).compare( a, b ) * ( direction === 'asc' ? 1 : -1 );

const compareNumbers = ( a, b, direction ) =>
	( a - b ) * ( direction === 'asc' ? 1 : -1 );

// A column of numbers: what it sorts by, and how it reads.
const number = ( id, label, value, read ) => ( {
	...PLAIN,
	id,
	label,
	getValue: ( { item } ) => value( item ),
	sort: compareNumbers,
	render: ( { item } ) =>
		read ? read( item ) : formatNumber( value( item ) ),
} );

// How a number compares with the best one in its list.
const Compared = ( { value, best, label, fixed } ) => (
	<Grid
		templateColumns={ fixed ? 'minmax(120px, 1fr)' : 'minmax(64px, 1fr)' }
	>
		<Meter.Root value={ value } max={ best || 1 } aria-label={ label }>
			<Meter.Track>
				<Meter.Indicator tone="brand" />
			</Meter.Track>
		</Meter.Root>
	</Grid>
);

const compared = ( render ) => ( {
	...PLAIN,
	id: 'bar',
	label: __( 'Compared with your best', 'productreels' ),
	header: (
		<VisuallyHidden>
			{ __( 'Compared with your best', 'productreels' ) }
		</VisuallyHidden>
	),
	enableSorting: false,
	render,
} );

const END = { align: 'end' };

/**
 * A plain table of everything there is, on one page.
 *
 * @param {Object}   props        Props.
 * @param {Array}    props.rows   The rows.
 * @param {string}   props.id     The key that tells rows apart.
 * @param {Array}    props.fields The columns, in order.
 * @param {Array}    props.ends   The columns with numbers.
 * @param {Object}   props.sort   `{ field, direction }`.
 * @param {Function} props.onSort Gets the new one.
 * @return {Object} The table.
 */
const Table = ( { rows, id, fields, ends, sort, onSort } ) => {
	const [ view, setView ] = useState( () => ( {
		type: 'table',
		page: 1,
		search: '',
		filters: [],
		fields: fields.map( ( field ) => field.id ),
		layout: {
			density: 'balanced',
			enableMoving: false,
			styles: {
				// The words and the bars share the room the numbers leave.
				[ fields[ 0 ].id ]: { minWidth: 260, width: '40%' },
				bar: { minWidth: 152, width: '30%' },
				...Object.fromEntries( ends.map( ( key ) => [ key, END ] ) ),
			},
		},
	} ) );
	const whole = { ...view, sort, perPage: Math.max( 1, rows.length ) };

	return (
		<DataTable
			rows={ rows }
			fields={ fields }
			view={ whole }
			onChangeView={ ( next ) => {
				setView( next );
				onSort( next.sort || sort );
			} }
			getItemId={ ( item ) => String( item[ id ] ) }
		/>
	);
};

// The columns with words: they start at A.
const TEXTS = [ 'title', 'text', 'campaign' ];

const startsAt = ( field ) => ( TEXTS.includes( field ) ? 'asc' : 'desc' );

/**
 * What a list is ordered by, where there are no column heads to press.
 *
 * @param {Object}   props         Props.
 * @param {string}   props.label   Its name.
 * @param {Array}    props.options Rows of [ field, text ].
 * @param {Object}   props.sort    `{ field, direction }`.
 * @param {Function} props.onSort  Gets the new one.
 * @return {Object} The control.
 */
const OrderBy = ( { label, options, sort, onSort } ) => (
	<SelectControl
		size="compact"
		label={ label }
		hideLabelFromVision
		value={ sort.field }
		onChange={ ( field ) =>
			onSort( { field, direction: startsAt( field ) } )
		}
		options={ options.map( ( [ value, text ] ) => ( {
			value,
			label: text,
		} ) ) }
	/>
);

// For a list: it says what comes first, so there is one direction.
const ordered = ( rows, fields, sort ) => {
	const direction = startsAt( sort.field );
	const field = fields.find( ( { id } ) => id === sort.field );
	const value = ( item ) => field.getValue( { item } );

	return [ ...rows ].sort( ( a, b ) =>
		field.sort( value( a ), value( b ), direction )
	);
};

const SORTED = {
	title: __( 'Sorted by title', 'productreels' ),
	views: __( 'Sorted by views', 'productreels' ),
	clicks: __( 'Sorted by clicks', 'productreels' ),
	rate: __( 'Sorted by click rate', 'productreels' ),
	orders: __( 'Sorted by orders', 'productreels' ),
	revenue: __( 'Sorted by revenue', 'productreels' ),
};

const viewsOf = ( reel ) =>
	sprintf(
		/* translators: %s: reel title. */
		__( 'Views of %s', 'productreels' ),
		reel.title
	);

const clicksText = ( value ) =>
	sprintf(
		/* translators: %s: number of clicks. */
		_n( '%s click', '%s clicks', value, 'productreels' ),
		formatNumber( value )
	);

/**
 * @param {Object}   props          Props.
 * @param {Array}    props.reels    The report's reels.
 * @param {Object}   props.covers   The first video of each reel, by reel id.
 * @param {boolean}  props.hasWoo   Whether orders and revenue apply.
 * @param {Object}   props.currency The store's currency.
 * @param {Function} props.onOpen   Gets the id of the reel to edit.
 * @return {Object} The card.
 */
export const Reels = ( { reels, covers, hasWoo, currency, onOpen } ) => {
	const [ sort, setSort ] = useState( {
		field: 'views',
		direction: 'desc',
	} );
	const table = useViewportMatch( 'wide' );
	const huge = useViewportMatch( 'huge' );
	const large = useViewportMatch( 'large' );
	const medium = useViewportMatch( 'medium' );
	const best = Math.max( 0, ...reels.map( ( reel ) => reel.view_count ) );

	const picture = ( reel ) => (
		<ReelThumb
			reel={ {
				thumbnail: reel.thumbnail,
				file: covers[ reel.reel_id ],
			} }
		/>
	);
	const title = ( reel ) => (
		<Button
			variant="unstyled"
			aria-label={ sprintf(
				/* translators: %s: the name of a reel, widget or button. */
				__( 'Edit %s', 'productreels' ),
				reel.title
			) }
			onClick={ () => onOpen( reel.reel_id ) }
		>
			<Text weight={ 600 } size={ 14 } align="start">
				{ reel.title }
			</Text>
		</Button>
	);
	const bar = ( reel ) => (
		<Compared
			fixed={ table }
			value={ reel.view_count }
			best={ best }
			label={ viewsOf( reel ) }
		/>
	);
	const rate = ( reel ) => formatRate( reel.click_count, reel.view_count );
	const money = ( reel ) => formatMoney( reel.revenue || 0, currency );

	const fields = [
		{
			...PLAIN,
			id: 'title',
			label: __( 'Reel', 'productreels' ),
			getValue: ( { item } ) => item.title,
			sort: compareText,
			render: ( { item } ) => (
				<Flex justify="flex-start" align="flex-start" gap={ 3 }>
					<FlexItem>{ picture( item ) }</FlexItem>
					<FlexBlock>{ title( item ) }</FlexBlock>
				</Flex>
			),
		},
		...( huge ? [ compared( ( { item } ) => bar( item ) ) ] : [] ),
		number(
			'views',
			__( 'Views', 'productreels' ),
			( reel ) => reel.view_count
		),
		number(
			'clicks',
			__( 'Clicks', 'productreels' ),
			( reel ) => reel.click_count
		),
		number(
			'rate',
			__( 'Click rate', 'productreels' ),
			( reel ) =>
				reel.view_count ? reel.click_count / reel.view_count : 0,
			rate
		),
		...( hasWoo
			? [
					number(
						'orders',
						__( 'Orders', 'productreels' ),
						( reel ) => reel.orders || 0
					),
					number(
						'revenue',
						__( 'Revenue', 'productreels' ),
						( reel ) => reel.revenue || 0,
						money
					),
				]
			: [] ),
	];

	// On a phone the numbers after the views are one line of text.
	const short = ( reel ) =>
		[
			clicksText( reel.click_count ),
			...( hasWoo
				? [
						sprintf(
							/* translators: %s: number of orders. */
							_n(
								'%s order',
								'%s orders',
								reel.orders || 0,
								'productreels'
							),
							formatNumber( reel.orders || 0 )
						),
						money( reel ),
					]
				: [
						sprintf(
							/* translators: %s: click rate, e.g. 9.2%. */
							__( '%s click rate', 'productreels' ),
							rate( reel )
						),
					] ),
		].join( ', ' );

	const line = ( reel ) => ( {
		id: reel.reel_id,
		picture: picture( reel ),
		title: title( reel ),
		text: medium && bar( reel ),
		short: short( reel ),
		figures: [
			[ __( 'Views', 'productreels' ), formatNumber( reel.view_count ) ],
			[
				__( 'Clicks', 'productreels' ),
				formatNumber( reel.click_count ),
			],
			...( large || ! hasWoo
				? [ [ __( 'Click rate', 'productreels' ), rate( reel ) ] ]
				: [] ),
			...( hasWoo
				? [
						[
							__( 'Orders', 'productreels' ),
							formatNumber( reel.orders || 0 ),
						],
						[ __( 'Revenue', 'productreels' ), money( reel ) ],
					]
				: [] ),
		],
	} );

	return (
		<Box
			title={ __( 'Reels', 'productreels' ) }
			aside={
				table ? (
					<Text variant="muted">{ SORTED[ sort.field ] }</Text>
				) : (
					reels.length > 1 && (
						<OrderBy
							label={ __( 'Sort reels', 'productreels' ) }
							options={ [
								[ 'views', __( 'Most views', 'productreels' ) ],
								[
									'clicks',
									__( 'Most clicks', 'productreels' ),
								],
								[
									'rate',
									__( 'Best click rate', 'productreels' ),
								],
								...( hasWoo
									? [
											[
												'orders',
												__(
													'Most orders',
													'productreels'
												),
											],
											[
												'revenue',
												__(
													'Most revenue',
													'productreels'
												),
											],
										]
									: [] ),
								[
									'title',
									__( 'Title, A to Z', 'productreels' ),
								],
							] }
							sort={ sort }
							onSort={ setSort }
						/>
					)
				)
			}
		>
			{ table ? (
				<Table
					key={ String( huge ) }
					rows={ reels }
					id="reel_id"
					fields={ fields }
					ends={ [ 'views', 'clicks', 'rate', 'orders', 'revenue' ] }
					sort={ sort }
					onSort={ setSort }
				/>
			) : (
				<Lines rows={ ordered( reels, fields, sort ).map( line ) } />
			) }
		</Box>
	);
};

// A product card's text is the product's name; an old one may have none.
const nameOf = ( button, product ) =>
	button.buttonText ||
	( product
		? __( 'Product card', 'productreels' )
		: __( 'Button', 'productreels' ) );

/**
 * Which reel a counter sits on, so two "Shop now" buttons can be told apart.
 *
 * @param {Object}  button  A row of the report.
 * @param {boolean} product Whether it is a product card.
 * @return {string} The line.
 */
const placeOf = ( button, product ) => {
	if ( ! button.reelTitle ) {
		return '';
	}

	return product
		? sprintf(
				/* translators: %s: reel title. */
				__( 'Product card in “%s”', 'productreels' ),
				button.reelTitle
			)
		: sprintf(
				/* translators: %s: reel title. */
				__( 'Button in “%s”', 'productreels' ),
				button.reelTitle
			);
};

/**
 * @param {Object}  props          Props.
 * @param {Array}   props.buttons  The report's click counters.
 * @param {Set}     props.products The ids of the ones that are product cards.
 * @param {boolean} props.dated    Whether the rest of the screen is a day range.
 * @return {Object} The card.
 */
export const Buttons = ( { buttons, products, dated } ) => {
	const [ sort, setSort ] = useState( {
		field: 'clicks',
		direction: 'desc',
	} );
	const table = useViewportMatch( 'wide' );
	const huge = useViewportMatch( 'huge' );
	const best = Math.max( 0, ...buttons.map( ( one ) => one.clickCount ) );
	const place = ( one ) => placeOf( one, products.has( one.btn_uuid ) );
	const link = ( one ) => (
		<ExternalLink href={ one.buttonUrl }>
			{ shortUrl( one.buttonUrl ) }
		</ExternalLink>
	);

	const fields = useMemo(
		() => [
			{
				...PLAIN,
				id: 'text',
				label: __( 'Button text', 'productreels' ),
				getValue: ( { item } ) =>
					nameOf( item, products.has( item.btn_uuid ) ),
				sort: compareText,
				render: ( { item } ) => (
					<VStack spacing={ 0 }>
						<Text weight={ 600 } size={ 14 }>
							{ nameOf( item, products.has( item.btn_uuid ) ) }
						</Text>
						<Text variant="muted">
							{ placeOf( item, products.has( item.btn_uuid ) ) }
						</Text>
					</VStack>
				),
			},
			{
				...PLAIN,
				id: 'campaign',
				label: __( 'Campaign', 'productreels' ),
				getValue: ( { item } ) => item.campaignName || '',
				sort: compareText,
				render: ( { item } ) =>
					item.campaignName ? (
						<Badge intent="none">{ item.campaignName }</Badge>
					) : (
						<Text variant="muted">
							{ __( 'No campaign', 'productreels' ) }
						</Text>
					),
			},
			{
				...PLAIN,
				id: 'link',
				label: __( 'Link', 'productreels' ),
				enableSorting: false,
				render: ( { item } ) =>
					item.buttonUrl ? (
						link( item )
					) : (
						<Text variant="muted">—</Text>
					),
			},
			...( huge
				? [
						compared( ( { item } ) => (
							<Compared
								fixed
								value={ item.clickCount }
								best={ best }
								label={ sprintf(
									/* translators: %s: a button's text. */
									__( 'Clicks on %s', 'productreels' ),
									nameOf(
										item,
										products.has( item.btn_uuid )
									)
								) }
							/>
						) ),
					]
				: [] ),
			number(
				'clicks',
				__( 'Clicks', 'productreels' ),
				( item ) => item.clickCount
			),
		],
		[ products, best, huge ]
	);

	const line = ( one ) => ( {
		id: one.btn_uuid,
		title: nameOf( one, products.has( one.btn_uuid ) ),
		text: (
			<>
				<Text variant="muted" lineHeight="1.45">
					{ one.campaignName
						? sprintf(
								/* translators: 1: where a button is, e.g. "Button in “Summer”"; 2: campaign name. */
								__( '%1$s, campaign “%2$s”', 'productreels' ),
								place( one ),
								one.campaignName
							)
						: place( one ) }
				</Text>
				{ one.buttonUrl && (
					<Text lineHeight="1.45">{ link( one ) }</Text>
				) }
			</>
		),
		figures: [
			[ __( 'Clicks', 'productreels' ), formatNumber( one.clickCount ) ],
		],
	} );

	let list = (
		<Pad size="medium">
			<Text variant="muted">
				{ __(
					'No button or product card has been clicked yet.',
					'productreels'
				) }
			</Text>
		</Pad>
	);

	if ( buttons.length ) {
		list = table ? (
			<Table
				key={ String( huge ) }
				rows={ buttons }
				id="btn_uuid"
				fields={ fields }
				ends={ [ 'clicks' ] }
				sort={ sort }
				onSort={ setSort }
			/>
		) : (
			<Lines rows={ ordered( buttons, fields, sort ).map( line ) } />
		);
	}

	const time = dated
		? __( 'All time: button clicks aren’t counted by day', 'productreels' )
		: __( 'All time', 'productreels' );
	const text = __( 'What shoppers tapped.', 'productreels' );
	const textAndTime = dated
		? __(
				'What shoppers tapped, all time: button clicks aren’t counted by day.',
				'productreels'
			)
		: __( 'What shoppers tapped, all time.', 'productreels' );
	const several = buttons.length > 1;

	return (
		<Box
			title={ __( 'Buttons', 'productreels' ) }
			text={ table || ! several ? text : textAndTime }
			aside={
				table || ! several
					? buttons.length > 0 && (
							<Text variant="muted">{ time }</Text>
						)
					: several && (
							<OrderBy
								label={ __( 'Sort buttons', 'productreels' ) }
								options={ [
									[
										'clicks',
										__( 'Most clicks', 'productreels' ),
									],
									[
										'text',
										__(
											'Button text, A to Z',
											'productreels'
										),
									],
									[
										'campaign',
										__( 'Campaign', 'productreels' ),
									],
								] }
								sort={ sort }
								onSort={ setSort }
							/>
						)
			}
		>
			{ list }
		</Box>
	);
};
