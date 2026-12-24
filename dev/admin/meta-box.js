import { createApp } from 'vue';
import utils from './includes/utils'
import FloatingVue from 'floating-vue';
import Events from '@core/admin/includes/events';
import { pinia } from './store';
import { installSettingTips } from './includes/setting-tips';

// Logo for dark backgrounds
require('./includes/dark-logo');
require('./includes/gallery-box');

window.Events = Events;

function registerMetaBoxComponents( app ) {

    app.component( 'meta-box',          require('./meta-box.vue').default );
    app.component( 'field-wrapper',     require('./pages-parts/logo-form-field.vue').default );
    app.component( 'repeater',          require('@core/admin/components/repeater.vue').default );
    app.component( 'input-text', 		require('@core/admin/components/input-text.vue').default );
    app.component( 'input-increment', 	require('@core/admin/components/input-increment.vue').default );
    app.component( 'input-select', 		require('@core/admin/components/input-select/components/Select.vue').default );
    app.component( 'input-switcher', 	require('@core/admin/components/input-switcher.vue').default );
    app.component( 'input-slider', 		require('@core/admin/components/input-slider.vue').default );
    app.component( 'input-dimensions', 	require('@core/admin/components/input-dimensions.vue').default );
    app.component( 'input-textarea', 	require('@core/admin/components/input-textarea.vue').default );
    app.component( 'input-icon', 		require('@core/admin/components/input-icon/input-icon.vue').default );
    app.component( 'input-color', 		require('@core/admin/components/input-color.vue').default );
    app.component( 'input-wysiwyg', 	require('@core/admin/components/input-wysiwyg.vue').default );
    app.component( 'unit-template', 	require('@core/admin/components/unit-template.vue').default );
    app.component( 'input-choose', 		require('@core/admin/components/input-choose.vue').default );
    app.component( 'input-hidden', 		require('@core/admin/components/input-hidden.vue').default );
    app.component( 'field-heading', 	require('@core/admin/components/field-heading.vue').default );
    app.component( 'fields-template', 	require('@core/admin/components/fields-template.vue').default );
    app.component( 'field-tabs', 		require('@core/admin/components/field-tabs.vue').default );
    app.component( 'field-popover',     require('@core/admin/components/field-popover.vue').default );
    app.component( 'upgrade-notice', 	require('@core/admin/components/upgrade-notice.vue').default );

}

// Initialize Meta Boxes
jQuery( () => {
    // The list and the category pages load this script too, without the meta box.
    if ( ! document.querySelector( '#wps-meta-boxes' ) ) return;

    const app = createApp( {} );

    app.use( pinia );
    app.use(FloatingVue, {
        themes: {
            tooltip: {
                delay: { show: 50, hide: 50 }
            }
        }
    });

    app.mixin({
        methods: utils
    });

    app.config.globalProperties.Events = Events;
    app.config.globalProperties.$set = (target, key, value) => {
        target[key] = value;
        return value;
    };

    registerMetaBoxComponents( app );
    installSettingTips();

    app.mount('#wps-meta-boxes');
});

// Logo edit screen: two tabs. Details holds the name and Logo's Details;
// Content holds everything else WordPress and other plugins put in the main column.
jQuery( () => {
    const title = document.getElementById( 'titlediv' );
    const details = document.getElementById( 'logo-details' );
    if ( ! title || ! details ) return;

    const t = ( key, fallback ) => ( window._wps_logo_data && _wps_logo_data.translations && _wps_logo_data.translations[ key ] ) || fallback;
    const storeKey = 'wpsLogoEditTab';
    const isNew = document.body.classList.contains( 'post-new-php' );

    const bar = document.createElement( 'div' );
    bar.className = 'wps-edit-tabs';
    bar.setAttribute( 'role', 'tablist' );
    bar.setAttribute( 'aria-label', t( 'mb-tabs', 'Edit sections' ) );

    const tabs = {};
    [ [ 'details', t( 'mb-tab-details', 'Details' ) ], [ 'content', t( 'mb-tab-content', 'Content' ) ] ].forEach( ( [ name, label ] ) => {
        const tab = document.createElement( 'button' );
        tab.type = 'button';
        tab.className = 'wps-edit-tabs__tab';
        tab.setAttribute( 'role', 'tab' );
        tab.dataset.tab = name;
        tab.textContent = label;
        tab.addEventListener( 'click', () => show( name, true ) );
        bar.appendChild( tab );
        tabs[ name ] = tab;
    } );

    // A dot on Content when it already holds text.
    const content = document.getElementById( 'content' );
    if ( content && content.value.trim() !== '' ) {
        const dot = document.createElement( 'span' );
        dot.className = 'wps-edit-tabs__dot';
        dot.setAttribute( 'aria-hidden', 'true' );
        tabs.content.appendChild( dot );
    }

    title.insertAdjacentElement( 'afterend', bar );

    function show( name, remember ) {
        document.body.classList.toggle( 'wps-tab--details', name === 'details' );
        document.body.classList.toggle( 'wps-tab--content', name === 'content' );
        Object.keys( tabs ).forEach( ( key ) => {
            tabs[ key ].setAttribute( 'aria-selected', key === name ? 'true' : 'false' );
            tabs[ key ].tabIndex = key === name ? 0 : -1;
        } );
        if ( remember ) {
            try { window.localStorage.setItem( storeKey, name ); } catch { /* private mode */ }
        }
        // Editors made while hidden take their size when they show.
        window.dispatchEvent( new Event( 'resize' ) );
    }

    bar.addEventListener( 'keydown', ( event ) => {
        if ( event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' ) return;
        const next = document.body.classList.contains( 'wps-tab--details' ) ? 'content' : 'details';
        show( next, true );
        tabs[ next ].focus();
    } );

    let start = 'details';
    if ( ! isNew ) {
        try { start = window.localStorage.getItem( storeKey ) === 'content' ? 'content' : 'details'; } catch { /* private mode */ }
    }
    show( start, false );
} );

// Taxonomy settings: the icon picker (edit-tags.php)
jQuery( () => {


    document.querySelectorAll( '.wps-taxonomy-settings-icon-root' ).forEach( ( root ) => {

        const inputName = root.getAttribute( 'data-input-name' );

        if ( ! inputName ) return;

        let initial = { icon: '', library: '' };

        try {
            const parsed = JSON.parse( root.getAttribute( 'data-initial' ) || '{}' );
            if ( parsed && typeof parsed === 'object' ) initial = Object.assign( initial, parsed );
        } catch {
            // Keep the empty value.
        }

        const app = createApp( {
            data() {
                return { inputName, iconValue: initial };
            },
            computed: {
                hiddenJson() {
                    return JSON.stringify( this.iconValue || { icon: '', library: '' } );
                },
            },
            watch: {
                // The form tells when something changed.
                hiddenJson() {
                    this.$nextTick( () => jQuery( this.$el ).closest( 'form' ).trigger( 'change' ) );
                },
            },
            template: `
                <div class="wps-ui-taxbar__icon">
                    <input type="hidden" :name="inputName" :value="hiddenJson" />
                    <wps-ui-icon-picker v-model="iconValue" format="object" compact></wps-ui-icon-picker>
                </div>
            `,
        } );

        app.mixin( { methods: utils } );
        app.component( 'wps-ui-icon-picker', require( '@core/ui/components/icon-picker.vue' ).default );

        app.mount( root );
    } );
} );
