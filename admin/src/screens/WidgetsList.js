/**
 * Widgets: the home screen.
 *
 * Before any widget has a view, the three-step guide. After that: the store's
 * totals, its most-watched reels and every widget in a sortable table. The
 * totals come from GET /overview and are counted exactly as 1.0.0 counted
 * them; the table still loads every widget and sorts on the client, as 1.0.0
 * did, so any column sorts without a round trip.
 */

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import {
	link,
	percent,
	plus,
	search as searchIcon,
	seen,
	video,
} from '@wordpress/icons';
import {
	overview as overviewApi,
	reels as reelsApi,
	widgets as widgetsApi,
} from '../api';
import { formatNumber, formatRate } from '../format';
import { useDebounced } from '../hooks/use-debounced';
import { after } from '../ui/arrows';
import { Confirm } from '../ui/confirm';
import { copyText } from '../ui/copy-text';
import { Numbers, Say, Small, Title, Waiting } from '../ui/kit';
import { Cover } from '../ui/pictures';
import { Nothing } from '../ui/states';
import { useToasts } from '../ui/toasts';
import {
	Button,
	ButtonLink,
	Flex,
	Grid,
	Heading,
	SearchControl,
	Text,
	VStack,
	useViewportMatch,
} from '../ui/wp';
import { CreateWidgetDialog } from './CreateWidget';
import { ReelEditor } from './ReelEditor';
import { Guide } from './widgets/Guide';
import { Promo } from './widgets/Promo';
import { Rows } from './widgets/Rows';
import { shortcodeOf } from './widgets/shortcode';
import { oneLine } from '../ui/one-line';

/** Top reels show only when at least this many reels have views. */
const TOP_REELS_MIN = 3;
/** One row of them: this many, or as many as the least on a phone. */
const TOP_REELS_MAX = 6;

/**
 * Every widget matching a search, however many pages the API splits it into.
 *
 * @param {string} search The search term.
 * @return {Promise<{items: Array, total: number}>} Every matching widget.
 */
const loadAll = async ( search ) => {
	const params = { search, per_page: 100, orderby: 'id', order: 'DESC' };
	const first = await widgetsApi.list( { ...params, page: 1 } );
	let items = first.items;

	for ( let page = 2; page <= first.pages; page++ ) {
		const next = await widgetsApi.list( { ...params, page } );

		items = items.concat( next.items );
	}

	return { items, total: first.total };
};

/**
 * The step the guide is on, from the overview: 0 no reels, 1 no widgets,
 * 2 not on a page yet, 3 set up (no guide). `placed` is true once a widget
 * has a view, is found on a page, or the merchant marked the step done.
 *
 * @param {Object} data The overview.
 * @return {number} The step.
 */
const guideStep = ( data ) => {
	if ( data.reels_total === 0 ) {
		return 0;
	}

	if ( data.widgets === 0 ) {
		return 1;
	}

	return data.views > 0 || data.placed ? 3 : 2;
};

const Metrics = ( { data } ) => {
	const unused = data ? data.reels_total - data.reels_in_use : 0;
	let reelsHint = __( 'Every reel is in a widget', 'productreels' );

	if ( unused > 0 ) {
		reelsHint = sprintf(
			/* translators: %s: number of reels that are not in any widget. */
			_n(
				'%s reel isn’t in a widget',
				'%s reels aren’t in a widget',
				unused,
				'productreels'
			),
			formatNumber( unused )
		);
	}

	return (
		<Numbers
			items={ [
				[
					seen,
					__( 'Views', 'productreels' ),
					data ? formatNumber( data.views ) : '–',
					__(
						'Counted after one second of playback',
						'productreels'
					),
				],
				[
					link,
					__( 'Clicks', 'productreels' ),
					data ? formatNumber( data.clicks ) : '–',
					__( 'Buttons and product cards', 'productreels' ),
				],
				[
					percent,
					__( 'Click rate', 'productreels' ),
					data ? formatRate( data.clicks, data.views ) : '–',
					__( 'Clicks per view', 'productreels' ),
				],
				[
					video,
					__( 'Reels in use', 'productreels' ),
					data
						? sprintf(
								/* translators: 1: reels in at least one widget, 2: all reels. */
								__( '%1$s of %2$s', 'productreels' ),
								formatNumber( data.reels_in_use ),
								formatNumber( data.reels_total )
							)
						: '–',
					data ? reelsHint : '',
				],
			] }
		/>
	);
};

const TopReels = ( { reels, onOpen } ) => {
	const row = useViewportMatch( 'medium' );
	const wide = useViewportMatch( 'wide' );
	const roomy = useViewportMatch( 'huge' );
	const columns = row ? TOP_REELS_MAX : TOP_REELS_MIN;

	return (
		<VStack
			spacing={ 3 }
			role="region"
			aria-label={ __( 'Top reels', 'productreels' ) }
		>
			<Flex>
				<Heading level={ 2 } size={ 16 }>
					{ __( 'Top reels', 'productreels' ) }
				</Heading>
				<ButtonLink variant="minimal" size="compact" href="#/reels">
					{ __( 'See all reels', 'productreels' ) }
					<ButtonLink.Icon icon={ after } />
				</ButtonLink>
			</Flex>
			<Grid columns={ columns } gap={ row ? 4 : 3 }>
				{ reels.slice( 0, columns ).map( ( reel, index ) => {
					const rate = formatRate( reel.clicks, reel.view_count );

					return (
						<VStack key={ reel.id } spacing={ 1 }>
							<Cover
								reel={ reel }
								h={ 200 }
								rank={ index + 1 }
								play
								label={ sprintf(
									/* translators: %s: the name of a reel, widget or button. */
									__( 'Edit %s', 'productreels' ),
									reel.title
								) }
								onOpen={ () => onOpen( reel.id ) }
							/>
							<VStack spacing={ 1 }>
								<Text weight={ 600 } { ...oneLine }>
									{ reel.title }
								</Text>
								<Flex>
									<Small icon={ seen }>
										{ formatNumber( reel.view_count ) }
									</Small>
									{ wide && (
										<Text variant="muted">
											{ roomy
												? sprintf(
														/* translators: %s: click rate, e.g. 9.2%. */
														__(
															'%s click rate',
															'productreels'
														),
														rate
													)
												: rate }
										</Text>
									) }
								</Flex>
							</VStack>
						</VStack>
					);
				} ) }
			</Grid>
		</VStack>
	);
};

export const WidgetsList = ( { navigate, creating = false } ) => {
	const toasts = useToasts();
	const [ search, setSearch ] = useState( '' );
	const [ items, setItems ] = useState( [] );
	const [ data, setData ] = useState( null );
	const [ covers, setCovers ] = useState( [] );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ confirming, setConfirming ] = useState( null );
	const [ busyId, setBusyId ] = useState( 0 );
	const [ freshId, setFreshId ] = useState( 0 );
	const [ editingReel, setEditingReel ] = useState( null );

	const term = useDebounced( search, 300 );

	const loadOverview = useCallback( async () => {
		const next = await overviewApi.get();

		setData( next );

		return next;
	}, [] );

	// Always the search as it is now, also for a load that something older
	// asked for, like a widget that has just been copied.
	const asked = useRef( 0 );
	const searched = useRef( term );

	searched.current = term;

	const loadWidgets = useCallback( async () => {
		const request = ++asked.current;
		const page = await loadAll( searched.current );

		// The answer to an older search may come last.
		if ( request === asked.current ) {
			setItems( page.items );
		}
	}, [] );

	const reload = useCallback( async () => {
		setLoading( true );
		setError( '' );

		try {
			await Promise.all( [ loadOverview(), loadWidgets() ] );
		} catch ( requestError ) {
			setError( requestError.message );
		} finally {
			setLoading( false );
		}
	}, [ loadOverview, loadWidgets ] );

	// The overview once; the table again on every search.
	useEffect( () => {
		loadOverview().catch( ( requestError ) =>
			setError( requestError.message )
		);
	}, [ loadOverview ] );

	useEffect( () => {
		let cancelled = false;

		setLoading( true );
		loadWidgets()
			.catch( ( requestError ) => {
				if ( ! cancelled ) {
					setError( requestError.message );
				}
			} )
			.finally( () => ! cancelled && setLoading( false ) );

		return () => {
			cancelled = true;
		};
	}, [ loadWidgets, term ] );

	const step = data ? guideStep( data ) : null;
	const showGuide = step !== null && step < 3;

	// Real covers for the guide's illustrations.
	useEffect( () => {
		if ( ! showGuide || step === 0 ) {
			return;
		}

		reelsApi
			.list( { per_page: 5 } )
			.then( ( page ) =>
				setCovers(
					page.items
						.map(
							( reel ) =>
								reel.thumbnail || reel.file?.poster_url || ''
						)
						.filter( Boolean )
				)
			)
			.catch( () => setCovers( [] ) );
	}, [ showGuide, step ] );

	// On the last step, look again when the merchant comes back from placing
	// the widget in another tab, so the step ticks off without a reload.
	useEffect( () => {
		if ( step !== 2 ) {
			return undefined;
		}

		const recheck = () =>
			document.visibilityState === 'visible' &&
			loadOverview().catch( () => {} );

		document.addEventListener( 'visibilitychange', recheck );

		return () =>
			document.removeEventListener( 'visibilitychange', recheck );
	}, [ step, loadOverview ] );

	const completeGuide = async () => {
		try {
			await overviewApi.completeGuide();
			await loadOverview();
			toasts.success( __( 'You’re all set', 'productreels' ) );
		} catch ( requestError ) {
			toasts.error( requestError.message );
		}
	};

	const tools = useMemo( () => {
		const copy = async ( id ) => {
			if ( await copyText( shortcodeOf( id ) ) ) {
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

		const onDuplicate = async ( widget ) => {
			setBusyId( widget.id );

			try {
				const made = await widgetsApi.duplicate( widget.id );

				await Promise.all( [ loadOverview(), loadWidgets() ] );
				setFreshId( made.id );
				toasts.success( __( 'Widget duplicated', 'productreels' ) );
			} catch ( requestError ) {
				toasts.error( requestError.message );
			} finally {
				setBusyId( 0 );
			}
		};

		return {
			navigate,
			busyId,
			freshId,
			copy,
			onCopy: ( widget ) => copy( widget.id ),
			onDuplicate,
			onDelete: setConfirming,
		};
	}, [ navigate, toasts, busyId, freshId, loadOverview, loadWidgets ] );

	// The dialog waits for this, and shows what went wrong if it fails.
	const remove = async () => {
		await widgetsApi.remove( confirming.id );
		toasts.success( __( 'Widget deleted', 'productreels' ) );
		Promise.all( [ loadOverview(), loadWidgets() ] ).catch(
			( requestError ) => toasts.error( requestError.message )
		);
	};

	const firstWidgetId = items.length
		? Math.min( ...items.map( ( widget ) => widget.id ) )
		: 0;
	const searching = search.trim() !== '';

	let body;

	if ( error ) {
		body = (
			<Say
				intent="error"
				title={ __( 'Couldn’t load your widgets.', 'productreels' ) }
				actions={
					<Button size="compact" variant="outline" onClick={ reload }>
						{ __( 'Try again', 'productreels' ) }
					</Button>
				}
			>
				{ error }
			</Say>
		);
	} else if ( showGuide ) {
		body = (
			<>
				<Guide
					done={ step }
					covers={ covers }
					shortcode={ shortcodeOf( firstWidgetId || 1 ) }
					onAddReel={ () => setEditingReel( 0 ) }
					onCreateWidget={ () => navigate( '#/widgets/new' ) }
					onCopyShortcode={ () => tools.copy( firstWidgetId ) }
					onMarkDone={ completeGuide }
				/>
				{ /* Widgets without views stay reachable under the guide. */ }
				{ step === 2 && items.length > 0 && (
					<Rows rows={ items } tools={ tools } />
				) }
			</>
		);
	} else {
		let list = <Rows rows={ items } tools={ tools } />;

		if ( loading && ! items.length ) {
			list = (
				<Waiting
					columns={ 1 }
					rows="repeat(4, 72px)"
					n={ 4 }
					label={ __( 'Loading widgets…', 'productreels' ) }
				/>
			);
		} else if ( items.length === 0 && term !== '' ) {
			list = (
				<Nothing
					icon={ searchIcon }
					title={ sprintf(
						/* translators: %s: the search term. */
						__( 'No widgets match “%s”', 'productreels' ),
						term
					) }
					text={ __(
						'Try another name, or clear the search to see every widget.',
						'productreels'
					) }
				>
					<Button
						variant="outline"
						tone="neutral"
						onClick={ () => setSearch( '' ) }
					>
						{ __( 'Clear search', 'productreels' ) }
					</Button>
				</Nothing>
			);
		}

		body = (
			<>
				<Title
					title={ __( 'Widgets', 'productreels' ) }
					count={ data ? formatNumber( data.widgets ) : null }
					text={ __(
						'Styled sets of reels you can place on any page.',
						'productreels'
					) }
					find={
						<SearchControl
							label={ __( 'Search widgets', 'productreels' ) }
							placeholder={ __(
								'Search widgets',
								'productreels'
							) }
							value={ search }
							onChange={ setSearch }
						/>
					}
				>
					<Button
						variant="outline"
						tone="neutral"
						onClick={ () => setEditingReel( 0 ) }
					>
						<Button.Icon icon={ plus } />
						{ __( 'Add reel', 'productreels' ) }
					</Button>
					<Button onClick={ () => navigate( '#/widgets/new' ) }>
						<Button.Icon icon={ plus } />
						{ __( 'Create widget', 'productreels' ) }
					</Button>
				</Title>
				{ ! searching && <Metrics data={ data } /> }
				{ ! searching &&
					data &&
					data.top_reels.length >= TOP_REELS_MIN && (
						<TopReels
							reels={ data.top_reels }
							onOpen={ setEditingReel }
						/>
					) }
				{ list }
			</>
		);
	}

	return (
		<VStack spacing={ 5 }>
			{ /* Not over the first-run guide: setup comes first. */ }
			{ ! showGuide && <Promo /> }
			{ body }

			{ editingReel !== null && (
				<ReelEditor
					reelId={ editingReel }
					onClose={ () => setEditingReel( null ) }
					onSaved={ () => {
						setEditingReel( null );
						loadOverview().catch( () => {} );
					} }
				/>
			) }

			{ creating && (
				<CreateWidgetDialog
					navigate={ navigate }
					onClose={ () => navigate( '#/widgets' ) }
				/>
			) }

			{ confirming && (
				<Confirm
					danger
					title={ sprintf(
						/* translators: %s: a reel title or widget name. */
						__( 'Delete “%s”?', 'productreels' ),
						confirming.name
					) }
					confirm={ __( 'Delete widget', 'productreels' ) }
					cancel={ __( 'Keep it', 'productreels' ) }
					onConfirm={ remove }
					onClose={ () => setConfirming( null ) }
				>
					{ __(
						'Pages that use its shortcode or block will show nothing. Its reels stay in your library.',
						'productreels'
					) }
				</Confirm>
			) }
		</VStack>
	);
};
