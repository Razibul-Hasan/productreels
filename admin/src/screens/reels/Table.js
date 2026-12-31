/**
 * The library as a table: more reels at a glance, sorted by any column.
 */

import { useMemo, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { formatNumber } from '../../format';
import { SOURCE_NAMES, linkCounts, widgetsLabel } from '../../reel-words';
import { ReelThumb } from '../../ui/pictures';
import { DataTable } from '../../ui/table';
import { Badge, Button, Card, Flex, FlexItem, Text, VStack } from '../../ui/wp';

const END = { align: 'end' };

const nameOf = ( reel ) => reel.title || __( 'Untitled reel', 'productreels' );

/**
 * The table.
 *
 * @param {Object}   props          Props.
 * @param {Array}    props.reels    The reels that are loaded.
 * @param {boolean}  props.whole    Whether that is all of them: only then does
 *                                  sorting mean anything.
 * @param {number[]} props.selected The selected ids.
 * @param {Function} props.onChange Called with the selected ids.
 * @param {Function} props.onOpen   Opens a reel.
 * @param {Array}    props.actions  What can be done with a reel.
 * @return {Object} The table.
 */
export const Table = ( {
	reels,
	whole,
	selected,
	onChange,
	onOpen,
	actions,
} ) => {
	const [ view, setView ] = useState( {
		type: 'table',
		page: 1,
		search: '',
		filters: [],
		fields: [ 'title', 'products', 'buttons', 'widgets', 'views' ],
		layout: {
			density: 'compact',
			styles: {
				title: { width: '44%', minWidth: 280 },
				products: END,
				buttons: END,
				widgets: END,
				views: END,
			},
		},
	} );

	const fields = useMemo( () => {
		const plain = {
			filterBy: false,
			enableHiding: false,
			enableGlobalSearch: false,
			enableSorting: whole,
		};
		const number = ( id, label, value ) => ( {
			...plain,
			id,
			label,
			getValue: ( { item } ) => value( item ),
			sort: ( a, b, direction ) =>
				( a - b ) * ( direction === 'asc' ? 1 : -1 ),
			render: ( { item } ) => formatNumber( value( item ) ),
		} );

		return [
			{
				...plain,
				id: 'title',
				label: __( 'Title', 'productreels' ),
				getValue: ( { item } ) => nameOf( item ),
				sort: ( a, b, direction ) =>
					new Intl.Collator(
						document.documentElement.lang || undefined,
						{ sensitivity: 'base', numeric: true }
					).compare( a, b ) * ( direction === 'asc' ? 1 : -1 ),
				render: ( { item } ) => (
					<Flex justify="flex-start" align="flex-start" gap={ 3 }>
						<FlexItem>
							<ReelThumb reel={ item } w={ 30 } h={ 48 } />
						</FlexItem>
						<VStack spacing={ 1 } alignment="topLeft">
							<Button
								variant="unstyled"
								aria-label={ sprintf(
									/* translators: %s: the name of a reel, widget or button. */
									__( 'Edit %s', 'productreels' ),
									nameOf( item )
								) }
								onClick={ () => onOpen( item ) }
							>
								<Text weight={ 600 } size={ 14 } align="start">
									{ nameOf( item ) }
								</Text>
							</Button>
							<Text variant="muted">
								{ SOURCE_NAMES[ item.file?.source ] ||
									__( 'Uploaded video', 'productreels' ) }
							</Text>
						</VStack>
					</Flex>
				),
			},
			number(
				'products',
				__( 'Products', 'productreels' ),
				( item ) => linkCounts( item ).products
			),
			number(
				'buttons',
				__( 'Buttons', 'productreels' ),
				( item ) => linkCounts( item ).buttons
			),
			{
				...number(
					'widgets',
					__( 'Widgets', 'productreels' ),
					( item ) => item.widget_count
				),
				render: ( { item } ) =>
					item.widget_count > 0 ? (
						formatNumber( item.widget_count )
					) : (
						<Badge intent="medium">{ widgetsLabel( 0 ) }</Badge>
					),
			},
			number(
				'views',
				__( 'Views', 'productreels' ),
				( item ) => item.view_count
			),
		];
	}, [ whole, onOpen ] );

	const all = {
		...view,
		sort: whole ? view.sort : undefined,
		perPage: Math.max( 1, reels.length ),
	};
	return (
		<Card.Root>
			<DataTable
				rows={ reels }
				fields={ fields }
				view={ all }
				onChangeView={ setView }
				getItemId={ ( item ) => String( item.id ) }
				actions={ actions }
				selection={ selected.map( String ) }
				onChangeSelection={ ( ids ) => onChange( ids.map( Number ) ) }
			/>
		</Card.Root>
	);
};
