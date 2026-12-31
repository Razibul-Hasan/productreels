/**
 * ESLint: the @wordpress/scripts ruleset, plus what this project's layout needs.
 *
 * - Most of `@wordpress/*` and React come from WordPress core script handles
 *   (see the generated *.asset.php), so they are deliberately not in
 *   package.json. The bundled ones (ui, dataviews, icons) are.
 * - `@shared/*` is the webpack alias for src/shared, the render core both
 *   bundles import, and `@dataviews-style` the one for WordPress's table
 *   styles.
 */
const wpConfig = require( '@wordpress/scripts/config/eslint.config.cjs' );

module.exports = [
	...wpConfig,
	{
		ignores: [ '**/dist/**', '**/node_modules/**', 'build-prompts/**' ],
	},
	{
		files: [ '**/*.{js,jsx}' ],
		settings: {
			'import/core-modules': [
				'@wordpress/a11y',
				'@wordpress/api-fetch',
				'@wordpress/block-editor',
				'@wordpress/blocks',
				'@wordpress/components',
				'@wordpress/compose',
				'@wordpress/date',
				'@wordpress/element',
				'@wordpress/html-entities',
				'@wordpress/i18n',
				'@wordpress/primitives',
				'@wordpress/theme',
				'react',
				'react-dom',
			],
			'import/resolver': {
				node: {
					extensions: [ '.js', '.jsx' ],
				},
			},
		},
		rules: {
			'import/no-unresolved': [ 'error', { ignore: [ '^@shared/', '^@dataviews-style$' ] } ],
		},
	},
	{
		// A `catch` that deliberately swallows: an unused binding is the point.
		files: [ '**/*.{js,jsx}' ],
		rules: {
			'no-unused-vars': [ 'error', { caughtErrors: 'none' } ],
		},
	},
];
