/**
 * The first three steps, one at a time.
 *
 * They tick off from real data: a reel exists, a widget exists, a widget is
 * on a page. The current step opens to show what to do; the others stay a
 * single quiet line. The last one can be marked done by hand for places the
 * plugin can't see.
 *
 * The picture fans out the store's own covers where it has any, and empty
 * cards where it doesn't.
 */

import { useId, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { check, copy, plus } from '@wordpress/icons';
import { BLUE, Photo } from '../../ui/art';
import { Marker } from '../../ui/pictures';
import {
	Badge,
	Button,
	Card,
	Circle,
	Flex,
	FlexBlock,
	FlexItem,
	G,
	Grid,
	Heading,
	Line,
	Meter,
	Pad,
	Rect,
	SVG,
	Text,
	VStack,
	useViewportMatch,
} from '../../ui/wp';

// Three covers in a fan; empty cards fill up as the store adds reels.
const Fan = ( { covers, low } ) => {
	const id = useId().replace( /:/g, '' );

	const card = ( index, x, turn ) => (
		<G transform={ `translate(${ x } 116) rotate(${ turn } 80 142)` }>
			<Rect
				x="-4"
				y="6"
				width="168"
				height="288"
				rx="22"
				fill="#141629"
				fillOpacity="0.10"
			/>
			<Rect x="0" y="0" width="160" height="284" rx="18" fill="#ffffff" />
			{ covers[ index ] ? (
				<Photo
					src={ covers[ index ] }
					x={ 5 }
					y={ 5 }
					w={ 150 }
					h={ 274 }
					r={ 14 }
				/>
			) : (
				<Rect
					x="5"
					y="5"
					width="150"
					height="274"
					rx="14"
					fill="#e9ecf6"
				/>
			) }
		</G>
	);

	return (
		<SVG
			viewBox={ low ? '0 92 520 320' : '0 0 520 520' }
			width="100%"
			height="100%"
			preserveAspectRatio="xMidYMid slice"
		>
			<defs>
				<linearGradient id={ id } x1="1" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#dbe2ff" />
					<stop offset="0.55" stopColor="#f3f4fb" />
					<stop offset="1" stopColor="#ffe1ec" />
				</linearGradient>
			</defs>
			<Rect width="520" height="520" fill={ `url(#${ id })` } />
			{ card( 1, 84, -11 ) }
			{ card( 2, 276, 11 ) }
			{ card( 0, 180, 0 ) }
			<Circle cx="260" cy="248" r="27" fill="#ffffff" />
			<path d="M252 236v24l21-12z" fill={ BLUE } />
			<Rect
				x="194"
				y="340"
				width="132"
				height="46"
				rx="11"
				fill="#ffffff"
			/>
			{ covers[ 0 ] ? (
				<Photo
					src={ covers[ 0 ] }
					x={ 201 }
					y={ 347 }
					w={ 32 }
					h={ 32 }
					r={ 6 }
				/>
			) : (
				<Rect
					x="201"
					y="347"
					width="32"
					height="32"
					rx="6"
					fill="#e2e5ef"
				/>
			) }
			<Rect x="242" y="353" width="72" height="6" rx="3" fill="#c9cede" />
			<Rect x="242" y="367" width="40" height="6" rx="3" fill="#d8135c" />
		</SVG>
	);
};

/**
 * @param {Object}   props                 Props.
 * @param {number}   props.done            Steps already done: 0, 1 or 2.
 * @param {string[]} props.covers          The store's reel covers.
 * @param {string}   props.shortcode       The shortcode step 3 copies.
 * @param {Function} props.onAddReel       Step 1.
 * @param {Function} props.onCreateWidget  Step 2.
 * @param {Function} props.onCopyShortcode Step 3.
 * @param {Function} props.onMarkDone      Step 3 by hand; returns a promise.
 * @return {Object} The guide.
 */
export const Guide = ( {
	done,
	covers,
	shortcode,
	onAddReel,
	onCreateWidget,
	onCopyShortcode,
	onMarkDone,
} ) => {
	const wide = useViewportMatch( 'medium' );
	const [ marking, setMarking ] = useState( false );

	const markDone = async () => {
		setMarking( true );

		try {
			await onMarkDone();
		} finally {
			setMarking( false );
		}
	};

	const steps = [
		{
			title: __( 'Add a reel', 'productreels' ),
			text: __(
				'Upload a vertical video or paste a YouTube Shorts, Vimeo or video link. Then tag the products it sells.',
				'productreels'
			),
			action: (
				<Button onClick={ onAddReel }>
					<Button.Icon icon={ plus } />
					{ __( 'Add reel', 'productreels' ) }
				</Button>
			),
		},
		{
			title: __( 'Create a widget', 'productreels' ),
			text: __(
				'Pick a layout, then choose which reels it shows.',
				'productreels'
			),
			action: (
				<Button onClick={ onCreateWidget }>
					<Button.Icon icon={ plus } />
					{ __( 'Create widget', 'productreels' ) }
				</Button>
			),
		},
		{
			title: __( 'Place it on a page', 'productreels' ),
			text: __(
				'Paste the shortcode, or add ProductReels in the block editor, Elementor or WPBakery. This step ticks itself when the widget is on a page.',
				'productreels'
			),
			action: (
				<VStack spacing={ 3 }>
					<Flex justify="flex-start" gap={ 3 } wrap>
						<Button onClick={ onCopyShortcode }>
							<Button.Icon icon={ copy } />
							{ __( 'Copy shortcode', 'productreels' ) }
						</Button>
						<bdi dir="ltr">
							<code>{ shortcode }</code>
						</bdi>
					</Flex>
					<Flex justify="flex-start" gap={ 1 } wrap>
						<Text variant="muted">
							{ __( 'Placed it another way?', 'productreels' ) }
						</Text>
						<Button
							variant="minimal"
							size="small"
							loading={ marking }
							onClick={ markDone }
						>
							<Button.Icon icon={ check } />
							{ __( 'Mark as done', 'productreels' ) }
						</Button>
					</Flex>
				</VStack>
			),
		},
	];

	const step = ( { title, text, action }, index ) => {
		const now = index === done;
		let state = now ? 'now' : '';

		if ( index < done ) {
			state = 'done';
		}

		return (
			<VStack
				key={ title }
				spacing={ 4 }
				aria-current={ now ? 'step' : undefined }
			>
				{ index > 0 && <Line /> }
				<Flex align="flex-start" gap={ 3 }>
					<FlexItem>
						<Marker n={ index + 1 } state={ state } />
					</FlexItem>
					<FlexBlock>
						<VStack spacing={ 2 }>
							<Text
								size={ 15 }
								lineHeight="28px"
								weight={ now ? 600 : 400 }
								variant={ now ? undefined : 'muted' }
							>
								{ title }
							</Text>
							{ now && (
								<>
									<Text lineHeight="1.55" variant="muted">
										{ text }
									</Text>
									<Flex justify="flex-start">{ action }</Flex>
								</>
							) }
						</VStack>
					</FlexBlock>
					{ state === 'done' && (
						<FlexItem>
							<Badge intent="stable">
								{ __( 'Done', 'productreels' ) }
							</Badge>
						</FlexItem>
					) }
				</Flex>
			</VStack>
		);
	};

	return (
		<Card.Root>
			<Grid
				templateColumns={
					wide ? 'minmax(0, 5fr) minmax(0, 4fr)' : 'minmax(0, 1fr)'
				}
				gap={ 0 }
			>
				<Pad size={ wide ? 'large' : 'medium' }>
					<Pad size={ wide ? 'small' : 'none' }>
						<VStack spacing={ 6 }>
							<VStack spacing={ 3 }>
								<Flex justify="flex-start">
									<Badge intent="informational">
										{ sprintf(
											/* translators: 1: steps done, 2: all steps. */
											__(
												'Getting started: %1$d of %2$d done',
												'productreels'
											),
											done,
											steps.length
										) }
									</Badge>
								</Flex>
								<Heading
									level={ 1 }
									size={ wide ? 32 : 26 }
									weight={ 600 }
									lineHeight="1.2"
								>
									{ __(
										'Set up your first widget',
										'productreels'
									) }
								</Heading>
								<Text
									size={ 14 }
									lineHeight="1.55"
									variant="muted"
								>
									{ __(
										'A widget is a styled set of reels you place on a page. Most stores are live in three steps.',
										'productreels'
									) }
								</Text>
							</VStack>
							<Meter.Root
								value={ Math.max( done, 0.15 ) }
								max={ steps.length }
								aria-label={ __(
									'Steps done',
									'productreels'
								) }
								aria-valuetext={ sprintf(
									/* translators: 1: steps done, 2: all steps. */
									__(
										'%1$d of %2$d steps done',
										'productreels'
									),
									done,
									steps.length
								) }
							>
								<Meter.Track>
									<Meter.Indicator tone="brand" />
								</Meter.Track>
							</Meter.Root>
							<VStack spacing={ 4 }>{ steps.map( step ) }</VStack>
						</VStack>
					</Pad>
				</Pad>
				<Fan covers={ covers } low={ ! wide } />
			</Grid>
		</Card.Root>
	);
};
