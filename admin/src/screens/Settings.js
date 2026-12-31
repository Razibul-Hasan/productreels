/**
 * The settings screen.
 *
 * Four sections, one open at a time, and a dark bar that shows only while
 * something differs from what is stored. The form holds its own
 * draft and sends only the keys that changed, so a stored value nobody touched
 * (say a 1.0.0 cache lifetime that isn't a whole number of minutes) is never
 * rewritten. The API validates and clamps, and whatever it stores is what the
 * form shows afterwards, so the screen can never claim a value the server
 * refused.
 */

import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import {
	caution,
	copy as copyIcon,
	globe,
	scheduled,
	seen,
	trash,
} from '@wordpress/icons';
import { boot, settings as settingsApi } from '../api';
import { formatNumber } from '../format';
import { useUnsavedChanges } from '../hooks/use-unsaved-guard';
import { DarkBar } from '../ui/bottom';
import { Confirm } from '../ui/confirm';
import { copyText } from '../ui/copy-text';
import { OnDark, Say, Title, Toggle, Tone, Waiting } from '../ui/kit';
import { Trouble } from '../ui/states';
import { useToasts } from '../ui/toasts';
import {
	Button,
	Card,
	Flex,
	FlexItem,
	Grid,
	Heading,
	IconButton,
	InputControl,
	Line,
	Pad,
	Suffix,
	Text,
	VStack,
	useViewportMatch,
} from '../ui/wp';

const MINUTE = 60;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 24 * HOUR_MINUTES;

/** The number fields, with the ranges the API accepts (cache lifetime in minutes). */
const NUMBERS = {
	view_limit: { min: 1, max: 100 },
	view_interval: { min: 1, max: DAY_MINUTES },
	cache_ttl: { min: 1, max: 7 * DAY_MINUTES },
};

const fieldId = ( key ) => `productreels-setting-${ key }`;

/**
 * Draft shape: numbers as strings so a half-typed field is never clamped under the cursor.
 *
 * @param {Object} values Settings as the API returns them.
 * @return {Object} The form draft.
 */
const toDraft = ( values ) => ( {
	view_limit: String( values.view_limit ),
	view_interval: String( values.view_interval ),
	allow_public_fetch: !! values.allow_public_fetch,
	cache_render: !! values.cache_render,
	cache_ttl: String( Math.round( values.cache_ttl / MINUTE ) ),
	delete_data_on_uninstall: !! values.delete_data_on_uninstall,
} );

const isValid = ( key, value ) => {
	const { min, max } = NUMBERS[ key ];

	return (
		/^\d+$/.test( String( value ).trim() ) &&
		Number( value ) >= min &&
		Number( value ) <= max
	);
};

const rangeError = ( key ) => {
	const { min, max } = NUMBERS[ key ];

	if ( key === 'cache_ttl' ) {
		return sprintf(
			/* translators: 1: smallest cache lifetime in minutes, 2: largest. */
			__(
				'Use a number from %1$s to %2$s minutes (7 days).',
				'productreels'
			),
			formatNumber( min ),
			formatNumber( max )
		);
	}

	if ( key === 'view_interval' ) {
		return sprintf(
			/* translators: 1: shortest time window in minutes, 2: longest. */
			__(
				'Use a number from %1$s to %2$s minutes (1 day).',
				'productreels'
			),
			formatNumber( min ),
			formatNumber( max )
		);
	}

	return sprintf(
		/* translators: 1: smallest number allowed, 2: largest. */
		__( 'Use a number from %1$s to %2$s.', 'productreels' ),
		formatNumber( min ),
		formatNumber( max )
	);
};

/**
 * "every minute", "every 5 minutes", "every hour", "every 2 hours", "every day".
 *
 * @param {number} minutes The time window.
 * @return {string} The window in words.
 */
const everyWords = ( minutes ) => {
	if ( minutes === 1 ) {
		return __( 'every minute', 'productreels' );
	}

	if ( minutes === DAY_MINUTES ) {
		return __( 'every day', 'productreels' );
	}

	if ( minutes === HOUR_MINUTES ) {
		return __( 'every hour', 'productreels' );
	}

	if ( minutes % HOUR_MINUTES === 0 ) {
		const hours = minutes / HOUR_MINUTES;

		return sprintf(
			/* translators: %d: number of hours. */
			_n( 'every %d hour', 'every %d hours', hours, 'productreels' ),
			hours
		);
	}

	return sprintf(
		/* translators: %d: number of minutes. */
		_n( 'every %d minute', 'every %d minutes', minutes, 'productreels' ),
		minutes
	);
};

/**
 * The view-tracking rule read back in words.
 *
 * @param {number} views   Views per visitor.
 * @param {number} minutes Time window in minutes.
 * @return {string} The sentence.
 */
export const viewSummary = ( views, minutes ) =>
	sprintf(
		/* translators: 1: e.g. "2 views", 2: e.g. "every hour". */
		__( 'A visitor adds at most %1$s to each reel %2$s.', 'productreels' ),
		sprintf(
			/* translators: %d: number of views. */
			_n( '%d view', '%d views', views, 'productreels' ),
			views
		),
		everyWords( minutes )
	) +
	' ' +
	__(
		'We never store a visitor’s address, only a scrambled code of it.',
		'productreels'
	);

/**
 * The cache lifetime in words: "7 days", "12 hours", "90 minutes".
 *
 * @param {number} minutes The lifetime.
 * @return {string} The words.
 */
const lifetimeWords = ( minutes ) => {
	if ( minutes % DAY_MINUTES === 0 ) {
		const days = minutes / DAY_MINUTES;

		return sprintf(
			/* translators: %d: number of days. */
			_n( '%d day', '%d days', days, 'productreels' ),
			days
		);
	}

	if ( minutes % HOUR_MINUTES === 0 ) {
		const hours = minutes / HOUR_MINUTES;

		return sprintf(
			/* translators: %d: number of hours. */
			_n( '%d hour', '%d hours', hours, 'productreels' ),
			hours
		);
	}

	return sprintf(
		/* translators: %d: number of minutes. */
		_n( '%d minute', '%d minutes', minutes, 'productreels' ),
		minutes
	);
};

const sections = () => [
	{
		id: 'tracking',
		icon: seen,
		label: __( 'View tracking', 'productreels' ),
	},
	{ id: 'api', icon: globe, label: __( 'Public API', 'productreels' ) },
	{
		id: 'performance',
		icon: scheduled,
		label: __( 'Performance', 'productreels' ),
	},
	{ id: 'data', icon: trash, label: __( 'Data', 'productreels' ) },
];

/** Which section each number is in, to open it when the number is wrong. */
const PART_OF = {
	view_limit: 'tracking',
	view_interval: 'tracking',
	cache_ttl: 'performance',
};

/**
 * The sections: beside the open one, or above it where there is no room.
 *
 * @param {Object}   props        Props.
 * @param {boolean}  props.wide   Whether they are beside it.
 * @param {string}   props.part   The open one.
 * @param {Function} props.onPart Called with another one.
 * @return {Object} The links.
 */
const SectionNav = ( { wide, part, onPart } ) => (
	<Grid
		columns={ wide ? 1 : 2 }
		gap={ 1 }
		role="navigation"
		aria-label={ __( 'Settings sections', 'productreels' ) }
	>
		{ sections().map( ( { id, label, icon } ) => (
			<Button
				key={ id }
				tone="neutral"
				variant={ part === id ? 'outline' : 'minimal' }
				aria-current={ part === id ? 'true' : undefined }
				onClick={ () => onPart( id ) }
			>
				<Flex justify="flex-start" gap={ wide ? 3 : 2 }>
					<Button.Icon icon={ icon } />
					<FlexItem>{ label }</FlexItem>
				</Flex>
			</Button>
		) ) }
	</Grid>
);

// One card: a heading, a line of text and its settings.
const Part = ( { title, text, children } ) => (
	<Card.Root role="region" aria-label={ title }>
		<Pad size="large">
			<VStack spacing={ 5 }>
				<VStack spacing={ 2 }>
					<Heading level={ 2 } size={ 18 }>
						{ title }
					</Heading>
					<Text variant="muted" lineHeight="1.55">
						{ text }
					</Text>
				</VStack>
				{ children }
			</VStack>
		</Pad>
	</Card.Root>
);

// A number setting: its name on the left, the field on the right, a problem below.
const NumberRow = ( {
	name,
	title,
	text,
	unit,
	draft,
	errors,
	onChange,
	onBlur,
} ) => {
	const id = fieldId( name );
	const error = errors[ name ];

	return (
		<VStack spacing={ 3 }>
			<Grid
				templateColumns="minmax(0, 1fr) 128px"
				gap={ 5 }
				align="center"
			>
				<VStack spacing={ 1 }>
					<Text size={ 14 } weight={ 600 }>
						{ title }
					</Text>
					<Text
						id={ `${ id }-help` }
						variant="muted"
						lineHeight="1.5"
					>
						{ text }
					</Text>
				</VStack>
				<InputControl
					__next40pxDefaultSize
					id={ id }
					inputMode="numeric"
					autoComplete="off"
					label={ title }
					hideLabelFromVision
					aria-describedby={
						error ? `${ id }-error ${ id }-help` : `${ id }-help`
					}
					aria-invalid={ error ? 'true' : undefined }
					value={ draft[ name ] }
					onChange={ ( value ) => onChange( name, value || '' ) }
					onBlur={ () => onBlur( name ) }
					suffix={ unit && <Suffix>{ unit }</Suffix> }
				/>
			</Grid>
			{ error && (
				<Say intent="error" id={ `${ id }-error` }>
					{ error }
				</Say>
			) }
		</VStack>
	);
};

export const Settings = () => {
	const toasts = useToasts();
	const wide = useViewportMatch( 'large' );
	const [ part, setPart ] = useState( 'tracking' );
	const [ saved, setSaved ] = useState( () =>
		boot.settings ? toDraft( boot.settings ) : null
	);
	const [ draft, setDraft ] = useState( saved );
	const [ loadError, setLoadError ] = useState( null );
	const [ saving, setSaving ] = useState( false );
	const [ errors, setErrors ] = useState( {} );
	const [ confirmingDelete, setConfirmingDelete ] = useState( false );
	// Whether anything has been typed, so a fresh copy from the server never
	// replaces a draft in progress.
	const touched = useRef( false );

	const changed =
		draft && saved
			? Object.keys( draft ).filter(
					( key ) => draft[ key ] !== saved[ key ]
				)
			: [];
	const dirty = changed.length > 0;

	useUnsavedChanges( dirty, __( 'Settings', 'productreels' ) );

	const load = useCallback( () => {
		let cancelled = false;

		setLoadError( null );
		settingsApi
			.get()
			.then( ( values ) => {
				if ( cancelled ) {
					return;
				}

				const next = toDraft( values );

				setSaved( next );
				// Keep anything typed while the fresh copy was on its way.
				setDraft( ( current ) =>
					touched.current && current ? current : next
				);
			} )
			.catch( ( error ) => {
				if ( ! cancelled ) {
					setLoadError( error );
				}
			} );

		return () => {
			cancelled = true;
		};
	}, [] );

	// The bootstrap copy covers the first paint; this makes sure it is current.
	useEffect( load, [ load ] );

	const set = ( key, value ) => {
		touched.current = true;
		setDraft( ( current ) => ( { ...current, [ key ]: value } ) );

		// An error clears as soon as the value is right, never appears while typing.
		if ( errors[ key ] && NUMBERS[ key ] && isValid( key, value ) ) {
			setErrors( ( current ) => {
				const next = { ...current };

				delete next[ key ];

				return next;
			} );
		}
	};

	const check = ( key ) => {
		if ( draft[ key ] !== saved[ key ] && ! isValid( key, draft[ key ] ) ) {
			setErrors( ( current ) => ( {
				...current,
				[ key ]: rangeError( key ),
			} ) );
		}
	};

	// Centred, so the error under the field clears the save bar.
	const focusField = ( key ) => {
		setPart( PART_OF[ key ] );
		window.requestAnimationFrame( () => {
			const input = document.getElementById( fieldId( key ) );

			input?.focus( { preventScroll: true } );
			input?.scrollIntoView( { block: 'center' } );
		} );
	};

	// The message about a save that failed stays until the next try.
	const failure = useRef( 0 );

	const save = async () => {
		toasts.dismiss( failure.current );

		const payload = {};
		const problems = {};

		changed.forEach( ( key ) => {
			if ( ! NUMBERS[ key ] ) {
				payload[ key ] = draft[ key ];

				return;
			}

			if ( isValid( key, draft[ key ] ) ) {
				payload[ key ] =
					Number( draft[ key ] ) *
					( key === 'cache_ttl' ? MINUTE : 1 );
			} else if ( key !== 'cache_ttl' || draft.cache_render ) {
				// A lifetime typed and then switched off with caching is
				// simply not sent; the stored one comes back.
				problems[ key ] = rangeError( key );
			}
		} );

		if ( Object.keys( problems ).length ) {
			setErrors( problems );
			focusField(
				Object.keys( NUMBERS ).find( ( key ) => problems[ key ] )
			);

			return;
		}

		if ( ! Object.keys( payload ).length ) {
			setDraft( saved );
			setErrors( {} );

			return;
		}

		setSaving( true );

		try {
			const next = toDraft( await settingsApi.update( payload ) );

			setSaved( next );
			setDraft( next );
			setErrors( {} );
			toasts.success( __( 'Settings saved', 'productreels' ) );
		} catch ( error ) {
			const refused = Object.keys( NUMBERS ).filter(
				( key ) => error.params?.[ key ]
			);

			if ( refused.length ) {
				setErrors(
					Object.fromEntries(
						refused.map( ( key ) => [ key, rangeError( key ) ] )
					)
				);
				focusField( refused[ 0 ] );
				failure.current = toasts.error(
					_n(
						'Settings weren’t saved. Fix the marked field and try again.',
						'Settings weren’t saved. Fix the marked fields and try again.',
						refused.length,
						'productreels'
					)
				);
			} else {
				failure.current = toasts.error( error.message );
			}
		} finally {
			setSaving( false );
		}
	};

	const discard = () => {
		setDraft( saved );
		setErrors( {} );
		toasts.success( __( 'Changes discarded', 'productreels' ) );
	};

	const header = (
		<Title
			title={ __( 'Settings', 'productreels' ) }
			text={ __(
				'These already suit most stores. You don’t need to change anything to start selling.',
				'productreels'
			) }
		/>
	);

	if ( ! draft ) {
		return (
			<VStack spacing={ 6 }>
				{ header }
				{ loadError ? (
					<Trouble
						icon={ caution }
						title={ __(
							'We couldn’t load your settings',
							'productreels'
						) }
						text={ loadError.message }
						onRetry={ load }
					/>
				) : (
					<Waiting columns={ 1 } rows="repeat(3, 180px)" n={ 3 } />
				) }
			</VStack>
		);
	}

	const views = isValid( 'view_limit', draft.view_limit )
		? Number( draft.view_limit )
		: null;
	const minutes = isValid( 'view_interval', draft.view_interval )
		? Number( draft.view_interval )
		: null;
	const lifetime = isValid( 'cache_ttl', draft.cache_ttl )
		? Number( draft.cache_ttl )
		: null;
	// A lifetime nobody sees, with caching off, is nothing to fix.
	const wrong = Object.keys( errors ).filter(
		( key ) => key !== 'cache_ttl' || draft.cache_render
	).length;
	const numbers = { draft, errors, onChange: set, onBlur: check };
	const address = `${ boot.restUrl || '' }productreels/v1/render/1`;

	const copyAddress = async ( event ) => {
		if ( await copyText( address, event.currentTarget ) ) {
			toasts.success( __( 'Address copied', 'productreels' ) );
		} else {
			toasts.error(
				__(
					'We couldn’t copy the address. Select it and press Ctrl+C.',
					'productreels'
				)
			);
		}
	};

	return (
		<VStack spacing={ 6 }>
			{ header }
			<Grid
				templateColumns={
					wide ? '200px minmax(0, 760px)' : 'minmax(0, 1fr)'
				}
				gap={ wide ? 8 : 4 }
				align="start"
			>
				<SectionNav wide={ wide } part={ part } onPart={ setPart } />
				<VStack spacing={ 6 }>
					{ part === 'tracking' && (
						<Part
							title={ __( 'View tracking', 'productreels' ) }
							text={ __(
								'Each visitor can add a limited number of views to a reel, so refreshing a page doesn’t inflate your numbers.',
								'productreels'
							) }
						>
							<Line />
							<NumberRow
								{ ...numbers }
								name="view_limit"
								title={ __(
									'Views per visitor',
									'productreels'
								) }
								text={ __(
									'For each reel, inside the time window.',
									'productreels'
								) }
							/>
							<Line />
							<NumberRow
								{ ...numbers }
								name="view_interval"
								unit={ __( 'min', 'productreels' ) }
								title={ __( 'Time window', 'productreels' ) }
								text={ __(
									'How long the limit lasts.',
									'productreels'
								) }
							/>
							{ views && minutes && (
								<Say
									title={ __(
										'What this means',
										'productreels'
									) }
								>
									{ viewSummary( views, minutes ) }
								</Say>
							) }
						</Part>
					) }

					{ part === 'api' && (
						<Part
							title={ __( 'Public API', 'productreels' ) }
							text={ __(
								'Your own pages always work. This decides whether other sites and apps can show your widgets too.',
								'productreels'
							) }
						>
							<Line />
							<Toggle
								size={ 14 }
								label={ __(
									'Allow public fetch',
									'productreels'
								) }
								help={ __(
									'Anyone can read a widget’s reel titles, videos, covers, view counts and product links. Never anything about visitors or orders.',
									'productreels'
								) }
								checked={ draft.allow_public_fetch }
								onChange={ ( value ) =>
									set( 'allow_public_fetch', value )
								}
							/>
							{ draft.allow_public_fetch && (
								<VStack spacing={ 2 }>
									<Text variant="muted" lineHeight="1.5">
										{ __(
											'Address for your developer. The number at the end is the widget.',
											'productreels'
										) }
									</Text>
									<InputControl
										__next40pxDefaultSize
										readOnly
										dir="ltr"
										label={ __(
											'Address for your developer',
											'productreels'
										) }
										hideLabelFromVision
										value={ address }
										suffix={
											<Suffix variant="control">
												<IconButton
													size="small"
													variant="minimal"
													tone="neutral"
													icon={ copyIcon }
													label={ __(
														'Copy the address',
														'productreels'
													) }
													onClick={ copyAddress }
												/>
											</Suffix>
										}
									/>
								</VStack>
							) }
						</Part>
					) }

					{ part === 'performance' && (
						<Part
							title={ __( 'Performance', 'productreels' ) }
							text={ __(
								'Each widget is built once and used again until something changes, so your pages load faster.',
								'productreels'
							) }
						>
							<Line />
							<Toggle
								size={ 14 }
								label={ __( 'Cache widgets', 'productreels' ) }
								help={ __(
									'Editing a widget, reel or video refreshes it straight away.',
									'productreels'
								) }
								checked={ draft.cache_render }
								onChange={ ( value ) =>
									set( 'cache_render', value )
								}
							/>
							{ draft.cache_render && (
								<>
									<Line />
									<NumberRow
										{ ...numbers }
										name="cache_ttl"
										unit={ __( 'min', 'productreels' ) }
										title={ __(
											'Cache lifetime',
											'productreels'
										) }
										text={ __(
											'Between 1 minute and 7 days.',
											'productreels'
										) }
									/>
								</>
							) }
							{ ( ! draft.cache_render || lifetime ) && (
								<Say
									title={ __(
										'What this means',
										'productreels'
									) }
								>
									{ draft.cache_render
										? sprintf(
												/* translators: %s: a length of time, e.g. "12 hours". */
												__(
													'Every widget is built again after %s, even when nothing changed.',
													'productreels'
												),
												lifetimeWords( lifetime )
											)
										: __(
												'Every page builds its widgets again. Your pages can be slower.',
												'productreels'
											) }
								</Say>
							) }
						</Part>
					) }

					{ part === 'data' && (
						<Tone of="red">
							<Part
								title={ __( 'Data', 'productreels' ) }
								text={ __(
									'What happens to your reels, widgets and statistics when the plugin is deleted. Turning the plugin off never removes anything.',
									'productreels'
								) }
							>
								<Line />
								<Toggle
									size={ 14 }
									label={ __(
										'Delete all data on uninstall',
										'productreels'
									) }
									help={
										draft.delete_data_on_uninstall
											? __(
													'On: deleting ProductReels erases every reel, widget and statistic for good. Videos in your Media Library stay.',
													'productreels'
												)
											: __(
													'Off: everything is still here if you install ProductReels again.',
													'productreels'
												)
									}
									checked={ draft.delete_data_on_uninstall }
									onChange={ ( value ) =>
										value
											? setConfirmingDelete( true )
											: set(
													'delete_data_on_uninstall',
													false
												)
									}
								/>
							</Part>
						</Tone>
					) }

					{ /* Room for the bar, so it never covers the last card. */ }
					{ dirty && <Pad size="large" /> }
				</VStack>
			</Grid>

			{ dirty && (
				<DarkBar
					dot
					label={ __( 'Unsaved changes', 'productreels' ) }
					text={
						wrong
							? _n(
									'One number needs fixing',
									'Some numbers need fixing',
									wrong,
									'productreels'
								)
							: __( 'You have unsaved changes', 'productreels' )
					}
					short={
						wrong
							? __( 'Fix the numbers', 'productreels' )
							: __( 'Unsaved changes', 'productreels' )
					}
				>
					<Button
						size="compact"
						variant="minimal"
						tone="neutral"
						disabled={ saving }
						onClick={ discard }
					>
						{ __( 'Discard', 'productreels' ) }
					</Button>
					<OnDark loading={ saving } onClick={ save }>
						{ __( 'Save settings', 'productreels' ) }
					</OnDark>
				</DarkBar>
			) }

			{ confirmingDelete && (
				<Confirm
					danger
					title={ __(
						'Erase everything when the plugin is deleted?',
						'productreels'
					) }
					confirm={ __( 'Turn on', 'productreels' ) }
					onConfirm={ () => set( 'delete_data_on_uninstall', true ) }
					onClose={ () => setConfirmingDelete( false ) }
				>
					{ __(
						'If someone deletes ProductReels, your reels, widgets and statistics are erased for good. Videos in your Media Library stay.',
						'productreels'
					) }
				</Confirm>
			) }
		</VStack>
	);
};
