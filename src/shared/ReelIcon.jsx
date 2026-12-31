/**
 * An icon on the storefront: tiles, product cards and the player.
 *
 * The admin draws WordPress's own icons instead.
 */

import { STOREFRONT_ICONS } from './icons-storefront';
import { IconSvg } from './IconSvg';

export const ReelIcon = ( { name, ...rest } ) => (
	<IconSvg markup={ STOREFRONT_ICONS[ name ] } name={ name } { ...rest } />
);
