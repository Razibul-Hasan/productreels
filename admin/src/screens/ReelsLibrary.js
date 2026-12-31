/**
 * Reels: the library.
 *
 * Covers (or a table on a big screen), narrowed by filters whose counts come
 * from the server and follow the search. Selecting reels raises the dark bar;
 * deleting a reel removes it from every widget it's in.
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
	check,
	grid,
	link,
	listView,
	pencil,
	play,
	plus,
	search as searchIcon,
	trash,
	video,
} from '@wordpress/icons';
import { reels as reelsApi } from '../api';
import { formatNumber } from '../format';
import { useDebounced } from '../hooks/use-debounced';
import { DarkBar } from '../ui/bottom';
import { Confirm } from '../ui/confirm';
import { copyText } from '../ui/copy-text';
import { OnDark, Say, Title, Tone, Waiting } from '../ui/kit';
import { Nothing } from '../ui/states';
import { useToasts } from '../ui/toasts';
import {
	Button,
	Flex,
	FlexBlock,
	FlexItem,
	SearchControl,
	SegmentIcon,
	Segments,
	Text,
	VStack,
	useViewportMatch,
} from '../ui/wp';
import { ReelEditor } from './ReelEditor';
import { Cards, useColumns } from './reels/Cards';
import { Table } from './reels/Table';
import { Watch } from './reels/Watch';

/** How many reels one page of the library holds (as in 1.0.0). */
const PAGE_SIZE = 60;

/** Where this browser remembers grid or list. */
const VIEW_KEY = 'productreels_reels_view';

const FILTERS = {
	all: __( 'All', 'productreels' ),
	products: __( 'With products', 'productreels' ),
	buttons: __( 'With buttons', 'productreels' ),
	unused: __( 'Not used yet', 'productreels' ),
};

const EMPTY_FILTER_TITLES = {
	products: __( 'No reels have tagged products', 'productreels' ),
	buttons: __( 'No reels have a button', 'productreels' ),
	unused: __( 'Every reel is used in a widget', 'productreels' ),
};

const readView = () => {
	try {
		return window.localStorage.getItem( VIEW_KEY ) === 'list'
			? 'list'
			: 'grid';
	} catch ( error ) {
		return 'grid';
	}
};

const saveView = ( view ) => {
	try {
		window.localStorage.setItem( VIEW_KEY, view );
	} catch ( error ) {
		// Private window or blocked storage: the choice lasts this visit.
	}
};

/**
 * What deleting does, for the reels that are about to go.
 *
 * @param {Object[]} reels The reels.
 * @return {string} The text.
 */
const deleteText = ( reels ) => {
	const uploaded = reels.filter(
		( reel ) => reel.file?.source === 'native'
	).length;
	const parts = [
		_n(
			'It’ll be removed from every widget it’s in.',
			'They’ll be removed from every widget they’re in.',
			reels.length,
			'productreels'
		),
	];

	if ( uploaded > 0 ) {
		parts.push(
			_n(
				'The uploaded video stays in your Media Library.',
				'Uploaded videos stay in your Media Library.',
				reels.length,
				'productreels'
			)
		);
	}

	parts.push( __( 'This can’t be undone.', 'productreels' ) );

	return parts.join( ' ' );
};

export const ReelsLibrary = () => {
	const toasts = useToasts();
	const wide = useViewportMatch( 'large' );
	const columns = useColumns();
	const [ search, setSearch ] = useState( '' );
	const [ filter, setFilter ] = useState( 'all' );
	const [ view, setView ] = useState( readView );
	const [ items, setItems ] = useState( [] );
	const [ total, setTotal ] = useState( 0 );
	const [ counts, setCounts ] = useState( null );
	const [ libraryTotal, setLibraryTotal ] = useState( null );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ selected, setSelected ] = useState( [] );
	const [ editing, setEditing ] = useState( null );
	const [ watching, setWatching ] = useState( null );
	// The reels about to be deleted, once asked.
	const [ leaving, setLeaving ] = useState( null );
	const [ page, setPage ] = useState( 1 );
	const [ pages, setPages ] = useState( 1 );
	const [ loadingMore, setLoadingMore ] = useState( false );
	const latest = useRef( 0 );

	const term = useDebounced( search, 300 );
	const list = view === 'list' && wide;

	const fetchPage = useCallback(
		( number ) =>
			reelsApi.list( {
				search: term,
				filter: filter === 'all' ? undefined : filter,
				page: number,
				per_page: PAGE_SIZE,
				orderby: 'id',
				order: 'DESC',
			} ),
		[ term, filter ]
	);

	const loadCounts = useCallback( async () => {
		const next = await reelsApi.counts( { search: term } );

		setCounts( next );

		if ( term === '' ) {
			setLibraryTotal( next.all );
		}
	}, [ term ] );

	/**
	 * Start over from the first page: a new search or filter, or after a change.
	 * `quiet` keeps the reels on screen until the new page arrives, so the one
	 * that opened the reel editor is still there to take focus back.
	 */
	const load = useCallback(
		async ( { quiet = false } = {} ) => {
			const request = ++latest.current;

			if ( ! quiet ) {
				setLoading( true );
			}

			setError( '' );

			try {
				const [ first ] = await Promise.all( [
					fetchPage( 1 ),
					loadCounts(),
				] );

				if ( request !== latest.current ) {
					return;
				}

				setItems( first.items );
				setTotal( first.total );
				setPage( 1 );
				setPages( first.pages );
				setSelected( ( current ) =>
					current.filter( ( id ) =>
						first.items.some( ( reel ) => reel.id === id )
					)
				);
			} catch ( requestError ) {
				if ( request === latest.current ) {
					setError( requestError.message );
				}
			} finally {
				if ( request === latest.current ) {
					setLoading( false );
				}
			}
		},
		[ fetchPage, loadCounts ]
	);

	useEffect( () => {
		load();
	}, [ load ] );

	const loadMore = async () => {
		const next = page + 1;
		const request = latest.current;

		setLoadingMore( true );

		try {
			const more = await fetchPage( next );

			if ( request !== latest.current ) {
				return;
			}

			// A reel added or deleted meanwhile shifts the pages; never
			// show one twice.
			setItems( ( current ) => {
				const seen = new Set( current.map( ( reel ) => reel.id ) );

				return current.concat(
					more.items.filter( ( reel ) => ! seen.has( reel.id ) )
				);
			} );
			setTotal( more.total );
			setPage( next );
			setPages( more.pages );
		} catch ( requestError ) {
			toasts.error( requestError.message );
		} finally {
			setLoadingMore( false );
		}
	};

	const select = ( id, on ) =>
		setSelected( ( current ) =>
			on
				? [ ...current.filter( ( entry ) => entry !== id ), id ]
				: current.filter( ( entry ) => entry !== id )
		);

	const changeView = ( next ) => {
		setView( next );
		saveView( next );
	};

	/** The dialog waits for this, and shows what went wrong if it fails. */
	const remove = async () => {
		if ( ! leaving.bulk ) {
			await reelsApi.remove( leaving.reels[ 0 ].id );
			toasts.success( __( 'Reel deleted', 'productreels' ) );
			load( { quiet: true } );

			return;
		}

		const result = await reelsApi.bulkRemove(
			leaving.reels.map( ( reel ) => reel.id )
		);
		const failed = result.failed || [];

		setSelected( failed );

		if ( result.deleted > 0 ) {
			toasts.success(
				sprintf(
					/* translators: %s: number of reels deleted. */
					_n(
						'%s reel deleted',
						'%s reels deleted',
						result.deleted,
						'productreels'
					),
					formatNumber( result.deleted )
				)
			);
		}

		if ( failed.length > 0 ) {
			toasts.error(
				sprintf(
					/* translators: %s: number of reels that could not be deleted. */
					_n(
						'Couldn’t delete %s reel. It’s still selected.',
						'Couldn’t delete %s reels. They’re still selected.',
						failed.length,
						'productreels'
					),
					formatNumber( failed.length )
				)
			);
		}

		load( { quiet: true } );
	};

	const open = useCallback( ( reel ) => setEditing( reel.id ), [] );
	const stopWatching = useCallback( () => setWatching( null ), [] );

	const { menuFor, actions, watch } = useMemo( () => {
		// Watch one reel, with every file and link it has.
		const watchReel = async ( reel ) => {
			try {
				setWatching( await reelsApi.get( reel.id ) );
			} catch ( requestError ) {
				toasts.error( requestError.message );
			}
		};

		const copy = async ( reel ) => {
			if ( await copyText( `[productreels_reel id="${ reel.id }"]` ) ) {
				toasts.success( __( 'Reel shortcode copied', 'productreels' ) );
			} else {
				toasts.error(
					sprintf(
						/* translators: %s: a shortcode, e.g. [productreels id="12"]. */
						__( 'Couldn’t copy. Here it is: %s', 'productreels' ),
						`[productreels_reel id="${ reel.id }"]`
					)
				);
			}
		};

		const all = [
			{
				id: 'preview',
				label: __( 'Preview', 'productreels' ),
				icon: play,
				run: watchReel,
			},
			{
				id: 'edit',
				label: __( 'Edit', 'productreels' ),
				icon: pencil,
				isPrimary: true,
				run: open,
			},
			{
				id: 'copy',
				label: __( 'Copy reel shortcode', 'productreels' ),
				icon: link,
				run: copy,
			},
			{
				id: 'delete',
				label: __( 'Delete reel', 'productreels' ),
				labelFor: ( reels ) =>
					_n(
						'Delete reel',
						'Delete reels',
						reels.length,
						'productreels'
					),
				icon: trash,
				isDestructive: true,
				// Lets the table select more than one, with a bar of its own.
				supportsBulk: true,
				run: ( ...reels ) =>
					setLeaving( { reels, bulk: reels.length > 1 } ),
			},
		];

		return {
			// The same things to do, for the covers' menu and for the table.
			watch: watchReel,
			menuFor: ( reel ) =>
				all.flatMap( ( { id, label, icon, run } ) => [
					...( id === 'delete' ? [ '-' ] : [] ),
					{ label, icon, onClick: () => run( reel ) },
				] ),
			actions: all.map( ( { run, labelFor, ...action } ) => ( {
				...action,
				label: labelFor || action.label,
				callback: ( reels ) => run( ...reels ),
			} ) ),
		};
	}, [ toasts, open ] );

	const clearSearch = () => setSearch( '' );
	const showAll = () => setFilter( 'all' );
	const hasLibrary = libraryTotal === null || libraryTotal > 0;

	const add = (
		<Button onClick={ () => setEditing( 0 ) }>
			<Button.Icon icon={ plus } />
			{ __( 'Add reel', 'productreels' ) }
		</Button>
	);
	const showAllButton = (
		<Button variant="outline" tone="neutral" onClick={ showAll }>
			{ __( 'Show all reels', 'productreels' ) }
		</Button>
	);

	let body;

	if ( error ) {
		body = (
			<Say
				intent="error"
				title={ __( 'Couldn’t load your reels.', 'productreels' ) }
				actions={
					<Button
						size="compact"
						variant="outline"
						onClick={ () => load() }
					>
						{ __( 'Try again', 'productreels' ) }
					</Button>
				}
			>
				{ error }
			</Say>
		);
	} else if ( loading ) {
		body = (
			<Waiting
				columns={ list ? 1 : columns }
				rows={ list ? 'repeat(6, 64px)' : 'repeat(2, 270px)' }
				n={ list ? 6 : columns * 2 }
				label={ __( 'Loading reels…', 'productreels' ) }
			/>
		);
	} else if ( items.length === 0 && term !== '' ) {
		body = (
			<Nothing
				icon={ searchIcon }
				title={ sprintf(
					/* translators: %s: the search term. */
					__( 'No reels match “%s”', 'productreels' ),
					term
				) }
				text={
					filter === 'all'
						? __(
								'Check the spelling, or try another title.',
								'productreels'
							)
						: sprintf(
								/* translators: %s: the filter that is on, e.g. "With a button". */
								__(
									'Check the spelling, or try another title. The “%s” filter is on.',
									'productreels'
								),
								FILTERS[ filter ]
							)
				}
			>
				<Button
					variant="outline"
					tone="neutral"
					onClick={ clearSearch }
				>
					{ __( 'Clear search', 'productreels' ) }
				</Button>
				{ filter !== 'all' && showAllButton }
			</Nothing>
		);
	} else if ( items.length === 0 && filter !== 'all' && hasLibrary ) {
		body = (
			<Nothing
				icon={ filter === 'unused' ? check : video }
				title={ EMPTY_FILTER_TITLES[ filter ] }
				text={ sprintf(
					/* translators: %s: the filter that is on, e.g. "With a button". */
					__( 'The “%s” filter is on.', 'productreels' ),
					FILTERS[ filter ]
				) }
			>
				{ showAllButton }
			</Nothing>
		);
	} else if ( items.length === 0 ) {
		body = (
			<Nothing
				icon={ video }
				title={ __( 'No reels yet', 'productreels' ) }
				text={ __(
					'Add a vertical video and tag the products it sells. It takes about a minute.',
					'productreels'
				) }
			>
				{ add }
			</Nothing>
		);
	} else {
		body = (
			<>
				{ list ? (
					<Table
						reels={ items }
						whole={ page >= pages }
						selected={ selected }
						onChange={ setSelected }
						onOpen={ open }
						actions={ actions }
					/>
				) : (
					<Cards
						reels={ items }
						selected={ selected }
						onSelect={ select }
						onOpen={ open }
						onWatch={ watch }
						menuFor={ menuFor }
					/>
				) }

				{ total > PAGE_SIZE && (
					<VStack spacing={ 3 } alignment="center">
						<Text variant="muted" role="status">
							{ sprintf(
								/* translators: 1: how many are shown, 2: how many there are in all. */
								__( 'Showing %1$s of %2$s', 'productreels' ),
								formatNumber( items.length ),
								formatNumber( total )
							) }
						</Text>
						{ page < pages && (
							<Button
								variant="outline"
								tone="neutral"
								loading={ loadingMore }
								onClick={ loadMore }
							>
								{ __( 'Load more', 'productreels' ) }
							</Button>
						) }
					</VStack>
				) }
			</>
		);
	}

	const chosen = items.filter( ( reel ) => selected.includes( reel.id ) );

	return (
		<VStack spacing={ 6 }>
			<Title
				title={ __( 'Reels', 'productreels' ) }
				count={ libraryTotal ? formatNumber( libraryTotal ) : null }
				text={ __(
					'A reel is one vertical video and the products it sells. Add reels here, then show them on your site by adding them to a widget.',
					'productreels'
				) }
				find={
					hasLibrary && (
						<SearchControl
							label={ __( 'Search reels', 'productreels' ) }
							placeholder={ __( 'Search reels', 'productreels' ) }
							value={ search }
							onChange={ setSearch }
						/>
					)
				}
			>
				{ add }
			</Title>

			{ hasLibrary && ! error && (
				<Flex gap={ 3 } align="flex-start">
					<FlexBlock>
						<Tone pill>
							<Flex
								justify="flex-start"
								gap={ 2 }
								wrap
								role="group"
								aria-label={ __(
									'Show reels',
									'productreels'
								) }
							>
								{ Object.keys( FILTERS ).map( ( id ) => (
									<Button
										key={ id }
										size="compact"
										tone="neutral"
										variant={
											filter === id ? 'solid' : 'outline'
										}
										aria-pressed={ filter === id }
										onClick={ () => setFilter( id ) }
									>
										{ counts
											? `${ FILTERS[ id ] }  ${ formatNumber(
													counts[ id ]
												) }`
											: FILTERS[ id ] }
									</Button>
								) ) }
							</Flex>
						</Tone>
					</FlexBlock>
					{ wide && (
						<FlexItem>
							<Segments
								__next40pxDefaultSize
								label={ __( 'View', 'productreels' ) }
								hideLabelFromVision
								value={ view }
								onChange={ changeView }
							>
								<SegmentIcon
									value="grid"
									icon={ grid }
									label={ __( 'Grid', 'productreels' ) }
								/>
								<SegmentIcon
									value="list"
									icon={ listView }
									label={ __( 'List', 'productreels' ) }
								/>
							</Segments>
						</FlexItem>
					) }
				</Flex>
			) }

			{ body }

			{ selected.length > 0 && ! list && (
				<DarkBar
					text={ sprintf(
						/* translators: %s: number of selected reels. */
						_n(
							'%s reel selected',
							'%s reels selected',
							selected.length,
							'productreels'
						),
						formatNumber( selected.length )
					) }
					short={ sprintf(
						/* translators: %s: number of selected products or reels. */
						_n(
							'%s selected',
							'%s selected',
							selected.length,
							'productreels'
						),
						formatNumber( selected.length )
					) }
				>
					<Button
						size="compact"
						variant="minimal"
						tone="neutral"
						onClick={ () => setSelected( [] ) }
					>
						{ __( 'Clear', 'productreels' ) }
					</Button>
					<OnDark
						red
						onClick={ () =>
							setLeaving( { reels: chosen, bulk: true } )
						}
					>
						<Button.Icon icon={ trash } />
						{ __( 'Delete selected', 'productreels' ) }
					</OnDark>
				</DarkBar>
			) }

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

			{ watching && <Watch reel={ watching } onClose={ stopWatching } /> }

			{ leaving && (
				<Confirm
					danger
					title={
						leaving.bulk
							? sprintf(
									/* translators: %s: number of reels. */
									_n(
										'Delete %s reel?',
										'Delete %s reels?',
										leaving.reels.length,
										'productreels'
									),
									formatNumber( leaving.reels.length )
								)
							: sprintf(
									/* translators: %s: a reel title or widget name. */
									__( 'Delete “%s”?', 'productreels' ),
									leaving.reels[ 0 ].title ||
										__( 'Untitled reel', 'productreels' )
								)
					}
					confirm={ _n(
						'Delete reel',
						'Delete reels',
						leaving.reels.length,
						'productreels'
					) }
					onConfirm={ remove }
					onClose={ () => setLeaving( null ) }
				>
					{ deleteText( leaving.reels ) }
				</Confirm>
			) }
		</VStack>
	);
};
