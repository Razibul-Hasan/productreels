/**
 * Every WordPress component the admin app uses, under one short name each.
 *
 * Nothing here is ours. The whole admin is drawn with these components and
 * their own props: no stylesheet, no class names and no inline styles.
 *
 * `@wordpress/ui` and `@wordpress/dataviews` are bundled with the plugin;
 * everything else comes from the scripts WordPress already ships.
 */

export {
	Card as Surface,
	CardBody as Pad,
	CardDivider as Line,
	ColorIndicator,
	ColorPalette,
	ColorPicker,
	DropZone,
	Dropdown,
	ExternalLink,
	Flex,
	FlexBlock,
	FlexItem,
	FormFileUpload,
	PanelBody,
	Popover,
	RangeControl,
	ScrollLock,
	SearchControl,
	SelectControl,
	Snackbar,
	Spinner,
	TextControl,
	TextareaControl,
	// `__experimental` is how WordPress has exported these since 5.x; the
	// editor itself is built on them.
	__experimentalGrid as Grid,
	__experimentalHeading as Heading,
	__experimentalInputControl as InputControl,
	__experimentalInputControlSuffixWrapper as Suffix,
	__experimentalNumberControl as NumberControl,
	__experimentalSpacer as Spacer,
	__experimentalText as Text,
	__experimentalToggleGroupControl as Segments,
	__experimentalToggleGroupControlOption as Segment,
	__experimentalToggleGroupControlOptionIcon as SegmentIcon,
	__experimentalVStack as VStack,
	__unstableMotion as motion,
} from '@wordpress/components';

export {
	AlertDialog,
	Badge,
	Button,
	ButtonLink,
	Card,
	CollapsibleCard,
	Dialog,
	EmptyState,
	Field,
	Icon,
	IconButton,
	Item,
	Link,
	Menu,
	Meter,
	Notice,
	Skeleton,
	Switch,
	VisuallyHidden,
	useEnableWpCompatOverlaySlot,
} from '@wordpress/ui';

export {
	useMediaQuery,
	useReducedMotion,
	useResizeObserver,
	useViewportMatch,
} from '@wordpress/compose';

export { Circle, G, Path, Rect, SVG } from '@wordpress/primitives';

export { ThemeProvider } from '@wordpress/theme';
