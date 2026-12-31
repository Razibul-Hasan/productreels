/**
 * What every editor step is made of: a group of settings, and one control
 * for each kind of setting. A control reads and writes one style key, given
 * as a dotted path ("border.radius").
 */

import { createContext, useContext, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Input, Pick, Scale, Select, Toggle } from '../../ui/kit';
import {
	Button,
	ColorIndicator,
	ColorPalette,
	ColorPicker,
	Dropdown,
	Flex,
	Grid,
	Heading,
	Line,
	Pad,
	PanelBody,
	Text,
	VStack,
	useViewportMatch,
} from '../../ui/wp';

/** The stored key for each screen, for settings kept per screen. */
export const RESPONSIVE = {
	size: { desktop: 'size', tablet: 'sizeOnTab', mobile: 'sizeOnMobile' },
	gap: { desktop: 'gap', tablet: 'gapOnTab', mobile: 'gapOnMobile' },
	radius: {
		desktop: 'border.radius',
		tablet: 'border.radiusOnTab',
		mobile: 'border.radiusOnMobile',
	},
};

/**
 * Read a dotted path from the styles.
 *
 * @param {Object} styles The widget styles.
 * @param {string} path   e.g. 'border.radius'.
 * @return {*} The value.
 */
export const read = ( styles, path ) =>
	path
		.split( '.' )
		.reduce(
			( value, key ) =>
				value && typeof value === 'object' ? value[ key ] : undefined,
			styles
		);

const OpenGroup = createContext( null );

/** The group open in each step, for as long as the page is open. */
const lastOpen = {};

/**
 * The groups of one step. One is open at a time: opening another closes it,
 * so a step never grows into a long page.
 *
 * @param {Object} props          Props.
 * @param {string} props.id       What to remember the open one by.
 * @param {string} props.first    The group that starts open, if any.
 * @param {Object} props.children The groups.
 * @return {Object} The groups.
 */
export const Groups = ( { id, first = '', children } ) => {
	const [ open, setOpen ] = useState( lastOpen[ id ] ?? first );
	const choose = ( next ) => {
		lastOpen[ id ] = next;
		setOpen( next );
	};

	return (
		<OpenGroup.Provider value={ { open, choose } }>
			{ children }
		</OpenGroup.Provider>
	);
};

/**
 * A group of settings that opens and closes, inside Groups.
 *
 * @param {Object} props          Props.
 * @param {string} props.id       Its id, unlike any other in the step.
 * @param {string} props.title    Its name.
 * @param {Object} props.icon     An icon after the name.
 * @param {Object} props.children The settings.
 * @return {Object} The group.
 */
export const Group = ( { id, title, icon, children } ) => {
	const { open, choose } = useContext( OpenGroup );

	return (
		<PanelBody
			title={ title }
			icon={ icon }
			opened={ open === id }
			onToggle={ ( next ) => choose( next ? id : '' ) }
		>
			<VStack spacing={ 3 }>{ children }</VStack>
		</PanelBody>
	);
};

// One group of settings that is always open.
export const Section = ( { title, aside, children } ) => (
	<>
		<Line />
		<Pad size="small">
			<VStack spacing={ 3 }>
				{ title && (
					<Flex>
						<Heading level={ 3 } size={ 14 }>
							{ title }
						</Heading>
						{ aside }
					</Flex>
				) }
				{ children }
			</VStack>
		</Pad>
	</>
);

// Two controls side by side.
export const Pair = ( { children } ) => (
	<Grid columns={ 2 } gap={ 3 }>
		{ children }
	</Grid>
);

const swatches = () => [
	{ name: __( 'White', 'productreels' ), color: '#ffffff' },
	{ name: __( 'Ink', 'productreels' ), color: '#141629' },
	{ name: __( 'Blue', 'productreels' ), color: '#3044f2' },
	{ name: __( 'Pink', 'productreels' ), color: '#d8135c' },
	{ name: __( 'Yellow', 'productreels' ), color: '#ffb61e' },
	{ name: __( 'Green', 'productreels' ), color: '#12b28c' },
];

// The short way to write a colour, #rgb or #rgba, in full.
const inFull = ( value ) =>
	/^#[0-9a-f]{3,4}$/i.test( value )
		? value.replace( /[0-9a-f]/gi, '$&$&' )
		: value;

/**
 * How solid a stored colour is, from 0 to 100.
 *
 * @param {string} value The colour.
 * @return {number} The percentage.
 */
const opacityOf = ( value ) =>
	/^#[0-9a-f]{8}$/i.test( value )
		? Math.round( ( parseInt( value.slice( 7 ), 16 ) / 255 ) * 100 )
		: 100;

/**
 * A stored colour in words: "3044F2", "0A0C1A 80%" or "None".
 *
 * @param {string} value The colour.
 * @return {string} The words.
 */
const colourName = ( value ) => {
	const opacity = opacityOf( value );

	if ( ! value || opacity === 0 ) {
		return __( 'None', 'productreels' );
	}

	const code = value.replace( '#', '' ).slice( 0, 6 ).toUpperCase();

	return opacity < 100 ? `${ code } ${ opacity }%` : code;
};

/**
 * Colours whose see-through part is the point of the setting. Every other
 * one stays solid, unless the stored value already has it.
 */
const SEE_THROUGH = [ 'overlayColor', 'cardBgColor', 'playerBgColor' ];

/** The colours picked since the page was opened, newest first. */
const recent = [];
const RECENT_MAX = 6;

const remember = ( value ) => {
	const at = recent.indexOf( value );

	if ( at !== -1 ) {
		recent.splice( at, 1 );
	}

	recent.unshift( value );
	recent.splice( RECENT_MAX );
};

/**
 * One colour: a swatch that opens WordPress's own colour picker.
 *
 * @param {Object}   props             Props.
 * @param {string}   props.label       Its name.
 * @param {string}   props.value       #rrggbb, or #rrggbbaa.
 * @param {boolean}  props.enableAlpha Whether it may be see-through.
 * @param {Function} props.onChange    Called with the new colour.
 * @return {Object} The control.
 */
const Colour = ( { label, value: stored, enableAlpha, onChange } ) => {
	const value = inFull( stored );
	const beside = useViewportMatch( 'large' );
	const opacity = opacityOf( value );

	return (
		<VStack spacing={ 2 }>
			<Text weight={ 500 }>{ label }</Text>
			<Dropdown
				popoverProps={ {
					placement: beside ? 'right-start' : 'bottom',
					shift: true,
				} }
				onToggle={ ( open ) => ! open && value && remember( value ) }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<Grid columns={ 1 }>
						<Button
							variant="outline"
							tone="neutral"
							aria-expanded={ isOpen }
							aria-label={ sprintf(
								/* translators: 1: a colour setting's name, 2: its value, e.g. 3044F2. */
								__( '%1$s: %2$s', 'productreels' ),
								label,
								colourName( value )
							) }
							onClick={ onToggle }
						>
							<Flex justify="flex-start" gap={ 2 }>
								<ColorIndicator colorValue={ value } />
								<Text>{ colourName( value ) }</Text>
							</Flex>
						</Button>
					</Grid>
				) }
				renderContent={ () => (
					// Wide enough for the six suggested colours in one row.
					<Grid templateColumns="228px" gap={ 3 }>
						<ColorPicker
							color={ value }
							enableAlpha={ enableAlpha }
							onChange={ ( next ) =>
								onChange( next.toLowerCase() )
							}
						/>
						<ColorPalette
							aria-label={ __(
								'Suggested colours',
								'productreels'
							) }
							colors={ [
								{
									name: __( 'Suggested', 'productreels' ),
									colors: swatches(),
								},
								...( recent.length
									? [
											{
												name: __(
													'Used just now',
													'productreels'
												),
												colors: recent.map(
													( color ) => ( {
														name: colourName(
															color
														),
														color: enableAlpha
															? color
															: color.slice(
																	0,
																	7
																),
													} )
												),
											},
										]
									: [] ),
							] }
							value={ value.slice( 0, 7 ) }
							disableCustomColors
							clearable={ false }
							onChange={ ( next ) => {
								if ( ! next ) {
									return;
								}

								// A see-through shade stays see-through.
								onChange(
									next.length === 7 &&
										opacity > 0 &&
										opacity < 100
										? next + value.slice( 7 )
										: next
								);
							} }
						/>
					</Grid>
				) }
			/>
		</VStack>
	);
};

/**
 * The controls of one widget's styles.
 *
 * @param {Object}   styles The widget styles.
 * @param {Function} set    Takes a path and a value, or several at once.
 * @return {Object} One function for each kind of control.
 */
export const fieldsFor = ( styles, set ) => ( {
	toggle: ( path, label, help ) => (
		<Toggle
			label={ label }
			help={ help }
			checked={ !! read( styles, path ) }
			onChange={ ( value ) => set( path, value ) }
		/>
	),
	range: ( path, label, options ) => (
		<Scale
			label={ label }
			value={ Number( read( styles, path ) ) || 0 }
			onChange={ ( value ) => set( path, value ) }
			{ ...options }
		/>
	),
	pick: ( path, label, options, rest ) => (
		<Pick
			label={ label }
			options={ options }
			value={ read( styles, path ) }
			onChange={ ( value ) => set( path, value ) }
			{ ...rest }
		/>
	),
	select: ( path, label, options, help ) => (
		<Select
			label={ label }
			help={ help }
			value={ read( styles, path ) }
			options={ options.map( ( [ value, text ] ) => ( {
				value,
				label: text,
			} ) ) }
			onChange={ ( value ) => set( path, value ) }
		/>
	),
	text: ( path, label, rest ) => (
		<Input
			key={ path }
			label={ label }
			value={ read( styles, path ) || '' }
			onChange={ ( value ) => set( path, value ) }
			{ ...rest }
		/>
	),
	colour: ( path, label ) => {
		const value = read( styles, path ) || '';

		return (
			<Colour
				label={ label }
				value={ value }
				enableAlpha={
					SEE_THROUGH.includes( path ) ||
					/^#(?:[0-9a-f]{4}|[0-9a-f]{8})$/i.test( value )
				}
				onChange={ ( next ) => set( path, next ) }
			/>
		);
	},
} );
