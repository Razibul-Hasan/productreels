/**
 * Place it: put this widget on the store.
 *
 * Product pages come first: one switch, no shortcode. Then the shortcode,
 * how to add the widget in a page builder, and one reel on its own. Before
 * the first save there is no shortcode yet, so the step says so.
 */

import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { boot } from '../../api';
import { copyText } from '../../ui/copy-text';
import { Chip, Pick, Say } from '../../ui/kit';
import { Marker } from '../../ui/pictures';
import { useToasts } from '../../ui/toasts';
import {
	Button,
	Card,
	Flex,
	FlexBlock,
	FlexItem,
	Pad,
	SelectControl,
	Text,
	VStack,
} from '../../ui/wp';
import { shortcodeOf } from '../widgets/shortcode';
import { Group, Groups, Section } from './fields';

/** In page order. The keys of Productreels_Product_Pages::POSITIONS. */
const positions = () => [
	[ 'before_product', __( 'Above the product', 'productreels' ) ],
	[ 'after_cart', __( 'Under Add to cart', 'productreels' ) ],
	[
		'before_tabs',
		__( 'Below the product, above the tabs', 'productreels' ),
	],
	[ 'after_tabs', __( 'Below the tabs', 'productreels' ) ],
	[ 'after_product', __( 'At the end of the page', 'productreels' ) ],
];

const builders = () => ( {
	block: {
		label: __( 'Block editor', 'productreels' ),
		steps: [
			__( 'Open the page and press the + button.', 'productreels' ),
			__(
				'Search for “ProductReels” and add the block.',
				'productreels'
			),
			__( 'Choose this widget from the list.', 'productreels' ),
		],
	},
	elementor: {
		label: __( 'Elementor', 'productreels' ),
		steps: [
			__( 'Open the page with Elementor.', 'productreels' ),
			__(
				'Search for “ProductReels” and drag it onto the page.',
				'productreels'
			),
			__( 'Choose this widget from the list.', 'productreels' ),
		],
	},
	wpbakery: {
		label: __( 'WPBakery', 'productreels' ),
		steps: [
			__( 'Open the page and press Add element.', 'productreels' ),
			__( 'Choose “ProductReels”.', 'productreels' ),
			__(
				'Choose this widget from the list, then save.',
				'productreels'
			),
		],
	},
} );

// How to add the widget in one page builder, with a picture of its box.
const Builder = ( { name } ) => {
	const [ by, setBy ] = useState( 'block' );
	const all = builders();
	const { label, steps } = all[ by ];

	return (
		<Group id="builder" title={ __( 'Page builder', 'productreels' ) }>
			<Pick
				quiet
				label={ __( 'Page builder', 'productreels' ) }
				value={ by }
				onChange={ setBy }
				options={ Object.entries( all ).map( ( [ id, builder ] ) => [
					id,
					builder.label,
				] ) }
			/>
			<VStack spacing={ 3 }>
				{ steps.map( ( line, index ) => (
					<Flex
						key={ line }
						justify="flex-start"
						align="flex-start"
						gap={ 3 }
					>
						<FlexItem>
							<Marker n={ index + 1 } />
						</FlexItem>
						<FlexBlock>
							<Text lineHeight="28px">{ line }</Text>
						</FlexBlock>
					</Flex>
				) ) }
			</VStack>
			<Card.Root aria-hidden="true" inert="">
				<Pad size="small">
					<VStack spacing={ 3 }>
						<Flex justify="flex-start" gap={ 2 }>
							<img
								src={ boot.logoUrl }
								alt=""
								width="24"
								height="24"
							/>
							<Text weight={ 600 }>ProductReels</Text>
							<Text variant="muted">{ label }</Text>
						</Flex>
						<SelectControl
							__next40pxDefaultSize
							label={ __( 'Widget', 'productreels' ) }
							hideLabelFromVision
							value="this"
							options={ [ { value: 'this', label: name } ] }
							onChange={ () => {} }
						/>
					</VStack>
				</Pad>
			</Card.Root>
		</Group>
	);
};

export const PlaceStep = ( {
	id,
	label,
	styles,
	fields,
	firstReel,
	noReels,
	onChooseReels,
	onSave,
	saving,
} ) => {
	const toasts = useToasts();
	const page = styles.productPage || {};
	const copy = ( code ) => async ( event ) => {
		if ( await copyText( code, event.currentTarget ) ) {
			toasts.success( __( 'Shortcode copied', 'productreels' ) );
		} else {
			toasts.error(
				__(
					'Couldn’t copy. Select the text and copy it yourself.',
					'productreels'
				)
			);
		}
	};
	let pageHelp = __(
		'One switch adds this widget to every product page.',
		'productreels'
	);

	if ( page.show ) {
		pageHelp =
			styles.reelSource === 'product'
				? __(
						'On every product page as soon as you save, with each product’s own reels.',
						'productreels'
					)
				: __(
						'On every product page as soon as you save. To show each product’s own reels, choose “Current product’s” in the Reels step.',
						'productreels'
					);
	}

	return (
		<Groups id="place">
			{ noReels && (
				<Section>
					<Say
						intent="warning"
						title={ __(
							'This widget has no reels yet',
							'productreels'
						) }
						actions={
							<Button
								size="compact"
								variant="outline"
								onClick={ onChooseReels }
							>
								{ __( 'Choose reels', 'productreels' ) }
							</Button>
						}
					>
						{ __( 'Shoppers would see nothing.', 'productreels' ) }
					</Say>
				</Section>
			) }

			<Section title={ __( 'Product pages', 'productreels' ) }>
				{ boot.hasWoo ? (
					<>
						{ fields.toggle(
							'productPage.show',
							__( 'Show on product pages', 'productreels' ),
							pageHelp
						) }
						{ /* A popup sits in a corner, wherever it is added. */ }
						{ page.show &&
							styles.template !== 'popup' &&
							fields.select(
								'productPage.position',
								__( 'Position', 'productreels' ),
								positions(),
								__(
									'The preview shows where it goes.',
									'productreels'
								)
							) }
					</>
				) : (
					<Say
						title={ __(
							'WooCommerce is turned off',
							'productreels'
						) }
					>
						{ __(
							'Turn it on to show reels on your product pages.',
							'productreels'
						) }
					</Say>
				) }
			</Section>

			{ ! id ? (
				<Section title={ __( 'Any other page', 'productreels' ) }>
					<Say
						title={ __( 'Save the widget first', 'productreels' ) }
						actions={
							<Button
								size="compact"
								loading={ saving }
								onClick={ onSave }
							>
								{ __( 'Save widget', 'productreels' ) }
							</Button>
						}
					>
						{ __(
							'Then you get its shortcode, and can add it in your page builder.',
							'productreels'
						) }
					</Say>
				</Section>
			) : (
				<>
					<Section title={ __( 'Shortcode', 'productreels' ) }>
						<Text variant="muted">
							{ __(
								'Paste it into any page, post or text widget.',
								'productreels'
							) }
						</Text>
						<Chip
							code={ shortcodeOf( id ) }
							onCopy={ copy( shortcodeOf( id ) ) }
						/>
					</Section>

					<Builder name={ label } />

					{ firstReel && (
						<Group
							id="single"
							title={ __( 'Single reels', 'productreels' ) }
						>
							<Text variant="muted" lineHeight="1.45">
								{ __(
									'Shows one reel on its own. This is the first reel in this widget.',
									'productreels'
								) }
							</Text>
							<Chip
								code={ `[productreels_reel id="${ firstReel }"]` }
								onCopy={ copy(
									`[productreels_reel id="${ firstReel }"]`
								) }
							/>
						</Group>
					) }
				</>
			) }
		</Groups>
	);
};
