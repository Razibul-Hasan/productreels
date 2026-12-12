/**
 * Player step: what opens when a shopper taps a reel.
 *
 * Playback first (sound, loop, seek bar, volume), then how shoppers move
 * between reels, what shows on the video, and the colours. Two 1.0.0
 * settings the design doesn't draw stay here: what shows over the video in
 * the player (`playerAppearance`, with `showPlayerFallbackTitle`) and the
 * navigation buttons' corner radius (`previewBtnBorderRadius`).
 */

import { __ } from '@wordpress/i18n';
import {
	Field,
	PanelSection,
	RangeField,
	Segmented,
	Toggle,
} from '../../components/pr';
import { StyleColor } from './fields';

export const PlayerStep = ( { styles, set } ) => (
	<>
		<PanelSection title={ __( 'Playback', 'productreels' ) }>
			<Toggle
				label={ __( 'Play with sound', 'productreels' ) }
				description={ __(
					'Browsers start muted until a visitor taps once.',
					'productreels'
				) }
				checked={ !! styles.playWithSound }
				onChange={ ( value ) => set( 'playWithSound', value ) }
			/>
			<Toggle
				label={ __( 'Loop', 'productreels' ) }
				description={ __(
					'Replays a reel when it ends instead of moving to the next.',
					'productreels'
				) }
				checked={ !! styles.loop }
				onChange={ ( value ) => set( 'loop', value ) }
			/>
			<Toggle
				label={ __( 'Seek bar', 'productreels' ) }
				description={ __(
					'Shows progress and lets visitors skip ahead.',
					'productreels'
				) }
				checked={ !! styles.showSeekbar }
				onChange={ ( value ) => set( 'showSeekbar', value ) }
			/>
			<Toggle
				label={ __( 'Volume control', 'productreels' ) }
				description={ __(
					'A sound button and slider on the video.',
					'productreels'
				) }
				checked={ !! styles.showVolumeControl }
				onChange={ ( value ) => set( 'showVolumeControl', value ) }
			/>
		</PanelSection>

		<PanelSection title={ __( 'Moving between reels', 'productreels' ) }>
			<Field
				label={ __( 'Swipe direction', 'productreels' ) }
				help={ __(
					'Sideways, or up and down like a social feed.',
					'productreels'
				) }
			>
				<Segmented
					block
					label={ __( 'Swipe direction', 'productreels' ) }
					value={ styles.slideDirection }
					onChange={ ( value ) => set( 'slideDirection', value ) }
					options={ [
						{
							value: 'horizontal',
							label: __( 'Horizontal', 'productreels' ),
						},
						{
							value: 'vertical',
							label: __( 'Vertical', 'productreels' ),
						},
					] }
				/>
			</Field>
		</PanelSection>

		<PanelSection title={ __( 'On the video', 'productreels' ) }>
			<Field
				label={ __( 'Show', 'productreels' ) }
				help={ __(
					'Products shows the product card and buy button. The other two hide them in the player.',
					'productreels'
				) }
			>
				<Segmented
					block
					label={ __( 'What shows on the video', 'productreels' ) }
					value={ styles.playerAppearance }
					onChange={ ( value ) => set( 'playerAppearance', value ) }
					options={ [
						{
							value: 'overlay',
							label: __( 'Products', 'productreels' ),
						},
						{
							value: 'title',
							label: __( 'Title only', 'productreels' ),
						},
						{
							value: 'none',
							label: __( 'Nothing', 'productreels' ),
						},
					] }
				/>
			</Field>
			{ styles.playerAppearance === 'overlay' && (
				<Toggle
					label={ __(
						'Title on reels without a product',
						'productreels'
					) }
					description={ __(
						'Shows the reel’s own title where there is no product or button.',
						'productreels'
					) }
					checked={ !! styles.showPlayerFallbackTitle }
					onChange={ ( value ) =>
						set( 'showPlayerFallbackTitle', value )
					}
				/>
			) }
		</PanelSection>

		<PanelSection title={ __( 'Colours', 'productreels' ) }>
			<StyleColor
				label={ __( 'Player background', 'productreels' ) }
				path="playerBgColor"
				styles={ styles }
				set={ set }
				help={ __(
					'The colour behind the video when the player is open.',
					'productreels'
				) }
			/>
		</PanelSection>

		<PanelSection
			title={ __( 'Next and previous buttons', 'productreels' ) }
		>
			<Field label={ __( 'Colours', 'productreels' ) }>
				<div className="pr-fieldgrid">
					<StyleColor
						label={ __( 'Background', 'productreels' ) }
						path="previewBtnBgColor"
						styles={ styles }
						set={ set }
					/>
					<StyleColor
						label={ __( 'Icon', 'productreels' ) }
						path="previewBtnIconColor"
						styles={ styles }
						set={ set }
					/>
				</div>
			</Field>
			<Field label={ __( 'Colours on hover', 'productreels' ) }>
				<div className="pr-fieldgrid">
					<StyleColor
						label={ __( 'Background', 'productreels' ) }
						path="previewBtnHoverBgColor"
						styles={ styles }
						set={ set }
					/>
					<StyleColor
						label={ __( 'Icon', 'productreels' ) }
						path="previewBtnHoverIconColor"
						styles={ styles }
						set={ set }
					/>
				</div>
			</Field>
			<RangeField
				label={ __( 'Corner radius', 'productreels' ) }
				min={ 0 }
				max={ 100 }
				value={ styles.previewBtnBorderRadius }
				onChange={ ( value ) => set( 'previewBtnBorderRadius', value ) }
			/>
		</PanelSection>
	</>
);
