/**
 * Player step: what opens when a shopper taps a reel.
 */

import { __ } from '@wordpress/i18n';
import { Text } from '../../ui/wp';
import { Group, Groups, Pair } from './fields';

const SHOWN_HELP = {
	overlay: __( 'Your product cards and buttons.', 'productreels' ),
	title: __( 'Shoppers can’t buy from the video.', 'productreels' ),
	none: __( 'Just the video. Shoppers can’t buy from it.', 'productreels' ),
};

export const PlayerStep = ( { styles, fields } ) => {
	const { toggle, range, pick, colour } = fields;

	return (
		<Groups id="player" first="playback">
			<Group id="playback" title={ __( 'Playback', 'productreels' ) }>
				{ toggle(
					'playWithSound',
					__( 'Play with sound', 'productreels' ),
					__(
						'Browsers can keep it silent until a shopper taps once.',
						'productreels'
					)
				) }
				{ toggle(
					'loop',
					__( 'Loop', 'productreels' ),
					styles.loop
						? __(
								'The same reel starts over when it ends.',
								'productreels'
							)
						: __(
								'The next reel starts when this one ends.',
								'productreels'
							)
				) }
				{ toggle(
					'showSeekbar',
					__( 'Seek bar', 'productreels' ),
					__( 'Shoppers can jump to any moment.', 'productreels' )
				) }
				{ toggle(
					'showVolumeControl',
					__( 'Volume control', 'productreels' ),
					__(
						'Shoppers can turn the sound on and off.',
						'productreels'
					)
				) }
			</Group>

			<Group
				open
				id="swipe"
				title={ __( 'Moving between reels', 'productreels' ) }
			>
				{ pick(
					'slideDirection',
					__( 'Swipe direction', 'productreels' ),
					[
						[ 'horizontal', __( 'Horizontal', 'productreels' ) ],
						[ 'vertical', __( 'Vertical', 'productreels' ) ],
					],
					{
						help:
							styles.slideDirection === 'vertical'
								? __(
										'Up and down, like TikTok.',
										'productreels'
									)
								: __(
										'Side to side, like turning a page.',
										'productreels'
									),
					}
				) }
			</Group>

			<Group id="video" title={ __( 'On the video', 'productreels' ) }>
				{ pick(
					'playerAppearance',
					__( 'Show', 'productreels' ),
					[
						[ 'overlay', __( 'Products', 'productreels' ) ],
						[ 'title', __( 'Title only', 'productreels' ) ],
						[ 'none', __( 'Nothing', 'productreels' ) ],
					],
					{ help: SHOWN_HELP[ styles.playerAppearance ] }
				) }
				{ styles.playerAppearance === 'overlay' &&
					toggle(
						'showPlayerFallbackTitle',
						__( 'Title on reels without a product', 'productreels' )
					) }
			</Group>

			<Group
				id="colours"
				title={ __( 'Colours and buttons', 'productreels' ) }
			>
				<Pair>
					{ colour(
						'playerBgColor',
						__( 'Player background', 'productreels' )
					) }
				</Pair>
				<Text weight={ 600 }>
					{ __( 'Next and previous buttons', 'productreels' ) }
				</Text>
				<Pair>
					{ colour(
						'previewBtnBgColor',
						__( 'Background', 'productreels' )
					) }
					{ colour(
						'previewBtnIconColor',
						__( 'Icon', 'productreels' )
					) }
					{ colour(
						'previewBtnHoverBgColor',
						__( 'Background on hover', 'productreels' )
					) }
					{ colour(
						'previewBtnHoverIconColor',
						__( 'Icon on hover', 'productreels' )
					) }
				</Pair>
				{ range(
					'previewBtnBorderRadius',
					__( 'Corner radius', 'productreels' ),
					{ min: 0, max: 100 }
				) }
			</Group>
		</Groups>
	);
};
