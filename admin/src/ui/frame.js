/**
 * The frame around every screen: the app's own colours, edge to edge inside
 * wp-admin, and the white bar on top.
 */

import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { category, cog, help, starEmpty, video } from '@wordpress/icons';
import { boot } from '../api';
import { BLUE, Sheet, Tone } from './kit';
import {
	ButtonLink,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	IconButton,
	Menu,
	Pad,
	ScrollLock,
	Spacer,
	Text,
	ThemeProvider,
	useEnableWpCompatOverlaySlot,
	useMediaQuery,
	useViewportMatch,
} from './wp';

export const DOCS_URL = 'https://bestwebexpert.com/productreels';

/** "Hire an expert": custom work by the plugin's authors. */
const SERVICE_URL = 'https://bestwebexpert.com/';

const nav = () => [
	{
		id: 'widgets',
		href: '#/widgets',
		icon: category,
		label: __( 'Widgets', 'productreels' ),
	},
	{
		id: 'reels',
		href: '#/reels',
		icon: video,
		label: __( 'Reels', 'productreels' ),
	},
	{
		id: 'settings',
		href: '#/settings',
		icon: cog,
		label: __( 'Settings', 'productreels' ),
	},
];

/** The height of WordPress's own bar on top of the page. */
export const useAdminBar = () =>
	useMediaQuery( '(min-width: 783px)' ) ? 32 : 46;

/**
 * The app's colours, edge to edge.
 *
 * WordPress keeps room beside the content (20px, or 10px on a small screen)
 * and below it (65px, or 100px) for a footer this screen hides. The negative
 * margins take exactly that room back.
 *
 * @param {Object} props          Props.
 * @param {Object} props.children The app.
 * @return {Object} The frame.
 */
export const Frame = ( { children } ) => {
	// Menus and dialogs open above everything else WordPress draws.
	useEnableWpCompatOverlaySlot();

	const roomy = useMediaQuery( '(min-width: 783px)' );

	return (
		<ThemeProvider
			isRoot
			color={ { primary: BLUE, background: '#f4f5f9' } }
			cornerRadius="moderate"
		>
			<Spacer
				marginLeft={ roomy ? '-20px' : '-10px' }
				marginBottom={ roomy ? '-65px' : '-100px' }
			>
				{ /* The one component that paints the page colour itself. */ }
				<Pad isShady size="none">
					{ children }
				</Pad>
			</Spacer>
		</ThemeProvider>
	);
};

/**
 * Keep the page behind the editor still.
 *
 * With a few plugins, WordPress's menu is taller than the window and makes
 * the whole page scroll, the editor's own bar with it. While it doesn't fit,
 * the menu folds to its icons, as WordPress itself does on a small screen;
 * the size the user chose for it stays saved and comes back on leaving.
 *
 * With a great many plugins even the icons don't fit. The page then moves
 * while the mouse is on the menu, and only then, so each one is in reach.
 *
 * @return {Object|null} The lock. A phone's menu needs the page to scroll.
 */
export const StillPage = () => {
	const roomy = useMediaQuery( '(min-width: 783px)' );
	const [ onMenu, setOnMenu ] = useState( false );

	useEffect( () => {
		const menu = document.getElementById( 'adminmenuwrap' );

		if ( ! roomy || ! menu ) {
			return undefined;
		}

		const app = document.getElementById( 'productreels-admin-app' );
		const { classList } = document.body;
		// Where WordPress keeps what the user chose.
		const chosen = () => window.getUserSetting?.( 'mfold' ) === 'f';
		const tooTall = () =>
			menu.getBoundingClientRect().height + 32 > window.innerHeight;
		const fold = () => {
			classList.toggle( 'folded', chosen() );
			classList.toggle( 'folded', chosen() || tooTall() );
		};
		const enter = () => setOnMenu( tooTall() );
		// The mouse or the keyboard moved the page to reach an icon: back in
		// the editor, it returns.
		const settle = () => {
			window.scrollTo( 0, 0 );
			setOnMenu( false );
		};

		settle();
		fold();
		window.addEventListener( 'resize', fold );
		app.addEventListener( 'focusin', settle );
		menu.addEventListener( 'mouseenter', enter );
		menu.addEventListener( 'mouseleave', settle );

		return () => {
			window.removeEventListener( 'resize', fold );
			app.removeEventListener( 'focusin', settle );
			menu.removeEventListener( 'mouseenter', enter );
			menu.removeEventListener( 'mouseleave', settle );
			classList.toggle( 'folded', chosen() );
		};
	}, [ roomy ] );

	return roomy && ! onMenu ? <ScrollLock /> : null;
};

const HelpMenu = () => (
	<Menu.Root modal={ false }>
		<Menu.Trigger
			render={
				<IconButton
					size="compact"
					variant="minimal"
					tone="neutral"
					icon={ help }
					label={ __( 'Help', 'productreels' ) }
				/>
			}
		/>
		<Menu.Popup>
			<Menu.LinkItem
				href={ DOCS_URL }
				openInNewTab
				prefix={ <Menu.PrefixIcon icon={ help } /> }
			>
				<Menu.ItemLabel>
					{ __( 'Documentation', 'productreels' ) }
				</Menu.ItemLabel>
			</Menu.LinkItem>
			<Menu.LinkItem
				href={ SERVICE_URL }
				openInNewTab
				prefix={ <Menu.PrefixIcon icon={ starEmpty } /> }
			>
				<Menu.ItemLabel>
					{ __( 'Hire an expert', 'productreels' ) }
				</Menu.ItemLabel>
			</Menu.LinkItem>
		</Menu.Popup>
	</Menu.Root>
);

const Pills = ( { section } ) => (
	<Tone pill>
		<Flex
			justify="flex-start"
			gap={ 1 }
			expanded={ false }
			role="navigation"
			aria-label={ __( 'ProductReels', 'productreels' ) }
		>
			{ nav().map( ( item ) => (
				<ButtonLink
					key={ item.id }
					href={ item.href }
					size="compact"
					tone="neutral"
					variant={ section === item.id ? 'solid' : 'minimal' }
					aria-current={ section === item.id ? 'page' : undefined }
				>
					<ButtonLink.Icon icon={ item.icon } />
					{ item.label }
				</ButtonLink>
			) ) }
		</Flex>
	</Tone>
);

// The white bar on top of every screen.
const TopBar = ( { section } ) => {
	const wide = useViewportMatch( 'xlarge' );
	const row = useViewportMatch( 'small' );
	const side = useViewportMatch( 'large' ) ? 'large' : 'small';

	const brand = (
		<Flex gap={ 2 } expanded={ false }>
			<img src={ boot.logoUrl } alt="" width="30" height="30" />
			<Text weight={ 600 } size={ 16 }>
				ProductReels
			</Text>
			<Text variant="muted" size={ 12 }>
				{ sprintf(
					/* translators: %s: the plugin's version number. */
					__( 'v%s', 'productreels' ),
					boot.version
				) }
			</Text>
		</Flex>
	);
	const pills = <Pills section={ section } />;

	let bar;

	if ( wide ) {
		bar = (
			<Flex gap={ 8 }>
				<FlexItem>{ brand }</FlexItem>
				<FlexBlock>{ pills }</FlexBlock>
				<FlexItem>
					<Flex gap={ 3 }>
						<Tone pill>
							<ButtonLink
								href={ SERVICE_URL }
								openInNewTab
								variant="outline"
								tone="neutral"
								size="compact"
							>
								{ __( 'Hire an expert', 'productreels' ) }
							</ButtonLink>
						</Tone>
						<ButtonLink
							href={ DOCS_URL }
							openInNewTab
							variant="minimal"
							tone="neutral"
							size="compact"
						>
							{ __( 'Documentation', 'productreels' ) }
						</ButtonLink>
					</Flex>
				</FlexItem>
			</Flex>
		);
	} else if ( row ) {
		bar = (
			<Flex gap={ 5 }>
				<FlexItem>{ brand }</FlexItem>
				<FlexBlock>{ pills }</FlexBlock>
				<FlexItem>
					<HelpMenu />
				</FlexItem>
			</Flex>
		);
	} else {
		bar = (
			<Flex direction="column" gap={ 3 } align="stretch">
				<Flex>
					<FlexItem>{ brand }</FlexItem>
					<FlexItem>
						<HelpMenu />
					</FlexItem>
				</Flex>
				{ pills }
			</Flex>
		);
	}

	return (
		<Sheet borderBottom>
			<Pad
				size={ {
					blockStart: 'small',
					blockEnd: 'small',
					inlineStart: side,
					inlineEnd: side,
				} }
			>
				{ bar }
			</Pad>
		</Sheet>
	);
};

/**
 * A normal screen: the bar, then one column of up to 1280 pixels.
 *
 * @param {Object} props          Props.
 * @param {string} props.section  Which pill is on: widgets, reels or settings.
 * @param {Object} props.children The screen.
 * @return {Object} The page.
 */
export const Page = ( { section, children } ) => {
	const roomy = useViewportMatch( 'large' );
	const row = useViewportMatch( 'small' );
	// WordPress's bar and ours: the page fills what is left of the window.
	const above = useAdminBar() + ( row ? 65 : 110 );

	return (
		<Grid
			columns={ 1 }
			gap={ 0 }
			templateRows={ `auto minmax(calc(100vh - ${ above }px), auto)` }
		>
			<TopBar section={ section } />
			<Pad size={ roomy ? 'large' : 'small' }>
				<Grid templateColumns="minmax(0, 1280px)" justify="center">
					<Pad size={ roomy ? 'xSmall' : 'none' }>{ children }</Pad>
				</Grid>
			</Pad>
		</Grid>
	);
};
