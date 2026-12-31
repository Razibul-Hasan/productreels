/**
 * Statistics: one widget's numbers, all time or for the last 7, 30 or 90 days.
 *
 * All time is 1.0.0's numbers: a reel's views are its lifetime views (every
 * widget and the single-reel shortcode), clicks are this widget's own. A day
 * range counts this widget's views and clicks on those days only, and adds a
 * chart per day.
 *
 * With WooCommerce, orders and revenue join in: paid orders with a product
 * added to the cart from one of the reels. Button clicks aren't dated, so
 * that list is all time whatever the range.
 */

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	cart,
	chartBar,
	currencyDollar,
	link,
	pencil,
	percent,
	seen,
} from '@wordpress/icons';
import { boot, widgets as widgetsApi } from '../api';
import { formatMoney, formatNumber, formatRate } from '../format';
import { backArrow } from '../ui/arrows';
import { copyText } from '../ui/copy-text';
import { Chip, Numbers, Say, Title, Waiting } from '../ui/kit';
import { Nothing, Trouble } from '../ui/states';
import { useToasts } from '../ui/toasts';
import {
	Button,
	Grid,
	IconButton,
	Segment,
	Segments,
	VStack,
	useViewportMatch,
} from '../ui/wp';
import { ReelEditor } from './ReelEditor';
import { openStep } from './editor/step-memory';
import { Buttons, Reels } from './stats/Tables';
import { Trend } from './stats/Trend';
import { latestOnly } from './stats/latest';
import { nothingYet } from './stats/nothing-yet';
import {
	RANGES,
	formatDay,
	rangeText,
	startsBeforeSince,
} from './stats/ranges';
import { shortcodeOf } from './widgets/shortcode';

/** Sales numbers need WooCommerce. */
const hasWoo = !! boot.hasWoo;
const currency = boot.currency || {};

const totalsOf = ( totals, range ) => [
	[
		seen,
		__( 'Views', 'productreels' ),
		formatNumber( totals.views ),
		range === 'all'
			? __( 'Of these reels, in every widget', 'productreels' )
			: __( 'Counted after one second of playback', 'productreels' ),
	],
	[
		link,
		__( 'Clicks', 'productreels' ),
		formatNumber( totals.clicks ),
		__( 'Buttons and product cards', 'productreels' ),
	],
	[
		percent,
		__( 'Click rate', 'productreels' ),
		formatRate( totals.clicks, totals.views ),
		__( 'Clicks per view', 'productreels' ),
	],
	...( hasWoo
		? [
				[
					cart,
					__( 'Orders', 'productreels' ),
					formatNumber( totals.orders || 0 ),
					__(
						'Paid, with a product added from a reel',
						'productreels'
					),
				],
				[
					currencyDollar,
					__( 'Revenue', 'productreels' ),
					formatMoney( totals.revenue || 0, currency ),
					__( 'From those products, before tax', 'productreels' ),
				],
			]
		: [] ),
];

export const Statistics = ( { widgetId, navigate } ) => {
	const toasts = useToasts();
	const row = useViewportMatch( 'small' );
	const [ widget, setWidget ] = useState( null );
	const [ stats, setStats ] = useState( null );
	const [ error, setError ] = useState( null );
	const [ editing, setEditing ] = useState( null );
	// 30 days, not All time: a day range counts this widget's own views, where
	// All time counts each reel's views from everywhere it is shown.
	const [ range, setRange ] = useState( '30' );
	// Ranges switched quickly: only the last one's answer is shown.
	const [ latest ] = useState( latestOnly );
	// Another range is the same widget: it is asked for once.
	const known = useRef( null );

	const load = useCallback(
		async ( { quiet = false } = {} ) => {
			if ( ! quiet ) {
				setError( null );
				setStats( null );
			}

			try {
				const [ full, report ] = await latest(
					Promise.all( [
						( ! quiet && known.current ) ||
							widgetsApi.get( widgetId ),
						widgetsApi.stats( widgetId, { range } ),
					] )
				);

				known.current = full;
				setWidget( full );
				setStats( report );
			} catch ( requestError ) {
				if ( ! quiet ) {
					setError( requestError );
				}
			}
		},
		[ widgetId, range, latest ]
	);

	useEffect( () => {
		load();
	}, [ load ] );

	// Covers and link types come from the widget's own reels: the report
	// carries only the stored thumbnail, and its clicks don't say their type.
	const { covers, products } = useMemo( () => {
		const files = {};
		const cards = new Set();

		( widget?.reels || [] ).forEach( ( reel ) => {
			files[ reel.id ] = reel.files?.[ 0 ] || null;
			( reel.links || [] ).forEach( ( one ) => {
				if ( one.btn_type === 'product' ) {
					cards.add( one.btn_uuid );
				}
			} );
		} );

		return { covers: files, products: cards };
	}, [ widget ] );

	const gone = error?.status === 404;
	const back = () => navigate( '#/widgets' );
	const copy = async () => {
		if ( await copyText( shortcodeOf( widgetId ) ) ) {
			toasts.success( __( 'Shortcode copied', 'productreels' ) );
		} else {
			toasts.error(
				__(
					'Couldn’t copy. Select the shortcode and copy it yourself.',
					'productreels'
				)
			);
		}
	};
	const early = !! stats && startsBeforeSince( range, stats.since );
	const empty =
		!! stats && nothingYet( range, stats.totals, widget?.created_at );
	// Nothing on these days, but the widget is older than daily counting:
	// All time may still have something to show.
	const maybeOlder =
		early && ( widget?.created_at || '' ).slice( 0, 10 ) < stats.since;

	let body;

	if ( error ) {
		body = (
			<Trouble
				title={
					gone
						? __( 'This widget no longer exists.', 'productreels' )
						: __( 'Couldn’t load the statistics.', 'productreels' )
				}
				text={ gone ? '' : error.message }
				onRetry={ gone ? undefined : () => load() }
			>
				{ gone && (
					<Button size="compact" onClick={ back }>
						{ __( 'Back to widgets', 'productreels' ) }
					</Button>
				) }
			</Trouble>
		);
	} else if ( ! stats ) {
		body = (
			<Waiting
				columns={ 1 }
				rows={ range === 'all' ? '124px 320px' : '124px 380px 320px' }
				n={ range === 'all' ? 2 : 3 }
				label={ __( 'Loading statistics…', 'productreels' ) }
			/>
		);
	} else if ( empty ) {
		body = (
			<Nothing
				icon={ chartBar }
				title={ __( 'No views yet', 'productreels' ) }
				text={ __(
					'Place this widget on a page. Numbers show up here as soon as shoppers watch and tap.',
					'productreels'
				) }
			>
				<Button onClick={ () => openStep( widgetId, 'place' ) }>
					{ __( 'Place it on a page', 'productreels' ) }
				</Button>
			</Nothing>
		);
	} else {
		body = (
			<>
				<Numbers items={ totalsOf( stats.totals, range ) } />
				{ range !== 'all' && (
					<Trend
						series={ stats.series || [] }
						range={ range }
						hasWoo={ hasWoo }
						currency={ currency }
					/>
				) }
				{ stats.reels.length > 0 && (
					<Reels
						reels={ stats.reels }
						covers={ covers }
						hasWoo={ hasWoo }
						currency={ currency }
						onOpen={ setEditing }
					/>
				) }
				<Buttons
					buttons={ stats.buttons }
					products={ products }
					dated={ range !== 'all' }
				/>
			</>
		);
	}

	return (
		<VStack spacing={ 6 }>
			<Title
				title={ __( 'Statistics', 'productreels' ) }
				text={
					widget && ! gone
						? rangeText(
								widget.name ||
									__( 'Untitled widget', 'productreels' ),
								range
							)
						: // Hold the line while loading, so nothing jumps.
							! error && '\u00a0'
				}
				back={
					<IconButton
						variant="outline"
						tone="neutral"
						icon={ backArrow }
						label={ __( 'Back to widgets', 'productreels' ) }
						onClick={ back }
					/>
				}
			>
				{ ! gone && (
					<>
						<Chip
							code={ shortcodeOf( widgetId ) }
							onCopy={ copy }
						/>
						<Button
							variant="outline"
							tone="neutral"
							onClick={ () =>
								navigate( `#/widgets/${ widgetId }` )
							}
						>
							<Button.Icon icon={ pencil } />
							{ __( 'Edit widget', 'productreels' ) }
						</Button>
					</>
				) }
			</Title>

			{ ! gone && (
				<Grid
					templateColumns={ row ? 'max-content' : 'minmax(0, 1fr)' }
				>
					<Segments
						__next40pxDefaultSize
						isAdaptiveWidth={ row }
						isBlock={ ! row }
						label={ __( 'Date range', 'productreels' ) }
						hideLabelFromVision
						value={ range }
						onChange={ setRange }
					>
						{ RANGES.map( ( [ value, label ] ) => (
							<Segment
								key={ value }
								value={ value }
								label={ label }
							/>
						) ) }
					</Segments>
				</Grid>
			) }

			{ early && ( ! empty || maybeOlder ) && (
				<Say>
					{ sprintf(
						/* translators: %s: a date. */
						__(
							'Daily numbers start on %s, when daily counting was added. Choose “All time” to see everything.',
							'productreels'
						),
						formatDay( stats.since, { dateStyle: 'medium' } )
					) }
				</Say>
			) }

			{ body }

			{ editing !== null && (
				<ReelEditor
					reelId={ editing }
					onClose={ () => setEditing( null ) }
					onSaved={ () => {
						setEditing( null );
						load( { quiet: true } );
					} }
				/>
			) }
		</VStack>
	);
};
