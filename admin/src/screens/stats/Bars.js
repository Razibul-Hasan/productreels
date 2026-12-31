/**
 * One bar a day, drawn as an SVG: one measure, one scale, three grid lines,
 * and only the best day labelled. Move the mouse, or use the arrow keys, to
 * read any other day. The same numbers follow as a table for screen readers.
 */

import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { BLUE, INK, MUTED, Picture, T } from '../../ui/art';
import { G, Path, Rect, VisuallyHidden } from '../../ui/wp';
import { formatDay } from './ranges';

/** Drawing widths: it scales with the card, so the text stays readable. */
const WIDTHS = { small: 420, middle: 780, big: 1180 };
/** Room for the numbers on the left, the best day's label and the days. */
const LEFT = 58;
const RIGHT = 8;
const TOP = 26;
const BOTTOM = 32;
const THICKEST = 34;
const LABELS = { small: 4, middle: 6, big: 8 };
const TIP = 150;

/**
 * A round top for the scale whose half is a round number too.
 *
 * @param {number} max The largest value.
 * @return {number} The top.
 */
const roundTop = ( max ) => {
	if ( max <= 4 ) {
		return 4;
	}

	const power = Math.pow( 10, Math.floor( Math.log10( max ) ) );

	return (
		[ 0.4, 0.8, 1.2, 1.6, 2, 3, 4, 6, 8, 12 ]
			.map( ( step ) => Math.round( step * power ) )
			.find( ( top ) => top >= max && top % 2 === 0 ) || 12 * power
	);
};

const between = ( value, min, max ) => Math.max( min, Math.min( max, value ) );

/**
 * @param {Object} props         Props.
 * @param {Array}  props.series  One entry a day: `day` and the measures.
 * @param {Object} props.measure `{ value, label, format, tick, count }`.
 * @param {string} props.size    "small", "middle" or "big".
 * @return {Object} The chart.
 */
export const Bars = ( { series, measure, size } ) => {
	const [ at, setAt ] = useState( null );
	const values = series.map(
		( entry ) => Number( entry[ measure.value ] ) || 0
	);
	const width = WIDTHS[ size ];
	const height = size === 'small' ? 260 : 280;
	const plotWidth = width - LEFT - RIGHT;
	const plotHeight = height - TOP - BOTTOM;
	const last = series.length - 1;
	const slot = plotWidth / series.length;
	const bar = between( slot - Math.max( 2, slot * 0.28 ), 2, THICKEST );
	const top = roundTop( Math.max( ...values ) );
	const best = values.indexOf( Math.max( ...values ) );

	const x = ( index ) => LEFT + slot * index + ( slot - bar ) / 2;
	const y = ( value ) => TOP + plotHeight - ( value / top ) * plotHeight;

	// Round at the top, square on the line.
	const shape = ( index ) => {
		const value = values[ index ];

		if ( ! value ) {
			return '';
		}

		const r = Math.min( 4, bar / 2, ( value / top ) * plotHeight );

		return [
			`M${ x( index ) } ${ y( 0 ) }`,
			`V${ y( value ) + r }`,
			`q0 ${ -r } ${ r } ${ -r }`,
			`h${ bar - 2 * r }`,
			`q${ r } 0 ${ r } ${ r }`,
			`V${ y( 0 ) }Z`,
		].join( '' );
	};

	// The first and the last day, and some in between that don't collide.
	const every = Math.ceil( series.length / LABELS[ size ] );
	const labelled = ( index ) =>
		index % every === 0 &&
		( last - index >= every * 0.6 || index === last );

	const point = ( event ) => {
		const box = event.currentTarget.getBoundingClientRect();
		const across = ( ( event.clientX - box.left ) / box.width ) * width;

		setAt( between( Math.floor( ( across - LEFT ) / slot ), 0, last ) );
	};

	const step = ( event ) => {
		const by = { ArrowLeft: -1, ArrowRight: 1 }[ event.key ];

		if ( ! by ) {
			return;
		}

		event.preventDefault();
		setAt( between( ( at ?? ( by > 0 ? -1 : last + 1 ) ) + by, 0, last ) );
	};

	const leave = () => setAt( null );
	const read = at !== null && at <= last;
	const tip = read
		? between( x( at ) + bar / 2 - TIP / 2, LEFT, width - RIGHT - TIP )
		: 0;

	return (
		<>
			<Picture
				viewBox={ `0 0 ${ width } ${ height }` }
				width="100%"
				role="img"
				tabIndex={ 0 }
				aria-label={ sprintf(
					/* translators: 1: a measure, e.g. "Views"; 2: a date; 3: a number, e.g. "120 views". */
					__(
						'%1$s for each day. The best day was %2$s with %3$s.',
						'productreels'
					),
					measure.label,
					formatDay( series[ best ].day ),
					measure.count( values[ best ] )
				) }
				onMouseMove={ point }
				onMouseLeave={ leave }
				onBlur={ leave }
				onKeyDown={ step }
			>
				{ [ 0, top / 2, top ].map( ( value ) => (
					<G key={ value }>
						<Rect
							x={ LEFT }
							y={ y( value ) }
							width={ plotWidth }
							height="1"
							fill={ value ? '#e8eaf1' : '#c3c8d8' }
						/>
						<T
							x={ LEFT - 12 }
							y={ y( value ) + 4 }
							size={ 13 }
							fill={ MUTED }
							anchor="end"
						>
							{ measure.tick( value ) }
						</T>
					</G>
				) ) }

				{ series.map( ( entry, index ) => (
					<G key={ entry.day }>
						<Path
							d={ shape( index ) }
							fill={ BLUE }
							fillOpacity={ read && at !== index ? 0.4 : 1 }
						/>
						{ labelled( index ) && (
							<T
								x={ index ? x( index ) + bar / 2 : LEFT }
								y={ height - 10 }
								size={ 13 }
								fill={ MUTED }
								anchor={ index ? 'middle' : 'start' }
							>
								{ formatDay( entry.day ) }
							</T>
						) }
					</G>
				) ) }

				{ ! read && (
					<T
						x={ Math.min( width - 34, x( best ) + bar / 2 ) }
						y={ y( values[ best ] ) - 8 }
						size={ 13 }
						weight={ 600 }
						anchor="middle"
					>
						{ measure.format( values[ best ] ) }
					</T>
				) }

				{ read && (
					<G>
						<Rect
							x={ tip }
							y="0"
							width={ TIP }
							height="50"
							rx="10"
							fill={ INK }
						/>
						<T x={ tip + 14 } y={ 20 } size={ 13 } fill="#c9cde0">
							{ formatDay( series[ at ].day ) }
						</T>
						<T
							x={ tip + 14 }
							y={ 39 }
							size={ 14 }
							weight={ 600 }
							fill="#ffffff"
						>
							{ measure.count( values[ at ] ) }
						</T>
					</G>
				) }
			</Picture>

			<VisuallyHidden>
				<table>
					<caption>
						{ sprintf(
							/* translators: %s: a measure, e.g. "Views". */
							__( '%s per day', 'productreels' ),
							measure.label
						) }
					</caption>
					<thead>
						<tr>
							<th scope="col">{ __( 'Day', 'productreels' ) }</th>
							<th scope="col">{ measure.label }</th>
						</tr>
					</thead>
					<tbody>
						{ series.map( ( entry, index ) => (
							<tr key={ entry.day }>
								<th scope="row">{ formatDay( entry.day ) }</th>
								<td>{ measure.format( values[ index ] ) }</td>
							</tr>
						) ) }
					</tbody>
				</table>
			</VisuallyHidden>
		</>
	);
};
