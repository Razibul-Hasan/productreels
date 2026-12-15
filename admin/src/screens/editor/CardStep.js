/**
 * Product card step: how tagged products appear, on the reel and in the
 * player.
 *
 * Add to cart and Direct Checkout are one buy button or the other, as in
 * 1.0.0, so they are one choice here: None, Add to cart or Buy now. It still
 * writes 1.0.0's two keys (`showAddToCart`, `directCheckout`), never both on.
 * A stored widget with both on reads as Buy now, which is what the storefront
 * shows for it.
 *
 * On a modern card the buy button is a round icon or a pill with its text;
 * a classic card always shows the text, so the choice is offered for modern
 * cards only.
 */

import { __ } from '@wordpress/i18n';
import {
	Field,
	OptionCards,
	PanelSection,
	Segmented,
	TextField,
	Toggle,
} from '../../components/pr';

const CardArt = ( { kind } ) => (
	<span className={ `pr-cardart pr-cardart--${ kind }` }>
		<span className="pr-cardart__img" />
		<span className="pr-cardart__lines">
			<span />
			<span />
		</span>
		<span className="pr-cardart__btn" />
	</span>
);

/**
 * Which buy button the stored keys describe.
 *
 * @param {Object} styles The widget styles.
 * @return {string} none, cart or checkout.
 */
const buyMode = ( styles ) => {
	if ( styles.directCheckout ) {
		return 'checkout';
	}

	return styles.showAddToCart ? 'cart' : 'none';
};

const BUY_HELP = {
	none: __(
		'The card shows the product without a buy button.',
		'productreels'
	),
	cart: __( 'Adds the product to the shopper’s cart.', 'productreels' ),
	checkout: __(
		'Adds the product and goes straight to checkout.',
		'productreels'
	),
};

export const CardStep = ( { styles, set } ) => {
	const mode = buyMode( styles );

	return (
		<>
			<PanelSection title={ __( 'Card style', 'productreels' ) }>
				<OptionCards
					variant="tile"
					className="pr-cardstyles"
					label={ __( 'Product card style', 'productreels' ) }
					value={ styles.productCardStyle }
					onChange={ ( value ) => set( 'productCardStyle', value ) }
					options={ [
						{
							value: 'modern',
							label: __( 'Modern', 'productreels' ),
							desc: __( 'A compact row', 'productreels' ),
							art: <CardArt kind="modern" />,
						},
						{
							value: 'classic',
							label: __( 'Classic', 'productreels' ),
							desc: __(
								'Opens a product panel beside the reel',
								'productreels'
							),
							art: <CardArt kind="classic" />,
						},
					] }
				/>
			</PanelSection>

			<PanelSection title={ __( 'Buy button', 'productreels' ) }>
				<Field
					label={ __( 'What it does', 'productreels' ) }
					help={ BUY_HELP[ mode ] }
				>
					<Segmented
						block
						label={ __( 'Buy button', 'productreels' ) }
						value={ mode }
						onChange={ ( value ) =>
							set( {
								showAddToCart: value === 'cart',
								directCheckout: value === 'checkout',
							} )
						}
						options={ [
							{
								value: 'none',
								label: __( 'None', 'productreels' ),
							},
							{
								value: 'cart',
								label: __( 'Add to cart', 'productreels' ),
							},
							{
								value: 'checkout',
								label: __( 'Buy now', 'productreels' ),
							},
						] }
					/>
				</Field>
				{ mode === 'cart' && (
					<>
						<Toggle
							label={ __(
								'Go to cart page after adding',
								'productreels'
							) }
							description={
								styles.cartRedirect
									? __(
											'On: the cart page opens right after the product is added.',
											'productreels'
										)
									: __(
											'Off: shoppers keep watching and get a “View cart” link.',
											'productreels'
										)
							}
							checked={ !! styles.cartRedirect }
							onChange={ ( value ) =>
								set( 'cartRedirect', value )
							}
						/>
						<TextField
							label={ __( 'Button text', 'productreels' ) }
							value={ styles.addToCartText }
							onChange={ ( event ) =>
								set( 'addToCartText', event.target.value )
							}
						/>
					</>
				) }
				{ mode === 'checkout' && (
					<TextField
						label={ __( 'Button text', 'productreels' ) }
						value={ styles.directCheckoutText }
						onChange={ ( event ) =>
							set( 'directCheckoutText', event.target.value )
						}
					/>
				) }
				{ styles.productCardStyle !== 'classic' && mode !== 'none' && (
					<Field
						label={ __( 'Button look', 'productreels' ) }
						help={
							styles.buyButtonDisplay === 'text'
								? __(
										'A button with its text, next to the price.',
										'productreels'
									)
								: __(
										'A round icon button. Screen readers still hear its text.',
										'productreels'
									)
						}
					>
						<Segmented
							block
							label={ __( 'Button look', 'productreels' ) }
							value={ styles.buyButtonDisplay || 'icon' }
							onChange={ ( value ) =>
								set( 'buyButtonDisplay', value )
							}
							options={ [
								{
									value: 'icon',
									label: __( 'Icon', 'productreels' ),
								},
								{
									value: 'text',
									label: __( 'Text', 'productreels' ),
								},
							] }
						/>
					</Field>
				) }
			</PanelSection>

			<PanelSection title={ __( 'Details', 'productreels' ) }>
				<Toggle
					label={ __( 'Show ratings', 'productreels' ) }
					description={ __(
						'Stars from the product’s reviews.',
						'productreels'
					) }
					checked={ !! styles.showRatings }
					onChange={ ( value ) => set( 'showRatings', value ) }
				/>
			</PanelSection>
		</>
	);
};
