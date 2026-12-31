/**
 * What a screen shows instead of its content: nothing here yet, nothing
 * found, or something went wrong.
 */

import { __ } from '@wordpress/i18n';
import { caution } from '@wordpress/icons';
import { Button, Card, EmptyState, Flex, Pad } from './wp';

/**
 * A friendly empty state in a white card.
 *
 * @param {Object}  props          Props.
 * @param {Object}  props.icon     A WordPress icon.
 * @param {string}  props.title    What happened.
 * @param {string}  props.text     What to do about it.
 * @param {boolean} props.bare     Leave the card out (inside a dialog or a card).
 * @param {Object}  props.children The buttons.
 * @return {Object} The state.
 */
export const Nothing = ( { icon, title, text, bare, children } ) => {
	const state = (
		<Pad size="large">
			<Flex justify="center">
				<EmptyState.Root>
					{ icon && <EmptyState.Icon icon={ icon } /> }
					<EmptyState.Title>{ title }</EmptyState.Title>
					{ text && (
						<EmptyState.Description>
							{ text }
						</EmptyState.Description>
					) }
					{ children && (
						<EmptyState.Actions>{ children }</EmptyState.Actions>
					) }
				</EmptyState.Root>
			</Flex>
		</Pad>
	);

	return bare ? state : <Card.Root>{ state }</Card.Root>;
};

// Something didn't load: what, why, and a way to try again.
export const Trouble = ( { onRetry, busy, children, icon, ...rest } ) => (
	<Nothing icon={ icon || caution } { ...rest }>
		{ onRetry && (
			<Button size="compact" loading={ busy } onClick={ onRetry }>
				{ __( 'Try again', 'productreels' ) }
			</Button>
		) }
		{ children }
	</Nothing>
);
