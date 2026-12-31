/**
 * A custom button's form values and their rules, apart from the form so
 * they can be checked on their own.
 */

import { __ } from '@wordpress/i18n';

/**
 * The form's values for a link, or for a new one.
 *
 * @param {Object|null} link A custom link, or null.
 * @return {Object} The draft.
 */
export const linkDraft = ( link ) => ( {
	buttonText: link?.buttonText || '',
	buttonUrl: link?.buttonUrl || '',
	campaignName: link?.campaignName || '',
	// 1.0.0 opened new buttons in a new tab unless told otherwise.
	openInNewTab: link ? link.openInNewTab !== false : true,
	customClass: link?.customClass || '',
} );

const isWebLink = ( value ) => {
	try {
		const parsed = new URL( value );

		return parsed.protocol === 'http:' || parsed.protocol === 'https:';
	} catch ( error ) {
		return false;
	}
};

/**
 * What is wrong with a draft, field by field.
 *
 * @param {Object} draft The draft.
 * @return {Object} Messages keyed by field; empty when it can be saved.
 */
export const validateLink = ( draft ) => {
	const errors = {};
	const url = draft.buttonUrl.trim();

	if ( draft.buttonText.trim() === '' ) {
		errors.buttonText = __(
			'Add the words shoppers see on the button.',
			'productreels'
		);
	}

	if ( url === '' ) {
		errors.buttonUrl = __(
			'Add the link the button opens.',
			'productreels'
		);
	} else if ( ! isWebLink( url ) ) {
		errors.buttonUrl =
			! /^[a-z][a-z0-9+.-]*:/i.test( url ) &&
			isWebLink( `https://${ url }` )
				? __( 'Add https:// to the start of the link.', 'productreels' )
				: __(
						"This isn't a full web link. It should look like https://yourstore.com/sale.",
						'productreels'
					);
	}

	return errors;
};
