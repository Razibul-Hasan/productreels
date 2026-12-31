/**
 * The editor's steps, in the order people take them.
 */

import { __ } from '@wordpress/i18n';
import {
	brush,
	code,
	layout,
	play,
	settings,
	tag,
	video,
} from '@wordpress/icons';

export const STEPS = [
	{
		id: 'reels',
		label: __( 'Reels', 'productreels' ),
		icon: video,
		text: __(
			'Choose which videos this widget shows. Drag them to change the order.',
			'productreels'
		),
	},
	{
		id: 'layout',
		label: __( 'Layout', 'productreels' ),
		icon: layout,
		text: __(
			'Pick a layout, then set the size, spacing and heading.',
			'productreels'
		),
	},
	{
		id: 'look',
		label: __( 'Look', 'productreels' ),
		icon: brush,
		text: __(
			'How each reel looks before a shopper taps it. It’s good to go, so change only what you like.',
			'productreels'
		),
	},
	{
		id: 'player',
		label: __( 'Player', 'productreels' ),
		icon: play,
		text: __(
			'What happens when a shopper taps a reel and it opens.',
			'productreels'
		),
	},
	{
		id: 'card',
		label: __( 'Product card', 'productreels' ),
		short: __( 'Card', 'productreels' ),
		icon: tag,
		text: __(
			'How your product looks on the video, and how shoppers buy it.',
			'productreels'
		),
	},
	{
		id: 'advanced',
		label: __( 'Advanced', 'productreels' ),
		icon: settings,
		text: __( 'Most stores can skip this step.', 'productreels' ),
	},
	{
		id: 'place',
		label: __( 'Place it', 'productreels' ),
		icon: code,
		text: __(
			'Show this widget on your store. Pick the way that suits you.',
			'productreels'
		),
	},
];

export const STEP_IDS = STEPS.map( ( step ) => step.id );

/** Place it is where the work ends up, not one more setting: no number. */
export const SETTING_STEPS = STEPS.length - 1;

/**
 * The steps that are about the open reel, not the page.
 *
 * @param {string} id A step.
 * @return {boolean} Whether it is one of them.
 */
export const inPlayer = ( id ) => id === 'player' || id === 'card';
