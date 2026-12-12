/**
 * Whether a toast goes away by itself.
 *
 * Confirmations do, after a few seconds. An error stays until it is
 * dismissed: it is often the only account of why something didn't happen,
 * and reading it shouldn't be a race. A loading toast waits to be resolved.
 *
 * @param {string} variant The toast's variant.
 * @return {boolean} True when it should time out.
 */
export const autoDismisses = ( variant ) =>
	variant !== 'loading' && variant !== 'error';
