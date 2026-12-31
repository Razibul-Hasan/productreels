/**
 * The widget's reels, in the order shoppers see them. A row moves by its
 * grip: drag it, or press Space or Enter on it and use the arrow keys. Every
 * move is said aloud: "Weekend look moved to position 2 of 5."
 */

import { useEffect, useRef } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { close, dragHandle, play } from '@wordpress/icons';
import {
	DndContext,
	KeyboardSensor,
	MouseSensor,
	TouchSensor,
	closestCenter,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import {
	SortableContext,
	arrayMove,
	sortableKeyboardCoordinates,
	useSortable,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { formatNumber } from '../../format';
import { sells } from '../../reel-words';
import { ReelThumb } from '../../ui/pictures';
import {
	Card,
	Flex,
	FlexBlock,
	FlexItem,
	IconButton,
	Pad,
	Text,
	VStack,
	motion,
} from '../../ui/wp';
import { oneLine } from '../../ui/one-line';

const nameOf = ( reel ) => reel.title || __( 'Untitled reel', 'productreels' );

const Row = ( { reel, onWatch, onRemove } ) => {
	const {
		attributes,
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		isDragging,
		isSorting,
	} = useSortable( { id: reel.id } );
	const name = nameOf( reel );

	return (
		<motion.div
			ref={ setNodeRef }
			role="listitem"
			initial={ false }
			animate={ { y: transform?.y || 0, zIndex: isDragging ? 1 : 0 } }
			// The lifted row follows the pointer; the others make room. After
			// the drop everything is already where it belongs.
			transition={ {
				duration: isSorting && ! isDragging ? 0.18 : 0,
			} }
		>
			<Card.Root>
				<Pad size="xSmall">
					<Flex gap={ 1 }>
						<IconButton
							ref={ setActivatorNodeRef }
							size="small"
							variant={ isDragging ? 'solid' : 'minimal' }
							tone="neutral"
							icon={ dragHandle }
							label={ sprintf(
								/* translators: %s: reel title. */
								__( 'Reorder %s', 'productreels' ),
								name
							) }
							{ ...attributes }
							{ ...listeners }
						/>
						<FlexItem>
							<ReelThumb reel={ reel } w={ 24 } h={ 36 } />
						</FlexItem>
						<FlexBlock>
							<Pad
								size={ {
									blockStart: 'none',
									blockEnd: 'none',
									inlineStart: 'xSmall',
									inlineEnd: 'none',
								} }
							>
								<VStack spacing={ 0 }>
									<Text weight={ 600 } { ...oneLine }>
										{ name }
									</Text>
									<Text variant="muted" { ...oneLine }>
										{ sells( reel ) }
									</Text>
								</VStack>
							</Pad>
						</FlexBlock>
						<IconButton
							size="small"
							variant="minimal"
							tone="neutral"
							icon={ play }
							label={ sprintf(
								/* translators: %s: reel title. */
								__( 'Watch %s', 'productreels' ),
								name
							) }
							onClick={ () => onWatch( reel.id ) }
						/>
						<IconButton
							size="small"
							variant="minimal"
							tone="neutral"
							icon={ close }
							data-remove
							label={ sprintf(
								/* translators: %s: reel title. */
								__(
									'Remove %s from this widget',
									'productreels'
								),
								name
							) }
							onClick={ () => onRemove( reel.id ) }
						/>
					</Flex>
				</Pad>
			</Card.Root>
		</motion.div>
	);
};

/**
 * The list.
 *
 * @param {Object}   props          Props.
 * @param {Array}    props.reels    The reels, in order.
 * @param {Function} props.onChange Gets the reels in a new order, or fewer.
 * @param {Function} props.onWatch  Opens one in the preview.
 * @param {Function} props.onEmpty  Called when the last one was removed.
 * @return {Object} The list.
 */
export const ReelRows = ( { reels, onChange, onWatch, onEmpty } ) => {
	const list = useRef( null );
	const removed = useRef( null );
	const ids = reels.map( ( reel ) => reel.id );
	const sensors = useSensors(
		useSensor( MouseSensor, { activationConstraint: { distance: 4 } } ),
		// A short hold, so a finger can still scroll the panel.
		useSensor( TouchSensor, {
			activationConstraint: { delay: 180, tolerance: 6 },
		} ),
		useSensor( KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		} )
	);

	// After a remove, focus stays in the list: the row that took its place,
	// or the one above.
	useEffect( () => {
		const index = removed.current;

		if ( index === null ) {
			return;
		}

		removed.current = null;

		const buttons = list.current?.querySelectorAll( '[data-remove]' );

		if ( buttons?.length ) {
			buttons[ Math.min( index, buttons.length - 1 ) ].focus();
		}
	}, [ reels ] );

	const remove = ( id ) => {
		removed.current = ids.indexOf( id );
		onChange( reels.filter( ( reel ) => reel.id !== id ) );

		if ( reels.length === 1 ) {
			onEmpty();
		}
	};

	const title = ( id ) =>
		nameOf( reels.find( ( reel ) => reel.id === id ) || {} );
	const position = ( id ) => ids.indexOf( id ) + 1;

	// "Over" is reported on every frame, the lifted reel itself first; only a
	// new position is worth saying.
	const lastOver = useRef( null );
	const announcements = {
		onDragStart: ( { active } ) => {
			lastOver.current = active.id;

			return sprintf(
				/* translators: 1: reel title, 2: its position, 3: how many reels. */
				__(
					'Picked up %1$s, position %2$d of %3$d. Use the arrow keys to move it, Space to drop it, Escape to cancel.',
					'productreels'
				),
				title( active.id ),
				position( active.id ),
				ids.length
			);
		},
		onDragOver: ( { active, over } ) => {
			if ( ! over || over.id === lastOver.current ) {
				return undefined;
			}

			lastOver.current = over.id;

			return sprintf(
				/* translators: 1: reel title, 2: its new position, 3: how many reels. */
				__( '%1$s moved to position %2$d of %3$d.', 'productreels' ),
				title( active.id ),
				position( over.id ),
				ids.length
			);
		},
		onDragEnd: ( { active, over } ) =>
			sprintf(
				/* translators: 1: reel title, 2: its position, 3: how many reels. */
				__( '%1$s dropped at position %2$d of %3$d.', 'productreels' ),
				title( active.id ),
				position( over ? over.id : active.id ),
				ids.length
			),
		onDragCancel: ( { active } ) =>
			sprintf(
				/* translators: 1: reel title, 2: its position, 3: how many reels. */
				__(
					'Moving %1$s was cancelled. It is back at position %2$d of %3$d.',
					'productreels'
				),
				title( active.id ),
				position( active.id ),
				ids.length
			),
	};

	return (
		<DndContext
			sensors={ sensors }
			collisionDetection={ closestCenter }
			onDragEnd={ ( { active, over } ) => {
				if ( over && active.id !== over.id ) {
					onChange(
						arrayMove(
							reels,
							ids.indexOf( active.id ),
							ids.indexOf( over.id )
						)
					);
				}
			} }
			accessibility={ {
				announcements,
				screenReaderInstructions: {
					draggable: __(
						'To reorder, press Space or Enter on the grip, move the reel with the arrow keys, and press Space to drop it. Escape cancels.',
						'productreels'
					),
				},
			} }
		>
			<SortableContext
				items={ ids }
				strategy={ verticalListSortingStrategy }
			>
				<VStack
					ref={ list }
					spacing={ 1 }
					role="list"
					aria-label={ sprintf(
						/* translators: %s: number of reels. */
						_n(
							'%s reel in this widget',
							'%s reels in this widget',
							ids.length,
							'productreels'
						),
						formatNumber( ids.length )
					) }
				>
					{ reels.map( ( reel ) => (
						<Row
							key={ reel.id }
							reel={ reel }
							onWatch={ onWatch }
							onRemove={ remove }
						/>
					) ) }
				</VStack>
			</SortableContext>
		</DndContext>
	);
};
