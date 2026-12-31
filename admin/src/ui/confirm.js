/**
 * Every question asked before something is lost, on WordPress's AlertDialog.
 *
 * `onConfirm` may return a promise: the dialog then waits, with a spinner on
 * its button. Rejecting keeps the dialog open and shows the error in it.
 *
 * @param {Object}   props           Props.
 * @param {string}   props.title     The question.
 * @param {string}   props.children  What happens, as plain text.
 * @param {string}   props.confirm   The button that does it.
 * @param {string}   props.cancel    The button that doesn't.
 * @param {boolean}  props.danger    Whether it can't be undone.
 * @param {Function} props.onConfirm Does it.
 * @param {Function} props.onClose   Closes the dialog, whatever was chosen.
 * @return {Object} The dialog.
 */

import { __ } from '@wordpress/i18n';
import { AlertDialog } from './wp';

export const Confirm = ( {
	title,
	children,
	confirm,
	cancel,
	danger = false,
	onConfirm,
	onClose,
} ) => (
	<AlertDialog.Root
		open
		onOpenChange={ ( open ) => ! open && onClose() }
		onConfirm={ () => {
			const result = onConfirm();

			return result && typeof result.then === 'function'
				? result.then(
						() => undefined,
						( error ) => ( {
							close: false,
							error:
								error?.message ||
								__(
									'Something went wrong. Please try again.',
									'productreels'
								),
						} )
					)
				: undefined;
		} }
	>
		<AlertDialog.Popup
			intent={ danger ? 'irreversible' : 'default' }
			title={ title }
			description={ children }
			confirmButtonText={ confirm }
			cancelButtonText={ cancel || __( 'Cancel', 'productreels' ) }
		/>
	</AlertDialog.Root>
);
