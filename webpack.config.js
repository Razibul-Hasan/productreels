/**
 * ProductReels build configuration.
 *
 * Four entry points, deliberately separate: the admin SPA, the live preview it
 * shows in a frame, the public renderer and the block editor script never
 * share a bundle, so a shop page never parses a byte of the editor. Output
 * lands next to each side's PHP, alongside the generated *.asset.php that
 * carries the real WordPress script dependencies — React and the @wordpress/*
 * packages WordPress ships come from core handles, never a second copy. The
 * three it doesn't ship as scripts (ui, dataviews, icons) are bundled.
 *
 * ---------------------------------------------------------------------------
 * WARNING — output.clean MUST stay false.
 *
 * @wordpress/scripts ships `output.clean: true`, which is safe only because its
 * own output.path is the throwaway build/ directory. This config points
 * output.path at the plugin root so the bundles can sit in admin/dist and
 * public/dist. With clean left at its default, webpack deletes everything in
 * output.path that it did not emit — which is the entire plugin.
 *
 * Do not remove this key, and do not spread defaultConfig.output after it.
 * ---------------------------------------------------------------------------
 */
const path = require( 'path' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

module.exports = {
	...defaultConfig,
	entry: {
		'admin/dist/productreels-admin': path.resolve(
			__dirname,
			'admin/src/index.js'
		),
		'admin/dist/productreels-preview': path.resolve(
			__dirname,
			'admin/src/preview/index.js'
		),
		'public/dist/productreels-public': path.resolve(
			__dirname,
			'public/src/index.js'
		),
		'block/dist/productreels-block': path.resolve(
			__dirname,
			'block/src/index.js'
		),
	},
	output: {
		...defaultConfig.output,
		path: path.resolve( __dirname ),
		filename: '[name].js',
		// Two parts are files of their own: the public bundle's player and the
		// admin's table. Both entries set __webpack_public_path__ to the plugin
		// URL so this resolves at runtime.
		chunkFilename: ( { chunk } ) =>
			`${
				chunk.name === 'productreels-table' ? 'admin' : 'public'
			}/dist/[name].js?ver=[chunkhash]`,
		clean: false,
	},
	optimization: {
		...defaultConfig.optimization,
		splitChunks: {
			...defaultConfig.optimization.splitChunks,
			cacheGroups: {
				...defaultConfig.optimization.splitChunks.cacheGroups,
				// Keep each of those parts in one file, packages included. A
				// file named by number would outlive the build that made it.
				defaultVendors: false,
			},
		},
	},
	module: {
		...defaultConfig.module,
		rules: [
			...defaultConfig.module.rules,
			{
				// The package marks every file as free of side effects, its
				// stylesheet included, so a production build would drop it.
				test: /[\\/]dataviews[\\/]build-style[\\/].*\.css$/,
				sideEffects: true,
			},
		],
	},
	resolve: {
		...defaultConfig.resolve,
		alias: {
			...defaultConfig.resolve?.alias,
			// The render core lives outside both bundles because both import it.
			'@shared': path.resolve( __dirname, 'src/shared' ),
			// Under its own name the build would take it for a script handle.
			'@dataviews-style': path.resolve(
				__dirname,
				'node_modules/@wordpress/dataviews/build-style/style.css'
			),
		},
	},
};
