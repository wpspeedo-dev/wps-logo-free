import utils from './includes/utils'
import { installSettingTips } from './includes/setting-tips';
import { createAdminApp, followAdminMenu } from '@core/admin/app';

import { pinia } from './store';

// Pages. Each one is a file of its own (chunks/ beside this script), loaded when
// its screen opens, so a screen does not download the code of all the others.
const Overview = () => import( /* webpackChunkName: "page-overview" */ './pages/overview.vue' );
const Shortcodes = () => import( /* webpackChunkName: "page-shortcodes" */ '@core/admin/pages/shortcodes.vue' );
const Shortcode = () => import( /* webpackChunkName: "page-shortcode" */ './pages/shortcode.vue' );
const Settings = () => import( /* webpackChunkName: "page-settings" */ './pages/settings.vue' );
const Tools = () => import( /* webpackChunkName: "page-tools" */ './pages/tools.vue' );
const GetHelp = () => import( /* webpackChunkName: "page-get-help" */ './pages/get-help.vue' );

jQuery(function($) {

	const routes = [
		{ path: '/', 					component: Shortcodes, meta: { ui: true } },
		{ path: '/overview', 			component: Overview, meta: { ui: true } },
		{ path: '/create-shortcode/', 	component: Shortcode, meta: { ui: true } },
		{ path: '/shortcode/:id', 		component: Shortcode, meta: { ui: true } },
		{ path: '/settings', 			component: Settings, meta: { ui: true } },
		{ path: '/settings/:tab', 		component: Settings, meta: { ui: true } },
		{ path: '/tools', 				component: Tools, meta: { ui: true } },
		{ path: '/tools/:tool', 		component: Tools, meta: { ui: true } },
		{ path: '/get-help', 			component: GetHelp, meta: { ui: true } },
		// A saved address of a Pro screen.
		{ path: '/:screen(.*)*', 		redirect: '/' },
	];

	installSettingTips();

	// The app itself (Vue, router, tooltips, the inputs of the editors) is the shared core's.
	const { router } = createAdminApp( {
		el: '#wpspeedo--app',
		routes,
		pinia,
		methods: utils,
		components: {
			'ui-header': require('./pages-parts/ui-header.vue').default,
		},
		legacyWrapClass: 'wpspeedo--plugin-wrap wpspeedo--logos-wrap',
		tooltipContainer: '.wps-editor--panels, .wps-settings-wrapper',
	} );

	const post_type = 'wps-logos';
	const menu_base = 'wps-logos';

	followAdminMenu( router, $, {
		menu: `#menu-posts-${post_type}`,
		base: `edit.php?post_type=${post_type}&page=${menu_base}`,
		current( path ) {
			if ( path == '/overview' ) return '#/overview';
			if ( path.indexOf('/settings') > -1 ) return '#/settings';
			// Not in the menu (the header links to them): no item is the current one.
			if ( path == '/get-help' || path.indexOf('/tools') > -1 ) return null;
			return '';
		},
	} );

});
