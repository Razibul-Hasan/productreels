/**
 * The plugin's own look, built only from WordPress components: white cards
 * on grey-blue, dark pills and a dark preview. Screens are put together from
 * these blocks, so a card, a field or a bar looks the same everywhere.
 */

import { Fragment, useId, useRef, useState } from '@wordpress/element';
import { __, isRTL, sprintf } from '@wordpress/i18n';
import { copy as copyIcon, moreHorizontal } from '@wordpress/icons';
import {
	Badge,
	Button,
	Card,
	Circle,
	Field,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	Heading,
	Icon,
	IconButton,
	Line,
	Menu,
	Notice,
	NumberControl,
	Pad,
	RangeControl,
	SVG,
	Segment,
	Segments,
	SelectControl,
	Skeleton,
	Suffix,
	Surface,
	Switch,
	Text,
	TextControl,
	TextareaControl,
	ThemeProvider,
	VStack,
	useViewportMatch,
} from './wp';
import { BLUE, DARK, INK } from './art';

export { BLUE, DARK, INK };

/** A part of the screen in another colour. */
const TONES = {
	tint: '#d9e0ff',
	dark: DARK,
	raised: '#22274a',
	bezel: '#05060f',
	ink: INK,
	red: '#fbdcd8',
	white: '#ffffff',
};

/**
 * Colour or round off everything inside.
 *
 * @param {Object}  props          Props.
 * @param {string}  props.of       "tint" is a chosen item, "dark" the preview, "red" a warning.
 * @param {boolean} props.pill     Fully round buttons.
 * @param {string}  props.radius   A corner preset, when not a pill.
 * @param {Object}  props.children What to colour.
 * @return {Object} The part.
 */
export const Tone = ( { of, pill, radius, children } ) => (
	<ThemeProvider
		color={ TONES[ of ] ? { background: TONES[ of ] } : undefined }
		cornerRadius={ radius || ( pill ? 'pronounced' : undefined ) }
	>
		{ children }
	</ThemeProvider>
);

// Edge to edge with square corners: the top bar, the step rail, the panels.
export const Sheet = ( props ) => (
	<Surface isBorderless isRounded={ false } size="none" { ...props } />
);

// A column that fills the height: a top, a middle that takes the rest, a bottom.
export const Column = ( { top, bottom, children } ) => (
	<Flex
		direction="column"
		gap={ 0 }
		expanded
		justify="flex-start"
		align="stretch"
	>
		{ top && <FlexItem>{ top }</FlexItem> }
		<FlexBlock>{ children }</FlexBlock>
		{ bottom && <FlexItem>{ bottom }</FlexItem> }
	</Flex>
);

// A small grey label with an icon.
export const Small = ( { icon, children, ...rest } ) => (
	<Flex justify="flex-start" gap={ 1 } expanded={ false }>
		{ icon && <Icon icon={ icon } size={ 20 } /> }
		<Text variant="muted" truncate numberOfLines={ 1 } { ...rest }>
			{ children }
		</Text>
	</Flex>
);

/**
 * The top of a screen. One row on a big screen; the search moves under it on
 * a tablet, and the buttons too on a phone.
 *
 * @param {Object}        props          Props.
 * @param {string}        props.title    The screen's name.
 * @param {number|string} props.count    A number beside the name.
 * @param {string}        props.text     One line about the screen.
 * @param {Object}        props.back     A back button before the name.
 * @param {Object}        props.find     The search field.
 * @param {Object}        props.children The buttons.
 * @return {Object} The header.
 */
export const Title = ( { title, count, text, back, find, children } ) => {
	const wide = useViewportMatch( 'xlarge' );
	const row = useViewportMatch( 'small' );

	const head = (
		<Flex
			direction={ row ? 'row' : 'column' }
			align={ row ? 'flex-end' : 'stretch' }
			gap={ row ? 5 : 4 }
		>
			<FlexBlock>
				<Flex justify="flex-start" align="flex-start" gap={ 3 }>
					{ back }
					<FlexBlock>
						<VStack spacing={ 1 }>
							<Flex justify="flex-start" gap={ 2 }>
								<Heading level={ 1 } size={ 28 } weight={ 600 }>
									{ title }
								</Heading>
								{ count !== undefined && count !== null && (
									<Badge intent="none">
										{ String( count ) }
									</Badge>
								) }
							</Flex>
							{ text && (
								<Text
									variant="muted"
									size={ 14 }
									lineHeight="1.5"
								>
									{ text }
								</Text>
							) }
						</VStack>
					</FlexBlock>
				</Flex>
			</FlexBlock>
			{ ( children || ( wide && find ) ) && (
				<FlexItem>
					<Flex gap={ 3 } justify="flex-start" wrap>
						{ wide && find && <FlexItem>{ find }</FlexItem> }
						{ children }
					</Flex>
				</FlexItem>
			) }
		</Flex>
	);

	return ! wide && find ? (
		<VStack spacing={ 4 }>
			{ head }
			{ find }
		</VStack>
	) : (
		head
	);
};

/**
 * One white strip of numbers.
 *
 * @param {Object} props       Props.
 * @param {Array}  props.items Rows of [ icon, label, value, hint ].
 * @return {Object} The strip.
 */
export const Numbers = ( { items } ) => {
	const row = useViewportMatch( 'medium' );
	const big = useViewportMatch( 'wide' );

	const one = ( [ icon, label, value, hint ], edges ) => (
		<Surface key={ label } isBorderless isRounded={ false } { ...edges }>
			<Pad size="medium">
				<VStack spacing={ 1 }>
					<Small icon={ icon }>{ label }</Small>
					<Heading level={ 2 } size={ big ? 30 : 24 } weight={ 500 }>
						{ value }
					</Heading>
					<Text variant="muted" lineHeight="1.45">
						{ hint }
					</Text>
				</VStack>
			</Pad>
		</Surface>
	);

	// An odd number of boxes: the first one gets the whole width on a phone.
	const odd = ! row && items.length % 2 === 1;
	const rest = odd ? items.slice( 1 ) : items;
	const count = rest.length;

	return (
		<Card.Root>
			{ odd && one( items[ 0 ], { borderBottom: true } ) }
			<Grid columns={ row ? count : 2 } gap={ 0 }>
				{ rest.map( ( item, index ) =>
					one( item, {
						// Between two boxes, whichever way they run.
						[ isRTL() ? 'borderLeft' : 'borderRight' ]: row
							? index < count - 1
							: index % 2 === 0,
						borderBottom: ! row && index < count - 2,
					} )
				) }
			</Grid>
		</Card.Root>
	);
};

/**
 * A list that fits any width: picture, name, numbers, buttons. On a phone the
 * numbers become one line of text.
 *
 * @param {Object} props      Props.
 * @param {Array}  props.rows `{ id, picture, title, text, short, figures, end }`,
 *                            with figures as [ label, value ].
 * @return {Object} The list.
 */
export const Lines = ( { rows } ) => {
	const row = useViewportMatch( 'medium' );

	const columns = ( { picture, figures, end } ) =>
		[
			picture ? 'max-content' : '',
			'minmax(0, 1fr)',
			row
				? `repeat(${ figures.length }, minmax(64px, max-content))`
				: 'max-content',
			end && row ? 'max-content' : '',
		]
			.filter( Boolean )
			.join( ' ' );

	const figure = ( [ label, value ] ) => (
		<VStack key={ label } spacing={ 0 }>
			<Text align="end" weight={ 600 } size={ 15 }>
				{ value }
			</Text>
			<Text align="end" variant="muted" size={ 12 }>
				{ label }
			</Text>
		</VStack>
	);

	return (
		<VStack spacing={ 0 }>
			{ rows.map( ( item, index ) => (
				<Fragment key={ item.id }>
					{ index > 0 && <Line /> }
					<Pad
						size={
							row
								? {
										blockStart: 'small',
										blockEnd: 'small',
										inlineStart: 'medium',
										inlineEnd: 'medium',
									}
								: 'small'
						}
					>
						<Grid
							templateColumns={ columns( item ) }
							gap={ row ? 5 : 3 }
							align="center"
						>
							{ item.picture }
							<VStack spacing={ 1 }>
								<Text weight={ 600 } size={ 14 }>
									{ item.title }
								</Text>
								{ item.text }
								{ ! row && item.short && (
									<Text variant="muted" lineHeight="1.45">
										{ item.short }
									</Text>
								) }
							</VStack>
							{ row
								? item.figures.map( figure )
								: item.end || figure( item.figures[ 0 ] ) }
							{ row && item.end }
						</Grid>
					</Pad>
				</Fragment>
			) ) }
		</VStack>
	);
};

// A white card with a heading row.
export const Box = ( { title, text, aside, children } ) => {
	const row = useViewportMatch( 'small' );

	return (
		<Card.Root>
			<Sheet borderBottom>
				<Pad size="medium">
					<Flex
						wrap={ row }
						direction={ row ? 'row' : 'column' }
						align={ row ? 'center' : 'stretch' }
						gap={ 3 }
					>
						<FlexBlock>
							<VStack spacing={ 1 }>
								<Heading level={ 2 } size={ 16 }>
									{ title }
								</Heading>
								{ text && (
									<Text variant="muted">{ text }</Text>
								) }
							</VStack>
						</FlexBlock>
						{ aside && <FlexItem>{ aside }</FlexItem> }
					</Flex>
				</Pad>
			</Sheet>
			{ children }
		</Card.Root>
	);
};

// Grey shapes where things are about to appear.
export const Waiting = ( { columns, rows, n, label } ) => (
	<Grid
		columns={ columns }
		templateRows={ rows }
		gap={ 4 }
		role="status"
		aria-label={ label || __( 'Loading…', 'productreels' ) }
	>
		{ Array.from( { length: n }, ( _, index ) => (
			<Skeleton key={ index } />
		) ) }
	</Grid>
);

// Text on the left, a switch on the right.
export const Toggle = ( {
	label,
	help,
	checked,
	onChange,
	size = 13,
	disabled,
} ) => (
	<Field.Root disabled={ disabled }>
		<Flex align="flex-start" gap={ 4 }>
			<FlexBlock>
				<VStack spacing={ 1 }>
					<Field.Label variant="plain">
						<Text size={ size } weight={ 500 }>
							{ label }
						</Text>
					</Field.Label>
					{ help && <Field.Description>{ help }</Field.Description> }
				</VStack>
			</FlexBlock>
			<FlexItem>
				<Switch
					checked={ checked }
					disabled={ disabled }
					onCheckedChange={ onChange }
				/>
			</FlexItem>
		</Flex>
	</Field.Root>
);

// A control with its name above it and its help below.
export const Named = ( { label, help, helpId, aside, gap = 2, children } ) => (
	<VStack spacing={ gap }>
		{ ( label || aside ) && (
			<Flex>
				<Text weight={ 500 }>{ label }</Text>
				{ aside }
			</Flex>
		) }
		{ children }
		{ help && (
			<Text id={ helpId } variant="muted" lineHeight="1.45">
				{ help }
			</Text>
		) }
	</VStack>
);

const useHelp = ( help ) => {
	const id = useId();

	return help ? { helpId: id, 'aria-describedby': id } : {};
};

// With `error`, what is wrong shows under the field and is read out with it.
export const Input = ( { label, help, error, ...rest } ) => {
	const { helpId } = useHelp( help );
	const errorId = useId();
	const described = [ error && errorId, helpId ].filter( Boolean );

	return (
		<Named label={ label } help={ help } helpId={ helpId }>
			<TextControl
				__next40pxDefaultSize
				label={ label }
				hideLabelFromVision
				aria-invalid={ error ? true : undefined }
				aria-describedby={ described.join( ' ' ) || undefined }
				{ ...rest }
			/>
			{ error && (
				<Say id={ errorId } intent="error" role="alert">
					{ error }
				</Say>
			) }
		</Named>
	);
};

export const Area = ( { label, help, ...rest } ) => {
	const { helpId, ...described } = useHelp( help );

	return (
		<Named label={ label } help={ help } helpId={ helpId }>
			<TextareaControl
				label={ label }
				hideLabelFromVision
				{ ...described }
				{ ...rest }
			/>
		</Named>
	);
};

export const Select = ( { label, help, ...rest } ) => {
	const { helpId, ...described } = useHelp( help );

	return (
		<Named label={ label } help={ help } helpId={ helpId }>
			<SelectControl
				__next40pxDefaultSize
				label={ label }
				hideLabelFromVision
				{ ...described }
				{ ...rest }
			/>
		</Named>
	);
};

/**
 * A few choices side by side.
 *
 * @param {Object}  props          Props, passed on to the control.
 * @param {string}  props.label    Its name.
 * @param {string}  props.help     The text below it.
 * @param {boolean} props.quiet    Keep the name for screen readers only.
 * @param {boolean} props.inline   The name goes beside it, for short choices.
 * @param {Array}   props.options  Rows of [ value, text ].
 * @param {Object}  props.children Ready-made options instead.
 * @return {Object} The control.
 */
export const Pick = ( {
	label,
	help,
	quiet,
	inline,
	options,
	children,
	...rest
} ) => {
	const { helpId, ...described } = useHelp( help );
	const choices = (
		<Segments
			__next40pxDefaultSize
			isBlock
			label={ label }
			hideLabelFromVision
			{ ...described }
			{ ...rest }
		>
			{ children ||
				options.map( ( [ value, text ] ) => (
					<Segment key={ value } value={ value } label={ text } />
				) ) }
		</Segments>
	);

	return (
		<Named
			label={ quiet ? '' : label }
			help={ help }
			helpId={ helpId }
			aside={ inline && <Grid templateColumns="200px">{ choices }</Grid> }
		>
			{ ! inline && choices }
		</Named>
	);
};

/**
 * A slider with its number on the right; both change the same thing.
 *
 * A stored value outside the range (saved by an older version, or through the
 * API) shows as it is and stays as it is until somebody moves the control.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.label    Its name.
 * @param {string}   props.help     The text below it.
 * @param {number}   props.value    The value.
 * @param {string}   props.unit     The unit after the number.
 * @param {number}   props.min      The smallest value offered.
 * @param {number}   props.max      The largest value offered.
 * @param {number}   props.step     The step.
 * @param {Function} props.onChange Called with the new number.
 * @return {Object} The control.
 */
export const Scale = ( {
	label,
	help,
	value,
	unit = 'px',
	min,
	max,
	step = 1,
	onChange,
} ) => {
	// What is typed counts at once, held inside the range, so Save never misses
	// it. The box shows the typing itself until Enter, or until it is left.
	const [ typed, setTyped ] = useState( null );
	const typing = useRef( false );
	const type = ( next ) => {
		if ( typing.current ) {
			setTyped( next );
		}

		if ( next === '' || next === undefined ) {
			return;
		}

		const number = Number( next );

		// The control also reports its own value back; that isn't an edit.
		if ( Number.isNaN( number ) || number === Number( value ) ) {
			return;
		}

		onChange( Math.min( max, Math.max( min, number ) ) );
	};

	const name = unit
		? sprintf(
				/* translators: 1: a setting's name, 2: its unit, e.g. px. */
				__( '%1$s, in %2$s', 'productreels' ),
				label,
				unit
			)
		: label;

	return (
		<Named
			label={ label }
			help={ help }
			gap={ 0 }
			aside={
				<FlexItem>
					<Grid templateColumns="84px">
						<NumberControl
							onFocus={ () => {
								typing.current = true;
							} }
							onBlur={ () => {
								typing.current = false;
								setTyped( null );
							} }
							onKeyDown={ ( event ) =>
								event.key === 'Enter' && setTyped( null )
							}
							size="compact"
							spinControls="none"
							label={ name }
							hideLabelFromVision
							min={ Math.min( min, value ) }
							max={ Math.max( max, value ) }
							step={ step }
							value={ typed ?? String( value ) }
							onChange={ type }
							suffix={ unit && <Suffix>{ unit }</Suffix> }
						/>
					</Grid>
				</FlexItem>
			}
		>
			<RangeControl
				__next40pxDefaultSize
				label={ label }
				hideLabelFromVision
				withInputField={ false }
				value={ Math.min( max, Math.max( min, value ) ) }
				min={ min }
				max={ max }
				step={ step }
				onChange={ onChange }
			/>
		</Named>
	);
};

// A shortcode or an address with a copy button.
export const Chip = ( { code, onCopy, children } ) => (
	<Flex gap={ 1 } expanded={ false } justify="flex-start">
		<bdi dir="ltr">
			<code>{ code }</code>
		</bdi>
		{ children || (
			<IconButton
				size="small"
				variant="minimal"
				tone="neutral"
				icon={ copyIcon }
				label={ sprintf(
					/* translators: %s: a shortcode, e.g. [productreels id="12"]. */
					__( 'Copy %s', 'productreels' ),
					code
				) }
				onClick={ onCopy }
			/>
		) }
	</Flex>
);

/**
 * The three-dots menu.
 *
 * @param {Object} props       Props.
 * @param {string} props.label The button's name.
 * @param {Array}  props.items `{ label, icon, onClick, help, disabled, href }`,
 *                             or "-" for a line between groups.
 * @param {string} props.size  The button's size.
 * @return {Object} The menu.
 */
export const More = ( { label, items, size = 'small' } ) => (
	<Menu.Root modal={ false }>
		<Menu.Trigger
			render={
				<IconButton
					size={ size }
					variant="minimal"
					tone="neutral"
					icon={ moreHorizontal }
					label={ label }
				/>
			}
		/>
		<Menu.Popup>
			{ items.filter( Boolean ).map( ( item, index ) =>
				item === '-' ? (
					<Menu.Separator key={ index } />
				) : (
					<Menu.Item
						key={ item.label }
						prefix={ <Menu.PrefixIcon icon={ item.icon } /> }
						disabled={ item.disabled }
						onClick={ item.onClick }
					>
						<Menu.ItemLabel>{ item.label }</Menu.ItemLabel>
						{ item.help && (
							<Menu.ItemDescription>
								{ item.help }
							</Menu.ItemDescription>
						) }
					</Menu.Item>
				)
			) }
		</Menu.Popup>
	</Menu.Root>
);

// A message in the page: "info", "success", "warning" or "error".
export const Say = ( {
	intent = 'info',
	title,
	children,
	actions,
	onClose,
	...rest
} ) => (
	<Notice.Root intent={ intent } { ...rest }>
		{ title && <Notice.Title>{ title }</Notice.Title> }
		{ children && <Notice.Description>{ children }</Notice.Description> }
		{ actions && <Notice.Actions>{ actions }</Notice.Actions> }
		{ onClose && (
			<Notice.CloseIconButton
				label={ __( 'Dismiss', 'productreels' ) }
				onClick={ onClose }
			/>
		) }
	</Notice.Root>
);

// A filled button on a dark part: the normal blue, or red when it deletes.
export const OnDark = ( { red, ...rest } ) => (
	<ThemeProvider
		color={ { primary: red ? '#d63a2a' : BLUE, background: '#ffffff' } }
	>
		<Button size="compact" { ...rest } />
	</ThemeProvider>
);

// A picture that can be pressed.
export const PictureButton = ( { label, onClick, children, ...rest } ) => (
	<Grid columns={ 1 }>
		<Button
			variant="unstyled"
			aria-label={ label }
			onClick={ onClick }
			{ ...rest }
		>
			{ children }
		</Button>
	</Grid>
);

// A small coloured dot.
export const Dot = ( { color = '#ff5c93' } ) => (
	<SVG viewBox="0 0 8 8" width="8" height="8">
		<Circle cx="4" cy="4" r="4" fill={ color } />
	</SVG>
);
