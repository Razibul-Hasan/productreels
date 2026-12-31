/**
 * The reel as shoppers see it when it opens, on a phone: the storefront's own
 * player, small, and up to date with every change in the form beside it.
 */

import { useMemo } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { seen } from '@wordpress/icons';
import { boot } from '../../api';
import { editorServices } from '../../preview-services';
import { Small, Tone } from '../../ui/kit';
import { Live } from '../../ui/live';
import { Device } from '../../ui/stage';
import { useCover } from '../../ui/still';
import {
	Card,
	Circle,
	Pad,
	Path,
	Rect,
	SVG,
	VStack,
	useMediaQuery,
	useViewportMatch,
} from '../../ui/wp';

/** The height of the small player: a 9 by 16 video, on a page 390 wide. */
const PLAYER = 694;

// What will be here: a video with a product card at the bottom.
const Blank = ( { w, h } ) => {
	const view = Math.round( ( h * 390 ) / w );

	return (
		<SVG viewBox={ `0 0 390 ${ view }` } width={ w } height={ h }>
			<Rect width="390" height={ view } fill="#22274a" />
			<Circle cx="195" cy={ view * 0.45 } r="46" fill="#2f3563" />
			<Path d={ `M181 ${ view * 0.45 - 22 }v44l38-22z` } fill="#7d86c4" />
			<Rect
				x="24"
				y={ view - 116 }
				width="342"
				height="72"
				rx="14"
				fill="#2f3563"
			/>
			<Rect
				x="40"
				y={ view - 102 }
				width="44"
				height="44"
				rx="8"
				fill="#3f4678"
			/>
			<Rect
				x="100"
				y={ view - 94 }
				width="150"
				height="10"
				rx="5"
				fill="#565e96"
			/>
			<Rect
				x="100"
				y={ view - 72 }
				width="80"
				height="9"
				rx="4.5"
				fill="#4a5186"
			/>
		</SVG>
	);
};

export const ReelPreview = ( { reel } ) => {
	const wide = useViewportMatch( 'medium' );
	const high = useMediaQuery( '(min-height: 840px)' );
	const middling = useMediaQuery( '(min-height: 720px)' );
	const ready = reel.files.length > 0;
	// The player stays empty until it plays; its first moment looks better.
	const { src } = useCover( reel );
	const state = useMemo(
		() => ( {
			scene: 'reel',
			reel: { ...reel, thumbnail: reel.thumbnail || src || '' },
			styles: { ...( boot.defaults || {} ), playWithSound: false },
			services: editorServices,
			label: __( 'Preview', 'productreels' ),
		} ),
		[ reel, src ]
	);
	let height = 330;

	if ( ! wide || high ) {
		height = 520;
	} else if ( middling ) {
		height = 420;
	}

	return (
		<Tone of="dark">
			<Card.Root>
				<Pad size="medium">
					<VStack spacing={ 4 } alignment="center">
						<Device
							device="mobile"
							room={ [ 260, height ] }
							needs={ PLAYER }
							dark
						>
							{ ( box ) =>
								ready ? (
									<Live
										{ ...box }
										title={ __(
											'Preview of this reel',
											'productreels'
										) }
										state={ state }
									/>
								) : (
									<Blank { ...box } />
								)
							}
						</Device>
						<Small icon={ seen }>
							{ ready
								? __(
										'How it looks when it opens',
										'productreels'
									)
								: __(
										'Your reel will play here',
										'productreels'
									) }
						</Small>
					</VStack>
				</Pad>
			</Card.Root>
		</Tone>
	);
};
