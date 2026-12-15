/**
 * The player's short message, with an optional link to act on it.
 */

import { useEffect } from '@wordpress/element';

const TOAST_MS = 4000;
// Longer when there is something to press.
const TOAST_LINK_MS = 6000;

/**
 * @param {Object}   props
 * @param {Object}   props.toast  { tone, message, link: { href, text, newTab }, id }, or null.
 * @param {Function} props.onDone Called when its time is up.
 * @return {Object|null} The toast.
 */
export const PlayerToast = ( { toast, onDone } ) => {
	useEffect( () => {
		if ( ! toast ) {
			return undefined;
		}

		const timer = setTimeout(
			onDone,
			toast.link ? TOAST_LINK_MS : TOAST_MS
		);

		return () => clearTimeout( timer );
	}, [ toast, onDone ] );

	if ( ! toast ) {
		return null;
	}

	const { tone, message, link } = toast;

	return (
		<div
			className={ `prs-toast prs-toast--${ tone } pr-t-label` }
			role="status"
			data-wr-no-swipe=""
		>
			<span>{ message }</span>
			{ link && (
				<a
					className="prs-toast__link"
					href={ link.href }
					target={ link.newTab ? '_blank' : undefined }
					rel={ link.newTab ? 'noopener noreferrer' : undefined }
					onPointerDown={ ( event ) => event.stopPropagation() }
					onClick={ ( event ) => event.stopPropagation() }
				>
					{ link.text }
				</a>
			) }
		</div>
	);
};
