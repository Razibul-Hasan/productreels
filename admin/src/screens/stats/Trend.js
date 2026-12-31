/**
 * "Views per day", and with a switch clicks, orders and revenue: one measure
 * at a time, so two scales never share a chart.
 */

import { useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { formatCompact, formatMoney, formatNumber } from '../../format';
import { Box, Say } from '../../ui/kit';
import { Pad, Segment, Segments, VStack, useViewportMatch } from '../../ui/wp';
import { Bars } from './Bars';

/**
 * What the switch offers.
 *
 * @param {boolean} hasWoo   Whether orders and revenue apply.
 * @param {Object}  currency The store's currency.
 * @return {Array<Object>} `{ value, label, none, format, tick, count }`.
 */
const measures = ( hasWoo, currency ) => [
	{
		value: 'views',
		label: __( 'Views', 'productreels' ),
		none: ( days ) =>
			sprintf(
				/* translators: %s: number of days. */ __(
					'No views in the last %s days',
					'productreels'
				),
				days
			),
		format: formatNumber,
		tick: formatCompact,
		count: ( value ) =>
			sprintf(
				/* translators: %s: number of views. */
				_n( '%s view', '%s views', value, 'productreels' ),
				formatNumber( value )
			),
	},
	{
		value: 'clicks',
		label: __( 'Clicks', 'productreels' ),
		none: ( days ) =>
			sprintf(
				/* translators: %s: number of days. */ __(
					'No clicks in the last %s days',
					'productreels'
				),
				days
			),
		format: formatNumber,
		tick: formatCompact,
		count: ( value ) =>
			sprintf(
				/* translators: %s: number of clicks. */
				_n( '%s click', '%s clicks', value, 'productreels' ),
				formatNumber( value )
			),
	},
	...( hasWoo
		? [
				{
					value: 'orders',
					label: __( 'Orders', 'productreels' ),
					none: ( days ) =>
						sprintf(
							/* translators: %s: number of days. */ __(
								'No orders in the last %s days',
								'productreels'
							),
							days
						),
					format: formatNumber,
					tick: formatCompact,
					count: ( value ) =>
						sprintf(
							/* translators: %s: number of orders. */
							_n(
								'%s order',
								'%s orders',
								value,
								'productreels'
							),
							formatNumber( value )
						),
				},
				{
					value: 'revenue',
					label: __( 'Revenue', 'productreels' ),
					none: ( days ) =>
						sprintf(
							/* translators: %s: number of days. */ __(
								'No revenue in the last %s days',
								'productreels'
							),
							days
						),
					format: ( value ) => formatMoney( value, currency ),
					tick: ( value ) =>
						value >= 1000
							? formatCompact( value )
							: formatMoney( value, {
									...currency,
									decimals: 0,
								} ),
					count: ( value ) => formatMoney( value, currency ),
				},
			]
		: [] ),
];

/**
 * @param {Object}  props          Props.
 * @param {Array}   props.series   One entry a day.
 * @param {string}  props.range    The number of days.
 * @param {boolean} props.hasWoo   Whether orders and revenue apply.
 * @param {Object}  props.currency The store's currency.
 * @return {Object} The card.
 */
export const Trend = ( { series, range, hasWoo, currency } ) => {
	const [ picked, setPicked ] = useState( 'views' );
	const row = useViewportMatch( 'small' );
	const large = useViewportMatch( 'large' );
	const wide = useViewportMatch( 'wide' );
	const all = measures( hasWoo, currency );
	const measure = all.find( ( { value } ) => value === picked );
	const any = series.some( ( entry ) => Number( entry[ picked ] ) > 0 );
	const middle = row ? 'middle' : 'small';

	const pick = (
		<Segments
			__next40pxDefaultSize
			isAdaptiveWidth={ row }
			isBlock={ ! row }
			label={ __( 'Measure', 'productreels' ) }
			hideLabelFromVision
			value={ picked }
			onChange={ setPicked }
		>
			{ all.map( ( { value, label } ) => (
				<Segment key={ value } value={ value } label={ label } />
			) ) }
		</Segments>
	);

	return (
		<Box
			title={ sprintf(
				/* translators: %s: a measure, e.g. "Views". */
				__( '%s per day', 'productreels' ),
				measure.label
			) }
			aside={ row && pick }
		>
			<Pad size={ large ? 'large' : 'small' }>
				<VStack spacing={ 4 }>
					{ ! row && pick }
					{ any ? (
						<Bars
							series={ series }
							measure={ measure }
							size={ wide ? 'big' : middle }
						/>
					) : (
						<Say
							title={ measure.none(
								formatNumber( Number( range ) )
							) }
						>
							{ __( 'Try a longer time.', 'productreels' ) }
						</Say>
					) }
				</VStack>
			</Pad>
		</Box>
	);
};
