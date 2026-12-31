/**
 * Every widget: a sortable table on a big screen, and the same list without
 * cut-off columns on a laptop, tablet or phone.
 */

import { useMemo, useState } from '@wordpress/element';
import { gmdateI18n, getSettings } from '@wordpress/date';
import { __, _n, sprintf } from '@wordpress/i18n';
import { chartBar, copy, link, pencil, trash } from '@wordpress/icons';
import { formatNumber, formatRate } from '../../format';
import { Chip, Lines, More } from '../../ui/kit';
import { Covers, layoutName } from '../../ui/pictures';
import { DataTable } from '../../ui/table';
import {
	Badge,
	Button,
	Card,
	Flex,
	FlexBlock,
	FlexItem,
	Heading,
	IconButton,
	Link,
	SelectControl,
	Text,
	VStack,
	VisuallyHidden,
	useMediaQuery,
	useViewportMatch,
} from '../../ui/wp';
import { shortcodeOf } from './shortcode';

const rateOf = ( widget ) =>
	widget.view_total > 0 ? widget.click_total / widget.view_total : 0;

const compareText = ( a, b ) =>
	new Intl.Collator( document.documentElement.lang || undefined, {
		sensitivity: 'base',
		numeric: true,
	} ).compare( a, b );

/**
 * A stored date in the site's own date format.
 *
 * The column holds the database's wall-clock time with no zone, so it is
 * read and printed as UTC: the day shown is the day stored, as in 1.0.0.
 *
 * @param {string} value "Y-m-d H:i:s".
 * @return {string} The date.
 */
const formatDate = ( value ) => {
	if ( ! value ) {
		return '';
	}

	return gmdateI18n(
		getSettings()?.formats?.date || 'F j, Y',
		`${ value.replace( ' ', 'T' ) }Z`
	);
};

// Under a widget's name: its layout, its number, how many reels it has and
// when it was made.
const About = ( { widget, reels, dated, fresh } ) => (
	<Flex justify="flex-start" gap={ 2 } wrap>
		<Badge intent="informational">{ layoutName( widget.template ) }</Badge>
		<Text variant="muted">{ `#${ widget.id }` }</Text>
		{ reels && (
			<Text variant="muted">
				{ sprintf(
					/* translators: %s: number of reels. */
					_n(
						'%s reel',
						'%s reels',
						widget.reel_count,
						'productreels'
					),
					formatNumber( widget.reel_count )
				) }
			</Text>
		) }
		{ dated && (
			<Text variant="muted">
				{ sprintf(
					/* translators: %s: a date. */
					__( 'Created %s', 'productreels' ),
					formatDate( widget.created_at )
				) }
			</Text>
		) }
		{ fresh && (
			<Badge intent="stable">{ __( 'New', 'productreels' ) }</Badge>
		) }
	</Flex>
);

const editLabel = ( widget ) =>
	sprintf(
		/* translators: %s: the name of a reel, widget or button. */
		__( 'Edit %s', 'productreels' ),
		widget.name
	);

const Actions = ( { widget, small, tools } ) => {
	const edit = () => tools.navigate( `#/widgets/${ widget.id }` );

	return (
		<Flex gap={ 1 } justify="flex-end" expanded={ false }>
			{ small ? (
				<IconButton
					variant="outline"
					tone="neutral"
					size="compact"
					icon={ pencil }
					label={ editLabel( widget ) }
					onClick={ edit }
				/>
			) : (
				<Button
					variant="outline"
					tone="neutral"
					size="compact"
					aria-label={ editLabel( widget ) }
					onClick={ edit }
				>
					<Button.Icon icon={ pencil } />
					{ __( 'Edit', 'productreels' ) }
				</Button>
			) }
			<More
				size={ small ? 'compact' : 'small' }
				label={ sprintf(
					/* translators: %s: a reel title or widget name. */
					__( 'More actions for %s', 'productreels' ),
					widget.name
				) }
				items={ [
					{
						label: __( 'Statistics', 'productreels' ),
						icon: chartBar,
						onClick: () =>
							tools.navigate( `#/widgets/${ widget.id }/stats` ),
					},
					{
						label: __( 'Duplicate', 'productreels' ),
						icon: copy,
						disabled: tools.busyId === widget.id,
						onClick: () => tools.onDuplicate( widget ),
					},
					{
						label: __( 'Copy shortcode', 'productreels' ),
						icon: link,
						onClick: () => tools.onCopy( widget ),
					},
					'-',
					{
						label: __( 'Delete widget', 'productreels' ),
						icon: trash,
						onClick: () => tools.onDelete( widget ),
					},
				] }
			/>
		</Flex>
	);
};

// A number that leads to the widget's Statistics. One tab stop per row is enough.
const Figure = ( { widget, children, label } ) => (
	<Link
		variant="unstyled"
		href={ `#/widgets/${ widget.id }/stats` }
		tabIndex={ label ? undefined : -1 }
		aria-label={ label }
	>
		{ children }
	</Link>
);

const END = { align: 'end' };

const Table = ( { rows, tools, full, huge, roomy } ) => {
	const [ view, setView ] = useState( {
		type: 'table',
		page: 1,
		search: '',
		filters: [],
		sort: { field: 'created', direction: 'desc' },
		fields: [
			'name',
			...( roomy ? [ 'reels' ] : [] ),
			'code',
			'views',
			'clicks',
			'rate',
			'created',
			'actions',
		],
		layout: {
			density: 'compact',
			enableMoving: false,
			styles: {
				name: { minWidth: huge ? 260 : 230 },
				reels: END,
				views: END,
				clicks: END,
				rate: END,
				// The date on one line where there is room, else on two.
				...( huge ? { created: { minWidth: 136 } } : {} ),
				actions: { minWidth: 116, ...END },
			},
		},
	} );

	const fields = useMemo( () => {
		const plain = {
			filterBy: false,
			enableHiding: false,
			enableGlobalSearch: false,
		};
		// What a column sorts by. DataViews hands `sort` these values.
		const by = ( value ) => ( {
			getValue: ( { item } ) => value( item ),
			sort: ( a, b, direction ) =>
				( a - b ) * ( direction === 'asc' ? 1 : -1 ),
		} );

		return [
			{
				...plain,
				id: 'name',
				label: __( 'Widget', 'productreels' ),
				getValue: ( { item } ) => item.name,
				sort: ( a, b, direction ) =>
					compareText( a, b ) * ( direction === 'asc' ? 1 : -1 ),
				render: ( { item } ) => (
					<Flex justify="flex-start" gap={ 3 }>
						<FlexItem>
							<Covers
								list={ item.posters }
								round={ item.shape === 'circle' }
							/>
						</FlexItem>
						<FlexBlock>
							<VStack spacing={ 1 }>
								<Link
									variant="unstyled"
									href={ `#/widgets/${ item.id }` }
								>
									<Text weight={ 600 } size={ 14 }>
										{ item.name }
									</Text>
								</Link>
								<About
									widget={ item }
									reels={ ! roomy }
									fresh={ tools.freshId === item.id }
								/>
							</VStack>
						</FlexBlock>
					</Flex>
				),
			},
			{
				...plain,
				id: 'reels',
				label: __( 'Reels', 'productreels' ),
				...by( ( item ) => item.reel_count ),
				render: ( { item } ) => formatNumber( item.reel_count ),
			},
			{
				...plain,
				id: 'code',
				label: __( 'Shortcode', 'productreels' ),
				enableSorting: false,
				render: ( { item } ) =>
					full ? (
						<Chip
							code={ shortcodeOf( item.id ) }
							onCopy={ () => tools.onCopy( item ) }
						/>
					) : (
						// Less room: its number is under the name already.
						<Button
							variant="minimal"
							tone="neutral"
							size="small"
							aria-label={ sprintf(
								/* translators: %s: a shortcode, e.g. [productreels id="12"]. */
								__( 'Copy %s', 'productreels' ),
								shortcodeOf( item.id )
							) }
							onClick={ () => tools.onCopy( item ) }
						>
							<Button.Icon icon={ copy } />
							{ __( 'Copy', 'productreels' ) }
						</Button>
					),
			},
			{
				...plain,
				id: 'views',
				label: __( 'Views', 'productreels' ),
				...by( ( item ) => item.view_total ),
				render: ( { item } ) => (
					<Figure
						widget={ item }
						label={ sprintf(
							/* translators: 1: number of views, 2: widget name. */
							__(
								'%1$s views. Statistics for %2$s',
								'productreels'
							),
							formatNumber( item.view_total ),
							item.name
						) }
					>
						{ formatNumber( item.view_total ) }
					</Figure>
				),
			},
			{
				...plain,
				id: 'clicks',
				label: __( 'Clicks', 'productreels' ),
				...by( ( item ) => item.click_total ),
				render: ( { item } ) => (
					<Figure widget={ item }>
						{ formatNumber( item.click_total ) }
					</Figure>
				),
			},
			{
				...plain,
				id: 'rate',
				label: __( 'Click rate', 'productreels' ),
				...by( rateOf ),
				render: ( { item } ) => (
					<Figure widget={ item }>
						{ formatRate( item.click_total, item.view_total ) }
					</Figure>
				),
			},
			{
				...plain,
				id: 'created',
				label: __( 'Created', 'productreels' ),
				// The id, not the date: two made in the same second keep their order.
				...by( ( item ) => item.id ),
				render: ( { item } ) => (
					<Text variant="muted" lineHeight="1.45">
						{ formatDate( item.created_at ) }
					</Text>
				),
			},
			{
				...plain,
				id: 'actions',
				label: __( 'Actions', 'productreels' ),
				header: (
					<VisuallyHidden>
						{ __( 'Actions', 'productreels' ) }
					</VisuallyHidden>
				),
				enableSorting: false,
				render: ( { item } ) => (
					<Actions widget={ item } tools={ tools } />
				),
			},
		];
	}, [ tools, full, roomy ] );

	// Every widget on one page: the list has always been loaded whole.
	const whole = { ...view, perPage: Math.max( 1, rows.length ) };

	return (
		<Card.Root>
			<DataTable
				rows={ rows }
				fields={ fields }
				view={ whole }
				onChangeView={ setView }
				getItemId={ ( item ) => String( item.id ) }
			/>
		</Card.Root>
	);
};

const orders = () => [
	{
		value: 'new',
		label: __( 'Newest first', 'productreels' ),
		sort: ( a, b ) => b.id - a.id,
	},
	{
		value: 'old',
		label: __( 'Oldest first', 'productreels' ),
		sort: ( a, b ) => a.id - b.id,
	},
	{
		value: 'views',
		label: __( 'Most views', 'productreels' ),
		sort: ( a, b ) => b.view_total - a.view_total || b.id - a.id,
	},
	{
		value: 'clicks',
		label: __( 'Most clicks', 'productreels' ),
		sort: ( a, b ) => b.click_total - a.click_total || b.id - a.id,
	},
	{
		value: 'rate',
		label: __( 'Best click rate', 'productreels' ),
		sort: ( a, b ) => rateOf( b ) - rateOf( a ) || b.id - a.id,
	},
	{
		value: 'reels',
		label: __( 'Most reels', 'productreels' ),
		sort: ( a, b ) => b.reel_count - a.reel_count || b.id - a.id,
	},
	{
		value: 'name',
		label: __( 'Name, A to Z', 'productreels' ),
		sort: ( a, b ) => compareText( a.name, b.name ),
	},
	{
		value: 'name-down',
		label: __( 'Name, Z to A', 'productreels' ),
		sort: ( a, b ) => compareText( b.name, a.name ),
	},
];

const List = ( { rows, tools } ) => {
	const row = useViewportMatch( 'small' );
	const medium = useViewportMatch( 'medium' );
	const [ by, setBy ] = useState( 'new' );
	const order = orders().find( ( { value } ) => value === by );

	return (
		<VStack spacing={ 3 }>
			{ rows.length > 1 && (
				<Flex gap={ 4 }>
					<FlexBlock>
						<Heading level={ 2 } size={ 16 }>
							{ __( 'All widgets', 'productreels' ) }
						</Heading>
					</FlexBlock>
					<FlexItem>
						<SelectControl
							size="compact"
							label={ __( 'Sort widgets', 'productreels' ) }
							hideLabelFromVision
							value={ by }
							onChange={ setBy }
							options={ orders().map( ( { value, label } ) => ( {
								value,
								label,
							} ) ) }
						/>
					</FlexItem>
				</Flex>
			) }
			<Card.Root>
				<Lines
					rows={ [ ...rows ].sort( order.sort ).map( ( widget ) => ( {
						id: widget.id,
						picture: (
							<Covers
								list={ widget.posters }
								round={ widget.shape === 'circle' }
							/>
						),
						title: (
							<Link
								variant="unstyled"
								href={ `#/widgets/${ widget.id }` }
							>
								{ widget.name }
							</Link>
						),
						text: (
							<About
								widget={ widget }
								reels
								dated={ medium }
								fresh={ tools.freshId === widget.id }
							/>
						),
						short: widget.view_total
							? sprintf(
									/* translators: 1: number of views, 2: number of clicks. */
									__(
										'%1$s views, %2$s clicks',
										'productreels'
									),
									formatNumber( widget.view_total ),
									formatNumber( widget.click_total )
								)
							: __( 'No views yet', 'productreels' ),
						figures: [
							[
								__( 'Views', 'productreels' ),
								formatNumber( widget.view_total ),
							],
							[
								__( 'Clicks', 'productreels' ),
								formatNumber( widget.click_total ),
							],
							[
								__( 'Click rate', 'productreels' ),
								formatRate(
									widget.click_total,
									widget.view_total
								),
							],
						],
						end: (
							<Actions
								widget={ widget }
								small={ ! row }
								tools={ tools }
							/>
						),
					} ) ) }
				/>
			</Card.Root>
		</VStack>
	);
};

/**
 * @param {Object}   props       Props.
 * @param {Object[]} props.rows  The widgets.
 * @param {Object}   props.tools What the buttons do: navigate, onCopy,
 *                               onDuplicate, onDelete, busyId and freshId.
 * @return {Object} The table or the list.
 */
export const Rows = ( { rows, tools } ) => {
	const wide = useViewportMatch( 'wide' );
	const full = useMediaQuery( '(min-width: 1340px)' );
	const huge = useViewportMatch( 'huge' );
	const roomy = useMediaQuery( '(min-width: 1600px)' );

	return wide ? (
		<Table
			key={ `${ full }-${ huge }-${ roomy }` }
			rows={ rows }
			tools={ tools }
			full={ full }
			huge={ huge }
			roomy={ roomy }
		/>
	) : (
		<List rows={ rows } tools={ tools } />
	);
};
