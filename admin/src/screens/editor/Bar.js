/**
 * The bar on top of the editor: where you are, what the widget is called,
 * whether it is saved, and the buttons that act on all of it.
 */

import { __ } from '@wordpress/i18n';
import { check, pencil, undo } from '@wordpress/icons';
import { after, backArrow } from '../../ui/arrows';
import { Chip, Dot, More, Sheet } from '../../ui/kit';
import {
	Badge,
	Button,
	Flex,
	FlexBlock,
	Grid,
	Heading,
	Icon,
	IconButton,
	Pad,
	Text,
	VStack,
} from '../../ui/wp';
import { shortcodeOf } from '../widgets/shortcode';
import { oneLine } from '../../ui/one-line';

/**
 * @param {Object}   props            Props.
 * @param {boolean}  props.wide       Whether everything fits on one row.
 * @param {string}   props.label      The widget's name.
 * @param {number}   props.id         Its id, once saved.
 * @param {boolean}  props.dirty      Whether there is something to save.
 * @param {boolean}  props.canDiscard Whether there is something to put back.
 * @param {boolean}  props.canSave    Whether Save would do something now.
 * @param {boolean}  props.saving     Whether it is being saved.
 * @param {Array}    props.menu       The menu's items.
 * @param {Function} props.onBack     Back to all widgets.
 * @param {Function} props.onRename   Asks for a new name.
 * @param {Function} props.onDiscard  Asks before putting everything back.
 * @param {Function} props.onCopy     Copies the shortcode.
 * @param {Function} props.onSave     Saves.
 * @return {Object} The bar.
 */
export const Bar = ( {
	wide,
	label,
	id,
	dirty,
	canDiscard,
	canSave,
	saving,
	menu,
	onBack,
	onRename,
	onDiscard,
	onCopy,
	onSave,
} ) => {
	const back = (
		<IconButton
			size="compact"
			variant="minimal"
			tone="neutral"
			icon={ backArrow }
			label={ __( 'Back to widgets', 'productreels' ) }
			onClick={ onBack }
		/>
	);
	const more = (
		<More
			label={ __( 'More actions', 'productreels' ) }
			size="compact"
			items={ menu }
		/>
	);
	let saveText = __( 'Saved', 'productreels' );

	if ( dirty ) {
		saveText = wide
			? __( 'Save widget', 'productreels' )
			: __( 'Save', 'productreels' );
	}

	const save = (
		<Button
			size={ wide ? 'default' : 'compact' }
			disabled={ ! canSave && ! saving }
			loading={ saving }
			aria-keyshortcuts="Control+S Meta+S"
			onClick={ onSave }
		>
			<Button.Icon icon={ check } />
			{ saveText }
		</Button>
	);

	if ( ! wide ) {
		return (
			<Sheet borderBottom>
				<Pad size="xSmall">
					<Flex gap={ 2 }>
						{ back }
						<FlexBlock>
							<VStack spacing={ 0 }>
								<Heading level={ 1 } size={ 15 } { ...oneLine }>
									{ label }
								</Heading>
								{ dirty && (
									<Flex justify="flex-start" gap={ 1 }>
										<Dot />
										<Text variant="muted" size={ 12 }>
											{ __(
												'Unsaved changes',
												'productreels'
											) }
										</Text>
									</Flex>
								) }
							</VStack>
						</FlexBlock>
						{ more }
						{ save }
					</Flex>
				</Pad>
			</Sheet>
		);
	}

	return (
		<Sheet borderBottom>
			<Pad
				size={ {
					blockStart: 'small',
					blockEnd: 'small',
					inlineStart: 'small',
					inlineEnd: 'medium',
				} }
			>
				<Grid
					templateColumns="minmax(0, 1fr) auto"
					templateRows="32px"
					gap={ 4 }
					align="center"
				>
					<Flex justify="flex-start" gap={ 2 }>
						{ back }
						<Button
							size="compact"
							variant="minimal"
							tone="neutral"
							onClick={ onBack }
						>
							{ __( 'Widgets', 'productreels' ) }
						</Button>
						<Icon icon={ after } size={ 20 } />
						<Heading level={ 1 } size={ 16 } { ...oneLine }>
							{ label }
						</Heading>
						<IconButton
							size="small"
							variant="minimal"
							tone="neutral"
							icon={ pencil }
							label={ __( 'Rename widget', 'productreels' ) }
							onClick={ onRename }
						/>
						{ dirty && (
							<Badge intent="medium">
								{ __( 'Unsaved changes', 'productreels' ) }
							</Badge>
						) }
					</Flex>
					<Flex gap={ 3 }>
						{ id > 0 && (
							<Chip
								code={ shortcodeOf( id ) }
								onCopy={ onCopy }
							/>
						) }
						<IconButton
							size="compact"
							variant="minimal"
							tone="neutral"
							icon={ undo }
							label={ __( 'Discard changes', 'productreels' ) }
							disabled={ ! canDiscard }
							onClick={ onDiscard }
						/>
						{ more }
						{ save }
					</Flex>
				</Grid>
			</Pad>
		</Sheet>
	);
};
