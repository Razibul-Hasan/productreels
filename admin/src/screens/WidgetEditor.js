/**
 * The widget editor (the studio).
 *
 * A header, a rail of steps, the panel for the open step and a dark stage
 * with the live preview. The stage renders through the shared WidgetRenderer,
 * the same component the public bundle uses. That is deliberate and
 * load-bearing: if the editor owned its own copy of the render logic, the
 * preview would drift from what visitors actually see, and every style
 * control would become a guess.
 *
 * Nothing is written until Save. The editor holds the whole widget in local
 * state, so dragging a reel or nudging a slider is instant and costs no
 * request, and the unsaved-changes guard has something real to protect. A
 * widget started from the Create widget dialog (`#/widgets/draft`) has no
 * database record until its first save, exactly as in 1.0.0.
 */

import {
	memo,
	useCallback,
	useDeferredValue,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { WidgetRenderer } from '@shared/WidgetRenderer';
import { Player } from '@shared/player/Player';
import { boot, widgets as widgetsApi } from '../api';
import { editorServices } from '../preview-services';
import {
	Button,
	ConfirmDialog,
	DeviceFrame,
	EmptyState,
	LAYOUTS,
	Notice,
	PLACE_STEP,
	STUDIO_STEPS,
	Skeleton,
	Stage,
	StepNav,
	StudioHeader,
	StudioPanel,
	StudioRail,
	StudioShell,
	useToasts,
} from '../components/pr';
import { useUnsavedChanges } from '../hooks/use-unsaved-guard';
import { clearDraft, readDraft } from './CreateWidget';
import { AdvancedStep } from './editor/AdvancedStep';
import { CardStep } from './editor/CardStep';
import { LayoutStep } from './editor/LayoutStep';
import { LookStep } from './editor/LookStep';
import { PlaceStep } from './editor/PlaceStep';
import { PlayerStep } from './editor/PlayerStep';
import { ReelsStep } from './editor/ReelsStep';
import { showsNothing } from './editor/reel-check';
import {
	OPEN_STEP,
	openStep,
	readSteps,
	rememberStep,
} from './editor/step-memory';

const PANEL_ID = 'pr-studio-panel';

/**
 * The preview, memoized so it re-renders only when the widget, styles or
 * device change, not on every unrelated editor state change (panel toggle,
 * saving flag, dialogs).
 */
const Preview = memo( WidgetRenderer );

/** Each step's panel title and one-line description. */
const STEP_TEXT = {
	reels: {
		title: __( 'Reels', 'productreels' ),
		description: __(
			'Choose which videos this widget shows. Drag them to set the order.',
			'productreels'
		),
	},
	layout: {
		title: __( 'Layout', 'productreels' ),
		description: __(
			'Pick a layout, then set the size, spacing and heading.',
			'productreels'
		),
	},
	look: {
		title: __( 'Look', 'productreels' ),
		description: __(
			'Style each reel as it sits on the page, before anyone presses play.',
			'productreels'
		),
	},
	player: {
		title: __( 'Player', 'productreels' ),
		description: __(
			'The full-screen player that opens when a shopper taps a reel.',
			'productreels'
		),
	},
	card: {
		title: __( 'Product card', 'productreels' ),
		description: __(
			'How tagged products and their buy button appear.',
			'productreels'
		),
	},
	advanced: {
		title: __( 'Advanced', 'productreels' ),
		description: __(
			'Optional. Video loading, and a class for your own CSS.',
			'productreels'
		),
	},
	place: {
		title: __( 'Place it', 'productreels' ),
		description: __(
			'Add this widget to a page with a shortcode, the block editor, Elementor or WPBakery.',
			'productreels'
		),
	},
};

/** Every step in rail order, the last being Place it. */
const ALL_STEPS = STUDIO_STEPS.concat( PLACE_STEP );

const STEP_IDS = ALL_STEPS.map( ( step ) => step.id );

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

	if ( LAYOUTS[ draft.template ] ) {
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

export const WidgetEditor = ( { widgetId, navigate } ) => {
	const toasts = useToasts();
	const isNew = ! widgetId;
	const [ start ] = useState( () =>
		isNew ? startingPoint() : { name: '', styles: boot.defaults }
	);
	const stepKey = isNew ? 'draft' : String( widgetId );

	const [ loading, setLoading ] = useState( ! isNew );
	// A widget that couldn't be opened: the editor gives way to an error.
	const [ loadError, setLoadError ] = useState( null );
	const [ attempt, setAttempt ] = useState( 0 );
	const [ saving, setSaving ] = useState( false );
	const [ name, setName ] = useState( start.name );
	const [ styles, setStyles ] = useState( start.styles );
	const [ attached, setAttached ] = useState( [] );
	const [ savedId, setSavedId ] = useState( widgetId || 0 );
	const [ device, setDevice ] = useState( 'desktop' );
	const [ confirming, setConfirming ] = useState( null );
	const [ deleting, setDeleting ] = useState( false );
	const [ playing, setPlaying ] = useState( null );
	const [ step, setStep ] = useState( () => {
		const remembered = readSteps()[ stepKey ];

		return STEP_IDS.includes( remembered ) ? remembered : 'reels';
	} );
	const [ panelOpen, setPanelOpen ] = useState( true );

	const baseline = useRef( snapshot( start.name, start.styles, [] ) );
	const saved = useRef( {
		name: start.name,
		styles: start.styles,
		attached: [],
	} );

	// A widget with no record yet is unsaved by definition.
	// Derived, not stored: one render per edit instead of two.
	const changed = useMemo(
		() => snapshot( name, styles, attached ) !== baseline.current,
		// baseline is a ref reset by adopt(), which also sets this state.
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[ name, styles, attached, savedId ]
	);
	const dirty = changed || ! savedId;
	const label = name.trim() || __( 'Untitled widget', 'productreels' );
	const clearUnsaved = useUnsavedChanges( dirty, label );

	/** Take a widget as the server returned it as the saved state. */
	const adopt = useCallback( ( widget ) => {
		setName( widget.name );
		setStyles( widget.styles );
		setAttached( widget.reels );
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
	 * Takes a dotted path and a value, or an object of paths to values. The
	 * object form exists because two calls in one event handler both start
	 * from the `styles` this closure captured, so the second silently undoes
	 * the first; a control that must change two keys together hands them
	 * over as one patch.
	 *
	 * @param {string|Object} path  Dotted path, or a { path: value } patch.
	 * @param {*}             value The value, when `path` is a string.
	 */
	const setStyle = ( path, value ) => {
		const patch = typeof path === 'string' ? { [ path ]: value } : path;
		const next = Object.keys( patch ).reduce(
			( acc, key ) => setPath( acc, key, patch[ key ] ),
			styles
		);

		setStyles( next );
	};

	const rename = ( value ) => {
		setName( value );
	};

	const updateReels = ( next ) => {
		setAttached( next );
	};

	const canSave = ! saving && ! loading && dirty;

	const save = async () => {
		if ( ! canSave ) {
			return;
		}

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

			adopt( widget );

			// Saved with nothing to show: say so, and offer the way to fix it.
			const empty = showsNothing( styles, attached );
			const emptyMessage = __(
				'Widget saved. Add reels so it shows on your store.',
				'productreels'
			);
			const chooseReels = __( 'Choose reels', 'productreels' );

			if ( ! first ) {
				toasts.success(
					empty ? emptyMessage : __( 'Widget saved', 'productreels' ),
					empty
						? {
								action: {
									label: chooseReels,
									onClick: () => {
										setStep( 'reels' );
										setPanelOpen( true );
									},
								},
							}
						: {}
				);

				return;
			}

			// The widget exists now: it gets its own address, keeps the step
			// that was open, and the toast offers the next thing to do.
			clearDraft();
			rememberStep( String( widget.id ), step );
			clearUnsaved();
			toasts.success(
				empty ? emptyMessage : __( 'Widget saved', 'productreels' ),
				{
					action: empty
						? {
								label: chooseReels,
								onClick: () => openStep( widget.id, 'reels' ),
							}
						: {
								label: __( 'Place it', 'productreels' ),
								onClick: () =>
									openStep( widget.id, PLACE_STEP.id ),
							},
				}
			);
			navigate( `#/widgets/${ widget.id }` );
		} catch ( error ) {
			toasts.error( error.message );
		} finally {
			setSaving( false );
		}
	};

	// Ctrl+S / Cmd+S saves, unless a dialog (the reel sheet) has the screen.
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

				if ( ! document.querySelector( '.pr-overlay' ) ) {
					saveRef.current();
				}
			}
		};

		document.addEventListener( 'keydown', onKeyDown );

		return () => document.removeEventListener( 'keydown', onKeyDown );
	}, [] );

	// The first-save toast's "Place it".
	useEffect( () => {
		const onOpenStep = ( event ) => {
			if ( event.detail?.id === savedId ) {
				setStep( event.detail.step );
				setPanelOpen( true );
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
		setConfirming( null );
		toasts.success( __( 'Changes discarded', 'productreels' ), {
			icon: 'undo',
		} );
	};

	const removeWidget = async () => {
		setDeleting( true );

		try {
			await widgetsApi.remove( savedId );
			clearUnsaved();
			toasts.success( __( 'Widget deleted', 'productreels' ), {
				icon: 'trash',
			} );
			navigate( '#/widgets' );
		} catch ( error ) {
			toasts.error( error.message );
			setDeleting( false );
			setConfirming( null );
		}
	};

	const duplicateWidget = async () => {
		try {
			const copy = await widgetsApi.duplicate( savedId );

			toasts.success( __( 'Widget duplicated', 'productreels' ), {
				icon: 'duplicate',
			} );
			navigate( `#/widgets/${ copy.id }` );
		} catch ( error ) {
			toasts.error( error.message );
		}
	};

	/**
	 * Open the real player on a reel, exactly as a visitor would see it.
	 *
	 * @param {Object}      reel The reel to start on.
	 * @param {HTMLElement} from The element that opened it, for focus return.
	 */
	const preview = ( reel, from ) => {
		const index = attached.findIndex( ( entry ) => entry.id === reel.id );

		setPlaying( { index: index < 0 ? 0 : index, from: from || null } );
	};

	const selectStep = ( id ) => {
		if ( id === step ) {
			setPanelOpen( ! panelOpen );

			return;
		}

		setStep( id );
		setPanelOpen( true );
		rememberStep( savedId ? String( savedId ) : stepKey, id );
	};

	const menuItems = useMemo(
		() =>
			savedId > 0
				? [
						{
							icon: 'duplicate',
							label: __( 'Duplicate', 'productreels' ),
							hint: changed
								? __( 'Save first', 'productreels' )
								: undefined,
							disabled: changed,
							onSelect: duplicateWidget,
						},
						'-',
						{
							icon: 'trash',
							label: __( 'Delete widget', 'productreels' ),
							danger: true,
							onSelect: () => setConfirming( 'delete' ),
						},
					]
				: [],
		// duplicateWidget only reads savedId.
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[ savedId, changed ]
	);

	// Dragging a slider updates the panel instantly; the heavy preview
	// follows on a lower-priority render.
	const previewStyles = useDeferredValue( styles );
	const previewWidget = useMemo(
		() => ( { id: savedId, name, reels: attached } ),
		[ savedId, name, attached ]
	);

	const stepProps = {
		name,
		styles,
		set: setStyle,
		device,
		setDevice,
	};

	let body = null;

	switch ( step ) {
		case 'reels':
			body = (
				<ReelsStep
					attached={ attached }
					setAttached={ updateReels }
					onPreview={ preview }
					styles={ styles }
					set={ setStyle }
					ready={ ! loading }
				/>
			);
			break;
		case 'layout':
			body = <LayoutStep { ...stepProps } />;
			break;
		case 'look':
			body = <LookStep { ...stepProps } />;
			break;
		case 'player':
			body = <PlayerStep { ...stepProps } />;
			break;
		case 'card':
			body = <CardStep { ...stepProps } />;
			break;
		case 'advanced':
			body = <AdvancedStep { ...stepProps } />;
			break;
		case 'place':
			body = (
				<PlaceStep
					id={ savedId }
					name={ name }
					styles={ styles }
					set={ setStyle }
					onSave={ save }
					saving={ saving }
					noReels={ ! loading && showsNothing( styles, attached ) }
					onChooseReels={ () => selectStep( 'reels' ) }
				/>
			);
			break;
	}

	let stageBody = null;

	if ( loading ) {
		stageBody = <Skeleton variant="cards" count={ 6 } />;
	} else if ( attached.length === 0 ) {
		stageBody = (
			<EmptyState
				panel
				icon="film"
				title={ __( 'Add reels to see your widget', 'productreels' ) }
				description={
					styles.reelSource === 'product'
						? __(
								'On product pages this widget shows each product’s reels. Pick reels in the Reels step to preview its look, and to show where a product has none.',
								'productreels'
							)
						: __(
								'Pick reels from your library in the Reels step.',
								'productreels'
							)
				}
				actions={
					step !== 'reels' || ! panelOpen ? (
						<Button
							icon="film"
							onClick={ () => {
								setStep( 'reels' );
								setPanelOpen( true );
							} }
						>
							{ __( 'Choose reels', 'productreels' ) }
						</Button>
					) : null
				}
			/>
		);
	} else {
		stageBody = (
			<Preview
				widget={ previewWidget }
				styles={ previewStyles }
				device={ device }
				inEditor
				onOpen={ preview }
				services={ editorServices }
			/>
		);
	}

	const text = STEP_TEXT[ step ];
	const stepIndex = STEP_IDS.indexOf( step );
	const isPlace = step === PLACE_STEP.id;
	// Place it is where the work ends up, not one more setting: it gets no
	// number, and the last setting step leads into it.
	const eyebrow = isPlace
		? __( 'Last step', 'productreels' )
		: sprintf(
				/* translators: 1: this step's number, 2: how many setting steps. */
				__( 'Step %1$d of %2$d', 'productreels' ),
				stepIndex + 1,
				STUDIO_STEPS.length
			);
	const stepNav = (
		<StepNav
			prev={ ALL_STEPS[ stepIndex - 1 ] || null }
			next={ ALL_STEPS[ stepIndex + 1 ] || null }
			onStep={ selectStep }
		/>
	);

	// A deleted widget, a stale link or a dropped connection: say so, rather
	// than an empty editor with a shortcode for a widget that isn't there.
	if ( loadError ) {
		const notFound = loadError.status === 404;

		return (
			<div className="pr-page">
				<Notice
					tone="danger"
					title={
						notFound
							? __(
									'This widget no longer exists.',
									'productreels'
								)
							: __( 'Couldn’t open this widget.', 'productreels' )
					}
					actions={
						<>
							{ ! notFound && (
								<Button
									size="sm"
									variant="primary"
									onClick={ () => {
										setLoadError( null );
										setLoading( true );
										setAttempt( ( count ) => count + 1 );
									} }
								>
									{ __( 'Try again', 'productreels' ) }
								</Button>
							) }
							<Button
								size="sm"
								onClick={ () => navigate( '#/widgets' ) }
							>
								{ __( 'Back to widgets', 'productreels' ) }
							</Button>
						</>
					}
				>
					{ notFound ? null : loadError.message }
				</Notice>
			</div>
		);
	}

	return (
		<>
			<StudioShell
				panelOpen={ panelOpen }
				header={
					<StudioHeader
						name={ name }
						onRename={ rename }
						dirty={ dirty }
						canDiscard={ changed }
						id={ savedId }
						onDiscard={ () =>
							changed ? setConfirming( 'discard' ) : null
						}
						menuItems={ menuItems }
						onSave={ save }
						saving={ saving }
						canSave={ canSave }
					/>
				}
				rail={
					<StudioRail
						current={ step }
						panelOpen={ panelOpen }
						reels={ attached.length }
						panelId={ PANEL_ID }
						onSelect={ selectStep }
					/>
				}
				panel={
					panelOpen && (
						<StudioPanel
							// A new step starts at the top of its panel.
							key={ step }
							id={ PANEL_ID }
							title={ text.title }
							description={ text.description }
							eyebrow={ eyebrow }
							footer={ stepNav }
						>
							{ body }
						</StudioPanel>
					)
				}
				stage={
					<Stage device={ device } onDevice={ setDevice }>
						{ /* The empty state sits on the stage at full size; inside
						     the zoomed page it would be too small to read. */ }
						{ ! loading && attached.length === 0 ? (
							<div className="pr-stage__empty">{ stageBody }</div>
						) : (
							<DeviceFrame
								device={ device }
								url={ window.location.host }
							>
								{ stageBody }
							</DeviceFrame>
						) }
					</Stage>
				}
			/>

			{ playing && (
				<Player
					widget={ previewWidget }
					styles={ styles }
					startReel={ playing.index }
					services={ editorServices }
					returnFocusTo={ playing.from }
					onClose={ () => setPlaying( null ) }
				/>
			) }

			{ confirming === 'discard' && (
				<ConfirmDialog
					title={ __( 'Discard changes?', 'productreels' ) }
					confirm={ __( 'Discard changes', 'productreels' ) }
					cancelLabel={ __( 'Keep editing', 'productreels' ) }
					icon="alert"
					onConfirm={ discard }
					onClose={ () => setConfirming( null ) }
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
				</ConfirmDialog>
			) }

			{ confirming === 'delete' && (
				<ConfirmDialog
					title={ sprintf(
						/* translators: %s: a reel title or widget name. */
						__( 'Delete “%s”?', 'productreels' ),
						label
					) }
					confirm={ __( 'Delete widget', 'productreels' ) }
					busy={ deleting }
					onConfirm={ removeWidget }
					onClose={ () => setConfirming( null ) }
				>
					{ __(
						'Pages that use its shortcode or block will show nothing. Its reels stay in your library.',
						'productreels'
					) }
				</ConfirmDialog>
			) }
		</>
	);
};
