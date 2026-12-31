/**
 * Create widget: name, layout and shape, before the editor opens.
 *
 * Nothing is written here. "Choose reels" keeps the three answers as a draft
 * for this browser tab and opens the editor on `#/widgets/draft`, where the
 * widget stays unsaved until Save widget creates it, exactly as 1.0.0's
 * create screen did (one POST, on the first save). Keeping the draft in
 * sessionStorage means a reload of the editor still starts from what was
 * chosen.
 */

import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { boot } from '../api';
import { after } from '../ui/arrows';
import { Input, Pick } from '../ui/kit';
import { Diagram, LAYOUTS, Layouts, TallChoice } from '../ui/pictures';
import { Button, Dialog, Grid, Text, VStack, useViewportMatch } from '../ui/wp';
import { rememberStep } from './editor/step-memory';

export const DRAFT_ROUTE = '#/widgets/draft';

const DRAFT_KEY = 'productreels_widget_draft';

let memoryDraft = null;

/**
 * The layout, shape and name chosen in the dialog, if any.
 *
 * @return {{name: string, template: string, shape: string}|null} The draft.
 */
export const readDraft = () => {
	try {
		const stored = window.sessionStorage.getItem( DRAFT_KEY );

		if ( stored ) {
			return JSON.parse( stored );
		}
	} catch ( error ) {
		// Storage blocked or the value unreadable: fall back to memory.
	}

	return memoryDraft;
};

const writeDraft = ( draft ) => {
	memoryDraft = draft;

	try {
		window.sessionStorage.setItem( DRAFT_KEY, JSON.stringify( draft ) );
	} catch ( error ) {
		// Memory is enough for this page load.
	}
};

/** Forget the draft once the widget exists. */
export const clearDraft = () => {
	memoryDraft = null;

	try {
		window.sessionStorage.removeItem( DRAFT_KEY );
	} catch ( error ) {
		// Nothing stored.
	}
};

export const shapes = () => [
	[ 'rectangle', __( 'Rectangle', 'productreels' ) ],
	[ 'circle', __( 'Circle', 'productreels' ) ],
];

export const CreateWidgetDialog = ( { navigate, onClose } ) => {
	const wide = useViewportMatch( 'medium' );
	const [ name, setName ] = useState( '' );
	const [ template, setTemplate ] = useState(
		boot.defaults?.template || 'carousel'
	);
	const [ shape, setShape ] = useState( boot.defaults?.shape || 'rectangle' );

	const submit = () => {
		writeDraft( { name: name.trim(), template, shape } );
		// Every new widget starts on Reels, whatever step the last draft was on.
		rememberStep( 'draft', 'reels' );
		navigate( DRAFT_ROUTE );
	};

	return (
		<Dialog.Root open onOpenChange={ ( open ) => ! open && onClose() }>
			<Dialog.Popup size="large">
				<Dialog.Header>
					<Dialog.Title>
						{ __( 'Create widget', 'productreels' ) }
					</Dialog.Title>
					<Dialog.CloseIconButton />
				</Dialog.Header>
				<Dialog.Content>
					<VStack spacing={ 6 }>
						<Text variant="muted" size={ 14 }>
							{ __(
								'Choose how reels sit on the page. You can change it any time.',
								'productreels'
							) }
						</Text>
						<Input
							label={ __( 'Widget name', 'productreels' ) }
							placeholder={ __(
								'Homepage stories',
								'productreels'
							) }
							help={ __(
								'Shown above the reels only if you turn on the heading.',
								'productreels'
							) }
							maxLength={ 191 }
							value={ name }
							onChange={ setName }
							onKeyDown={ ( event ) => {
								if (
									event.key === 'Enter' &&
									! event.nativeEvent.isComposing
								) {
									event.preventDefault();
									submit();
								}
							} }
						/>
						{ wide ? (
							<Grid
								columns={ 5 }
								gap={ 3 }
								role="group"
								aria-label={ __( 'Layout', 'productreels' ) }
							>
								{ Object.entries( LAYOUTS ).map(
									( [ id, { label, text } ] ) => (
										<TallChoice
											key={ id }
											on={ template === id }
											title={ label }
											text={ text }
											art={
												<Diagram
													kind={ id }
													on={ template === id }
													tick
												/>
											}
											onClick={ () => setTemplate( id ) }
										/>
									)
								) }
							</Grid>
						) : (
							<Layouts
								value={ template }
								onChange={ setTemplate }
							/>
						) }
						<Grid
							templateColumns={
								wide ? '320px' : 'minmax(0, 1fr)'
							}
						>
							<Pick
								label={ __( 'Reel shape', 'productreels' ) }
								value={ shape }
								onChange={ setShape }
								options={ shapes() }
							/>
						</Grid>
					</VStack>
				</Dialog.Content>
				<Dialog.Footer>
					<Button
						variant="outline"
						tone="neutral"
						onClick={ onClose }
					>
						{ __( 'Cancel', 'productreels' ) }
					</Button>
					<Button onClick={ submit }>
						{ __( 'Choose reels', 'productreels' ) }
						<Button.Icon icon={ after } />
					</Button>
				</Dialog.Footer>
			</Dialog.Popup>
		</Dialog.Root>
	);
};
