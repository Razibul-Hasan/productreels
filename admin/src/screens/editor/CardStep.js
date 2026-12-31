/**
 * Product card step: how a tagged product looks, and how shoppers buy it.
 *
 * Add to cart and Buy now are one button or the other, so they are one
 * choice here. It still writes the two keys the storefront reads, never both
 * on; a stored widget with both on reads as Buy now, which is what the
 * storefront shows for it.
 */

import { __ } from '@wordpress/i18n';
import { boot } from '../../api';
import { Pick } from '../../ui/kit';
import { Diagram, TallChoice } from '../../ui/pictures';
import { Group, Groups, Pair } from './fields';

const buyMode = ( styles ) => {
	if ( styles.directCheckout ) {
		return 'checkout';
	}

	return styles.showAddToCart ? 'cart' : 'none';
};

const buyHelp = ( mode, classic ) => {
	if ( mode === 'cart' ) {
		return __(
			'Adds the product to the shopper’s cart. They keep watching.',
			'productreels'
		);
	}

	if ( mode === 'checkout' ) {
		return __( 'Goes straight to the checkout.', 'productreels' );
	}

	return classic
		? __(
				'Shoppers tap the card to see the product beside the video.',
				'productreels'
			)
		: __(
				'Shoppers tap the card to open the product’s page.',
				'productreels'
			);
};

export const CardStep = ( { styles, set, fields } ) => {
	const { toggle, pick, text } = fields;
	const mode = buyMode( styles );
	const classic = styles.productCardStyle === 'classic';
	const words = mode === 'cart' ? 'addToCartText' : 'directCheckoutText';
	const cards = [
		[
			'modern',
			__( 'Modern', 'productreels' ),
			__( 'A compact row on the video', 'productreels' ),
		],
		[
			'classic',
			__( 'Classic', 'productreels' ),
			__( 'Opens the product beside the video', 'productreels' ),
		],
	];

	return (
		<Groups id="card" first="card">
			<Group id="card" title={ __( 'Card style', 'productreels' ) }>
				<Pair>
					{ cards.map( ( [ id, title, line ] ) => {
						const on = ( id === 'classic' ) === classic;

						return (
							<TallChoice
								key={ id }
								on={ on }
								art={ <Diagram kind={ id } on={ on } tick /> }
								title={ title }
								text={ line }
								onClick={ () => set( 'productCardStyle', id ) }
							/>
						);
					} ) }
				</Pair>
			</Group>

			<Group id="buy" title={ __( 'Buy button', 'productreels' ) }>
				<Pick
					label={ __( 'What it does', 'productreels' ) }
					help={ buyHelp( mode, classic ) }
					value={ mode }
					onChange={ ( value ) =>
						set( {
							showAddToCart: value === 'cart',
							directCheckout: value === 'checkout',
						} )
					}
					options={ [
						[ 'none', __( 'None', 'productreels' ) ],
						[ 'cart', __( 'Add to cart', 'productreels' ) ],
						[ 'checkout', __( 'Buy now', 'productreels' ) ],
					] }
				/>
				{ mode === 'cart' &&
					toggle(
						'cartRedirect',
						__(
							'Go to the cart page after adding',
							'productreels'
						),
						styles.cartRedirect
							? __(
									'The shopper leaves the video and sees the cart.',
									'productreels'
								)
							: __(
									'Off: the button turns into a “View cart” link.',
									'productreels'
								)
					) }
				{ mode !== 'none' &&
					text( words, __( 'Button text', 'productreels' ), {
						maxLength: 60,
						// An empty button says nothing: the usual words come back.
						onBlur: () => {
							if ( ! ( styles[ words ] || '' ).trim() ) {
								set( words, boot.defaults?.[ words ] || '' );
							}
						},
					} ) }
				{ mode !== 'none' &&
					! classic &&
					pick(
						'buyButtonDisplay',
						__( 'Button look', 'productreels' ),
						[
							[ 'icon', __( 'Icon', 'productreels' ) ],
							[ 'text', __( 'Text', 'productreels' ) ],
						],
						{ value: styles.buyButtonDisplay || 'icon' }
					) }
			</Group>

			<Group id="details" title={ __( 'Details', 'productreels' ) }>
				{ toggle(
					'showRatings',
					__( 'Show ratings', 'productreels' ),
					__(
						'Products without reviews show no stars.',
						'productreels'
					)
				) }
			</Group>
		</Groups>
	);
};
