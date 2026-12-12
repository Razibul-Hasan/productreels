/**
 * LinkForm: a custom button on a reel.
 *
 * Same fields as 1.0.0. Text and a full http(s) link are required; campaign,
 * new tab and a CSS class (under Advanced) are optional. Errors say
 * what to do ("Add https:// to the start of the link."). The button's
 * btn_uuid is the caller's business: an edit keeps it, so its clicks keep
 * counting.
 */

import { __ } from '@wordpress/i18n';
import { TextField, Toggle } from './Fields';
import { linkDraft, validateLink } from './link-draft';

export { linkDraft, validateLink };

export const LinkForm = ( { draft, errors, onChange } ) => {
	const set = ( key ) => ( event ) =>
		onChange( { ...draft, [ key ]: event.target.value } );

	return (
		<div className="pr-stackv">
			<div className="pr-fieldgrid">
				<TextField
					label={ __( 'Button text', 'productreels' ) }
					placeholder={ __( 'Shop the look', 'productreels' ) }
					help={ __(
						'Short and specific works best.',
						'productreels'
					) }
					error={ errors.buttonText }
					value={ draft.buttonText }
					onChange={ set( 'buttonText' ) }
					data-field="buttonText"
				/>
				<TextField
					label={ __( 'Campaign', 'productreels' ) }
					placeholder={ __( 'October sale', 'productreels' ) }
					help={ __(
						"Optional. Groups this button's clicks in statistics.",
						'productreels'
					) }
					error={ errors.campaignName }
					value={ draft.campaignName }
					onChange={ set( 'campaignName' ) }
					data-field="campaignName"
				/>
			</div>
			<TextField
				label={ __( 'Link', 'productreels' ) }
				icon="link"
				type="url"
				inputMode="url"
				spellCheck="false"
				placeholder="https://"
				error={ errors.buttonUrl }
				value={ draft.buttonUrl }
				onChange={ set( 'buttonUrl' ) }
				data-field="buttonUrl"
			/>
			<Toggle
				label={ __( 'Open in a new tab', 'productreels' ) }
				description={ __(
					'Keeps the reel open behind it.',
					'productreels'
				) }
				checked={ draft.openInNewTab }
				onChange={ ( value ) =>
					onChange( { ...draft, openInNewTab: value } )
				}
			/>
			{ /* For developers: out of the way unless it's already in use. */ }
			<details className="pr-advanced" open={ !! draft.customClass }>
				<summary className="pr-t-body-strong">
					{ __( 'Advanced', 'productreels' ) }
				</summary>
				<TextField
					label={ __( 'CSS class', 'productreels' ) }
					placeholder={ __( 'optional', 'productreels' ) }
					help={ __(
						'For your own styling. Added to the button.',
						'productreels'
					) }
					value={ draft.customClass }
					onChange={ set( 'customClass' ) }
				/>
			</details>
		</div>
	);
};
