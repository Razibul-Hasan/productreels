/**
 * The seasonal campaign on the Widgets screen.
 *
 * PHP decides whether it shows (Productreels_Promo: who can manage the plugin,
 * before the campaign ends in the site's timezone, not dismissed) and hands
 * the campaign over in the bootstrap. The art is inline SVG, so nothing loads
 * from anywhere. Dismissing it hides it at once and stores the dismissal in
 * the person's user meta, so it never comes back for them.
 */

import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { close } from '@wordpress/icons';
import { boot, promo as promoApi } from '../../api';
import { useToasts } from '../../ui/toasts';
import {
	ButtonLink,
	Card,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	Heading,
	IconButton,
	Pad,
	Rect,
	SVG,
	Text,
	ThemeProvider,
	VStack,
	useViewportMatch,
} from '../../ui/wp';

/** The longest delay setTimeout keeps. */
const MAX_TIMEOUT = 2147483647;

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

const isRunning = ( campaign ) =>
	!! campaign && ( ! campaign.endsAt || Date.now() <= campaign.endsAt );

/**
 * Hand focus to the next control on the page when the banner that holds it
 * is about to go, so keyboard users aren't dropped at the top.
 *
 * @param {HTMLElement} node The banner.
 */
const focusPast = ( node ) => {
	if ( ! node || ! node.contains( node.ownerDocument.activeElement ) ) {
		return;
	}

	Array.from(
		node.ownerDocument
			.getElementById( 'productreels-admin-app' )
			.querySelectorAll( FOCUSABLE )
	)
		.find(
			( element ) =>
				! node.contains( element ) &&
				// eslint-disable-next-line no-bitwise
				node.compareDocumentPosition( element ) &
					window.Node.DOCUMENT_POSITION_FOLLOWING
		)
		?.focus();
};

// A golden shopping bag.
const Bag = ( { size } ) => (
	<SVG viewBox="0 0 72 72" width={ size } height={ size }>
		<Rect
			x="10"
			y="22"
			width="52"
			height="46"
			rx="8"
			fill="#ffb61e"
			transform="rotate(-6 36 45)"
		/>
		<path
			d="M24 26v-6a12 12 0 0124 0v6"
			fill="none"
			stroke="#ffb61e"
			strokeWidth="4"
			transform="rotate(-6 36 45)"
		/>
		<text
			x="36"
			y="51"
			fontSize="15"
			fontWeight="800"
			textAnchor="middle"
			transform="rotate(-6 36 45)"
			fontFamily="sans-serif"
			fill="#141414"
		>
			{ __( 'SALE', 'productreels' ) }
		</text>
	</SVG>
);

export const Promo = () => {
	const toasts = useToasts();
	const wide = useViewportMatch( 'medium' );
	const ref = useRef( null );
	const [ campaign, setCampaign ] = useState( () =>
		isRunning( boot.promo ) ? boot.promo : null
	);

	// A tab left open past the campaign's end hides it without a reload.
	useEffect( () => {
		if ( ! campaign?.endsAt ) {
			return undefined;
		}

		const left = campaign.endsAt - Date.now();

		if ( left > MAX_TIMEOUT ) {
			return undefined;
		}

		const timer = setTimeout(
			() => setCampaign( null ),
			Math.max( 0, left )
		);

		return () => clearTimeout( timer );
	}, [ campaign ] );

	if ( ! campaign ) {
		return null;
	}

	const dismiss = async () => {
		focusPast( ref.current );
		setCampaign( null );
		// Leaving Widgets and coming back must not bring it back either.
		boot.promo = null;

		try {
			await promoApi.dismiss( campaign.id );
		} catch ( requestError ) {
			boot.promo = campaign;
			setCampaign( campaign );
			toasts.error(
				__( 'Couldn’t hide the banner. Try again.', 'productreels' )
			);
		}
	};

	const button = (
		<ButtonLink href={ campaign.url } openInNewTab>
			{ __( 'Explore Black Friday Deals', 'productreels' ) }
		</ButtonLink>
	);

	return (
		<ThemeProvider color={ { primary: '#b6ff3c', background: '#141414' } }>
			<Card.Root
				ref={ ref }
				role="region"
				aria-label={ __( 'Black Friday special', 'productreels' ) }
			>
				<Pad size="medium">
					<VStack spacing={ 3 }>
						<Flex
							align={ wide ? 'center' : 'flex-start' }
							gap={ wide ? 6 : 4 }
						>
							<FlexItem>
								<Bag size={ wide ? 64 : 44 } />
							</FlexItem>
							<FlexBlock>
								<VStack spacing={ 1 }>
									<Text weight={ 600 } size={ 12 }>
										{ __(
											'Black Friday special',
											'productreels'
										) }
									</Text>
									<Heading
										level={ 2 }
										size={ wide ? 20 : 16 }
									>
										{ __(
											'Is your website ready for Black Friday?',
											'productreels'
										) }
									</Heading>
									{ wide && (
										<Text variant="muted" size={ 14 }>
											{ __(
												'Give your business a stunning website makeover this Black Friday.',
												'productreels'
											) }
										</Text>
									) }
								</VStack>
							</FlexBlock>
							<FlexItem>
								<Flex gap={ 3 }>
									{ wide && button }
									<IconButton
										variant="minimal"
										tone="neutral"
										icon={ close }
										label={ __(
											'Dismiss the Black Friday banner',
											'productreels'
										) }
										onClick={ dismiss }
									/>
								</Flex>
							</FlexItem>
						</Flex>
						{ ! wide && <Grid columns={ 1 }>{ button }</Grid> }
					</VStack>
				</Pad>
			</Card.Root>
		</ThemeProvider>
	);
};
