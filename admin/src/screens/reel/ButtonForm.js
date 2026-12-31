/**
 * A button on a reel: any link, with its own words.
 *
 * Text and a full link are needed; the campaign, the new tab and the CSS class
 * are up to whoever makes it. What is wrong shows after the first try, and goes
 * away as soon as it is fixed.
 */

import { useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { check, chevronDown, chevronUp } from '@wordpress/icons';
import { Input, Toggle } from '../../ui/kit';
import { Button, Dialog, Flex, Grid, Text, VStack } from '../../ui/wp';
import { linkDraft, validateLink } from './link-draft';

/**
 * @param {Object}      props         Props.
 * @param {Object|null} props.link    The button to change, or null for a new one.
 * @param {Function}    props.onClose Closes it.
 * @param {Function}    props.onDone  Gets the checked values.
 * @return {Object} The dialog.
 */
export const ButtonForm = ( { link, onClose, onDone } ) => {
	const [ draft, setDraft ] = useState( () => linkDraft( link ) );
	const [ tried, setTried ] = useState( false );
	const [ more, setMore ] = useState( draft.customClass !== '' );
	const words = useRef( null );
	const address = useRef( null );
	const errors = tried ? validateLink( draft ) : {};
	const put = ( key ) => ( value ) =>
		setDraft( { ...draft, [ key ]: value } );

	const done = () => {
		const wrong = validateLink( draft );

		if ( Object.keys( wrong ).length > 0 ) {
			setTried( true );
			( wrong.buttonText ? words : address ).current
				?.querySelector( 'input' )
				?.focus();

			return;
		}

		onDone( {
			buttonText: draft.buttonText.trim(),
			buttonUrl: draft.buttonUrl.trim(),
			openInNewTab: draft.openInNewTab,
			campaignName: draft.campaignName.trim(),
			customClass: draft.customClass.trim(),
		} );
	};

	return (
		<Dialog.Root open onOpenChange={ ( open ) => ! open && onClose() }>
			<Dialog.Popup size="medium">
				<Dialog.Header>
					<Dialog.Title>
						{ link
							? __( 'Edit button', 'productreels' )
							: __( 'Add a button', 'productreels' ) }
					</Dialog.Title>
					<Dialog.CloseIconButton />
				</Dialog.Header>
				<Dialog.Content>
					<VStack spacing={ 5 }>
						<Text variant="muted" size={ 14 }>
							{ __(
								'Shown over the video. Opens any link and counts its clicks.',
								'productreels'
							) }
						</Text>
						<Grid columns={ [ 1, 2 ] } gap={ 4 } align="start">
							<VStack spacing={ 2 } ref={ words }>
								<Input
									label={ __(
										'Button text',
										'productreels'
									) }
									placeholder={ __(
										'Shop the look',
										'productreels'
									) }
									help={ __(
										'Short and specific works best.',
										'productreels'
									) }
									error={ errors.buttonText }
									value={ draft.buttonText }
									onChange={ put( 'buttonText' ) }
								/>
							</VStack>
							<Input
								label={ __(
									'Campaign (optional)',
									'productreels'
								) }
								placeholder={ __(
									'October sale',
									'productreels'
								) }
								help={ __(
									'Groups this button’s clicks in Statistics.',
									'productreels'
								) }
								value={ draft.campaignName }
								onChange={ put( 'campaignName' ) }
							/>
						</Grid>
						<VStack spacing={ 2 } ref={ address }>
							<Input
								type="url"
								label={ __( 'Link', 'productreels' ) }
								placeholder="https://"
								spellCheck="false"
								error={ errors.buttonUrl }
								value={ draft.buttonUrl }
								onChange={ put( 'buttonUrl' ) }
							/>
						</VStack>
						<Toggle
							label={ __( 'Open in a new tab', 'productreels' ) }
							help={ __(
								'Keeps the reel open behind it.',
								'productreels'
							) }
							checked={ draft.openInNewTab }
							onChange={ put( 'openInNewTab' ) }
						/>
						<Flex justify="flex-start">
							<Button
								variant="minimal"
								tone="neutral"
								size="compact"
								aria-expanded={ more }
								onClick={ () => setMore( ! more ) }
							>
								<Button.Icon
									icon={ more ? chevronUp : chevronDown }
								/>
								{ __( 'Advanced', 'productreels' ) }
							</Button>
						</Flex>
						{ more && (
							<Input
								label={ __( 'CSS class', 'productreels' ) }
								help={ __(
									'Only for developers. Added to the button.',
									'productreels'
								) }
								spellCheck="false"
								value={ draft.customClass }
								onChange={ put( 'customClass' ) }
							/>
						) }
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
					<Button onClick={ done }>
						<Button.Icon icon={ check } />
						{ link
							? __( 'Save button', 'productreels' )
							: __( 'Add button', 'productreels' ) }
					</Button>
				</Dialog.Footer>
			</Dialog.Popup>
		</Dialog.Root>
	);
};
