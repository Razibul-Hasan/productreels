/**
 * The library as covers, the way shoppers know them from their phones.
 */

import { __, sprintf } from '@wordpress/i18n';
import { category, link, tag, video } from '@wordpress/icons';
import {
	SOURCE_NAMES,
	buttonsLabel,
	linkCounts,
	productsLabel,
	widgetsLabel,
} from '../../reel-words';
import { More, Small } from '../../ui/kit';
import { Cover } from '../../ui/pictures';
import {
	Badge,
	Flex,
	FlexBlock,
	Grid,
	Text,
	VStack,
	useMediaQuery,
	useViewportMatch,
} from '../../ui/wp';
import { oneLine } from '../../ui/one-line';

/** How many covers fit beside each other. */
export const useColumns = () => {
	const wide = useViewportMatch( 'wide' );
	const large = useViewportMatch( 'large' );
	const small = useViewportMatch( 'small' );

	if ( wide ) {
		return 6;
	}

	if ( large ) {
		return 5;
	}

	return small ? 4 : 2;
};

const Reel = ( {
	reel,
	selected,
	always,
	onSelect,
	onOpen,
	onWatch,
	menu,
} ) => {
	const name = reel.title || __( 'Untitled reel', 'productreels' );
	const { products, buttons } = linkCounts( reel );
	const source = SOURCE_NAMES[ reel.file?.source ];

	return (
		<VStack spacing={ 1 }>
			<Cover
				reel={ reel }
				h={ 250 }
				views={ reel.view_count }
				play
				onPlay={ onWatch }
				label={ sprintf(
					/* translators: %s: the name of a reel, widget or button. */
					__( 'Edit %s', 'productreels' ),
					name
				) }
				onOpen={ onOpen }
				on={ selected }
				tick={ always ? 'show' : 'hide' }
				onTick={ () => onSelect( ! selected ) }
			/>
			<Flex gap={ 1 }>
				<FlexBlock>
					<Text weight={ 600 } size={ 14 } { ...oneLine }>
						{ name }
					</Text>
				</FlexBlock>
				<More
					label={ sprintf(
						/* translators: %s: a reel title or widget name. */
						__( 'More actions for %s', 'productreels' ),
						name
					) }
					items={ menu }
				/>
			</Flex>
			{ products > 0 && (
				<Small icon={ tag }>{ productsLabel( products ) }</Small>
			) }
			{ buttons > 0 && (
				<Small icon={ link }>{ buttonsLabel( buttons ) }</Small>
			) }
			{ source && <Small icon={ video }>{ source }</Small> }
			{ reel.widget_count > 0 ? (
				<Small icon={ category }>
					{ widgetsLabel( reel.widget_count ) }
				</Small>
			) : (
				<Flex justify="flex-start">
					<Badge intent="medium">{ widgetsLabel( 0 ) }</Badge>
				</Flex>
			) }
		</VStack>
	);
};

export const Cards = ( {
	reels,
	selected,
	onSelect,
	onOpen,
	onWatch,
	menuFor,
} ) => {
	const columns = useColumns();
	// A finger can't hover, however large the screen is.
	const mouse = useMediaQuery( '(hover: hover)' );
	const touch = useMediaQuery( '(any-pointer: coarse)' );
	const hover = mouse && ! touch;

	return (
		<Grid
			columns={ columns }
			gap={ columns > 2 ? 5 : 4 }
			align="start"
			role="list"
			aria-label={ __( 'Reels', 'productreels' ) }
		>
			{ reels.map( ( reel ) => (
				<div key={ reel.id } role="listitem">
					<Reel
						reel={ reel }
						selected={ selected.includes( reel.id ) }
						always={ selected.length > 0 || ! hover }
						onSelect={ ( on ) => onSelect( reel.id, on ) }
						onOpen={ () => onOpen( reel ) }
						onWatch={ hover ? () => onWatch( reel ) : undefined }
						menu={ menuFor( reel ) }
					/>
				</div>
			) ) }
		</Grid>
	);
};
