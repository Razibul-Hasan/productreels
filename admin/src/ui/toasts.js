/**
 * Messages: brief confirmations of something the person just did, on
 * WordPress's own Snackbar.
 *
 * Bottom centre of the app, a few seconds each; an error stays until it is
 * dismissed (see toast-rules.js). Every timer pauses while a message is
 * hovered or holds focus, so one being read never vanishes mid-sentence. A
 * loading message has no timer; whoever created it resolves it.
 *
 * toast( message, variant ), success(), error(), loading(), resolve( id,
 * message, variant ) and dismiss( id ). Each of them also takes an options
 * object last: { action: { label, onClick } }.
 *
 * The Snackbar itself reads every message to screen readers.
 */

import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { AtBottom, useBarOpen } from './bottom';
import { autoDismisses } from './toast-rules';
import { Flex, Grid, Snackbar, Spinner, VStack, useViewportMatch } from './wp';

const DURATION = 5000;

const ToastContext = createContext( null );

let nextId = 0;

const Messages = ( { toasts, onDismiss, onHold, onRelease } ) => {
	const roomy = useViewportMatch( 'large' );
	const above = useBarOpen();

	return (
		<AtBottom above={ above }>
			<Grid
				templateColumns={
					roomy ? '400px' : 'min(400px, calc(100vw - 32px))'
				}
				role="region"
				aria-label={ __( 'Notifications', 'productreels' ) }
				onPointerEnter={ onHold }
				onPointerLeave={ onRelease }
				onFocus={ onHold }
				onBlur={ ( event ) => {
					if (
						! event.currentTarget.contains( event.relatedTarget )
					) {
						onRelease();
					}
				} }
			>
				<VStack spacing={ 2 }>
					{ toasts.map( ( toast ) => (
						<Flex key={ toast.id } justify="center">
							<Snackbar
								explicitDismiss
								politeness={
									toast.variant === 'error'
										? 'assertive'
										: 'polite'
								}
								icon={
									toast.variant === 'loading' ? (
										<Spinner />
									) : null
								}
								actions={
									toast.action
										? [
												{
													label: toast.action.label,
													onClick:
														toast.action.onClick,
												},
											]
										: []
								}
								onRemove={ () => onDismiss( toast.id ) }
							>
								{ toast.message }
							</Snackbar>
						</Flex>
					) ) }
				</VStack>
			</Grid>
		</AtBottom>
	);
};

export const ToastProvider = ( { children } ) => {
	const [ toasts, setToasts ] = useState( [] );
	const timers = useRef( new Map() );
	const held = useRef( false );

	const dismiss = useCallback( ( id ) => {
		clearTimeout( timers.current.get( id ) );
		timers.current.delete( id );
		setToasts( ( current ) =>
			current.filter( ( toast ) => toast.id !== id )
		);
	}, [] );

	const schedule = useCallback(
		( id ) => {
			clearTimeout( timers.current.get( id ) );

			if ( ! held.current ) {
				timers.current.set(
					id,
					setTimeout( () => dismiss( id ), DURATION )
				);
			}
		},
		[ dismiss ]
	);

	const push = useCallback(
		( message, variant = 'success', options = {} ) => {
			const id = ++nextId;

			setToasts( ( current ) => [
				...current,
				{ id, message, variant, ...options },
			] );

			if ( autoDismisses( variant ) ) {
				schedule( id );
			}

			return id;
		},
		[ schedule ]
	);

	const resolve = useCallback(
		( id, message, variant = 'success', options = {} ) => {
			setToasts( ( current ) =>
				current.map( ( toast ) =>
					toast.id === id
						? { id, message, variant, ...options }
						: toast
				)
			);

			if ( autoDismisses( variant ) ) {
				schedule( id );
			} else {
				clearTimeout( timers.current.get( id ) );
			}
		},
		[ schedule ]
	);

	const hold = useCallback( () => {
		held.current = true;
		timers.current.forEach( ( timer ) => clearTimeout( timer ) );
		timers.current.clear();
	}, [] );

	const release = useCallback( () => {
		held.current = false;
		setToasts( ( current ) => {
			current
				.filter( ( toast ) => autoDismisses( toast.variant ) )
				.forEach( ( toast ) => schedule( toast.id ) );

			return current;
		} );
	}, [ schedule ] );

	const value = useMemo(
		() => ( {
			toast: push,
			success: ( message, options ) =>
				push( message, 'success', options ),
			error: ( message, options ) => push( message, 'error', options ),
			loading: ( message, options ) =>
				push( message, 'loading', options ),
			resolve,
			dismiss,
		} ),
		[ push, resolve, dismiss ]
	);

	return (
		<ToastContext.Provider value={ value }>
			{ children }
			{ toasts.length > 0 && (
				<Messages
					toasts={ toasts }
					onDismiss={ ( id ) => {
						// The pointer and focus leave with the message, so
						// release the hold here.
						dismiss( id );
						release();
					} }
					onHold={ hold }
					onRelease={ release }
				/>
			) }
		</ToastContext.Provider>
	);
};

export const useToasts = () => {
	const context = useContext( ToastContext );

	if ( ! context ) {
		throw new Error( 'useToasts must be used inside a ToastProvider.' );
	}

	return context;
};
