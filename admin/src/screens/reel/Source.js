/**
 * Where a reel's videos come from: an upload, the Media Library, or links to
 * YouTube Shorts, Vimeo or a video file.
 *
 * Links go in one per line. The caller checks them (`onAddLinks` resolves with
 * the lines it refused) and nothing is added until every line is good, so an
 * error can name the line to fix and the numbers still match what is typed.
 */

import { forwardRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { plus, upload } from '@wordpress/icons';
import { Area, Pick, Say } from '../../ui/kit';
import {
	Button,
	DropZone,
	Flex,
	FormFileUpload,
	Icon,
	Pad,
	Surface,
	Text,
	VStack,
	useViewportMatch,
} from '../../ui/wp';

const LINKS = {
	youtube: {
		label: __( 'YouTube Shorts links', 'productreels' ),
		sample: 'https://www.youtube.com/shorts/aB3dE5fG7hI',
	},
	vimeo: {
		label: __( 'Vimeo links', 'productreels' ),
		sample: 'https://vimeo.com/123456789',
	},
	hosted: {
		label: __( 'Links to video files', 'productreels' ),
		sample: 'https://example.com/my-video.mp4',
	},
};

/**
 * "2, 4 and 7" in the admin's language.
 *
 * @param {number[]} numbers Line numbers.
 * @return {string} The list.
 */
const listOf = ( numbers ) => {
	const words = numbers.map( String );

	try {
		return new Intl.ListFormat(
			document.documentElement.lang || undefined,
			{ type: 'conjunction' }
		).format( words );
	} catch ( error ) {
		return words.join( ', ' );
	}
};

/**
 * Which lines are wrong.
 *
 * @param {string}   source youtube, vimeo or hosted.
 * @param {number[]} lines  The refused line numbers, from 1.
 * @return {string} The message.
 */
const wrongLines = ( source, lines ) => {
	const list = listOf( lines );

	if ( source === 'youtube' ) {
		return sprintf(
			/* translators: %s: a line number, or a list of them. */
			_n(
				'Line %s isn’t a YouTube link',
				'Lines %s aren’t YouTube links',
				lines.length,
				'productreels'
			),
			list
		);
	}

	if ( source === 'vimeo' ) {
		return sprintf(
			/* translators: %s: a line number, or a list of them. */
			_n(
				'Line %s isn’t a Vimeo link',
				'Lines %s aren’t Vimeo links',
				lines.length,
				'productreels'
			),
			list
		);
	}

	return sprintf(
		/* translators: %s: a line number, or a list of them. */
		_n(
			'Line %s isn’t a link to a video file',
			'Lines %s aren’t links to video files',
			lines.length,
			'productreels'
		),
		list
	);
};

/** What the picker starts with: an upload, and no links typed yet. */
export const FRESH = { source: 'upload', text: '' };

export const Source = forwardRef(
	(
		{ draft, onDraft, limit, onFiles, library, onLibrary, onAddLinks },
		ref
	) => {
		const roomy = useViewportMatch( 'large' );
		const { source, text } = draft;
		const [ problem, setProblem ] = useState( null );
		const [ checking, setChecking ] = useState( false );
		const links = LINKS[ source ];

		const add = async () => {
			const entries = text
				.split( '\n' )
				.map( ( line, index ) => ( {
					url: line.trim(),
					line: index + 1,
				} ) )
				.filter( ( entry ) => entry.url !== '' );

			if ( checking || entries.length === 0 ) {
				return;
			}

			setChecking( true );
			setProblem( null );

			try {
				const { refused, failed } = await onAddLinks(
					source,
					entries.map( ( entry ) => entry.url )
				);

				// A check that didn't come back says nothing about the links,
				// so it comes first: no one should fix links that were fine.
				if ( failed ) {
					setProblem( {
						title: __( 'Couldn’t check the links', 'productreels' ),
						text: __(
							'Check your connection, then try again.',
							'productreels'
						),
					} );
				} else if ( refused.length > 0 ) {
					setProblem( {
						title: wrongLines(
							source,
							refused.map( ( index ) => entries[ index ].line )
						),
						text: sprintf(
							/* translators: %s: an example link. */
							__( 'It should look like %s', 'productreels' ),
							links.sample
						),
					} );
				}
			} finally {
				setChecking( false );
			}
		};

		return (
			<VStack spacing={ 3 } ref={ ref }>
				<Pick
					quiet
					label={ __( 'Where the video comes from', 'productreels' ) }
					value={ source }
					onChange={ ( next ) => {
						onDraft( { source: next, text } );
						setProblem( null );
					} }
					options={ [
						[ 'upload', __( 'Upload', 'productreels' ) ],
						[
							'youtube',
							roomy
								? __( 'YouTube Shorts', 'productreels' )
								: __( 'YouTube', 'productreels' ),
						],
						[ 'vimeo', __( 'Vimeo', 'productreels' ) ],
						[
							'hosted',
							roomy
								? __( 'Video link', 'productreels' )
								: __( 'Link', 'productreels' ),
						],
					] }
				/>

				{ source === 'upload' && (
					<Surface variant="secondary" size="none">
						<DropZone
							label={ __(
								'Drop your videos here',
								'productreels'
							) }
							onFilesDrop={ onFiles }
						/>
						<Pad size="medium">
							<VStack spacing={ 2 } alignment="center">
								<Icon icon={ upload } size={ 28 } />
								<Text size={ 15 } weight={ 600 } align="center">
									{ __(
										'Drop vertical videos here',
										'productreels'
									) }
								</Text>
								<Text
									variant="muted"
									align="center"
									lineHeight="1.5"
								>
									{ limit
										? sprintf(
												/* translators: %s: the upload limit, e.g. 64 MB. */
												__(
													'MP4 plays everywhere. Up to %s each. Add several and they play one after the other.',
													'productreels'
												),
												limit
											)
										: __(
												'MP4 plays everywhere. Add several and they play one after the other.',
												'productreels'
											) }
								</Text>
								<Flex justify="center" gap={ 2 } wrap>
									<FormFileUpload
										__next40pxDefaultSize
										variant="primary"
										accept="video/*"
										multiple
										onChange={ ( event ) =>
											onFiles( event.target.files )
										}
									>
										{ __(
											'Select videos',
											'productreels'
										) }
									</FormFileUpload>
									<Button
										ref={ library }
										variant="outline"
										tone="neutral"
										onClick={ onLibrary }
									>
										{ __(
											'Choose from Media Library',
											'productreels'
										) }
									</Button>
								</Flex>
							</VStack>
						</Pad>
					</Surface>
				) }

				{ links && (
					<VStack spacing={ 4 }>
						<Area
							label={ links.label }
							help={ __(
								'One link on each line. You can add several at once.',
								'productreels'
							) }
							placeholder={ links.sample }
							rows={ 3 }
							spellCheck="false"
							aria-invalid={ problem ? true : undefined }
							value={ text }
							onChange={ ( next ) => {
								onDraft( { source, text: next } );
								setProblem( null );
							} }
							onKeyDown={ ( event ) => {
								if (
									event.key === 'Enter' &&
									( event.metaKey || event.ctrlKey )
								) {
									event.preventDefault();
									add();
								}
							} }
						/>
						{ problem && (
							<Say
								intent="error"
								role="alert"
								title={ problem.title }
							>
								{ problem.text }
							</Say>
						) }
						<Flex justify="flex-start">
							<Button
								variant="outline"
								disabled={ text.trim() === '' }
								loading={ checking }
								onClick={ add }
							>
								<Button.Icon icon={ plus } />
								{ __( 'Add videos', 'productreels' ) }
							</Button>
						</Flex>
					</VStack>
				) }
			</VStack>
		);
	}
);
