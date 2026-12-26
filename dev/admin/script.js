import utils from './includes/utils'
import Clipboard from 'clipboard'
import Events from '@core/admin/includes/events';
import { installSettingTips } from './includes/setting-tips';
import { createAdminApp, followAdminMenu } from '@core/admin/app';

import { pinia } from './store';

window.Clipboard = Clipboard;

// Pages
import Overview 	from './pages/overview.vue';
import Shortcodes 	from '@core/admin/pages/shortcodes.vue';
import Shortcode 	from './pages/shortcode.vue';
import Settings 	from './pages/settings.vue';
import Stats 		from './pages/stats.vue';
import Tools 		from './pages/tools.vue';
import Fields 		from './pages/fields.vue';
import GetHelp 		from './pages/get-help.vue';

window.Events = Events;

jQuery(function($) {

	const routes = [
		{ path: '/', 					component: Shortcodes, meta: { ui: true } },
		{ path: '/overview', 			component: Overview, meta: { ui: true } },
		{ path: '/create-shortcode/', 	component: Shortcode, meta: { ui: true } },
		{ path: '/shortcode/:id', 		component: Shortcode, meta: { ui: true } },
		{ path: '/settings', 			component: Settings, meta: { ui: true } },
		{ path: '/settings/:tab', 		component: Settings, meta: { ui: true } },
		{ path: '/fields', 				component: Fields, meta: { ui: true } },
		{ path: '/statistics', 			component: Stats, meta: { ui: true } },
		{ path: '/tools', 				component: Tools, meta: { ui: true } },
		{ path: '/tools/:tool', 		component: Tools, meta: { ui: true } },
		{ path: '/get-help', 			component: GetHelp, meta: { ui: true } },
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
			'logo-picker': require('./pages-parts/logo-picker.vue').default,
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
			if ( path.indexOf('/fields') > -1 ) return '#/fields';
			if ( path == '/statistics' ) return '#/statistics';
			// Not in the menu (the header links to them): no item is the current one.
			if ( path == '/get-help' || path.indexOf('/tools') > -1 ) return null;
			return '';
		},
	} );

});
