/**
 * Layout step: the layout and shape, what only that layout has, then sizes,
 * arrows and the heading above the reels.
 */

import { __ } from '@wordpress/i18n';
import {
	cornerBottomLeft,
	cornerBottomRight,
	cornerTopLeft,
	cornerTopRight,
	undo,
} from '@wordpress/icons';
import { boot } from '../../api';
import { Pick, Scale } from '../../ui/kit';
import { Layouts } from '../../ui/pictures';
import { Button, Flex, SegmentIcon, Text } from '../../ui/wp';
import { deviceIcon } from '../../ui/stage';
import { shapes } from '../CreateWidget';
import { Group, Groups, Pair, RESPONSIVE, Section, read } from './fields';

const HEADING = [
	'alignment',
	'fontSize',
	'color',
	'spacingTop',
	'spacingBottom',
];

const headingDefaults = () => boot.defaults?.widgetTitle || {};

// What only one layout has.
const Own = ( { styles, fields, set } ) => {
	const { toggle, range, pick, select } = fields;

	if ( styles.template === 'marquee' ) {
		return (
			<Group id="marquee" title={ __( 'Marquee', 'productreels' ) }>
				{ range( 'marquee.speed', __( 'Speed', 'productreels' ), {
					min: 5,
					max: 200,
					help: __(
						'How far the row moves each second.',
						'productreels'
					),
				} ) }
				{ pick(
					'marquee.direction',
					__( 'Direction', 'productreels' ),
					[
						[ 'left', __( 'Left', 'productreels' ) ],
						[ 'right', __( 'Right', 'productreels' ) ],
					]
				) }
				{ toggle(
					'marquee.pauseOnHover',
					__( 'Pause on hover', 'productreels' ),
					__(
						'Stops when the mouse is over it, so shoppers can catch the reel they want.',
						'productreels'
					)
				) }
			</Group>
		);
	}

	if ( styles.template === 'stacked' ) {
		return (
			<Group id="stacked" title={ __( 'Stack', 'productreels' ) }>
				{ range(
					'stacked.depth',
					__( 'Cards in the deck', 'productreels' ),
					{
						min: 2,
						max: 5,
						unit: '',
						help: __(
							'How many cards show at once.',
							'productreels'
						),
					}
				) }
				{ range( 'stacked.offset', __( 'Offset', 'productreels' ), {
					min: 0,
					max: 80,
					help: __(
						'How far each card behind peeks out.',
						'productreels'
					),
				} ) }
				{ range( 'stacked.scale', __( 'Scale', 'productreels' ), {
					min: 0.5,
					max: 1,
					step: 0.01,
					unit: '',
					help: __(
						'Size of the cards behind. 1 is the same size as the front card.',
						'productreels'
					),
				} ) }
			</Group>
		);
	}

	if ( styles.template === 'popup' ) {
		const { trigger } = styles.popup;

		return (
			<Group id="popup" title={ __( 'Popup', 'productreels' ) }>
				{ select(
					'popup.trigger',
					__( 'When it shows', 'productreels' ),
					[
						[ 'load', __( 'On page load', 'productreels' ) ],
						[
							'delay',
							__( 'After a few seconds', 'productreels' ),
						],
						[
							'scroll',
							__( 'After some scrolling', 'productreels' ),
						],
					]
				) }
				{ trigger === 'delay' &&
					range(
						'popup.delaySeconds',
						__( 'Delay', 'productreels' ),
						{
							min: 0,
							max: 60,
							unit: __( 'sec', 'productreels' ),
						}
					) }
				{ trigger === 'scroll' &&
					range(
						'popup.scrollPercent',
						__( 'Scroll distance', 'productreels' ),
						{
							min: 0,
							max: 100,
							unit: '%',
							help: __(
								'How far down the page a shopper goes first.',
								'productreels'
							),
						}
					) }
				<Pick
					label={ __( 'Corner', 'productreels' ) }
					value={ styles.popup.position }
					onChange={ ( value ) => set( 'popup.position', value ) }
				>
					<SegmentIcon
						value="top-left"
						icon={ cornerTopLeft }
						label={ __( 'Top left', 'productreels' ) }
					/>
					<SegmentIcon
						value="top-right"
						icon={ cornerTopRight }
						label={ __( 'Top right', 'productreels' ) }
					/>
					<SegmentIcon
						value="bottom-left"
						icon={ cornerBottomLeft }
						label={ __( 'Bottom left', 'productreels' ) }
					/>
					<SegmentIcon
						value="bottom-right"
						icon={ cornerBottomRight }
						label={ __( 'Bottom right', 'productreels' ) }
					/>
				</Pick>
				{ select(
					'popup.dismissFor',
					__( 'Show again', 'productreels' ),
					[
						[ 'page', __( 'Next page', 'productreels' ) ],
						[ 'session', __( 'Next visit', 'productreels' ) ],
						[ 'day', __( 'After 1 day', 'productreels' ) ],
						[ 'week', __( 'After 7 days', 'productreels' ) ],
						[ 'month', __( 'After 30 days', 'productreels' ) ],
					],
					__( 'After a shopper closes it.', 'productreels' )
				) }
				{ toggle(
					'popup.showOnMobile',
					__( 'Show on phones', 'productreels' )
				) }
			</Group>
		);
	}

	return null;
};

export const LayoutStep = ( { styles, set, fields, device } ) => {
	const { range, pick, colour } = fields;
	const { template } = styles;
	const title = styles.widgetTitle;
	const start = headingDefaults();
	const changed = HEADING.some( ( key ) => title[ key ] !== start[ key ] );
	const sides = [
		[ 'left', __( 'Left', 'productreels' ) ],
		[ 'center', __( 'Centre', 'productreels' ) ],
		[ 'right', __( 'Right', 'productreels' ) ],
	];
	const perScreen = ( kind, label, min, max ) => (
		<Scale
			label={ label }
			value={ read( styles, RESPONSIVE[ kind ][ device ] ) }
			min={ min }
			max={ max }
			onChange={ ( value ) => set( RESPONSIVE[ kind ][ device ], value ) }
		/>
	);

	return (
		<>
			<Section>
				<Layouts
					value={ template }
					onChange={ ( id ) => set( 'template', id ) }
				/>
				{ pick( 'shape', __( 'Shape', 'productreels' ), shapes(), {
					inline: true,
				} ) }
			</Section>

			<Groups id="layout">
				<Own styles={ styles } fields={ fields } set={ set } />

				<Group
					id="size"
					title={ __( 'Size and spacing', 'productreels' ) }
					icon={ deviceIcon( device ) }
				>
					{ perScreen(
						'size',
						__( 'Reel width', 'productreels' ),
						80,
						400
					) }
					{ template !== 'popup' &&
						template !== 'stacked' &&
						perScreen( 'gap', __( 'Gap', 'productreels' ), 0, 64 ) }
					<Text variant="muted" lineHeight="1.45">
						{ __(
							'Each device keeps its own size. Change the device above the preview.',
							'productreels'
						) }
					</Text>
					{ range(
						'topBottomSpacing',
						__( 'Space above and below', 'productreels' ),
						{
							min: 0,
							max: 120,
							help: __(
								'The same on every device.',
								'productreels'
							),
						}
					) }
					{ template !== 'marquee' &&
						template !== 'popup' &&
						pick(
							'alignment',
							__( 'Alignment', 'productreels' ),
							sides,
							{
								help: __(
									'Where the reels sit when they don’t fill the width.',
									'productreels'
								),
							}
						) }
				</Group>

				{ ( template === 'carousel' || template === 'stacked' ) && (
					<Group id="arrows" title={ __( 'Arrows', 'productreels' ) }>
						{ template === 'carousel' &&
							pick(
								'carouselBtnPosition',
								__( 'Position', 'productreels' ),
								[
									[
										'outside',
										__( 'Outside', 'productreels' ),
									],
									[
										'inside',
										__( 'Inside', 'productreels' ),
									],
								]
							) }
						<Pair>
							{ colour(
								'carouselBtnBgColor',
								__( 'Background', 'productreels' )
							) }
							{ colour(
								'carouselBtnIconColor',
								__( 'Icon', 'productreels' )
							) }
							{ colour(
								'carouselBtnHoverBgColor',
								__( 'Background on hover', 'productreels' )
							) }
							{ colour(
								'carouselBtnHoverIconColor',
								__( 'Icon on hover', 'productreels' )
							) }
						</Pair>
						{ range(
							'carouselBtnBorderRadius',
							__( 'Corner radius', 'productreels' ),
							{ min: 0, max: 100 }
						) }
					</Group>
				) }

				<Group id="heading" title={ __( 'Heading', 'productreels' ) }>
					{ pick(
						'widgetTitle.alignment',
						__( 'Position', 'productreels' ),
						[
							...sides,
							[ 'hidden', __( 'Hidden', 'productreels' ) ],
						],
						{
							help: __(
								'Shows the widget’s name above the reels.',
								'productreels'
							),
						}
					) }
					{ title.alignment !== 'hidden' && (
						<>
							{ range(
								'widgetTitle.fontSize',
								__( 'Size', 'productreels' ),
								{ min: 8, max: 96 }
							) }
							<Pair>
								{ colour(
									'widgetTitle.color',
									__( 'Colour', 'productreels' )
								) }
							</Pair>
							{ range(
								'widgetTitle.spacingTop',
								__( 'Space above', 'productreels' ),
								{ min: 0, max: 160 }
							) }
							{ range(
								'widgetTitle.spacingBottom',
								__( 'Space below', 'productreels' ),
								{ min: 0, max: 160 }
							) }
						</>
					) }
					{ changed && (
						<Flex justify="flex-start">
							<Button
								variant="minimal"
								size="small"
								onClick={ () =>
									set(
										Object.fromEntries(
											HEADING.map( ( key ) => [
												`widgetTitle.${ key }`,
												start[ key ],
											] )
										)
									)
								}
							>
								<Button.Icon icon={ undo } />
								{ __( 'Reset', 'productreels' ) }
							</Button>
						</Flex>
					) }
				</Group>
			</Groups>
		</>
	);
};
