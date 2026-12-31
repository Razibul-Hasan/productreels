/**
 * The editor's live preview: the widget on a page, on the screen the owner
 * picks, and the player that opens from it.
 */

import { useMemo, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { boot } from '../../api';
import { editorServices } from '../../preview-services';
import { Live } from '../../ui/live';
import { Stage } from '../../ui/stage';

/**
 * The preview.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.widget   `{ id, name, reels }`.
 * @param {Object}   props.styles   The widget's settings.
 * @param {boolean}  props.loading  The widget isn't here yet.
 * @param {string}   props.place    Where on a product page to mark it, if anywhere.
 * @param {string}   props.seeing   "page" or "player".
 * @param {number}   props.opened   The reel that is open in the player.
 * @param {Function} props.onOpen   A reel was tapped; gets its id.
 * @param {Function} props.onClose  The player was closed.
 * @param {Function} props.onChoose "Choose reels" was pressed; may be empty.
 * @param {Function} props.onSave   Ctrl+S was pressed inside the page.
 * @param {Object}   props.stage    The rest goes to the stage.
 * @return {Object} The preview.
 */
export const Preview = ( {
	widget,
	styles,
	loading,
	place,
	seeing,
	opened,
	onOpen,
	onClose,
	onChoose,
	onSave,
	...stage
} ) => {
	const canChoose = !! onChoose;
	const start = Math.max(
		0,
		widget.reels.findIndex( ( reel ) => reel.id === opened )
	);

	// The page keeps these for as long as it is open, so they must always
	// reach the newest handlers without counting as a change themselves.
	const latest = useRef( {} );

	latest.current = { onOpen, onClose, onChoose, onSave };

	const content = useMemo(
		() => ( {
			onOpen: ( id ) => latest.current.onOpen( id ),
			onClose: () => latest.current.onClose(),
			onSave: () => latest.current.onSave(),
			onChoose: canChoose ? () => latest.current.onChoose?.() : undefined,
			widget,
			styles,
			place,
			store: boot.siteName || __( 'Your store', 'productreels' ),
			services: editorServices,
			startReel: start,
		} ),
		[ widget, styles, place, start, canChoose ]
	);

	return (
		<Stage
			{ ...stage }
			seeing={ seeing }
			canPlay={ widget.reels.length > 0 }
		>
			{ ( box ) => (
				<Screen { ...box } content={ content } loading={ loading } />
			) }
		</Stage>
	);
};

const Screen = ( { scene, content, loading, ...box } ) => {
	const state = useMemo(
		() => ( loading ? null : { ...content, scene } ),
		[ content, loading, scene ]
	);

	return (
		<Live
			{ ...box }
			state={ state }
			title={ __( 'Live preview', 'productreels' ) }
		/>
	);
};
