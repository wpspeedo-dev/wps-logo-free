/**
 * The admin app every WPSpeedo plugin starts: Vue with the router, the
 * store, tooltips, the confirm dialog, the design system (wps-ui) and every
 * input component of the editors.
 *
 * The plugin gives its routes, its own components and what the frame of an
 * older screen looks like:
 *
 *   createAdminApp( {
 *       el: '#wpspeedo--app',
 *       routes: [ { path: '/', component: Shortcodes, meta: { ui: true } } ],
 *       pinia,                      // the plugin's Pinia instance
 *       methods: utils,             // helpers every component gets
 *       components: { 'ui-header': UiHeader },
 *       legacyWrapClass: 'wpspeedo--plugin-wrap',
 *       tooltipContainer: '.wps-editor--panels, .wps-settings-wrapper',
 *   } );
 *
 * It answers { app, router }; app is null when the page has no `el`.
 */

import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import FloatingVue from 'floating-vue';
import Events from '@core/admin/includes/events';
import WpsUi from '@core/ui';
import { followRouter, takeStep, watchSteps } from '@core/admin/includes/leaving';
import ConfirmDialog from '@core/admin/plugins/confirm-dialog';

// Every input of the editors, by the name the templates use.
const fieldComponents = {
	'field-wrapper': require( '@core/admin/components/field-wrapper.vue' ).default,
	'unit-template': require( '@core/admin/components/unit-template.vue' ).default,
	'repeater': require( '@core/admin/components/repeater.vue' ).default,
	'input-text': require( '@core/admin/components/input-text.vue' ).default,
	'input-hidden': require( '@core/admin/components/input-hidden.vue' ).default,
	'input-choose': require( '@core/admin/components/input-choose.vue' ).default,
	'input-increment': require( '@core/admin/components/input-increment.vue' ).default,
	'input-select': require( '@core/admin/components/input-select/components/Select.vue' ).default,
	'input-switcher': require( '@core/admin/components/input-switcher.vue' ).default,
	'input-slider': require( '@core/admin/components/input-slider.vue' ).default,
	'input-dimensions': require( '@core/admin/components/input-dimensions.vue' ).default,
	'custom-image-size': require( '@core/admin/components/custom-image-size.vue' ).default,
	'input-color': require( '@core/admin/components/input-color.vue' ).default,
	'input-checkbox': require( '@core/admin/components/input-checkbox.vue' ).default,
	'input-textarea': require( '@core/admin/components/input-textarea.vue' ).default,
	'input-icon': require( '@core/admin/components/input-icon/input-icon.vue' ).default,
	'fields-template': require( '@core/admin/components/fields-template.vue' ).default,
	'field-tabs': require( '@core/admin/components/field-tabs.vue' ).default,
	'field-popover': require( '@core/admin/components/field-popover.vue' ).default,
	'upgrade-notice': require( '@core/admin/components/upgrade-notice.vue' ).default,
	'field-heading': require( '@core/admin/components/field-heading.vue' ).default,
	'input-breakpoint-bar': require( '@core/admin/components/input-breakpoint-bar.vue' ).default,
	'editor-cm': require( '@core/admin/components/editor-codemirror/component/editor-cm.vue' ).default,
};

export function createAdminApp( options ) {

	const routes = ( options.routes || [] ).slice();

	// Every part of the UI on one page. Development builds only: a
	// production build drops this branch and the page with it.
	// eslint-disable-next-line no-undef -- webpack replaces process.env.NODE_ENV at build time.
	if ( process.env.NODE_ENV !== 'production' ) {
		routes.push( { path: '/ui-preview', component: require( '@core/ui/preview/preview.vue' ).default, meta: { ui: true } } );
	}

	// WordPress's own router (the command palette) writes into the history state
	// of every admin page. When it was first, ours takes that state for its own,
	// without the position it counts the steps from: a Back that a screen stops
	// (unsaved changes) then ended at the wrong address. With no state it starts right.
	if ( window.history.state && 'number' !== typeof window.history.state.position ) {
		window.history.replaceState( null, '' );
	}

	watchSteps();

	const router = createRouter( {
		history: createWebHashHistory(),
		routes,
	} );

	const el = options.el || '#wpspeedo--app';

	if ( ! document.querySelector( el ) ) {
		return { app: null, router };
	}

	const legacyWrapClass = options.legacyWrapClass || 'wpspeedo--plugin-wrap';

	// A screen of the new UI (route meta "ui") stands in the .wps-ui frame.
	// The older screens keep the frame and the styles they always had; only
	// the bar on top is the new one, in a .wps-ui frame of its own.
	const app = createApp( {
		data() {
			return { screenKey: 0 };
		},
		created() {
			// A screen asks to be built again, e.g. the editor when the
			// address changes to another shortcode.
			Events.$on( 'Screen:Reload', () => this.screenKey++ );
		},
		computed: {
			isUiScreen() {
				return !! ( this.$route.meta && this.$route.meta.ui );
			},
		},
		template: `
			<div v-if="isUiScreen" class="wps-ui wps-ui-app"><router-view :key="screenKey" /></div>
			<template v-else>
				<div class="wps-ui wps-ui-bar"><ui-header></ui-header></div>
				<div class="${ legacyWrapClass }"><div class="wpspeedo--app-container"><router-view :key="screenKey" /></div></div>
			</template>
		`,
	} );

	if ( options.pinia ) app.use( options.pinia );
	app.use( FloatingVue, {
		themes: {
			tooltip: {
				delay: { show: 50, hide: 50 },
			},
		},
		container: options.tooltipContainer || 'body',
	} );
	app.use( ConfirmDialog );
	app.use( WpsUi );

	if ( options.methods ) {
		app.mixin( { methods: options.methods } );
	}

	app.config.globalProperties.Events = Events;
	app.config.globalProperties.$set = ( target, key, value ) => {
		target[ key ] = value;
		return value;
	};

	const components = Object.assign( {}, fieldComponents, options.components || {} );
	Object.keys( components ).forEach( ( name ) => app.component( name, components[ name ] ) );

	followRouter( router );
	followPlainLinks( router );

	takeStep( () => {
		app.use( router );
		app.mount( el );
	} );

	return { app, router };
}

/**
 * A plain link to a screen of this page (`href="#/settings"`, the items of the
 * WordPress menu) goes through the router. When the browser follows it alone,
 * the router does not know which step of the history the screen is, and a Back
 * that a screen stops (unsaved changes) ends at the wrong address.
 */
function followPlainLinks( router ) {
	document.addEventListener( 'click', ( event ) => {
		if ( event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) return;
		const link = event.target.closest ? event.target.closest( 'a[href*="#/"]' ) : null;
		if ( ! link || ( link.target && link.target !== '_self' ) || link.hasAttribute( 'download' ) ) return;
		const [ page, path ] = link.href.split( '#' );
		if ( ! path || page !== window.location.href.split( '#' )[0] ) return;
		event.preventDefault();
		router.push( path );
	} );
}

/**
 * Keep the item of the WordPress admin menu that belongs to the open screen
 * marked as the current one.
 *
 * @param {Object}   router          The router of createAdminApp().
 * @param {Object}   $               jQuery.
 * @param {Object}   options
 * @param {string}   options.menu    Selector of the plugin's top menu item.
 * @param {string}   options.base    Address of the app page, e.g. `edit.php?post_type=x&page=y`.
 * @param {Function} options.current Gets the path; answers the hash of the item ('' for the
 *                                   page itself, '#/settings', ...) or null when no item is current.
 */
export function followAdminMenu( router, $, options ) {

	let $menu;

	function update( path ) {

		if ( ! $menu || ! $menu.length ) $menu = $( options.menu );
		if ( ! $menu.length ) return;

		const hash = options.current( path );

		if ( null === hash ) {
			$menu.find( '.wp-submenu li' ).removeClass( 'current' );
			return;
		}

		$menu.find( `a[href='${ options.base }${ hash }']` ).not( '.menu-top' ).parent().addClass( 'current' ).siblings( 'li' ).removeClass( 'current' );
	}

	// After the move, so a move the page stops (unsaved changes) keeps the menu as it is.
	router.afterEach( ( to ) => update( to.path ) );

	update( router.currentRoute.value.path );
}
