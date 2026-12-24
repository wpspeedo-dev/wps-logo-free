<template>
    <div class="wps-history wps-demos" @keydown.esc="$emit('close')">

        <div class="wps-history--backdrop" @click="$emit('close')"></div>

        <div class="wps-history--panel" role="dialog" aria-modal="true" :aria-label="trans_('demos-title')" tabindex="-1" ref="panel">

            <div class="wps-history--header d-flex align-items-center justify-content-between">
                <h2>{{ trans_('demos-title') }}</h2>
                <button type="button" class="wps-ui-iconbtn wps-history--close" :aria-label="trans_('close')" @click="$emit('close')"><wps-ui-icon name="close" :size="18"></wps-ui-icon></button>
            </div>

            <div class="wps-demos--tools">
                <p class="wps-demos--intro">{{ trans_('demos-intro') }}</p>
                <div class="wps-demos--filters">
                    <input type="search" class="wps-ui-input" v-model="search" :placeholder="trans_('demos-search')" :aria-label="trans_('demos-search')" data-demo-search>
                    <select class="wps-ui-input" v-model="theme" :aria-label="trans_('demos-all-themes')" data-demo-theme>
                        <option value="">{{ trans_('demos-all-themes') }}</option>
                        <option v-for="item in themes" :key="item.id" :value="item.id">{{ item.name }} ({{ item.demos.length }})</option>
                    </select>
                </div>
            </div>

            <div class="wps-demos--body">

                <p v-if="loading" class="wps-history--note">{{ trans_('demos-loading') }}</p>
                <p v-else-if="error" class="wps-history--note">{{ trans_('demos-error') }}</p>
                <p v-else-if="! shown.length" class="wps-history--note">{{ trans_('demos-empty') }}</p>

                <template v-else>
                    <section v-for="item in shown" :key="item.id" class="wps-demos--theme">
                        <h3>{{ item.name }} <small>{{ sprintf( trans_('demos-count'), item.demos.length ) }}</small> <span v-if="! item.available" class="wps-demos--pro">{{ trans_('demos-pro') }}</span></h3>
                        <ul>
                            <li v-for="demo in item.demos" :key="demo.id" class="wps-demos--item" :data-demo="demo.id">
                                <span class="wps-demos--swatches" aria-hidden="true">
                                    <i v-for="( color, index ) in swatches( demo )" :key="index" :style="{ background: color }"></i>
                                </span>
                                <span class="wps-demos--text">
                                    <strong>{{ demo.title }}</strong>
                                    <small>{{ demo.description }}</small>
                                </span>
                                <button type="button" class="wps-ui-btn wps-ui-btn--primary" :disabled="! item.available" @click="$emit( 'use', { demo, keys } )">{{ trans_('demos-use') }}</button>
                            </li>
                        </ul>
                    </section>
                </template>

            </div>

        </div>

    </div>
</template>

<script>
/**
 * Start from a demo: the ready designs of every theme. The editor applies the
 * chosen one to its fields (shortcode.vue: applyDemo), so the preview shows it
 * and nothing is saved until the user saves.
 */
export default {

    name: 'DemoPicker',

    props: {
        currentTheme: { type: String, default: '' },
    },

    data() {
        return {
            loading: true,
            error: false,
            themes: [],
            keys: [],
            prefix: 'demo:wps-logo/',
            search: '',
            theme: '',
        };
    },

    computed: {

        // The themes with the demos that match the search. A pasted demo code finds its demo.
        shown() {

            let needle = this.search.trim().toLowerCase();

            if ( needle.indexOf( this.prefix ) === 0 ) needle = needle.slice( this.prefix.length );

            return this.themes
                .filter( item => ! this.theme || item.id === this.theme )
                .map( item => Object.assign( {}, item, {
                    demos: needle ? item.demos.filter( demo => demo.id === needle || ( demo.title + ' ' + demo.description + ' ' + demo.group + ' ' + demo.id ).toLowerCase().indexOf( needle ) > -1 ) : item.demos,
                } ) )
                .filter( item => item.demos.length );

        },

    },

    mounted() {

        this.$nextTick( () => this.$refs.panel && this.$refs.panel.focus() );

        this.ajax( { data: { route: 'get_demos' } } ).then( ( { data } ) => {
            this.themes = ( data && data.themes ) || [];
            this.keys = ( data && data.keys ) || [];
            if ( data && data.prefix ) this.prefix = data.prefix;
            if ( this.themes.some( item => item.id === this.currentTheme ) ) this.theme = this.currentTheme;
            this.loading = false;
        }, () => {
            this.error = true;
            this.loading = false;
        } );

    },

    methods: {

        // The colours of a demo, as a small sign of its look.
        swatches( demo ) {
            const s = demo.settings;
            return [ demo.background, s.tile_bg_color, s.accent_color, s.name_color ].filter( color => typeof color === 'string' && /^#[0-9a-f]{3,8}$/i.test( color ) ).slice( 0, 4 );
        },

    },

};
</script>
