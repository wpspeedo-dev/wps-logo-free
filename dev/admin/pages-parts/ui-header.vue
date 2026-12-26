<template>
    <wps-ui-header product="Logo" home-to="/overview" :items="items" :menu-label="trans_('ui-menu')">
        <span class="wps-ui-badge wps-ui-badge--pro" v-if="isProActive()">{{ trans_('ui-pro') }}</span>
        <wps-ui-button v-else-if="showUpgrade()" variant="flame" size="sm" :href="getUpgradeUrl('header')" target="_blank" rel="noopener">{{ trans_('go-premium') }}</wps-ui-button>
        <a class="wps-ui-iconbtn" v-if="accountUrl" :href="accountUrl" :aria-label="trans_('ui-account')" :data-wps-ui-tip="trans_('ui-account')" data-wps-ui-tip-pos="end"><wps-ui-icon name="user" :size="20"></wps-ui-icon></a>
        <router-link class="wps-ui-iconbtn" :class="{ 'is-active': isPath('/get-help') }" to="/get-help" :aria-label="trans_('ui-help')" :data-wps-ui-tip="trans_('ui-help')" data-wps-ui-tip-pos="end"><wps-ui-icon name="help" :size="20"></wps-ui-icon></router-link>
    </wps-ui-header>
</template>

<script>
/**
 * The bar on top of the screens of the new UI: the screens of the plugin, in
 * the order of the menu, and what the old bar had on the right.
 */
export default {

    computed: {

        // The Account screen of Freemius, when the site is connected (includes/admin/admin.php).
        accountUrl() {
            return ( window._wps_logo_data && window._wps_logo_data.account_url ) || '';
        },

        items() {
            const items = [
                { key: 'overview', label: this.trans_('ui-overview'), to: '/overview', active: this.isPath('/overview') },
                { key: 'logos', label: this.trans_('logos'), href: this.adminPage() },
                { key: 'shortcodes', label: this.trans_('shortcodes'), to: '/', active: this.isPath('/') },
            ];

            if ( this.hasTaxonomies() ) {
                items.push( { key: 'taxonomies', label: this.trans_('ui-taxonomies'), href: this.adminPage('page=taxonomies') } );
            }

            items.push(
                { key: 'settings', label: this.trans_('settings'), to: '/settings', active: this.isPath('/settings') },
                { key: 'fields', label: this.trans_('fields'), to: '/fields', active: this.isPath('/fields') },
                { key: 'stats', label: this.trans_('stats'), to: '/statistics', active: this.isPath('/statistics') },
                { key: 'tools', label: this.trans_('tools'), to: '/tools', active: this.isPath('/tools') }
            );

            return items;
        },

    },

    methods: {

        isPath( to ) {
            const path = this.$route && this.$route.path ? this.$route.path : '/';
            if ( to === '/' ) return path === '/';
            return path === to || path.indexOf( to + '/' ) === 0;
        },

        adminPage( query = '' ) {
            return this.getAdminURL() + 'edit.php?post_type=wps-logos' + ( query ? '&' + query : '' );
        },

        hasTaxonomies() {
            return !! ( window._wps_logo_data && window._wps_logo_data.has_taxonomies );
        },

    },

};
</script>
