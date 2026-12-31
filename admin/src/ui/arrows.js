/**
 * Arrows for going back and going on. They point the other way in languages
 * read from the right.
 */

import { isRTL } from '@wordpress/i18n';
import {
	arrowLeft,
	arrowRight,
	chevronLeft,
	chevronRight,
} from '@wordpress/icons';

export const backArrow = isRTL() ? arrowRight : arrowLeft;
export const before = isRTL() ? chevronRight : chevronLeft;
export const after = isRTL() ? chevronLeft : chevronRight;
