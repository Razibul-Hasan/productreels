/**
 * Look step: what visitors see before they press play.
 *
 * Grouped the way a merchant thinks about a reel on the page: its title and
 * overlay, the icons on it, its frame (border, corners, shadow), then how it
 * moves (preview before play, hover effect). Each control writes the key
 * 1.0.0 wrote. Three 1.0.0 settings the design doesn't draw stay here, next
 * to what they belong to: the reel title on reels without a product card
 * (`showFallbackTitle`) and the view count's background (`viewsBgColor`);
 * hover effect keeps 1.0.0's "None", its default. The carousel arrows'
 * colours live with the rest of the arrow settings, in the Layout step.
 */

import { __ } from '@wordpress/i18n';
import {
	Field,
	PanelSection,
	RangeField,
	Segmented,
	Toggle,
} from '../../components/pr';
import { DeviceNote, RESPONSIVE, StyleColor, read } from './fields';

export const LookStep = ( { styles, set, device } ) => {
	const circle = styles.shape === 'circle';
	const appearance = styles.appearance;

	// A circle has no overlay: its title sits underneath, so it is Below or
	// Hidden. As in 1.0.0, an overlay widget that shows titles reads as Below.
	const circleTitle =
		appearance === 'title' ||
		( appearance === 'overlay' && styles.showFallbackTitle );
	let titleValue = appearance;

	if ( circle ) {
		titleValue = circleTitle ? 'title' : 'none';
	}

	// "Off" is the click behaviour; 1.0.0's disable flag reads as Off and is
	// cleared on any change, so a widget can never say hover and not preview.
	const preview = styles.disablePreview ? 'click' : styles.playBehavior;

	return (
		<>
			<PanelSection title={ __( 'Reel title', 'productreels' ) }>
				<Segmented
					block
					label={ __( 'Reel title', 'productreels' ) }
					value={ titleValue }
					onChange={ ( value ) => set( 'appearance', value ) }
					options={ [
						...( circle
							? []
							: [
									{
										value: 'overlay',
										label: __(
											'Over video',
											'productreels'
										),
									},
								] ),
						{
							value: 'title',
							label: __( 'Below', 'productreels' ),
						},
						{
							value: 'none',
							label: __( 'Hidden', 'productreels' ),
						},
					] }
				/>
				{ ! circle && appearance === 'overlay' && (
					<>
						<p className="pr-t-small pr-muted">
							{ __(
								'Reels tagged with a product show the product card instead.',
								'productreels'
							) }
						</p>
						<Toggle
							label={ __(
								'Title on reels without a product',
								'productreels'
							) }
							description={ __(
								'Shows the reel’s own title where there is no product card.',
								'productreels'
							) }
							checked={ !! styles.showFallbackTitle }
							onChange={ ( value ) =>
								set( 'showFallbackTitle', value )
							}
						/>
						<div className="pr-fieldgrid">
							<StyleColor
								label={ __( 'Shade', 'productreels' ) }
								help={ __(
									'Darkens the video so text stays readable.',
									'productreels'
								) }
								path="overlayColor"
								styles={ styles }
								set={ set }
							/>
							<StyleColor
								label={ __( 'Text', 'productreels' ) }
								path="captionColor"
								styles={ styles }
								set={ set }
							/>
						</div>
					</>
				) }
				{ titleValue === 'title' && (
					<StyleColor
						label={ __( 'Title colour', 'productreels' ) }
						path="titleColor"
						styles={ styles }
						set={ set }
					/>
				) }
			</PanelSection>

			<PanelSection title={ __( 'On each reel', 'productreels' ) }>
				<Toggle
					label={ __( 'Play button', 'productreels' ) }
					description={ __(
						'A play icon in the middle of each reel.',
						'productreels'
					) }
					checked={ !! styles.showPlayButton }
					onChange={ ( value ) => set( 'showPlayButton', value ) }
				/>
				{ styles.showPlayButton && (
					<div className="pr-subfields">
						<RangeField
							label={ __( 'Size', 'productreels' ) }
							min={ 16 }
							max={ 120 }
							value={ styles.playIconSize }
							onChange={ ( value ) =>
								set( 'playIconSize', value )
							}
						/>
						<StyleColor
							label={ __( 'Colour', 'productreels' ) }
							path="playIconColor"
							styles={ styles }
							set={ set }
						/>
					</div>
				) }
				<Toggle
					label={ __( 'View count', 'productreels' ) }
					description={ __(
						'Shows how many times a reel was watched.',
						'productreels'
					) }
					checked={ !! styles.showViews }
					onChange={ ( value ) => set( 'showViews', value ) }
				/>
				{ styles.showViews && (
					<div className="pr-subfields pr-fieldgrid">
						<StyleColor
							label={ __( 'Text and icon', 'productreels' ) }
							path="viewsTextIconColor"
							styles={ styles }
							set={ set }
						/>
						<StyleColor
							label={ __( 'Background', 'productreels' ) }
							path="viewsBgColor"
							styles={ styles }
							set={ set }
						/>
					</div>
				) }
			</PanelSection>

			<PanelSection
				title={ __( 'Border, corners and shadow', 'productreels' ) }
				aside={ <DeviceNote device={ device } /> }
			>
				<RangeField
					label={ __( 'Border width', 'productreels' ) }
					min={ 0 }
					max={ 20 }
					value={ styles.border.width }
					onChange={ ( value ) => set( 'border.width', value ) }
				/>
				<StyleColor
					label={ __( 'Border colour', 'productreels' ) }
					path="border.color"
					styles={ styles }
					set={ set }
				/>
				<RangeField
					label={ __( 'Corner radius', 'productreels' ) }
					help={ __(
						'Set for the device shown in the preview. The other settings here apply to every device.',
						'productreels'
					) }
					min={ 0 }
					max={ 100 }
					value={ read( styles, RESPONSIVE.radius[ device ] ) }
					onChange={ ( value ) =>
						set( RESPONSIVE.radius[ device ], value )
					}
				/>
				<RangeField
					label={ __( 'Shadow', 'productreels' ) }
					min={ 0 }
					max={ 100 }
					value={ styles.shadow.size }
					onChange={ ( value ) => set( 'shadow.size', value ) }
				/>
				<StyleColor
					label={ __( 'Background', 'productreels' ) }
					help={ __(
						'Behind each reel, around the video.',
						'productreels'
					) }
					path="cardBgColor"
					styles={ styles }
					set={ set }
				/>
			</PanelSection>

			<PanelSection title={ __( 'Motion', 'productreels' ) }>
				<Field
					label={ __( 'Preview before play', 'productreels' ) }
					help={ __(
						'Plays the video silently on the reel itself.',
						'productreels'
					) }
				>
					<Segmented
						block
						label={ __( 'Preview before play', 'productreels' ) }
						value={ preview }
						onChange={ ( value ) =>
							set( {
								playBehavior: value,
								disablePreview: false,
							} )
						}
						options={ [
							{
								value: 'click',
								label: __( 'Off', 'productreels' ),
							},
							{
								value: 'hover',
								label: __( 'On hover', 'productreels' ),
							},
							{
								value: 'autoplay',
								label: __( 'When visible', 'productreels' ),
							},
						] }
					/>
				</Field>
				<Field
					label={ __( 'Hover effect', 'productreels' ) }
					help={ __(
						'How a reel reacts when the pointer is over it.',
						'productreels'
					) }
				>
					<Segmented
						block
						label={ __( 'Hover effect', 'productreels' ) }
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
				</Field>
			</PanelSection>
		</>
	);
};
