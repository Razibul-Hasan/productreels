/**
 * Advanced step: when videos load, and a class for a developer's own CSS.
 */

import { __ } from '@wordpress/i18n';
import { Section } from './fields';

export const AdvancedStep = ( { fields } ) => (
	<>
		<Section title={ __( 'Loading', 'productreels' ) }>
			{ fields.toggle(
				'lazyLoad',
				__( 'Lazy load videos', 'productreels' ),
				__(
					'Loads a video only when it’s needed, so your pages stay fast. We suggest leaving this on.',
					'productreels'
				)
			) }
		</Section>
		<Section title={ __( 'Custom CSS', 'productreels' ) }>
			{ fields.text( 'customClass', __( 'CSS class', 'productreels' ), {
				help: __(
					'Only for developers. Put a space between two classes.',
					'productreels'
				),
				placeholder: 'my-reels',
				spellCheck: false,
				autoComplete: 'off',
			} ) }
		</Section>
	</>
);
