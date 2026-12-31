/**
 * Builds every compiled asset of the plugin.
 *
 *   npm run dev     development build
 *   npm run watch   development build, rebuild on change
 *   npm run build   production build (minified)
 *
 * Output paths are relative to the plugin root and match what the PHP enqueues.
 * They are build output and are not committed (see .gitignore).
 */
const path = require( 'path' );
const webpack = require( 'webpack' );
const MiniCssExtractPlugin = require( 'mini-css-extract-plugin' );
const RemoveEmptyScriptsPlugin = require( 'webpack-remove-empty-scripts' );
const CssMinimizerPlugin = require( 'css-minimizer-webpack-plugin' );
const TerserPlugin = require( 'terser-webpack-plugin' );
const { VueLoaderPlugin } = require( 'vue-loader' );
const diviStyles = require( './dev/build/postcss-divi.js' );

/**
 * Output file (without extension) → source files.
 * A JS source becomes `<name>.js`, a SCSS source becomes `<name>.css`.
 * These files are in the free version.
 */
const entries = {
	// Front end
	'assets/js/script.min': './dev/public/script.js',
	'assets/css/style.min': './dev/public/style.scss',
	'assets/css/style-divi.min': './dev/public/style-divi.scss', // Made from style.scss (dev/build/postcss-divi.js)

	// Admin app and live preview
	'assets/admin/js/script.min': './dev/admin/script.js',
	'assets/admin/css/style.min': './dev/admin/style.scss',
	'assets/admin/css/ui.min': './dev/admin/ui.scss',
	'assets/admin/js/fs-pages.min': './dev/admin/fs-pages.js',
	'assets/admin/css/fs-pages.min': './dev/admin/fs-pages.scss',
	'assets/admin/css/fs-connect.min': './dev/admin/fs-connect.scss',
	'assets/admin/js/preview.min': './dev/admin/preview.js',
	'assets/admin/css/preview.min': './dev/admin/preview.scss',

	// The bar and the taxonomy screens of WordPress
	'assets/admin/js/admin-screens.min': './dev/admin/admin-screens.js',

	// Logo edit screen
	'assets/admin/js/meta-box.min': './dev/admin/meta-box.js',
	'assets/admin/css/meta-box.min': './dev/admin/meta-box.scss',

	// Drag-and-drop order on edit.php / edit-tags.php
	'assets/admin/js/admin-sortable.min': './dev/admin/admin-sortable.js',
	'assets/admin/js/bulk-upload.min': './dev/admin/bulk-upload.js',
	'assets/admin/css/admin-sortable.min': './dev/admin/admin-sortable.scss',

	// Page builders
	'includes/integrations/gutenberg/block.min': './includes/integrations/gutenberg/block.js',
	'includes/integrations/divi/builder.min': './includes/integrations/divi/builder.js',
	'includes/integrations/divi/frontend.min': './includes/integrations/divi/frontend.js',
	'includes/integrations/wpbakery/editor.min': './includes/integrations/wpbakery/editor.js',
};

module.exports = ( env, argv ) => {
	const isProduction = argv.mode === 'production';

	const babelRule = {
		test: /\.jsx?$/,
		exclude: /node_modules/,
		use: 'babel-loader', // .babelrc
	};

	const styleLoaders = ( edition ) => [
		// Leave url() as written: images and fonts are referenced relative to the output file.
		{ loader: 'css-loader', options: { url: false, importLoaders: 2 } },
		{ loader: 'postcss-loader', options: { postcssOptions: loader => ( {
			plugins: [ [ 'autoprefixer', { remove: false } ], ...( loader.resourcePath.endsWith( 'style-divi.scss' ) ? [ diviStyles() ] : [] ) ],
		} ) } },
		{ loader: 'sass-loader', options: { sassOptions: {
			silenceDeprecations: [ 'import', 'global-builtin' ],
		} } },
	];

	const shared = {
		mode: isProduction ? 'production' : 'development',
		context: __dirname,
		target: 'web',
		devtool: false,
		stats: 'minimal',
		performance: { hints: false },
		resolve: {
			extensions: [ '.js', '.jsx', '.vue', '.json' ],
			// The admin app mounts with an in-DOM template string, so it needs the
			// Vue build that includes the template compiler.
			alias: {
				vue$: 'vue/dist/vue.esm-bundler.js',
				// Shared WPSpeedo core sources (core/dev) and this plugin's own
				// sources (dev). Core code reaches plugin code only through
				// @plugin; see core/README.md.
				'@core': path.resolve( __dirname, 'core/dev' ),
				'@plugin': path.resolve( __dirname, 'dev' ),
			},
		},
		optimization: {
			minimize: isProduction,
			minimizer: [
				new TerserPlugin( { extractComments: false } ),
				// The order inside a rule stays as written. Sorted by name, `right: auto`
				// lands after `inset-inline-end: 12px` and undoes it.
				new CssMinimizerPlugin( {
					minimizerOptions: { preset: [ 'default', { cssDeclarationSorter: false } ] },
				} ),
			],
		},
	};

	const plugin = ( edition, entry, chunks ) => ( {
		...shared,
		name: edition,
		entry,
		output: {
			path: __dirname,
			filename: '[name].js',
			// The admin screens, loaded when they open (dev/admin/script.js). The
			// query makes a browser fetch a part again when it changed; the file
			// on disk has none.
			chunkFilename: chunks + '[name].min.js?ver=[contenthash:8]',
			// Where the parts are: worked out from the address of the script.
			publicPath: 'auto',
			// Another plugin built with webpack must not share it.
			chunkLoadingGlobal: 'webpackChunkWpsLogo',
			// Never clean: the output folders also hold committed files.
			clean: false,
		},
		externals: {
			jquery: 'window.jQuery',
			$: 'window.jQuery',
			_: 'window._',
			wp: 'window.wp',
			_wps_logo_data: 'window._wps_logo_data',
		},
		module: {
			rules: [
				babelRule,
				{ test: /\.vue$/, loader: 'vue-loader' },
				{
					test: /\.(scss|css)$/,
					oneOf: [
						{
							// <style> blocks in .vue files are injected by the admin bundle at runtime.
							resourceQuery: /type=style/,
							use: [ 'style-loader', ...styleLoaders( edition ) ],
						},
						{
							use: [ MiniCssExtractPlugin.loader, ...styleLoaders( edition ) ],
						},
					],
				},
			],
		},
		plugins: [
			new RemoveEmptyScriptsPlugin(),
			new MiniCssExtractPlugin( { filename: '[name].css' } ),
			new VueLoaderPlugin(),
			new webpack.DefinePlugin( {
				__VUE_OPTIONS_API__: JSON.stringify( true ),
				__VUE_PROD_DEVTOOLS__: JSON.stringify( false ),
				__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: JSON.stringify( false ),
			} ),
		],
	} );

	// Divi 5 Visual Builder module. Divi exposes React and WordPress packages on
	// window.vendor; window.React would load a second React (error #321).
	const divi5 = {
		...shared,
		name: 'divi5',
		entry: { 'wps-logo-divi-5': './includes/integrations/divi/d5/visual-builder/src/index.jsx' },
		output: {
			path: path.resolve( __dirname, 'includes/integrations/divi/d5/visual-builder/build' ),
			filename: '[name].js',
		},
		externals: {
			jquery: 'jQuery',
			react: [ 'vendor', 'React' ],
			'react-dom': [ 'vendor', 'ReactDOM' ],
			'@wordpress/hooks': [ 'vendor', 'wp', 'hooks' ],
			'@wordpress/i18n': [ 'vendor', 'wp', 'i18n' ],
			'@divi/module': [ 'divi', 'module' ],
			'@divi/module-library': [ 'divi', 'moduleLibrary' ],
			'@divi/rest': [ 'divi', 'rest' ],
		},
		module: { rules: [ babelRule ] },
	};

	return [
		plugin( 'free', entries, 'assets/admin/js/chunks/' ),
		divi5,
	];
};
