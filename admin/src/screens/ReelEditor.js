/**
 * The reel dialog: add or change one reel.
 *
 * Beside the form, the reel on a phone, in the storefront's own player: every
 * change shows there at once. In the form, the two things a reel can't do
 * without come first, numbered: 1. Video (where the clips come from, and their
 * order) and 2. Shop this reel (products and buttons, each picked in a dialog
 * of its own). Then the optional part, Title and cover.
 *
 * What is saved is what 1.0.0 saved: { title, thumbnail, links, files }, in
 * the same shapes, through the same requests. Save stays enabled: the footer
 * says what is missing and Save goes to it. A picked moment becomes a picture
 * in the Media Library only when the reel is saved.
 *
 * Opened from Reels, Widgets, the widget editor and Statistics. Props:
 * `reelId` (0 for a new reel), `onClose`, `onSaved( reel )`.
 */

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { formatClock } from '@shared/format';
import { check, close, plus, trash } from '@wordpress/icons';
import { boot, products as productsApi, reels as reelsApi } from '../api';
import { formatNumber } from '../format';
import { useReturnFocus } from '../hooks/use-return-focus';
import { useUnsavedChanges } from '../hooks/use-unsaved-guard';
import { rowForError, sortLinkResults } from '../link-results';
import {
	fileLabel,
	formatSize,
	frameGrabber,
	isAllowedVideo,
	libraryFile,
	openImageFrame,
	openVideoFrame,
	playsIn,
	saveFrame,
	uploadMedia,
} from '../media';
import { Confirm } from '../ui/confirm';
import { Input, Say, Sheet, Waiting } from '../ui/kit';
import { ReelThumb } from '../ui/pictures';
import { Trouble } from '../ui/states';
import { useToasts } from '../ui/toasts';
import {
	Button,
	Dialog,
	Flex,
	FlexBlock,
	FlexItem,
	Grid,
	Line,
	Meter,
	Pad,
	Text,
	VStack,
	useViewportMatch,
} from '../ui/wp';
import { splitBySize, tooBigMessage } from '../upload-limit';
import { uuid } from '../uuid';
import { ButtonForm } from './reel/ButtonForm';
import { CoverPick } from './reel/CoverPick';
import { ProductPicker } from './reel/ProductPicker';
import { ReelPreview } from './reel/ReelPreview';
import { ShopRows } from './reel/ShopRows';
import { FRESH, Source } from './reel/Source';
import { Fold, Part, Rows } from './reel/parts';
import { shortUrl } from './reel/short-url';

const isEmbed = ( file ) =>
	file.source === 'youtube' || file.source === 'vimeo';

const SOURCES = {
	native: __( 'Uploaded', 'productreels' ),
	youtube: __( 'YouTube Shorts', 'productreels' ),
	vimeo: __( 'Vimeo', 'productreels' ),
	hosted: __( 'Video link', 'productreels' ),
};

const snapshot = ( title, thumbnail, files, links ) =>
	JSON.stringify( { title, thumbnail, files, links } );

const moved = ( list, from, to ) => {
	if ( to < 0 || to >= list.length ) {
		return list;
	}

	const next = [ ...list ];

	next.splice( to, 0, ...next.splice( from, 1 ) );

	return next;
};

/**
 * Files that aren't videos.
 *
 * @param {string[]} names Their names.
 * @return {Object[]} One problem, or none.
 */
const notVideos = ( names ) =>
	names.length === 0
		? []
		: [
				{
					key: 'type',
					title:
						names.length === 1
							? sprintf(
									/* translators: %s: file name. */
									__( '%s isn’t a video', 'productreels' ),
									names[ 0 ]
								)
							: sprintf(
									/* translators: %s: number of files. */
									_n(
										'%s file isn’t a video',
										'%s files aren’t videos',
										names.length,
										'productreels'
									),
									formatNumber( names.length )
								),
					text: __(
						'Choose a video file instead, like an MP4.',
						'productreels'
					),
				},
			];

/**
 * Files over the server's upload limit.
 *
 * @param {string[]} names Their names.
 * @param {File[]}   all   Everything that was dropped, for their sizes.
 * @return {Object[]} One problem, or none.
 */
const tooBigFiles = ( names, all ) => {
	if ( names.length === 0 ) {
		return [];
	}

	const limit = formatSize( boot.maxUploadSize );

	if ( names.length > 1 ) {
		return [
			{
				key: 'size',
				title: tooBigMessage( names, limit ),
				text: __(
					'Make them smaller, or put them on YouTube and paste the links.',
					'productreels'
				),
			},
		];
	}

	return [
		{
			key: 'size',
			title: sprintf(
				/* translators: %s: file name. */
				__( '%s is too big', 'productreels' ),
				names[ 0 ]
			),
			text: sprintf(
				/* translators: 1: the file's size, 2: the upload limit, e.g. 64 MB. */
				__(
					'It is %1$s. Your server takes files up to %2$s. Make the video smaller, or put it on YouTube and paste the link.',
					'productreels'
				),
				formatSize(
					all.find( ( file ) => file.name === names[ 0 ] ).size
				),
				limit
			),
		},
	];
};

/**
 * What to say about a format some browsers, or none at all, can play.
 *
 * @param {Object} file A clip.
 * @return {string} The warning, or an empty string.
 */
const formatWarning = ( file ) => {
	const plays = isEmbed( file ) ? 'everywhere' : playsIn( file.mime_type );

	if ( plays === 'none' ) {
		return __(
			'Browsers can’t play this type of file, so shoppers won’t see it. Save it as MP4 (H.264) and add it again.',
			'productreels'
		);
	}

	return plays === 'some'
		? __(
				'Some browsers can’t play this type of file. Save it as MP4 (H.264) and add it again.',
				'productreels'
			)
		: '';
};

export const ReelEditor = ( { reelId, onClose, onSaved } ) => {
	useReturnFocus();

	const toasts = useToasts();
	const wide = useViewportMatch( 'medium' );
	const isNew = ! reelId;

	const [ loading, setLoading ] = useState( ! isNew );
	// The folded parts that are open. Kept here: the media window takes the
	// dialog's place for a while, and what was open must still be.
	const [ unfolded, setUnfolded ] = useState( {
		title: false,
		preview: false,
	} );
	const unfold = ( part, open ) =>
		setUnfolded( ( now ) => ( { ...now, [ part ]: open } ) );
	const [ loadFailed, setLoadFailed ] = useState( false );
	const [ attempt, setAttempt ] = useState( 0 );
	const [ title, setTitle ] = useState( '' );
	const [ thumbnail, setThumbnail ] = useState( '' );
	const [ files, setFiles ] = useState( [] );
	const [ links, setLinks ] = useState( [] );
	const [ viewCount, setViewCount ] = useState( 0 );
	const [ pick, setPick ] = useState( null );
	const [ uploads, setUploads ] = useState( [] );
	const [ sizes, setSizes ] = useState( {} );
	const [ adding, setAdding ] = useState( false );
	const [ draft, setDraft ] = useState( FRESH );
	const [ problems, setProblems ] = useState( [] );
	const [ found, setFound ] = useState( {} );
	const [ tagging, setTagging ] = useState( false );
	const [ button, setButton ] = useState( null );
	const [ discarding, setDiscarding ] = useState( false );
	const [ saving, setSaving ] = useState( false );
	const [ saveError, setSaveError ] = useState( '' );
	// WordPress's media window opens below a dialog, so this one steps aside.
	const [ away, setAway ] = useState( false );

	const initial = useRef( snapshot( '', '', [], [] ) );
	const aborts = useRef( new Map() );
	const popup = useRef( null );
	const source = useRef( null );
	const more = useRef( null );
	const tags = useRef( null );
	const library = useRef( null );
	const image = useRef( null );
	const back = useRef( null );
	const focusNext = useRef( '' );
	// Whether the source picker is on links, or still has some that were typed.
	const linking = useRef( false );

	linking.current = draft.source !== 'upload' || draft.text.trim() !== '';

	const sourceTab = () =>
		source.current?.querySelector( '[role="radio"][aria-checked="true"]' );

	/* ---------------------------------------------------------- loading */

	useEffect( () => {
		if ( isNew ) {
			return undefined;
		}

		let gone = false;

		setLoading( true );
		setLoadFailed( false );

		reelsApi
			.get( reelId )
			.then( ( reel ) => {
				if ( gone ) {
					return;
				}

				const nextFiles = reel.files || [];
				const nextLinks = Array.isArray( reel.links ) ? reel.links : [];

				setTitle( reel.title || '' );
				setThumbnail( reel.thumbnail || '' );
				setFiles( nextFiles );
				setLinks( nextLinks );
				setViewCount( reel.view_count || 0 );
				initial.current = snapshot(
					reel.title || '',
					reel.thumbnail || '',
					nextFiles,
					nextLinks
				);
				setLoading( false );
			} )
			.catch( () => {
				if ( ! gone ) {
					setLoadFailed( true );
					setLoading( false );
				}
			} );

		return () => {
			gone = true;
		};
	}, [ reelId, isNew, attempt ] );

	// Where focus goes when the control that had it is gone.
	useEffect( () => {
		const next = focusNext.current;
		const page = popup.current?.ownerDocument;
		const now = page?.activeElement;

		focusNext.current = '';

		if ( next === 'source' ) {
			// The tabs draw themselves a moment after the rest.
			window.requestAnimationFrame( () => sourceTab()?.focus() );
		} else if ( next === 'tags' ) {
			tags.current?.focus();
		} else if (
			next === 'more' &&
			// An upload that finishes in the background must not pull focus away.
			( ! now || now === page.body || now === popup.current )
		) {
			more.current?.focus();
		}
	} );

	// Uploads still running when the dialog closes are cancelled.
	useEffect( () => {
		const running = aborts.current;

		return () => running.forEach( ( abort ) => abort() );
	}, [] );

	/* ----------------------------------------------------------- videos */

	const addFiles = ( incoming, bytes = {} ) => {
		if ( incoming.length === 0 ) {
			return;
		}

		setFiles( ( current ) => [ ...current, ...incoming ] );
		setSizes( ( current ) => ( { ...current, ...bytes } ) );
		focusNext.current = 'more';
	};

	const chooseVideos = () => {
		back.current = library;
		setAway( true );
		openVideoFrame(
			( { items, rejected } ) => {
				const bytes = {};

				items.forEach( ( { file, size } ) => {
					bytes[ file.file_uuid ] = size;
				} );
				setProblems( notVideos( rejected ) );
				addFiles(
					items.map( ( { file } ) => file ),
					bytes
				);

				if ( items.length > 0 ) {
					setAdding( false );
				}
			},
			() => setAway( false )
		);
	};

	const chooseCover = () => {
		back.current = image;
		setAway( true );
		openImageFrame(
			( url ) => {
				setPick( null );
				setThumbnail( url );
			},
			() => setAway( false )
		);
	};

	const upload = ( file ) => {
		const key = uuid();
		const preview = URL.createObjectURL( file );
		const { promise, abort } = uploadMedia( file, ( progress ) =>
			setUploads( ( current ) =>
				current.map( ( entry ) =>
					entry.key === key ? { ...entry, progress } : entry
				)
			)
		);

		aborts.current.set( key, abort );
		setUploads( ( current ) => [
			...current,
			{ key, name: file.name, progress: 0, preview },
		] );

		promise
			.then( ( media ) => {
				const entry = libraryFile( media );

				addFiles( [ entry ], { [ entry.file_uuid ]: file.size } );

				// It may end while links are being typed: those stay.
				if ( ! linking.current ) {
					setAdding( false );
				}
			} )
			.catch( ( error ) => {
				if ( error.message !== 'aborted' ) {
					setProblems( ( current ) => [
						...current,
						{
							key,
							title: sprintf(
								/* translators: %s: file name. */
								__( '%s didn’t upload', 'productreels' ),
								file.name
							),
							text: error.message,
						},
					] );
				}
			} )
			.finally( () => {
				aborts.current.delete( key );
				URL.revokeObjectURL( preview );
				setUploads( ( current ) =>
					current.filter( ( entry ) => entry.key !== key )
				);
			} );
	};

	const uploadFiles = ( list ) => {
		const all = Array.from( list || [] );
		// Over the server's limit: refused now, rather than failing after
		// minutes of uploading. The rest still goes up.
		const { fits, tooBig } = splitBySize(
			all.filter( isAllowedVideo ),
			boot.maxUploadSize
		);

		setProblems( [
			...notVideos(
				all
					.filter( ( file ) => ! isAllowedVideo( file ) )
					.map( ( file ) => file.name )
			),
			...tooBigFiles( tooBig, all ),
		] );
		fits.forEach( upload );
	};

	// The server must recognise every link, and a YouTube or Vimeo box only
	// takes its own links. A check that never came back is reported as that,
	// not as a wrong link.
	const addLinks = async ( kind, urls ) => {
		const results = await Promise.all(
			urls.map( async ( url ) => {
				try {
					const result = await reelsApi.validateUrl( url, kind );

					return kind !== 'hosted' && result.source !== kind
						? { refused: true }
						: { ok: { url, result } };
				} catch ( error ) {
					return rowForError( error );
				}
			} )
		);
		const outcome = sortLinkResults( results );

		if ( outcome.refused.length === 0 && ! outcome.failed ) {
			setProblems( [] );
			addFiles(
				results.map( ( { ok: { url, result } } ) => ( {
					file_uuid: uuid(),
					wp_media_id: 0,
					url,
					mime_type: result.mime_type,
					source: result.source,
					provider_id: result.provider_id,
					poster_url: result.poster_url,
					duration: result.duration,
				} ) )
			);
			setAdding( false );
			setDraft( FRESH );
		}

		return outcome;
	};

	const removeClip = ( index ) => {
		if ( index >= files.length ) {
			aborts.current.get( uploads[ index - files.length ]?.key )?.();

			return;
		}

		if ( files.length + uploads.length === 1 ) {
			focusNext.current = 'source';
		}

		setFiles( files.filter( ( _, at ) => at !== index ) );
	};

	/* ------------------------------------------------------------ cover */

	const ownFile = files.find( ( file ) => ! isEmbed( file ) );
	const ownVideo = ownFile ? ownFile.url : '';
	const provider = ! ownFile && files[ 0 ] ? files[ 0 ].source : null;

	// A picked moment belongs to the clip it came from: it stays the cover
	// when the clips are reordered, and goes only with that clip.
	useEffect( () => {
		if ( pick && ! files.some( ( file ) => file.url === pick.src ) ) {
			setPick( null );
		}
	}, [ files, pick ] );

	// The moment comes first and its picture a little later; until then the
	// picture before it stays in the preview.
	const pickFrame = useCallback(
		( time, picture ) =>
			setPick( ( current ) =>
				time === null
					? null
					: {
							time,
							src: ownVideo,
							preview: picture || current?.preview || '',
							drawn: Boolean( picture ),
						}
			),
		[ ownVideo ]
	);

	const coverUrl = pick?.preview || thumbnail;
	let cover = { kind: 'first' };

	if ( pick && pick.src === ownVideo ) {
		cover = {
			kind: 'frame',
			time: pick.time,
			picture: pick.drawn ? pick.preview : '',
		};
	} else if ( pick || thumbnail ) {
		cover = { kind: 'image' };
	}

	/* ------------------------------------------------------------ links */

	const productIds = links
		.filter( ( link ) => link.btn_type === 'product' )
		.map( ( link ) => Number( link.product_id ) );
	const missingIds = productIds
		.filter( ( id ) => ! ( id in found ) )
		.join( ',' );

	useEffect( () => {
		if ( ! boot.hasWoo || missingIds === '' ) {
			return undefined;
		}

		let gone = false;
		const ids = missingIds.split( ',' ).map( Number );

		productsApi
			.batch( ids )
			.then( ( list ) => {
				if ( gone ) {
					return;
				}

				const known = Object.fromEntries(
					ids.map( ( id ) => [ id, null ] )
				);

				( list || [] ).forEach( ( product ) => {
					known[ Number( product.id ) ] = product;
				} );
				setFound( ( current ) => ( { ...current, ...known } ) );
			} )
			.catch( () => {} );

		return () => {
			gone = true;
		};
	}, [ missingIds ] );

	const tagged = () =>
		new Map(
			links
				.filter( ( link ) => link.btn_type === 'product' )
				.map( ( link ) => {
					const id = Number( link.product_id );

					return [ id, found[ id ] || { id, name: link.buttonText } ];
				} )
		);

	// Products still ticked keep their link (and its btn_uuid, so their clicks
	// keep counting); unticked ones go; new ones join at the end.
	const tagProducts = ( chosen ) => {
		const known = {};

		chosen.forEach( ( product, id ) => {
			if ( product.price_html !== undefined ) {
				known[ id ] = product;
			}
		} );

		const kept = links.filter(
			( link ) =>
				link.btn_type !== 'product' ||
				chosen.has( Number( link.product_id ) )
		);
		const added = Array.from( chosen.values() )
			.filter( ( product ) => ! productIds.includes( product.id ) )
			.map( ( product ) => ( {
				btn_type: 'product',
				btn_uuid: uuid(),
				product_id: product.id,
				buttonText: product.name,
			} ) );

		setFound( ( current ) => ( { ...current, ...known } ) );
		setLinks( [ ...kept, ...added ] );
		setTagging( false );
	};

	const saveButton = ( values ) => {
		const { link } = button;
		const next = {
			btn_type: 'custom',
			// An edit keeps the original key so its click history survives.
			btn_uuid: link?.btn_uuid || uuid(),
			...values,
		};

		setLinks(
			link
				? links.map( ( entry ) =>
						entry.btn_uuid === link.btn_uuid ? next : entry
					)
				: [ ...links, next ]
		);
		setButton( null );
	};

	/* ------------------------------------------------------ save, close */

	const dirty =
		snapshot( title, thumbnail, files, links ) !== initial.current ||
		pick !== null ||
		uploads.length > 0;

	// Back, reload or a WordPress menu link would close the dialog, cancel its
	// uploads and lose its edits, so the app asks first.
	const clearUnsaved = useUnsavedChanges(
		dirty,
		title.trim() || __( 'this reel', 'productreels' )
	);

	const busy = uploads.length > 0;
	const usable = ! loading && ! loadFailed;
	let missing = '';

	if ( busy ) {
		missing = __( 'Wait for the upload to finish.', 'productreels' );
	} else if ( files.length === 0 && links.length === 0 ) {
		missing = __(
			'Add a video and a product or button to save this reel.',
			'productreels'
		);
	} else if ( files.length === 0 ) {
		missing = __( 'Add a video to save this reel.', 'productreels' );
	} else if ( links.length === 0 ) {
		missing = __(
			'Add a product or a button to save this reel.',
			'productreels'
		);
	}

	let note = missing;

	if ( ! usable ) {
		note = '';
	} else if ( ! missing ) {
		note = isNew
			? __( 'Everything is ready.', 'productreels' )
			: __(
					'Changes show up in every widget that uses this reel.',
					'productreels'
				);
	}

	const saveCover = async () => {
		if ( ! pick ) {
			return thumbnail;
		}

		const grab = frameGrabber( pick.src );

		try {
			return await saveFrame( await grab.grab( pick.time ) );
		} catch ( error ) {
			throw new Error(
				__(
					'The cover couldn’t be saved. Upload an image instead.',
					'productreels'
				)
			);
		} finally {
			grab.destroy();
		}
	};

	const save = async () => {
		if ( ! usable || busy || saving ) {
			return;
		}

		if ( missing ) {
			// Without clips the source picker is always there.
			( files.length === 0 ? sourceTab() : tags.current )?.focus();

			return;
		}

		setSaving( true );
		setSaveError( '' );

		try {
			const payload = {
				title,
				thumbnail: await saveCover(),
				links,
				files,
			};
			const saved = isNew
				? await reelsApi.create( payload )
				: await reelsApi.update( reelId, payload );

			toasts.success( __( 'Reel saved', 'productreels' ) );
			clearUnsaved();
			onSaved( saved );
		} catch ( error ) {
			setSaveError( error.message );
			setSaving( false );
		}
	};

	const leave = () => {
		// The dialogs on top close first, and so does WordPress's media window.
		if ( saving || away || tagging || button || discarding ) {
			return;
		}

		if ( dirty ) {
			setDiscarding( true );
		} else {
			onClose();
		}
	};

	/* ----------------------------------------------------------- render */

	const reel = useMemo(
		() => ( {
			id: reelId || 0,
			title,
			thumbnail: coverUrl,
			links,
			files,
			view_count: viewCount,
		} ),
		[ reelId, title, coverUrl, links, files, viewCount ]
	);

	const clips = [
		...files.map( ( file ) => {
			const name = isEmbed( file )
				? shortUrl( file.url )
				: fileLabel( file );
			const from = SOURCES[ file.source ] || SOURCES.hosted;
			const warning = formatWarning( file );
			let text = from;

			if ( file.source === 'native' && sizes[ file.file_uuid ] ) {
				text = sprintf(
					/* translators: %s: file size, like 8.4 MB. */
					__( 'Uploaded, %s', 'productreels' ),
					formatSize( sizes[ file.file_uuid ] )
				);
			} else if ( file.duration > 0 ) {
				text = `${ from }, ${ formatClock( file.duration ) }`;
			}

			return {
				key: file.file_uuid,
				name,
				text,
				picture: <ReelThumb reel={ { file } } w={ 30 } h={ 48 } />,
				below: warning && <Say intent="warning">{ warning }</Say>,
				remove: {
					icon: trash,
					label: sprintf(
						/* translators: %s: a video, product or button. */
						__( 'Remove: %s', 'productreels' ),
						name
					),
				},
			};
		} ),
		...uploads.map( ( { key, name, progress, preview } ) => ( {
			key,
			name,
			fixed: true,
			text: sprintf(
				/* translators: %s: percentage uploaded, a whole number. */
				__( 'Uploading, %s%%', 'productreels' ),
				progress
			),
			picture: (
				<ReelThumb
					reel={ { file: { url: preview, source: 'native' } } }
					w={ 30 }
					h={ 48 }
				/>
			),
			below: (
				<Meter.Root
					value={ progress }
					max={ 100 }
					aria-label={ sprintf(
						/* translators: %s: file name. */
						__( 'Uploading %s', 'productreels' ),
						name
					) }
				>
					<Meter.Track>
						<Meter.Indicator tone="brand" />
					</Meter.Track>
				</Meter.Root>
			),
			remove: {
				icon: close,
				label: sprintf(
					/* translators: %s: file name. */
					__( 'Cancel upload: %s', 'productreels' ),
					name
				),
			},
		} ) ),
	];

	let videoText = __(
		'Upload a vertical video, or paste a YouTube Shorts, Vimeo or video link.',
		'productreels'
	);
	let videoStatus = 'needed';

	if ( clips.length > 0 ) {
		videoText = sprintf(
			/* translators: %s: number of clips. */
			_n(
				'%s clip.',
				'%s clips. They play one after the other, like a story.',
				clips.length,
				'productreels'
			),
			formatNumber( clips.length )
		);
		videoStatus = busy ? 'busy' : 'done';
	}

	let form;

	if ( loading ) {
		form = (
			<Waiting
				columns={ 1 }
				rows="28px 66px 28px 66px 40px"
				n={ 5 }
				label={ __( 'Loading reel…', 'productreels' ) }
			/>
		);
	} else if ( loadFailed ) {
		form = (
			<Trouble
				bare
				title={ __( 'Couldn’t load this reel', 'productreels' ) }
				text={ __(
					'Check your connection, then try again.',
					'productreels'
				) }
				onRetry={ () => setAttempt( attempt + 1 ) }
			/>
		);
	} else {
		form = (
			<VStack spacing={ 4 }>
				<Part
					n={ 1 }
					title={ __( 'Video', 'productreels' ) }
					text={ videoText }
					status={ videoStatus }
				>
					{ clips.length > 0 && (
						<Rows
							label={ __( 'Clips', 'productreels' ) }
							items={ clips }
							onMove={ ( from, to ) =>
								setFiles( moved( files, from, to ) )
							}
							onRemove={ removeClip }
						/>
					) }
					{ problems.map( ( problem ) => (
						<Say
							key={ problem.key }
							intent="error"
							role="alert"
							title={ problem.title }
							onClose={ () =>
								setProblems(
									problems.filter(
										( { key } ) => key !== problem.key
									)
								)
							}
						>
							{ problem.text }
						</Say>
					) ) }
					{ clips.length === 0 || adding ? (
						<Source
							ref={ source }
							draft={ draft }
							onDraft={ setDraft }
							limit={ formatSize( boot.maxUploadSize ) }
							onFiles={ uploadFiles }
							library={ library }
							onLibrary={ chooseVideos }
							onAddLinks={ addLinks }
						/>
					) : (
						<Flex justify="flex-start">
							<Button
								ref={ more }
								variant="minimal"
								tone="neutral"
								size="compact"
								onClick={ () => {
									focusNext.current = 'source';
									setAdding( true );
								} }
							>
								<Button.Icon icon={ plus } />
								{ __( 'Add another video', 'productreels' ) }
							</Button>
						</Flex>
					) }
				</Part>
				<Line />
				<Part
					n={ 2 }
					title={ __( 'Shop this reel', 'productreels' ) }
					text={ __(
						'Tag products or add a button. They show over the video so shoppers can buy.',
						'productreels'
					) }
					status={ links.length > 0 ? 'done' : 'needed' }
				>
					<ShopRows
						ref={ tags }
						links={ links }
						products={ found }
						onTag={ () => setTagging( true ) }
						onButton={ ( link ) => setButton( { link } ) }
						onMove={ ( from, to ) =>
							setLinks( moved( links, from, to ) )
						}
						onRemove={ ( index ) => {
							if ( links.length === 1 ) {
								focusNext.current = 'tags';
							}

							setLinks(
								links.filter( ( _, at ) => at !== index )
							);
						} }
					/>
				</Part>
				<Fold
					open={ unfolded.title }
					onOpen={ ( open ) => unfold( 'title', open ) }
					title={ __( 'Title and cover (optional)', 'productreels' ) }
					text={ title.trim() }
				>
					<Input
						label={ __( 'Title', 'productreels' ) }
						placeholder={ __(
							'Glow serum in 20 seconds',
							'productreels'
						) }
						help={ __(
							'Shoppers see it when the reel has no product. It also helps you find the reel.',
							'productreels'
						) }
						value={ title }
						onChange={ setTitle }
					/>
					<CoverPick
						src={ ownVideo }
						provider={ provider }
						cover={ cover }
						image={
							( cover.kind === 'image' && coverUrl ) ||
							files[ 0 ]?.poster_url ||
							''
						}
						onPick={ pickFrame }
						button={ image }
						onImage={ chooseCover }
						onFirst={ () => {
							setPick( null );
							setThumbnail( '' );
						} }
					/>
				</Fold>
			</VStack>
		);
	}

	const preview = <ReelPreview reel={ reel } />;

	return (
		<>
			<Dialog.Root
				open={ ! away }
				onOpenChange={ ( open ) => ! open && leave() }
			>
				<Dialog.Popup
					ref={ popup }
					size="large"
					initialFocus={ () => {
						// Back from the media window: to the button that opened it,
						// or, when it is gone because clips came with it, the next.
						const from = back.current;

						back.current = null;

						if ( from ) {
							return (
								from.current || more.current || popup.current
							);
						}

						return ( isNew && sourceTab() ) || popup.current;
					} }
					finalFocus={ away ? false : undefined }
				>
					<Dialog.Header>
						<Dialog.Title>
							{ isNew
								? __( 'Add reel', 'productreels' )
								: __( 'Edit reel', 'productreels' ) }
						</Dialog.Title>
						<Dialog.CloseIconButton disabled={ saving } />
					</Dialog.Header>
					<Dialog.Content>
						{ wide ? (
							<Grid
								templateColumns="300px minmax(0, 1fr)"
								templateRows="min(680px, calc(100vh - 208px))"
								gap={ 4 }
							>
								{ preview }
								<Pad
									isScrollable
									size={ {
										blockStart: 'none',
										blockEnd: 'xSmall',
										// Room for the ring around what has focus.
										inlineStart: 'xSmall',
										inlineEnd: 'small',
									} }
								>
									<Sheet>{ form }</Sheet>
								</Pad>
							</Grid>
						) : (
							<VStack spacing={ 6 }>
								{ form }
								{ files.length > 0 && (
									<Fold
										open={ unfolded.preview }
										onOpen={ ( open ) =>
											unfold( 'preview', open )
										}
										title={ __(
											'Preview',
											'productreels'
										) }
										text={ __(
											'How it looks when it opens',
											'productreels'
										) }
									>
										{ preview }
									</Fold>
								) }
							</VStack>
						) }
					</Dialog.Content>
					<Dialog.Footer>
						<FlexBlock>
							<VStack spacing={ 3 }>
								{ saveError && (
									<Say
										intent="error"
										role="alert"
										title={ __(
											'Couldn’t save this reel',
											'productreels'
										) }
									>
										{ saveError }
									</Say>
								) }
								<Flex
									gap={ 3 }
									direction={ wide ? 'row' : 'column' }
									align={ wide ? 'center' : 'stretch' }
									expanded
								>
									<FlexBlock>
										<Text
											variant={
												missing ? undefined : 'muted'
											}
											weight={ missing ? 500 : 400 }
											role="status"
										>
											{ note }
										</Text>
									</FlexBlock>
									<FlexItem>
										<Flex gap={ 2 } justify="flex-end">
											<Button
												variant="outline"
												tone="neutral"
												disabled={ saving }
												onClick={ leave }
											>
												{ __(
													'Cancel',
													'productreels'
												) }
											</Button>
											<Button
												disabled={ ! usable || busy }
												loading={ saving }
												onClick={ save }
											>
												<Button.Icon icon={ check } />
												{ __(
													'Save reel',
													'productreels'
												) }
											</Button>
										</Flex>
									</FlexItem>
								</Flex>
							</VStack>
						</FlexBlock>
					</Dialog.Footer>
				</Dialog.Popup>
			</Dialog.Root>

			{ tagging && (
				<ProductPicker
					start={ tagged() }
					onClose={ () => setTagging( false ) }
					onDone={ tagProducts }
					onButton={ () => {
						setTagging( false );
						setButton( { link: null } );
					} }
				/>
			) }

			{ button && (
				<ButtonForm
					link={ button.link }
					onClose={ () => setButton( null ) }
					onDone={ saveButton }
				/>
			) }

			{ discarding && (
				<Confirm
					danger
					title={ __(
						'Discard changes to this reel?',
						'productreels'
					) }
					confirm={ __( 'Discard changes', 'productreels' ) }
					cancel={ __( 'Keep editing', 'productreels' ) }
					onClose={ () => setDiscarding( false ) }
					onConfirm={ onClose }
				>
					{ __(
						'What you changed here will be lost.',
						'productreels'
					) }
				</Confirm>
			) }
		</>
	);
};
