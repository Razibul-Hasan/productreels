/**
 * What a reel sells: two ways to add something, and everything added so far
 * in the order the player shows it. Products and buttons share one list, so
 * either can come first.
 */

import { RawHTML, forwardRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { close, link as linkIcon, pencil, tag } from '@wordpress/icons';
import { boot } from '../../api';
import { Thumb } from '../../ui/pictures';
import { Grid, Icon, Item } from '../../ui/wp';
import { Rows } from './parts';
import { shortUrl } from './short-url';

/**
 * What to say about a product; `undefined` while it loads, `null` when gone.
 *
 * @param {Object|null|undefined} product The product.
 * @return {string|Object} The text, or its price.
 */
const aboutProduct = ( product ) => {
	if ( ! boot.hasWoo ) {
		return __( 'Hidden while WooCommerce is turned off.', 'productreels' );
	}

	if ( product === undefined ) {
		return __( 'Loading…', 'productreels' );
	}

	if ( product === null ) {
		return __(
			'No longer for sale, so its card is hidden.',
			'productreels'
		);
	}

	if ( ! product.in_stock ) {
		return __(
			'Out of stock. Shoppers see it, but can’t buy it.',
			'productreels'
		);
	}

	// WooCommerce's own formatted price.
	return <RawHTML>{ product.price_html }</RawHTML>;
};

const aboutButton = ( { buttonUrl, campaignName } ) =>
	campaignName
		? sprintf(
				/* translators: 1: a link, 2: campaign name. */
				__( '%1$s in campaign “%2$s”', 'productreels' ),
				shortUrl( buttonUrl ),
				campaignName
			)
		: shortUrl( buttonUrl );

/**
 * @param {Object}   props          Props.
 * @param {Array}    props.links    The reel's links.
 * @param {Object}   props.products What is known of the products, by id.
 * @param {Function} props.onTag    Opens the products.
 * @param {Function} props.onButton Opens a button: the one given, or a new one.
 * @param {Function} props.onMove   Gets the old and the new place.
 * @param {Function} props.onRemove Gets the place.
 * @return {Object} The controls and the rows.
 */
export const ShopRows = forwardRef(
	( { links, products, onTag, onButton, onMove, onRemove }, ref ) => {
		const items = links.map( ( link ) => {
			const sold = link.btn_type === 'product';
			const product = sold ? products[ Number( link.product_id ) ] : null;
			const name =
				( sold && product?.name ) ||
				link.buttonText ||
				__( 'Product', 'productreels' );

			return {
				key: link.btn_uuid,
				name,
				picture: product?.image && (
					<Thumb src={ product.image } w={ 40 } h={ 40 } />
				),
				icon: sold ? tag : linkIcon,
				text: sold ? aboutProduct( product ) : aboutButton( link ),
				extra: ! sold && {
					icon: pencil,
					label: sprintf(
						/* translators: %s: the text of a button. */
						__( 'Edit: %s', 'productreels' ),
						name
					),
					onClick: () => onButton( link ),
				},
				remove: {
					icon: close,
					label: sprintf(
						/* translators: %s: a video, product or button. */
						__( 'Remove: %s', 'productreels' ),
						name
					),
				},
			};
		} );

		return (
			<>
				<Grid columns={ [ 1, 2 ] } gap={ 3 }>
					<Item.ButtonRow
						ref={ ref }
						density="compact"
						aria-haspopup="dialog"
						onClick={ onTag }
					>
						<Item.Visual>
							<Icon icon={ tag } />
						</Item.Visual>
						<Item.Label>
							{ __( 'Tag products', 'productreels' ) }
						</Item.Label>
						<Item.Description>
							{ __(
								'From your WooCommerce store',
								'productreels'
							) }
						</Item.Description>
					</Item.ButtonRow>
					<Item.ButtonRow
						density="compact"
						aria-haspopup="dialog"
						onClick={ () => onButton( null ) }
					>
						<Item.Visual>
							<Icon icon={ linkIcon } />
						</Item.Visual>
						<Item.Label>
							{ __( 'Add a button', 'productreels' ) }
						</Item.Label>
						<Item.Description>
							{ __(
								'Any link, with a campaign',
								'productreels'
							) }
						</Item.Description>
					</Item.ButtonRow>
				</Grid>
				{ items.length > 0 && (
					<Rows
						label={ __( 'Products and buttons', 'productreels' ) }
						items={ items }
						onMove={ onMove }
						onRemove={ onRemove }
					/>
				) }
			</>
		);
	}
);
