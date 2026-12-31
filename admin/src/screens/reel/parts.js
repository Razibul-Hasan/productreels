/**
 * What the reel dialog's parts have in common: a numbered heading that says
 * whether the part is done, and rows that can be reordered and removed.
 */

import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { arrowDown, arrowUp } from '@wordpress/icons';
import { Tone } from '../../ui/kit';
import { Marker } from '../../ui/pictures';
import {
	Badge,
	Card,
	CollapsibleCard,
	Flex,
	FlexBlock,
	FlexItem,
	Heading,
	Icon,
	IconButton,
	Pad,
	Surface,
	Text,
	VStack,
	useReducedMotion,
} from '../../ui/wp';
import { oneLine } from '../../ui/one-line';

/** How long a part takes to unfold, in milliseconds. */
const UNFOLDS = 250;

/** A part's status, always as a word: colour alone says nothing to some. */
const STATUS = {
	done: { label: __( 'Done', 'productreels' ), intent: 'stable' },
	busy: { label: __( 'Uploading', 'productreels' ), intent: 'informational' },
	needed: { label: __( 'Required', 'productreels' ), intent: 'medium' },
};

/**
 * One part of the form.
 *
 * @param {Object} props          Props.
 * @param {number} props.n        Its number.
 * @param {string} props.title    Its name.
 * @param {string} props.text     One line about it.
 * @param {string} props.status   A key of STATUS.
 * @param {Object} props.children The controls.
 * @return {Object} The part.
 */
export const Part = ( { n, title, text, status, children } ) => (
	<VStack spacing={ 3 } role="group" aria-label={ title }>
		<Flex align="flex-start" gap={ 3 }>
			<FlexItem>
				<Marker n={ n } state={ status === 'done' ? 'done' : 'now' } />
			</FlexItem>
			<FlexBlock>
				<VStack spacing={ 0 }>
					<Heading level={ 3 } size={ 16 } lineHeight="28px">
						{ title }
					</Heading>
					<Text variant="muted" lineHeight="1.5">
						{ text }
					</Text>
				</VStack>
			</FlexBlock>
			<FlexItem>
				<Badge intent={ STATUS[ status ].intent }>
					{ STATUS[ status ].label }
				</Badge>
			</FlexItem>
		</Flex>
		{ children }
	</VStack>
);

/**
 * What nobody has to look at: one line until it is opened.
 *
 * What is in it loads the first time it opens, and stays from then on. It
 * opens at the end of the form, so it also moves up to where it can be seen.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.title    Its name.
 * @param {string}   props.text     What it is now, or what it is for, if known.
 * @param {boolean}  props.open     Whether it is open.
 * @param {Function} props.onOpen   Called with whether it should be.
 * @param {Object}   props.children What is in it.
 * @return {Object} The part.
 */
export const Fold = ( { title, text, open, onOpen, children } ) => {
	const [ used, setUsed ] = useState( open );
	const root = useRef( null );
	const still = useReducedMotion();

	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}

		setUsed( true );

		// Once it has its full height.
		const timer = setTimeout(
			() =>
				root.current?.scrollIntoView( {
					block: 'start',
					behavior: still ? 'auto' : 'smooth',
				} ),
			still ? 0 : UNFOLDS
		);

		return () => clearTimeout( timer );
	}, [ open, still ] );

	return (
		<CollapsibleCard.Root
			ref={ root }
			open={ open }
			onOpenChange={ onOpen }
		>
			<CollapsibleCard.Header>
				<Card.Title>{ title }</Card.Title>
				{ text && (
					<CollapsibleCard.HeaderDescription>
						{ text }
					</CollapsibleCard.HeaderDescription>
				) }
			</CollapsibleCard.Header>
			<CollapsibleCard.Content>
				{ used && <VStack spacing={ 4 }>{ children }</VStack> }
			</CollapsibleCard.Content>
		</CollapsibleCard.Root>
	);
};

/**
 * Rows with a picture, a name and buttons.
 *
 * Focus stays with what was pressed: on the same arrow after a move (or its
 * partner once the row reaches an end), on the next row after a removal.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.label    What the list is of.
 * @param {Array}    props.items    `{ key, name, picture, icon, text, below,
 *                                  fixed, extra, remove }`: `fixed` rows can't
 *                                  move, `extra` is one more button and
 *                                  `remove` the last one, each `{ icon, label }`.
 * @param {Function} props.onMove   Gets the old and the new place.
 * @param {Function} props.onRemove Gets the place.
 * @return {Object} The rows.
 */
export const Rows = ( { label, items, onMove, onRemove } ) => {
	const buttons = useRef( {} );
	const wanted = useRef( [] );

	useEffect( () => {
		const node = wanted.current
			.map( ( id ) => buttons.current[ id ] )
			.find(
				( button ) =>
					button &&
					! button.disabled &&
					button.getAttribute( 'aria-disabled' ) !== 'true'
			);

		wanted.current = [];
		node?.focus();
	}, [ items ] );

	const button = ( id, icon, name, rest ) => (
		<IconButton
			key={ id }
			ref={ ( node ) => {
				buttons.current[ id ] = node;
			} }
			size="small"
			variant="minimal"
			tone="neutral"
			icon={ icon }
			label={ name }
			{ ...rest }
		/>
	);

	const move = ( item, from, to ) => {
		const names = to < from ? [ 'up', 'down' ] : [ 'down', 'up' ];

		wanted.current = names.map( ( name ) => `${ item.key }:${ name }` );
		onMove( from, to );
	};

	const remove = ( index ) => {
		const next = items[ index + 1 ] || items[ index - 1 ];

		wanted.current = next ? [ `${ next.key }:remove` ] : [];
		onRemove( index );
	};

	return (
		<VStack spacing={ 2 } role="list" aria-label={ label }>
			{ items.map( ( item, index ) => (
				<Card.Root key={ item.key } role="listitem">
					<Pad size="xSmall">
						<VStack spacing={ 2 }>
							<Flex gap={ 3 }>
								<FlexItem>
									{ item.picture || (
										<Tone of="tint">
											<Surface isBorderless size="none">
												<Pad size="xSmall">
													<Flex>
														<Icon
															icon={ item.icon }
														/>
													</Flex>
												</Pad>
											</Surface>
										</Tone>
									) }
								</FlexItem>
								<FlexBlock>
									<VStack spacing={ 0 }>
										<Text
											weight={ 600 }
											{ ...oneLine }
											title={ item.name }
										>
											{ item.name }
										</Text>
										<Text variant="muted" lineHeight="1.45">
											{ item.text }
										</Text>
									</VStack>
								</FlexBlock>
								<FlexItem>
									<Flex gap={ 0 }>
										{ items.length > 1 && (
											<>
												{ button(
													`${ item.key }:up`,
													arrowUp,
													sprintf(
														/* translators: %s: a video, product or button. */
														__(
															'Move up: %s',
															'productreels'
														),
														item.name
													),
													{
														disabled:
															item.fixed ||
															index === 0,
														onClick: () =>
															move(
																item,
																index,
																index - 1
															),
													}
												) }
												{ button(
													`${ item.key }:down`,
													arrowDown,
													sprintf(
														/* translators: %s: a video, product or button. */
														__(
															'Move down: %s',
															'productreels'
														),
														item.name
													),
													{
														disabled:
															item.fixed ||
															index ===
																items.length -
																	1 ||
															items[ index + 1 ]
																.fixed,
														onClick: () =>
															move(
																item,
																index,
																index + 1
															),
													}
												) }
											</>
										) }
										{ item.extra &&
											button(
												`${ item.key }:extra`,
												item.extra.icon,
												item.extra.label,
												{ onClick: item.extra.onClick }
											) }
										{ button(
											`${ item.key }:remove`,
											item.remove.icon,
											item.remove.label,
											{ onClick: () => remove( index ) }
										) }
									</Flex>
								</FlexItem>
							</Flex>
							{ item.below }
						</VStack>
					</Pad>
				</Card.Root>
			) ) }
		</VStack>
	);
};
