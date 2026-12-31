/**
 * The picture shoppers see before a reel plays.
 *
 * Six moments are drawn from the reel's own video once this part is on screen
 * (not before: it means loading the video), and the slider under them reaches
 * any other. The caller stores the picked one when the reel is saved, so
 * looking around never fills the Media Library.
 *
 * The caller has the picked moment at once, so Save never misses it; the
 * picture of it follows when the slider rests.
 *
 * YouTube, Vimeo and other sites that don't share their pictures can't be
 * drawn from; then a note says what to do instead.
 */

import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { formatClock } from '@shared/format';
import { undo, upload } from '@wordpress/icons';
import { frameGrabber } from '../../media';
import { BLUE, Glyph, Photo } from '../../ui/art';
import { Named, PictureButton, Say } from '../../ui/kit';
import { Thumb } from '../../ui/pictures';
import {
	Button,
	Card,
	Circle,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	Pad,
	RangeControl,
	Rect,
	SVG,
	Text,
	VStack,
} from '../../ui/wp';

const STILLS = 6;
const STILL_WIDTH = 180;
const COVER_WIDTH = 480;
/** The slider rests this long after the last move. */
const SETTLE = 350;

const SITES = { youtube: 'YouTube', vimeo: 'Vimeo' };

const Still = ( { src, on } ) => (
	<SVG viewBox="0 0 90 140" width="100%">
		<Photo src={ src } x={ 0 } y={ 0 } w={ 90 } h={ 140 } r={ 12 } />
		{ on && (
			<>
				<Rect
					x="2"
					y="2"
					width="86"
					height="136"
					rx="10"
					fill="none"
					stroke={ BLUE }
					strokeWidth="4"
				/>
				<Circle cx="73" cy="17" r="10" fill={ BLUE } />
				<Glyph name="check" x={ 73 } y={ 17 } size={ 13 } width={ 3 } />
			</>
		) }
	</SVG>
);

// The cover in use.
const InUse = ( { src, title } ) => (
	<Card.Root>
		<Pad size="xSmall">
			<Flex gap={ 3 }>
				<FlexItem>
					<Thumb src={ src } w={ 30 } h={ 48 } />
				</FlexItem>
				<FlexBlock>
					<VStack spacing={ 0 }>
						<Text weight={ 600 }>{ title }</Text>
						<Text variant="muted" lineHeight="1.45">
							{ __( 'In use now.', 'productreels' ) }
						</Text>
					</VStack>
				</FlexBlock>
			</Flex>
		</Pad>
	</Card.Root>
);

/**
 * @param {Object}      props          Props.
 * @param {string}      props.src      The video to take pictures from, if any.
 * @param {string|null} props.provider "youtube" or "vimeo" when it plays there.
 * @param {Object}      props.cover    `{ kind }`: "first", "frame" or "image". A
 *                                     frame also has its `time` and `picture`.
 * @param {string}      props.image    The cover's address, when it has one.
 * @param {Function}    props.onPick   Gets the time, and again with a picture of
 *                                     it; null when that can't be taken.
 * @param {Object}      props.button   A ref to the button that does.
 * @param {Function}    props.onImage  Opens the Media Library.
 * @param {Function}    props.onFirst  Goes back to the video's own picture.
 * @return {Object} The part.
 */
export const CoverPick = ( {
	src,
	provider,
	cover,
	image,
	onPick,
	button,
	onImage,
	onFirst,
} ) => {
	const root = useRef( null );
	const grabber = useRef( null );
	const [ visible, setVisible ] = useState( false );
	const [ length, setLength ] = useState( 0 );
	const [ stills, setStills ] = useState( [] );
	const [ blocked, setBlocked ] = useState( false );
	const chosen = cover.kind === 'frame' ? cover.time : null;
	const undrawn = chosen !== null && ! cover.picture;
	const ready = stills.length > 0;

	useEffect( () => {
		if ( visible || ! src || ! root.current ) {
			return undefined;
		}

		const observer = new window.IntersectionObserver( ( entries ) => {
			if ( entries.some( ( entry ) => entry.isIntersecting ) ) {
				setVisible( true );
			}
		} );

		observer.observe( root.current );

		return () => observer.disconnect();
	}, [ visible, src ] );

	useEffect( () => {
		setStills( [] );
		setLength( 0 );
		setBlocked( false );

		if ( ! visible || ! src ) {
			return undefined;
		}

		const grab = frameGrabber( src );
		let gone = false;

		grabber.current = grab;

		grab.ready
			.then( async ( seconds ) => {
				for ( let index = 0; index < STILLS && ! gone; index++ ) {
					const canvas = await grab.grab(
						( index / STILLS ) * seconds,
						STILL_WIDTH
					);

					if ( gone ) {
						return;
					}

					const picture = canvas.toDataURL( 'image/jpeg', 0.8 );

					setLength( seconds );
					setStills( ( current ) => [ ...current, picture ] );
				}
			} )
			.catch( () => {
				if ( ! gone ) {
					setBlocked( true );
				}
			} );

		return () => {
			gone = true;
			grab.destroy();
			grabber.current = null;
		};
	}, [ visible, src ] );

	useEffect( () => {
		if ( ! undrawn || ! ready ) {
			return undefined;
		}

		// Another moment was picked meanwhile: this picture is no use any more.
		let old = false;
		const timer = setTimeout( () => {
			grabber.current
				?.grab( chosen, COVER_WIDTH )
				.then( ( canvas ) => {
					if ( ! old ) {
						onPick(
							chosen,
							canvas.toDataURL( 'image/jpeg', 0.86 )
						);
					}
				} )
				.catch( () => {
					if ( ! old ) {
						setBlocked( true );
						onPick( null );
					}
				} );
		}, SETTLE );

		return () => {
			old = true;
			clearTimeout( timer );
		};
	}, [ undrawn, ready, chosen, onPick ] );

	const site = SITES[ provider ];
	// Without a picture of its own, a video starts on its first moment.
	const first = cover.kind === 'first' && ! image ? 0 : null;
	const now = chosen ?? first;
	// Shown for every kind of cover: a line that came and went would move the
	// slider while it is being dragged.
	let title = __( 'First frame', 'productreels' );
	let picture = stills[ 0 ];

	if ( cover.kind === 'frame' ) {
		// The nearest moment stands in until the real picture is there.
		const near = Math.round( ( chosen / length ) * STILLS ) || 0;

		title = sprintf(
			/* translators: %s: a time in the video, like 0:04. */
			__( 'Cover at %s', 'productreels' ),
			formatClock( chosen )
		);
		picture = cover.picture || stills[ Math.min( near, STILLS - 1 ) ];
	} else if ( cover.kind === 'image' ) {
		title = __( 'Your own picture', 'productreels' );
		picture = image;
	} else if ( image ) {
		title = __( 'The picture that came with the video', 'productreels' );
		picture = image;
	}

	return (
		<VStack
			spacing={ 3 }
			ref={ root }
			role="group"
			aria-label={ __( 'Cover', 'productreels' ) }
		>
			<Text weight={ 500 }>{ __( 'Cover', 'productreels' ) }</Text>

			{ ( picture || ( src && ! blocked ) ) && (
				<InUse src={ picture } title={ title } />
			) }

			{ ! src && ! site && (
				<Text variant="muted" lineHeight="1.45">
					{ __(
						'The picture shoppers see before they press play.',
						'productreels'
					) }
				</Text>
			) }

			{ src && ! blocked && (
				<>
					<Grid
						columns={ [ 3, STILLS ] }
						gap={ 2 }
						aria-busy={ stills.length < STILLS }
					>
						{ Array.from( { length: STILLS }, ( _, index ) => {
							const seconds = ( index / STILLS ) * length;
							const on =
								now !== null &&
								length > 0 &&
								Math.abs( now - seconds ) < 0.01;

							return (
								<PictureButton
									key={ index }
									aria-pressed={ on }
									disabled={ ! stills[ index ] }
									label={ sprintf(
										/* translators: 1: a picture's number, 2: how many there are, 3: a time in the video, like 0:04. */
										__(
											'Use picture %1$s of %2$s, at %3$s',
											'productreels'
										),
										index + 1,
										STILLS,
										formatClock( seconds )
									) }
									onClick={ () =>
										index === 0 && ! image
											? onFirst()
											: onPick( seconds )
									}
								>
									<Still src={ stills[ index ] } on={ on } />
								</PictureButton>
							);
						} ) }
					</Grid>
					{ length > 0 && (
						<Named
							label={ __(
								'Or slide to any other moment',
								'productreels'
							) }
							gap={ 0 }
						>
							<RangeControl
								__next40pxDefaultSize
								label={ __(
									'Or slide to any other moment',
									'productreels'
								) }
								hideLabelFromVision
								withInputField={ false }
								min={ 0 }
								max={ length }
								step={ 0.1 }
								value={ now ?? 0 }
								renderTooltipContent={ ( value ) =>
									formatClock( value || 0 )
								}
								onChange={ ( value ) => onPick( value ) }
							/>
						</Named>
					) }
					<Text variant="muted" lineHeight="1.45">
						{ __(
							'Pick a moment from your video, or upload a picture. Tall pictures look best, like 1080 by 1920.',
							'productreels'
						) }
					</Text>
				</>
			) }

			{ site && (
				<Say
					title={ sprintf(
						/* translators: %s: YouTube or Vimeo. */
						__(
							'%s doesn’t let us take pictures from the video',
							'productreels'
						),
						site
					) }
				>
					{ sprintf(
						/* translators: %s: YouTube or Vimeo. */
						__(
							'Upload one, or keep %s’s own picture.',
							'productreels'
						),
						site
					) }
				</Say>
			) }

			{ blocked && (
				<Say
					title={ __(
						'We can’t take pictures from this video',
						'productreels'
					) }
				>
					{ __(
						'The site it is on doesn’t allow it. Upload one, or keep the first frame.',
						'productreels'
					) }
				</Say>
			) }

			<Flex justify="flex-start" gap={ 2 } wrap>
				<Button ref={ button } variant="outline" onClick={ onImage }>
					<Button.Icon icon={ upload } />
					{ __( 'Upload image', 'productreels' ) }
				</Button>
				<Button
					variant="minimal"
					tone="neutral"
					disabled={ cover.kind === 'first' }
					onClick={ onFirst }
				>
					<Button.Icon icon={ undo } />
					{ site
						? sprintf(
								/* translators: %s: YouTube or Vimeo. */
								__( 'Use the %s picture', 'productreels' ),
								site
							)
						: __( 'Use first frame', 'productreels' ) }
				</Button>
			</Flex>
		</VStack>
	);
};
