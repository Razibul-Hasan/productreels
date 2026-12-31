/**
 * Look step: what shoppers see before they tap a reel — its title, what is
 * drawn on it, its frame, and how it moves.
 */

import { __ } from '@wordpress/i18n';
import { Pick, Scale, Select } from '../../ui/kit';
import { deviceIcon } from '../../ui/stage';
import { Group, Groups, Pair, RESPONSIVE, read } from './fields';

const MOTION_HELP = {
	click: __(
		'The reel stays still until a shopper taps it.',
		'productreels'
	),
	hover: __(
		'The reel plays silently when the mouse is over it.',
		'productreels'
	),
	autoplay: __(
		'The reel plays silently while it’s on the screen.',
		'productreels'
	),
};

export const LookStep = ( { styles, set, fields, device } ) => {
	const { toggle, range, colour } = fields;
	const circle = styles.shape === 'circle';
	const { appearance } = styles;

	// A circle has no room for text on the video: its title sits underneath,
	// so it is Below or Hidden. A widget saved with the title over the video
	// reads as the storefront draws it.
	const circleTitle =
		appearance === 'title' ||
		( appearance === 'overlay' && styles.showFallbackTitle );
	let titleAt = appearance;

	if ( circle ) {
		titleAt = circleTitle ? 'title' : 'none';
	}

	// The old "disable" switch reads as Off and is cleared on any change, so
	// a widget can never say both.
	const motion = styles.disablePreview ? 'click' : styles.playBehavior;

	return (
		<Groups id="look" first="title">
			<Group id="title" title={ __( 'Reel title', 'productreels' ) }>
				<Pick
					label={ __( 'Position', 'productreels' ) }
					help={
						circle
							? __(
									'Round reels have no room for text on the video.',
									'productreels'
								)
							: undefined
					}
					value={ titleAt }
					onChange={ ( value ) => set( 'appearance', value ) }
					options={ [
						...( circle
							? []
							: [
									[
										'overlay',
										__( 'Over video', 'productreels' ),
									],
								] ),
						[ 'title', __( 'Below', 'productreels' ) ],
						[ 'none', __( 'Hidden', 'productreels' ) ],
					] }
				/>
				{ ! circle && appearance === 'overlay' && (
					<>
						{ toggle(
							'showFallbackTitle',
							__(
								'Title on reels without a product',
								'productreels'
							),
							__(
								'Reels with a product show the product instead.',
								'productreels'
							)
						) }
						<Pair>
							{ colour(
								'overlayColor',
								__( 'Shade', 'productreels' )
							) }
							{ colour(
								'captionColor',
								__( 'Text', 'productreels' )
							) }
						</Pair>
					</>
				) }
				{ titleAt === 'title' && (
					<Pair>
						{ colour(
							'titleColor',
							__( 'Title colour', 'productreels' )
						) }
					</Pair>
				) }
			</Group>

			<Group
				open
				id="marks"
				title={ __( 'On each reel', 'productreels' ) }
			>
				{ toggle(
					'showPlayButton',
					__( 'Play button', 'productreels' )
				) }
				{ styles.showPlayButton && (
					<>
						{ range( 'playIconSize', __( 'Size', 'productreels' ), {
							min: 16,
							max: 120,
						} ) }
						<Pair>
							{ colour(
								'playIconColor',
								__( 'Colour', 'productreels' )
							) }
						</Pair>
					</>
				) }
				{ toggle( 'showViews', __( 'View count', 'productreels' ) ) }
				{ styles.showViews && (
					<Pair>
						{ colour(
							'viewsTextIconColor',
							__( 'Text and icon', 'productreels' )
						) }
						{ colour(
							'viewsBgColor',
							__( 'Background', 'productreels' )
						) }
					</Pair>
				) }
			</Group>

			<Group
				id="frame"
				title={ __( 'Border, corners and shadow', 'productreels' ) }
				icon={ circle ? undefined : deviceIcon( device ) }
			>
				{ range( 'border.width', __( 'Border width', 'productreels' ), {
					min: 0,
					max: 20,
				} ) }
				{ ! circle && (
					<Scale
						label={ __( 'Corner radius', 'productreels' ) }
						help={ __(
							'Each device keeps its own corners.',
							'productreels'
						) }
						value={ read( styles, RESPONSIVE.radius[ device ] ) }
						min={ 0 }
						max={ 100 }
						onChange={ ( value ) =>
							set( RESPONSIVE.radius[ device ], value )
						}
					/>
				) }
				{ range( 'shadow.size', __( 'Shadow', 'productreels' ), {
					min: 0,
					max: 100,
				} ) }
				<Pair>
					{ colour(
						'border.color',
						__( 'Border colour', 'productreels' )
					) }
					{ colour(
						'cardBgColor',
						__( 'Background', 'productreels' )
					) }
				</Pair>
			</Group>

			<Group id="motion" title={ __( 'Motion', 'productreels' ) }>
				<Pick
					label={ __( 'Preview before play', 'productreels' ) }
					help={ MOTION_HELP[ motion ] }
					value={ motion }
					onChange={ ( value ) =>
						set( { playBehavior: value, disablePreview: false } )
					}
					options={ [
						[ 'click', __( 'Off', 'productreels' ) ],
						[ 'hover', __( 'On hover', 'productreels' ) ],
						[ 'autoplay', __( 'When visible', 'productreels' ) ],
					] }
				/>
				<Select
					label={ __( 'Hover effect', 'productreels' ) }
					help={ __(
						'Move your mouse over a reel in the preview to try it.',
						'productreels'
					) }
					value={ styles.hoverEffect }
					onChange={ ( value ) => set( 'hoverEffect', value ) }
					options={ [
						{
							value: 'none',
							label: __( 'None', 'productreels' ),
						},
						{
							value: 'zoom-in',
							label: __( 'Zoom in', 'productreels' ),
						},
						{
							value: 'zoom-out',
							label: __( 'Zoom out', 'productreels' ),
						},
						{
							value: 'lift',
							label: __( 'Lift', 'productreels' ),
						},
					] }
				/>
			</Group>
		</Groups>
	);
};
