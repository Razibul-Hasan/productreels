/**
 * Find products and tick the ones a reel sells.
 *
 * Searches by name or SKU while typing, thirty at a time. A product that is
 * out of stock can still be ticked; its badge says why a shopper may not be
 * able to buy it. Without WooCommerce there is nothing to tick, and the dialog
 * says so with the ways on: turn it on, or add a button instead.
 */

import { RawHTML, useEffect, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { cart, plugins, tag } from '@wordpress/icons';
import { boot, products as productsApi } from '../../api';
import { formatNumber } from '../../format';
import { useDebounced } from '../../hooks/use-debounced';
import { BLUE, Glyph } from '../../ui/art';
import { PictureButton, Tone, Waiting } from '../../ui/kit';
import { Thumb } from '../../ui/pictures';
import { Nothing, Trouble } from '../../ui/states';
import {
	Badge,
	Button,
	ButtonLink,
	Card,
	Dialog,
	Flex,
	FlexBlock,
	FlexItem,
	Pad,
	Rect,
	SVG,
	SearchControl,
	Surface,
	Text,
	VStack,
} from '../../ui/wp';

const PAGE = 30;

const Box = ( { on } ) => (
	<SVG viewBox="0 0 22 22" width="22" height="22">
		<Rect
			x="1"
			y="1"
			width="20"
			height="20"
			rx="5"
			fill={ on ? BLUE : '#ffffff' }
			stroke={ on ? BLUE : '#878da5' }
			strokeWidth="1.5"
		/>
		{ on && (
			<Glyph name="check" x={ 11 } y={ 11 } size={ 16 } width={ 3 } />
		) }
	</SVG>
);

const Row = ( { product, on, line, onToggle } ) => (
	<Tone of={ on ? 'tint' : '' }>
		<Surface
			isBorderless
			isRounded={ false }
			size="none"
			borderTop={ line }
		>
			<PictureButton
				role="checkbox"
				aria-checked={ on }
				label={ product.name }
				onClick={ onToggle }
			>
				<Pad size="xSmall">
					<Flex gap={ 3 }>
						<FlexItem>
							<Box on={ on } />
						</FlexItem>
						<FlexItem>
							<Thumb src={ product.image } w={ 40 } h={ 40 } />
						</FlexItem>
						<FlexBlock>
							<VStack spacing={ 0 }>
								<Text align="start" weight={ 600 }>
									{ product.name }
								</Text>
								<Flex justify="flex-start" gap={ 2 } wrap>
									<Text align="start" variant="muted">
										{ /* WooCommerce's own formatted price. */ }
										<RawHTML>
											{ product.price_html }
										</RawHTML>
									</Text>
									{ product.sku && (
										<Text align="start" variant="muted">
											{ sprintf(
												/* translators: %s: product SKU. */
												__( 'SKU %s', 'productreels' ),
												product.sku
											) }
										</Text>
									) }
								</Flex>
							</VStack>
						</FlexBlock>
						{ ! product.in_stock && (
							<FlexItem>
								<Badge intent="medium">
									{ __( 'Out of stock', 'productreels' ) }
								</Badge>
							</FlexItem>
						) }
					</Flex>
				</Pad>
			</PictureButton>
		</Surface>
	</Tone>
);

/**
 * @param {Object}   props          Props.
 * @param {Map}      props.start    The products ticked now, by id.
 * @param {Function} props.onClose  Closes it.
 * @param {Function} props.onDone   Gets the ticked products, by id.
 * @param {Function} props.onButton Adds a button instead.
 * @return {Object} The dialog.
 */
export const ProductPicker = ( { start, onClose, onDone, onButton } ) => {
	const woo = !! boot.hasWoo;
	const [ chosen, setChosen ] = useState( start );
	const [ search, setSearch ] = useState( '' );
	const [ items, setItems ] = useState( [] );
	const [ total, setTotal ] = useState( 0 );
	const [ page, setPage ] = useState( 1 );
	const [ state, setState ] = useState( 'loading' );
	const [ attempt, setAttempt ] = useState( 0 );
	const term = useDebounced( search.trim(), 300 );

	useEffect( () => {
		setPage( 1 );
	}, [ term ] );

	useEffect( () => {
		if ( ! woo ) {
			return undefined;
		}

		let gone = false;

		setState( page === 1 ? 'loading' : 'more' );

		productsApi
			.search( { search: term, per_page: PAGE, page } )
			.then( ( result ) => {
				if ( gone ) {
					return;
				}

				setItems( ( current ) =>
					page === 1 ? result.items : [ ...current, ...result.items ]
				);
				setTotal( result.total );
				setState( 'ready' );
			} )
			.catch( () => {
				if ( ! gone ) {
					setState( 'error' );
				}
			} );

		return () => {
			gone = true;
		};
	}, [ term, page, attempt, woo ] );

	const toggle = ( product ) => {
		const next = new Map( chosen );

		if ( ! next.delete( product.id ) ) {
			next.set( product.id, product );
		}

		setChosen( next );
	};

	const count = chosen.size;
	const instead = (
		<Button
			size="compact"
			variant="outline"
			tone="neutral"
			onClick={ onButton }
		>
			{ __( 'Add a button instead', 'productreels' ) }
		</Button>
	);
	let list;

	if ( state === 'loading' ) {
		list = (
			<Waiting
				columns={ 1 }
				rows="repeat(4, 56px)"
				n={ 4 }
				label={ __( 'Loading products…', 'productreels' ) }
			/>
		);
	} else if ( state === 'error' ) {
		list = (
			<Trouble
				bare
				title={ __( 'Couldn’t load your products', 'productreels' ) }
				text={ __(
					'Check your connection, then try again.',
					'productreels'
				) }
				onRetry={ () => setAttempt( attempt + 1 ) }
			/>
		);
	} else if ( items.length === 0 && term ) {
		list = (
			<Nothing
				bare
				icon={ cart }
				title={ sprintf(
					/* translators: %s: what was searched for. */
					__( 'No products match “%s”', 'productreels' ),
					term
				) }
				text={ __( 'Try a shorter word, or the SKU.', 'productreels' ) }
			>
				<Button
					size="compact"
					variant="outline"
					tone="neutral"
					onClick={ () => setSearch( '' ) }
				>
					{ __( 'Clear search', 'productreels' ) }
				</Button>
				{ instead }
			</Nothing>
		);
	} else if ( items.length === 0 ) {
		list = (
			<Nothing
				bare
				icon={ cart }
				title={ __( 'No products in your store yet', 'productreels' ) }
				text={ __(
					'Publish a product to tag it here, or give the reel a button with any link.',
					'productreels'
				) }
			>
				{ boot.newProductUrl && (
					<ButtonLink
						size="compact"
						href={ boot.newProductUrl }
						openInNewTab
					>
						{ __( 'Add a product', 'productreels' ) }
					</ButtonLink>
				) }
				{ instead }
			</Nothing>
		);
	} else {
		list = (
			<Card.Root
				role="group"
				aria-label={ __( 'Products', 'productreels' ) }
			>
				{ items.map( ( product, index ) => (
					<Row
						key={ product.id }
						product={ product }
						line={ index > 0 }
						on={ chosen.has( product.id ) }
						onToggle={ () => toggle( product ) }
					/>
				) ) }
			</Card.Root>
		);
	}

	const more =
		( state === 'ready' || state === 'more' ) && items.length < total;
	let label = __( 'Done', 'productreels' );

	if ( count > 0 ) {
		label = sprintf(
			/* translators: %s: number of products. */
			_n( 'Tag %s product', 'Tag %s products', count, 'productreels' ),
			formatNumber( count )
		);
	} else if ( start.size > 0 ) {
		label = __( 'Remove product tags', 'productreels' );
	}

	return (
		<Dialog.Root open onOpenChange={ ( open ) => ! open && onClose() }>
			<Dialog.Popup size="medium">
				<Dialog.Header>
					<Dialog.Title>
						{ __( 'Tag products', 'productreels' ) }
					</Dialog.Title>
					<Dialog.CloseIconButton />
				</Dialog.Header>
				<Dialog.Content>
					{ woo ? (
						<VStack spacing={ 3 }>
							<SearchControl
								label={ __(
									'Search products by name or SKU',
									'productreels'
								) }
								placeholder={ __(
									'Search products by name or SKU',
									'productreels'
								) }
								value={ search }
								onChange={ setSearch }
							/>
							{ list }
							{ more && (
								<VStack spacing={ 2 }>
									<Text align="center" variant="muted">
										{ sprintf(
											/* translators: 1: how many are shown, 2: how many there are in all. */
											__(
												'Showing %1$s of %2$s',
												'productreels'
											),
											formatNumber( items.length ),
											formatNumber( total )
										) }
									</Text>
									<Button
										variant="outline"
										tone="neutral"
										loading={ state === 'more' }
										onClick={ () => setPage( page + 1 ) }
									>
										{ __( 'Load more', 'productreels' ) }
									</Button>
								</VStack>
							) }
						</VStack>
					) : (
						<Nothing
							bare
							icon={ plugins }
							title={ __(
								'WooCommerce is turned off',
								'productreels'
							) }
							text={ __(
								'Turn it on to tag products. You can still add a button to any page.',
								'productreels'
							) }
						>
							{ boot.pluginsUrl && (
								<ButtonLink
									size="compact"
									href={ boot.pluginsUrl }
								>
									{ __( 'Open Plugins', 'productreels' ) }
								</ButtonLink>
							) }
							{ instead }
						</Nothing>
					) }
				</Dialog.Content>
				<Dialog.Footer>
					{ woo ? (
						<>
							<FlexBlock>
								<Text variant="muted" role="status">
									{ sprintf(
										/* translators: %s: number of selected products or reels. */
										_n(
											'%s selected',
											'%s selected',
											count,
											'productreels'
										),
										formatNumber( count )
									) }
								</Text>
							</FlexBlock>
							<Button
								variant="outline"
								tone="neutral"
								onClick={ onClose }
							>
								{ __( 'Cancel', 'productreels' ) }
							</Button>
							<Button onClick={ () => onDone( chosen ) }>
								<Button.Icon icon={ tag } />
								{ label }
							</Button>
						</>
					) : (
						<Button
							variant="outline"
							tone="neutral"
							onClick={ onClose }
						>
							{ __( 'Close', 'productreels' ) }
						</Button>
					) }
				</Dialog.Footer>
			</Dialog.Popup>
		</Dialog.Root>
	);
};
