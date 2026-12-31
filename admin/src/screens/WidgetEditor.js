/**
 * The widget editor.
 *
 * A bar on top, the steps, the settings of the open step and the live
 * preview beside them. On a tablet or phone the preview stays on top and the
 * settings are under it.
 *
 * Nothing is written until Save. The editor holds the whole widget in local
 * state, so dragging a reel or nudging a slider is instant and costs no
 * request, and the unsaved-changes guard has something real to protect. A
 * widget started from the Create widget dialog (`#/widgets/draft`) has no
 * database record until its first save, exactly as in 1.0.0.
 */

import {
	useCallback,
	useDeferredValue,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { caution, chartBar, copy, pencil, trash, undo } from '@wordpress/icons';
import { boot, widgets as widgetsApi } from '../api';
import { useUnsavedChanges } from '../hooks/use-unsaved-guard';
import { Confirm } from '../ui/confirm';
import { copyText } from '../ui/copy-text';
import { Page, StillPage, useAdminBar } from '../ui/frame';
import { Column, Sheet, Waiting } from '../ui/kit';
import { Trouble } from '../ui/states';
import { useToasts } from '../ui/toasts';
import {
	Button,
	Grid,
	Heading,
	Line,
	Pad,
	Text,
	VStack,
	useMediaQuery,
	useViewportMatch,
} from '../ui/wp';
import { clearDraft, readDraft } from './CreateWidget';
import { ReelEditor } from './ReelEditor';
import { AdvancedStep } from './editor/AdvancedStep';
import { Bar } from './editor/Bar';
import { CardStep } from './editor/CardStep';
import { LayoutStep } from './editor/LayoutStep';
import { LookStep } from './editor/LookStep';
import { BackNext, Nav } from './editor/Nav';
import { PlaceStep } from './editor/PlaceStep';
import { PlayerStep } from './editor/PlayerStep';
import { Preview } from './editor/Preview';
import { ReelsStep } from './editor/ReelsStep';
import { Rename } from './editor/Rename';
import { fieldsFor } from './editor/fields';
import { showsNothing } from './editor/reel-check';
import { SETTING_STEPS, STEPS, STEP_IDS, inPlayer } from './editor/steps';
import {
	OPEN_STEP,
	openStep,
	readSteps,
	rememberStep,
} from './editor/step-memory';
import { shortcodeOf } from './widgets/shortcode';

const TEMPLATES = [ 'carousel', 'grid', 'marquee', 'stacked', 'popup' ];

const BODIES = {
	layout: LayoutStep,
	look: LookStep,
	player: PlayerStep,
	card: CardStep,
	advanced: AdvancedStep,
};

/**
 * Write a dotted path into a nested object without mutating the original.
 *
 * @param {Object} object The object to copy.
 * @param {string} path   Dotted key path, e.g. 'border.radius'.
 * @param {*}      value  The value to set.
 * @return {Object} A new object with the value written.
 */
const setPath = ( object, path, value ) => {
	const [ head, ...rest ] = path.split( '.' );

	return {
		...object,
		[ head ]:
			rest.length === 0
				? value
				: setPath( object[ head ] || {}, rest.join( '.' ), value ),
	};
};

/**
 * The widget as one string, so "changed" means genuinely different.
 *
 * @param {string} widgetName   The name.
 * @param {Object} widgetStyles The styles.
 * @param {Array}  reels        The reels, in order.
 * @return {string} The snapshot.
 */
const snapshot = ( widgetName, widgetStyles, reels ) =>
	JSON.stringify( {
		widgetName,
		widgetStyles,
		ids: reels.map( ( reel ) => reel.id ),
	} );

/**
 * What a new widget starts from: the defaults, with the layout and shape
 * chosen in the Create widget dialog.
 *
 * A circle and a popup start where the storefront design draws them: a
 * circle as a small story ring (2px ink ring, no shadow, the title and a
 * light view pill under it), a popup at 124px. Only the starting point: the
 * owner changes any of it in the editor, and nothing saved is touched.
 *
 * @return {{name: string, styles: Object}} The starting point.
 */
const startingPoint = () => {
	const draft = readDraft() || {};
	const styles = { ...boot.defaults };

	if ( TEMPLATES.includes( draft.template ) ) {
		styles.template = draft.template;
	}

	if ( draft.shape === 'rectangle' || draft.shape === 'circle' ) {
		styles.shape = draft.shape;
	}

	if ( styles.shape === 'circle' ) {
		Object.assign( styles, {
			size: 104,
			sizeOnTab: 96,
			sizeOnMobile: 88,
			appearance: 'title',
			border: { ...styles.border, width: 2 },
			shadow: { ...styles.shadow, size: 0 },
			viewsBgColor: '#eceef4',
			viewsTextIconColor: '#141629',
		} );
	} else if ( styles.template === 'popup' ) {
		Object.assign( styles, {
			size: 124,
			sizeOnTab: 124,
			sizeOnMobile: 112,
		} );
	}

	return { name: draft.name || '', styles };
};

// A deleted widget, a stale link or a dropped connection.
const CouldNotOpen = ( { error, onRetry, onBack } ) => {
	const gone = error.status === 404;

	return (
		<Page section="widgets">
			<Trouble
				icon={ caution }
				title={
					gone
						? __( 'This widget no longer exists.', 'productreels' )
						: __( 'Couldn’t open this widget.', 'productreels' )
				}
				text={ gone ? '' : error.message }
				onRetry={ gone ? undefined : onRetry }
			>
				<Button
					size="compact"
					variant={ gone ? 'solid' : 'outline' }
					onClick={ onBack }
				>
					{ __( 'Back to widgets', 'productreels' ) }
				</Button>
			</Trouble>
		</Page>
	);
};

export const WidgetEditor = ( { widgetId, navigate } ) => {
	const toasts = useToasts();
	const isNew = ! widgetId;
	const [ start ] = useState( () =>
		isNew ? startingPoint() : { name: '', styles: boot.defaults }
	);
	const stepKey = isNew ? 'draft' : String( widgetId );

	// How much fits: everything side by side, or the settings under the
	// preview. A phone on its side is wide enough, but has no height to stack.
	const large = useViewportMatch( 'large' );
	const low = useMediaQuery( '(min-width: 700px) and (max-height: 560px)' );
	const wide = large || low;
	const rail = useViewportMatch( 'wide' ) && ! low;
	const roomy = useViewportMatch( 'small' );
	const adminBar = useAdminBar();

	const [ loading, setLoading ] = useState( ! isNew );
	// A widget that couldn't be opened: the editor gives way to an error.
	const [ loadError, setLoadError ] = useState( null );
	const [ attempt, setAttempt ] = useState( 0 );
	const [ saving, setSaving ] = useState( false );
	const [ name, setName ] = useState( start.name );
	const [ styles, setStyles ] = useState( start.styles );
	const [ attached, setAttached ] = useState( [] );
	const [ savedId, setSavedId ] = useState( widgetId || 0 );
	const [ asking, setAsking ] = useState( null );
	// A new reel being made from the Reels step. It lives here, not in the
	// step: turning a tablet builds the step anew, and the reel must stay.
	const [ creating, setCreating ] = useState( false );
	const [ libraryVersion, setLibraryVersion ] = useState( 0 );
	const [ step, setStep ] = useState( () => {
		const remembered = readSteps()[ stepKey ];

		return STEP_IDS.includes( remembered ) ? remembered : 'reels';
	} );
	const [ panelOpen, setPanelOpen ] = useState( true );
	const [ device, setDevice ] = useState( roomy ? 'desktop' : 'mobile' );
	const [ seeing, setSeeing ] = useState(
		inPlayer( step ) ? 'player' : 'page'
	);
	const [ opened, setOpened ] = useState( 0 );
	// The player opened because of the step, not because somebody asked to
	// see it: it plays, but without a sound out of nowhere.
	const [ quiet, setQuiet ] = useState( true );

	const baseline = useRef( snapshot( start.name, start.styles, [] ) );
	const saved = useRef( {
		name: start.name,
		styles: start.styles,
		attached: [],
	} );

	const current = useMemo(
		() => snapshot( name, styles, attached ),
		[ name, styles, attached ]
	);
	// Derived, not stored: one render per edit instead of two.
	const changed = current !== baseline.current;
	// A widget with no record yet is unsaved by definition.
	const dirty = changed || ! savedId;
	const label = name.trim() || __( 'Untitled widget', 'productreels' );
	const clearUnsaved = useUnsavedChanges( dirty, label );
	const now = useRef( current );

	now.current = current;

	/**
	 * Take a widget as the server returned it as the saved state.
	 *
	 * @param {Object} widget The widget.
	 * @param {string} sent   What was sent, when this answers a save: anything
	 *                        changed since then stays, as an unsaved change.
	 */
	const adopt = useCallback( ( widget, sent ) => {
		if ( sent === undefined || sent === now.current ) {
			setName( widget.name );
			setStyles( widget.styles );
			setAttached( widget.reels );
		}

		setSavedId( widget.id );
		saved.current = {
			name: widget.name,
			styles: widget.styles,
			attached: widget.reels,
		};
		baseline.current = snapshot( widget.name, widget.styles, widget.reels );
	}, [] );

	useEffect( () => {
		if ( isNew ) {
			return undefined;
		}

		let cancelled = false;

		widgetsApi
			.get( widgetId )
			.then( ( widget ) => {
				if ( ! cancelled ) {
					adopt( widget );
				}
			} )
			.catch( ( error ) => {
				if ( ! cancelled ) {
					setLoadError( error );
				}
			} )
			.finally( () => {
				if ( ! cancelled ) {
					setLoading( false );
				}
			} );

		return () => {
			cancelled = true;
		};
	}, [ widgetId, isNew, adopt, attempt ] );

	/**
	 * Write one style, or several at once.
	 *
	 * Takes a dotted path and a value, or an object of paths to values, for a
	 * control that changes two keys together.
	 *
	 * @param {string|Object} path  Dotted path, or a { path: value } patch.
	 * @param {*}             value The value, when `path` is a string.
	 */
	const setStyle = ( path, value ) => {
		const patch = typeof path === 'string' ? { [ path ]: value } : path;

		setStyles( ( from ) =>
			Object.keys( patch ).reduce(
				( to, key ) => setPath( to, key, patch[ key ] ),
				from
			)
		);

		// Turning the sound on is asking to hear it.
		if ( 'playWithSound' in patch ) {
			setQuiet( false );
		}
	};

	/**
	 * Open a step, and show in the preview what it is about.
	 *
	 * @param {string} id The step.
	 */
	const goTo = ( id ) => {
		setStep( id );
		setPanelOpen( true );
		setQuiet( true );
		setSeeing( inPlayer( id ) ? 'player' : 'page' );
		rememberStep( savedId ? String( savedId ) : stepKey, id );
	};

	// A click on a step. Another one on the open step folds the settings.
	const selectStep = ( id ) => {
		if ( id === step && panelOpen && wide ) {
			setPanelOpen( false );
		} else if ( id === step ) {
			setPanelOpen( true );
		} else {
			goTo( id );
		}
	};

	// Back and Next move the reader to the top of the other step; the button
	// they pressed may be gone.
	const heading = useRef( null );
	const moved = useRef( false );

	const move = ( id ) => {
		moved.current = true;
		goTo( id );
	};

	useEffect( () => {
		if ( moved.current ) {
			moved.current = false;
			heading.current?.focus( { preventScroll: true } );
		}
	}, [ step ] );

	const canSave = ! saving && ! loading && dirty;

	// The message about a save that failed stays until the next try.
	const failure = useRef( 0 );

	const save = async () => {
		if ( ! canSave ) {
			return;
		}

		toasts.dismiss( failure.current );

		const first = ! savedId;

		setSaving( true );

		try {
			const payload = {
				name,
				styles,
				reel_ids: attached.map( ( reel ) => reel.id ),
			};
			const widget = first
				? await widgetsApi.create( payload )
				: await widgetsApi.update( savedId, payload );

			adopt( widget, current );

			// Saved with nothing to show: say so, and offer the way to fix it.
			const empty = showsNothing( styles, attached, !! boot.hasWoo );
			const message = empty
				? __(
						'Widget saved. Add reels so it shows on your store.',
						'productreels'
					)
				: __( 'Widget saved', 'productreels' );
			const next = empty ? 'reels' : 'place';
			const action = {
				label: empty
					? __( 'Choose reels', 'productreels' )
					: __( 'Place it', 'productreels' ),
				onClick: () => openStep( widget.id, next ),
			};

			if ( ! first ) {
				toasts.success( message, empty ? { action } : {} );

				return;
			}

			// The widget exists now: it gets its own address, keeps the step
			// that was open, and the message offers the next thing to do.
			clearDraft();
			rememberStep( String( widget.id ), step );
			clearUnsaved();
			toasts.success(
				message,
				empty || step !== 'place' ? { action } : {}
			);
			navigate( `#/widgets/${ widget.id }` );
		} catch ( error ) {
			failure.current = toasts.error( error.message );
		} finally {
			setSaving( false );
		}
	};

	// Ctrl+S / Cmd+S saves, unless a dialog (the reel editor) has the screen.
	const saveRef = useRef( save );

	saveRef.current = save;

	useEffect( () => {
		const onKeyDown = ( event ) => {
			if (
				( event.ctrlKey || event.metaKey ) &&
				! event.altKey &&
				! event.shiftKey &&
				event.key.toLowerCase() === 's'
			) {
				event.preventDefault();

				// WordPress keeps its media window in the page, hidden, once
				// it has been open.
				const covered = [
					...document.querySelectorAll(
						'[role="dialog"], [role="alertdialog"]'
					),
				].some( ( dialog ) => dialog.getClientRects().length > 0 );

				if ( ! covered ) {
					saveRef.current();
				}
			}
		};

		document.addEventListener( 'keydown', onKeyDown );

		return () => document.removeEventListener( 'keydown', onKeyDown );
	}, [] );

	// The saved message's "Place it" and "Choose reels".
	const goToRef = useRef( goTo );

	goToRef.current = goTo;

	useEffect( () => {
		const onOpenStep = ( event ) => {
			if ( event.detail?.id === savedId ) {
				goToRef.current( event.detail.step );
			}
		};

		document.addEventListener( OPEN_STEP, onOpenStep );

		return () => document.removeEventListener( OPEN_STEP, onOpenStep );
	}, [ savedId ] );

	/** Put everything back the way it was at the last save. */
	const discard = () => {
		setName( saved.current.name );
		setStyles( saved.current.styles );
		setAttached( saved.current.attached );
		toasts.success( __( 'Changes discarded', 'productreels' ) );
	};

	const removeWidget = async () => {
		await widgetsApi.remove( savedId );
		clearUnsaved();
		toasts.success( __( 'Widget deleted', 'productreels' ) );
		navigate( '#/widgets' );
	};

	const duplicateWidget = async () => {
		try {
			const twin = await widgetsApi.duplicate( savedId );

			toasts.success( __( 'Widget duplicated', 'productreels' ) );
			navigate( `#/widgets/${ twin.id }` );
		} catch ( error ) {
			toasts.error( error.message );
		}
	};

	const copyShortcode = async ( event ) => {
		if ( await copyText( shortcodeOf( savedId ), event.currentTarget ) ) {
			toasts.success( __( 'Shortcode copied', 'productreels' ) );
		} else {
			toasts.error(
				__(
					'Couldn’t copy. Select the text and copy it yourself.',
					'productreels'
				)
			);
		}
	};

	const watch = ( id ) => {
		setOpened( id );
		setQuiet( false );
		setSeeing( 'player' );
	};

	// Dragging a slider updates the settings instantly; the heavier preview
	// follows on a lower-priority render.
	const calm = useDeferredValue( styles );
	const shown = useMemo(
		() =>
			quiet && calm.playWithSound
				? { ...calm, playWithSound: false }
				: calm,
		[ quiet, calm ]
	);
	const widget = useMemo(
		() => ( { id: savedId, name, reels: attached } ),
		[ savedId, name, attached ]
	);

	if ( loadError ) {
		return (
			<CouldNotOpen
				error={ loadError }
				onRetry={ () => {
					setLoadError( null );
					setLoading( true );
					setAttempt( attempt + 1 );
				} }
				onBack={ () => navigate( '#/widgets' ) }
			/>
		);
	}

	const saveFirst = __( 'Save first', 'productreels' );
	const menu = [
		{
			label: __( 'Rename', 'productreels' ),
			icon: pencil,
			disabled: loading,
			onClick: () => setAsking( 'rename' ),
		},
		! wide && {
			label: __( 'Discard changes', 'productreels' ),
			icon: undo,
			disabled: ! changed,
			onClick: () => setAsking( 'discard' ),
		},
		{
			label: __( 'Statistics', 'productreels' ),
			icon: chartBar,
			disabled: ! savedId,
			help: savedId ? undefined : saveFirst,
			onClick: () => navigate( `#/widgets/${ savedId }/stats` ),
		},
		{
			label: __( 'Duplicate', 'productreels' ),
			icon: copy,
			disabled: dirty || loading,
			help: dirty && ! loading ? saveFirst : undefined,
			onClick: duplicateWidget,
		},
		'-',
		{
			label: __( 'Delete widget', 'productreels' ),
			icon: trash,
			disabled: ! savedId || loading,
			onClick: () => setAsking( 'delete' ),
		},
	];

	const bar = (
		<Bar
			wide={ wide }
			label={ loading ? __( 'Loading…', 'productreels' ) : label }
			id={ savedId }
			dirty={ dirty && ! loading }
			canDiscard={ changed && ! loading }
			canSave={ canSave }
			saving={ saving }
			menu={ menu }
			onBack={ () => navigate( '#/widgets' ) }
			onRename={ () => setAsking( 'rename' ) }
			onDiscard={ () => setAsking( 'discard' ) }
			onCopy={ copyShortcode }
			onSave={ save }
		/>
	);

	const nav = ( as ) => (
		<Nav
			as={ as }
			current={ panelOpen ? step : '' }
			reels={ attached.length }
			onStep={ selectStep }
		/>
	);

	const index = STEP_IDS.indexOf( step );
	const isPlace = step === 'place';
	const noReels =
		! loading && showsNothing( styles, attached, !! boot.hasWoo );
	const fields = fieldsFor( styles, setStyle );
	const Settings = BODIES[ step ];
	let body;

	if ( loading ) {
		body = (
			<Pad size="small">
				<Waiting columns={ 1 } rows="56px 56px 56px 56px" n={ 4 } />
			</Pad>
		);
	} else if ( step === 'reels' ) {
		body = (
			<ReelsStep
				attached={ attached }
				setAttached={ setAttached }
				version={ libraryVersion }
				onCreate={ () => setCreating( true ) }
				covered={ creating }
				onWatch={ watch }
				styles={ styles }
				set={ setStyle }
			/>
		);
	} else if ( isPlace ) {
		body = (
			<PlaceStep
				id={ savedId }
				label={ label }
				styles={ styles }
				fields={ fields }
				firstReel={ attached[ 0 ]?.id }
				noReels={ noReels }
				onChooseReels={ () => move( 'reels' ) }
				onSave={ save }
				saving={ saving }
			/>
		);
	} else {
		body = (
			<Settings
				styles={ styles }
				set={ setStyle }
				fields={ fields }
				device={ device }
			/>
		);
	}

	// A sheet of its own: text for screen readers only is placed inside it, and
	// scrolls along, instead of making the whole page longer.
	const inside = (
		<Sheet>
			<Pad size="small">
				<VStack spacing={ 1 }>
					<Text upperCase size={ 11 } weight={ 600 } variant="muted">
						{ isPlace
							? __( 'Last step', 'productreels' )
							: sprintf(
									/* translators: 1: this step's number, 2: how many setting steps. */
									__( 'Step %1$d of %2$d', 'productreels' ),
									index + 1,
									SETTING_STEPS
								) }
					</Text>
					<Heading
						ref={ heading }
						tabIndex={ -1 }
						level={ 2 }
						size={ 20 }
					>
						{ STEPS[ index ].label }
					</Heading>
					<Text variant="muted" lineHeight="1.5">
						{ STEPS[ index ].text }
					</Text>
				</VStack>
			</Pad>
			{ body }
		</Sheet>
	);

	const backNext = (
		<BackNext
			current={ step }
			dirty={ dirty && ! loading }
			saving={ saving }
			onStep={ move }
			onSave={ save }
		/>
	);

	// A new step starts at the top of its panel, hence the keys.
	const settings = wide ? (
		<Sheet borderRight>
			<Column
				bottom={
					<Sheet borderTop>
						<Pad size="small">{ backNext }</Pad>
					</Sheet>
				}
			>
				<Pad key={ step } isScrollable size="none">
					{ inside }
				</Pad>
			</Column>
		</Sheet>
	) : (
		<Sheet>
			<Column>
				<Pad key={ step } isScrollable size="none">
					<Grid templateColumns="minmax(0, 600px)" justify="center">
						<VStack spacing={ 0 }>
							{ inside }
							<Line />
							<Pad size="small">{ backNext }</Pad>
						</VStack>
					</Grid>
				</Pad>
			</Column>
		</Sheet>
	);

	const onPages =
		isPlace && boot.hasWoo && styles.productPage?.show
			? styles.productPage.position
			: '';
	const chooses = step === 'reels' && panelOpen;

	const preview = (
		<Preview
			widget={ widget }
			styles={ shown }
			loading={ loading }
			place={ onPages }
			device={ device }
			onDevice={ setDevice }
			seeing={ seeing }
			onSeeing={ ( what ) => {
				setQuiet( false );
				setSeeing( what );
			} }
			opened={ opened }
			stacked={ ! wide }
			full={ ! panelOpen }
			onFull={ () => setPanelOpen( ! panelOpen ) }
			onOpen={ watch }
			onClose={ () => setSeeing( 'page' ) }
			onChoose={ chooses ? undefined : () => move( 'reels' ) }
			onSave={ () => saveRef.current() }
		/>
	);

	let rows;
	let parts;

	if ( wide ) {
		const columns = [
			rail ? '96px' : '',
			panelOpen && ( rail ? '364px' : '340px' ),
			'minmax(0, 1fr)',
		];

		rows = rail ? 'auto minmax(0, 1fr)' : 'auto auto minmax(0, 1fr)';
		parts = (
			<>
				{ ! rail && nav( 'row' ) }
				<Grid
					templateColumns={ columns.filter( Boolean ).join( ' ' ) }
					templateRows="minmax(0, 1fr)"
					gap={ 0 }
				>
					{ rail && nav( 'rail' ) }
					{ panelOpen && settings }
					{ preview }
				</Grid>
			</>
		);
	} else {
		rows = panelOpen
			? 'auto minmax(0, 44fr) auto minmax(0, 56fr)'
			: 'auto minmax(0, 1fr)';
		parts = (
			<>
				{ preview }
				{ panelOpen && nav( 'tabs' ) }
				{ panelOpen && settings }
			</>
		);
	}

	return (
		<>
			<StillPage />
			<Grid
				columns={ 1 }
				gap={ 0 }
				templateRows={ `calc(100dvh - ${ adminBar }px)` }
			>
				<Grid columns={ 1 } gap={ 0 } templateRows={ rows }>
					{ bar }
					{ parts }
				</Grid>
			</Grid>

			{ creating && (
				<ReelEditor
					reelId={ 0 }
					onClose={ () => setCreating( false ) }
					onSaved={ ( reel ) => {
						setCreating( false );

						// It joins the widget, and shows up in the library.
						if ( reel && reel.id ) {
							setAttached( ( from ) => [ ...from, reel ] );
							setLibraryVersion( ( from ) => from + 1 );
						}
					} }
				/>
			) }

			{ asking === 'rename' && (
				<Rename
					name={ name }
					onClose={ () => setAsking( null ) }
					onDone={ ( value ) => {
						setName( value );
						setAsking( null );
					} }
				/>
			) }

			{ asking === 'discard' && (
				<Confirm
					title={ __( 'Discard changes?', 'productreels' ) }
					confirm={ __( 'Discard changes', 'productreels' ) }
					cancel={ __( 'Keep editing', 'productreels' ) }
					danger
					onConfirm={ discard }
					onClose={ () => setAsking( null ) }
				>
					{ savedId
						? sprintf(
								/* translators: %s: the widget's name. */
								__(
									'Your changes to %s since the last save will be lost.',
									'productreels'
								),
								label
							)
						: __(
								'The widget goes back to the layout and shape you chose when you created it.',
								'productreels'
							) }
				</Confirm>
			) }

			{ asking === 'delete' && (
				<Confirm
					title={ sprintf(
						/* translators: %s: a reel title or widget name. */
						__( 'Delete “%s”?', 'productreels' ),
						label
					) }
					confirm={ __( 'Delete widget', 'productreels' ) }
					danger
					onConfirm={ removeWidget }
					onClose={ () => setAsking( null ) }
				>
					{ __(
						'Pages that use its shortcode or block will show nothing. Its reels stay in your library.',
						'productreels'
					) }
				</Confirm>
			) }
		</>
	);
};
