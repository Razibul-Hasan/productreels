/**
 * Reels step: the widget's reels, and the library to add from. One of the
 * two shows at a time, so neither is at the end of the other.
 *
 * The library is the whole one, newest first, 24 at a time; tapping a reel
 * adds it to the end of the widget or takes it out. "Add a new reel" opens
 * the reel dialog, and the reel it saves joins this widget straight away.
 *
 * With WooCommerce, a choice on top says where the reels come from: the ones
 * picked here, or the ones that sell the product being viewed. In the second
 * case the picked reels fill in for a product with none, and on other pages.
 */

import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { plus } from '@wordpress/icons';
import { boot, reels as reelsApi } from '../../api';
import { formatNumber } from '../../format';
import { useDebounced } from '../../hooks/use-debounced';
import { Pick, PictureButton, Say, Waiting } from '../../ui/kit';
import { Cover, TILES } from '../../ui/pictures';
import { useToasts } from '../../ui/toasts';
import {
	Button,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	IconButton,
	SearchControl,
	Text,
	VStack,
} from '../../ui/wp';
import { ReelRows } from './ReelRows';
import { Group, Groups, Section } from './fields';
import { oneLine } from '../../ui/one-line';

/** How many reels the library fetches at a time. */
const PAGE = 24;

export const ReelsStep = ( {
	attached,
	setAttached,
	version,
	onCreate,
	onWatch,
	styles,
	set,
	ready = true,
	covered = false,
} ) => {
	const toasts = useToasts();
	const [ search, setSearch ] = useState( '' );
	const [ library, setLibrary ] = useState( [] );
	const [ total, setTotal ] = useState( 0 );
	const [ page, setPage ] = useState( 1 );
	const [ pages, setPages ] = useState( 1 );
	const [ loading, setLoading ] = useState( true );
	const [ failed, setFailed ] = useState( false );
	const [ tries, setTries ] = useState( 0 );
	const [ loadingMore, setLoadingMore ] = useState( false );
	const term = useDebounced( search, 300 );
	const field = useRef( null );
	const [ list, setList ] = useState(
		attached.length > 0 ? 'chosen' : 'library'
	);
	const shown = attached.length > 0 ? list : 'library';
	const source =
		boot.hasWoo && styles.reelSource === 'product' ? 'product' : 'chosen';

	const fetchPage = useCallback(
		( number ) =>
			reelsApi.list( {
				search: term,
				page: number,
				per_page: PAGE,
				orderby: 'id',
				order: 'DESC',
			} ),
		[ term ]
	);

	useEffect( () => {
		let cancelled = false;

		setLoading( true );
		setFailed( false );

		fetchPage( 1 )
			.then( ( result ) => {
				if ( ! cancelled ) {
					setLibrary( result.items );
					setTotal( result.total );
					setPage( 1 );
					setPages( result.pages );
				}
			} )
			.catch( () => {
				if ( ! cancelled ) {
					setLibrary( [] );
					setFailed( true );
				}
			} )
			.finally( () => {
				if ( ! cancelled ) {
					setLoading( false );
				}
			} );

		return () => {
			cancelled = true;
		};
	}, [ fetchPage, version, tries ] );

	const focusSearch = () => field.current?.focus();

	// An empty widget starts in the library's search.
	useEffect( () => {
		// Not from under the new reel dialog, when the layout changes below it.
		if ( ready && ! covered && attached.length === 0 ) {
			focusSearch();
		}
		// Only when the step opens, or once the widget has loaded.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ ready ] );

	const loadMore = async () => {
		const next = page + 1;

		setLoadingMore( true );

		try {
			const result = await fetchPage( next );

			setLibrary( ( current ) => {
				const seen = new Set( current.map( ( reel ) => reel.id ) );

				return current.concat(
					result.items.filter( ( reel ) => ! seen.has( reel.id ) )
				);
			} );
			setPage( next );
			setPages( result.pages );
			setTotal( result.total );
		} catch ( error ) {
			toasts.error( error.message );
		} finally {
			setLoadingMore( false );
		}
	};

	const ids = attached.map( ( reel ) => reel.id );
	const toggle = ( reel ) =>
		setAttached(
			ids.includes( reel.id )
				? attached.filter( ( entry ) => entry.id !== reel.id )
				: [ ...attached, reel ]
		);
	const nothingYet = ! loading && ! failed && ! term && total === 0;

	const find = (
		<Flex gap={ 2 }>
			<FlexBlock>
				<SearchControl
					ref={ field }
					label={ __( 'Search reels', 'productreels' ) }
					placeholder={ __( 'Search reels', 'productreels' ) }
					value={ search }
					onChange={ setSearch }
				/>
			</FlexBlock>
			<FlexItem>
				<IconButton
					variant="outline"
					tone="neutral"
					icon={ plus }
					label={ __( 'Add a new reel', 'productreels' ) }
					onClick={ onCreate }
				/>
			</FlexItem>
		</Flex>
	);

	let body;

	if ( loading ) {
		body = <Waiting columns={ 3 } rows="150px 150px" n={ 6 } />;
	} else if ( failed ) {
		body = (
			<Say
				intent="error"
				title={ __( 'Couldn’t load your reels.', 'productreels' ) }
				actions={
					<Button
						size="compact"
						variant="outline"
						tone="neutral"
						onClick={ () => setTries( tries + 1 ) }
					>
						{ __( 'Try again', 'productreels' ) }
					</Button>
				}
			/>
		);
	} else if ( nothingYet ) {
		body = (
			<Say
				title={ __( 'Your library is empty', 'productreels' ) }
				actions={
					<Button size="compact" onClick={ onCreate }>
						{ __( 'Add reel', 'productreels' ) }
					</Button>
				}
			>
				{ __(
					'Add your first reel. It joins this widget by itself.',
					'productreels'
				) }
			</Say>
		);
	} else if ( library.length === 0 ) {
		body = (
			<Say
				title={ sprintf(
					/* translators: %s: the search term. */
					__( 'No reels match “%s”', 'productreels' ),
					term
				) }
				actions={
					<Button
						size="compact"
						variant="outline"
						tone="neutral"
						onClick={ () => {
							setSearch( '' );
							focusSearch();
						} }
					>
						{ __( 'Clear search', 'productreels' ) }
					</Button>
				}
			>
				{ __( 'Try a shorter word.', 'productreels' ) }
			</Say>
		);
	} else {
		body = (
			<Grid templateColumns={ TILES } gap={ 3 } align="start">
				{ library.map( ( reel ) => {
					const on = ids.includes( reel.id );
					const name =
						reel.title || __( 'Untitled reel', 'productreels' );

					return (
						<VStack key={ reel.id } spacing={ 0 }>
							<PictureButton
								label={
									on
										? sprintf(
												/* translators: %s: reel title. */
												__(
													'Remove %s',
													'productreels'
												),
												name
											)
										: sprintf(
												/* translators: %s: reel title. */
												__( 'Add %s', 'productreels' ),
												name
											)
								}
								aria-pressed={ on }
								onClick={ () => toggle( reel ) }
							>
								<Cover reel={ reel } plus on={ on } />
							</PictureButton>
							<Text { ...oneLine }>{ name }</Text>
						</VStack>
					);
				} ) }
			</Grid>
		);
	}

	return (
		<>
			{ boot.hasWoo && (
				<Groups
					id="reels"
					first={ source === 'product' ? 'source' : '' }
				>
					<Group
						id="source"
						title={ __( 'Reels to show', 'productreels' ) }
					>
						<Pick
							quiet
							label={ __( 'Reels to show', 'productreels' ) }
							help={
								source === 'product'
									? __(
											'On a product page, shows the reels that sell that product. Anywhere else, shows the reels you pick below.',
											'productreels'
										)
									: __(
											'Shows the reels you pick below, in this order, wherever the widget is placed.',
											'productreels'
										)
							}
							value={ source }
							onChange={ ( value ) => set( 'reelSource', value ) }
							options={ [
								[
									'chosen',
									__( 'Reels you pick', 'productreels' ),
								],
								[
									'product',
									__( 'Current product’s', 'productreels' ),
								],
							] }
						/>
					</Group>
				</Groups>
			) }

			<Section>
				{ attached.length > 0 && (
					<Pick
						quiet
						label={ __( 'List', 'productreels' ) }
						value={ shown }
						onChange={ setList }
						options={ [
							[
								'chosen',
								sprintf(
									/* translators: %s: number of reels. */
									__( 'In this widget (%s)', 'productreels' ),
									formatNumber( attached.length )
								),
							],
							[ 'library', __( 'Add reels', 'productreels' ) ],
						] }
					/>
				) }
				{ shown === 'chosen' && (
					<ReelRows
						reels={ attached }
						onChange={ setAttached }
						onWatch={ onWatch }
						onEmpty={ () => {
							setList( 'library' );
							window.requestAnimationFrame( focusSearch );
						} }
					/>
				) }
				{ shown === 'library' && ! nothingYet && find }
				{ shown === 'library' && body }
				{ shown === 'library' && ! loading && page < pages && (
					<VStack spacing={ 2 }>
						<Text align="center" variant="muted">
							{ sprintf(
								/* translators: 1: how many are shown, 2: how many there are in all. */
								__( 'Showing %1$s of %2$s', 'productreels' ),
								formatNumber( library.length ),
								formatNumber( total )
							) }
						</Text>
						<Button
							variant="outline"
							tone="neutral"
							loading={ loadingMore }
							onClick={ loadMore }
						>
							{ __( 'Load more', 'productreels' ) }
						</Button>
					</VStack>
				) }
			</Section>
		</>
	);
};
