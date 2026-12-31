/**
 * A new name for the widget. An empty field isn't a name.
 */

import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Input } from '../../ui/kit';
import { Button, Dialog } from '../../ui/wp';

export const Rename = ( { name, onClose, onDone } ) => {
	const [ value, setValue ] = useState( name );
	const good = value.trim() !== '';
	const done = () => {
		if ( good ) {
			onDone( value.trim() );
		}
	};

	return (
		<Dialog.Root open onOpenChange={ ( open ) => ! open && onClose() }>
			<Dialog.Popup size="small">
				<Dialog.Header>
					<Dialog.Title>
						{ __( 'Rename widget', 'productreels' ) }
					</Dialog.Title>
					<Dialog.CloseIconButton />
				</Dialog.Header>
				<Dialog.Content>
					<Input
						label={ __( 'Name', 'productreels' ) }
						help={ __(
							'Shoppers see it only if you turn the heading on.',
							'productreels'
						) }
						maxLength={ 191 }
						value={ value }
						onChange={ setValue }
						onFocus={ ( event ) => event.target.select() }
						onKeyDown={ ( event ) => {
							if (
								event.key === 'Enter' &&
								! event.nativeEvent.isComposing
							) {
								event.preventDefault();
								done();
							}
						} }
					/>
				</Dialog.Content>
				<Dialog.Footer>
					<Button
						variant="outline"
						tone="neutral"
						onClick={ onClose }
					>
						{ __( 'Cancel', 'productreels' ) }
					</Button>
					<Button disabled={ ! good } onClick={ done }>
						{ __( 'Save name', 'productreels' ) }
					</Button>
				</Dialog.Footer>
			</Dialog.Popup>
		</Dialog.Root>
	);
};
