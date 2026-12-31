/**
 * The way through the editor's steps: a rail of icons on a big screen, a row
 * of names on a laptop, seven small icons on a tablet or phone. Under the
 * settings, Back and Next.
 */

import { __, sprintf } from '@wordpress/i18n';
import { check } from '@wordpress/icons';
import { formatNumber } from '../../format';
import { after, before } from '../../ui/arrows';
import { PictureButton, Sheet, Tone } from '../../ui/kit';
import { IconCount } from '../../ui/pictures';
import {
	Button,
	Flex,
	Grid,
	Icon,
	Line,
	Pad,
	Surface,
	Text,
	VStack,
	useViewportMatch,
} from '../../ui/wp';
import { SETTING_STEPS, STEPS } from './steps';

const Step = ( { as, step, on, count, onClick } ) => {
	const { label, icon } = step;
	const name = count
		? sprintf(
				/* translators: 1: a step's name, 2: number of reels chosen. */
				__( '%1$s, %2$s chosen', 'productreels' ),
				label,
				formatNumber( count )
			)
		: label;
	const props = { 'aria-current': on ? 'step' : undefined, onClick };

	if ( as === 'row' ) {
		return (
			<Button
				size="compact"
				tone={ on ? 'brand' : 'neutral' }
				variant={ on ? 'solid' : 'minimal' }
				aria-label={ name }
				{ ...props }
			>
				<Button.Icon icon={ icon } />
				{ count ? `${ label } (${ formatNumber( count ) })` : label }
			</Button>
		);
	}

	const rail = as === 'rail';

	return (
		<Tone of={ on ? 'tint' : '' }>
			<Surface isBorderless size="none">
				<PictureButton label={ name } { ...props }>
					<Pad
						size={ {
							blockStart: 'xSmall',
							blockEnd: 'xSmall',
							inlineStart: 'none',
							inlineEnd: 'none',
						} }
					>
						<VStack spacing={ rail ? 1 : 0 } alignment="center">
							{ count ? (
								<IconCount icon={ icon } count={ count } />
							) : (
								<Icon icon={ icon } size={ 26 } />
							) }
							<Text
								size={ rail ? 13 : 11 }
								weight={ on ? 600 : 500 }
								align="center"
							>
								{ rail ? label : step.short || label }
							</Text>
						</VStack>
					</Pad>
				</PictureButton>
			</Surface>
		</Tone>
	);
};

/**
 * All the steps.
 *
 * @param {Object}   props         Props.
 * @param {string}   props.as      "rail", "row" or "tabs".
 * @param {string}   props.current The open step, or empty when the panel is folded.
 * @param {number}   props.reels   How many reels the widget has.
 * @param {Function} props.onStep  Called with a step's id.
 * @return {Object} The navigation.
 */
export const Nav = ( { as, current, reels, onStep } ) => {
	const roomy = useViewportMatch( 'small' );
	const items = STEPS.map( ( step ) => (
		<Step
			key={ step.id }
			as={ as }
			step={ step }
			on={ step.id === current }
			count={ step.id === 'reels' ? reels : 0 }
			onClick={ () => onStep( step.id ) }
		/>
	) );
	const label = __( 'Steps', 'productreels' );

	if ( as === 'rail' ) {
		// The last step is not a setting: a line sets it apart.
		items.splice( SETTING_STEPS, 0, <Line key="line" /> );

		return (
			<Sheet borderRight>
				<Pad size="xSmall">
					<VStack
						spacing={ 1 }
						role="navigation"
						aria-label={ label }
					>
						{ items }
					</VStack>
				</Pad>
			</Sheet>
		);
	}

	if ( as === 'row' ) {
		return (
			<Sheet borderBottom>
				<Pad size="xSmall">
					<Flex
						justify="center"
						gap={ 1 }
						role="navigation"
						aria-label={ label }
					>
						{ items }
					</Flex>
				</Pad>
			</Sheet>
		);
	}

	const side = roomy ? 'small' : 'none';

	return (
		<Sheet borderBottom>
			<Pad
				size={ {
					blockStart: 'xSmall',
					blockEnd: 'xSmall',
					inlineStart: side,
					inlineEnd: side,
				} }
			>
				<Grid
					columns={ STEPS.length }
					gap={ 1 }
					role="navigation"
					aria-label={ label }
				>
					{ items }
				</Grid>
			</Pad>
		</Sheet>
	);
};

// Back to the step before, on to the next, or Save at the end.
export const BackNext = ( { current, dirty, saving, onStep, onSave } ) => {
	const at = STEPS.findIndex( ( step ) => step.id === current );
	const back = STEPS[ at - 1 ];
	const next = STEPS[ at + 1 ];

	return (
		<Flex justify={ back ? 'space-between' : 'flex-end' }>
			{ back && (
				<Button
					variant="minimal"
					tone="neutral"
					size="compact"
					aria-label={ sprintf(
						/* translators: %s: the name of a step. */
						__( 'Back: %s', 'productreels' ),
						back.label
					) }
					onClick={ () => onStep( back.id ) }
				>
					<Button.Icon icon={ before } />
					{ back.label }
				</Button>
			) }
			{ next && (
				<Button
					variant="outline"
					tone="neutral"
					size="compact"
					onClick={ () => onStep( next.id ) }
				>
					{ sprintf(
						/* translators: %s: the name of a step. */
						__( 'Next: %s', 'productreels' ),
						next.label
					) }
					<Button.Icon icon={ after } />
				</Button>
			) }
			{ ! next && (
				<Button
					size="compact"
					disabled={ ! dirty && ! saving }
					loading={ saving }
					onClick={ onSave }
				>
					<Button.Icon icon={ check } />
					{ dirty
						? __( 'Save widget', 'productreels' )
						: __( 'Saved', 'productreels' ) }
				</Button>
			) }
		</Flex>
	);
};
