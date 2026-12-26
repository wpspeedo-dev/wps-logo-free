<template>
    <div class="wps-ai-demos">
        <div v-for="demo in demos" :key="demo.id" class="wps-ai-demo">
            <button type="button" :disabled="disabled" :title="demo.why || demo.description || null" @click="$emit( 'use', demo )">
                <span class="wps-ai-demo__art" :class="'is-' + kind( demo )" aria-hidden="true">
                    <template v-if="kind( demo ) === 'rows'"><span v-for="n in 3" :key="n" class="wps-ai-demo__row"><i v-html="tiles[ n - 1 ]"></i><b></b></span></template>
                    <template v-else>
                        <span class="wps-ai-tiles"><span v-for="n in ( kind( demo ) === 'grid' ? 6 : 3 )" :key="n" v-html="tiles[ ( n - 1 ) % tiles.length ]"></span></span>
                        <span v-if="kind( demo ) === 'slider'" class="wps-ai-dots"><i></i><i></i><i></i></span>
                    </template>
                </span>
                <span class="wps-ai-demo__name">{{ demo.title }}<span v-if="demo.pro" class="wps-ai-pro">{{ trans_('ai-demo-pro') }}</span></span>
            </button>
            <a v-if="demo.url" :href="demo.url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-demo-preview') }}</a>
        </div>
    </div>
</template>

<script>
/**
 * Ready designs to pick from, in the AI assistant. The server sends no
 * pictures, so each one gets a small drawing of its layout.
 */
export default {

    props: {
        // [ { id, title, why, description, tags, category, url, pro } ]
        demos: { type: Array, default: () => [] },
        // Three small pictures of the plugin's items, as SVG.
        tiles: { type: Array, default: () => [] },
        disabled: { type: Boolean, default: false },
    },

    emits: [ 'use' ],

    methods: {
        kind( demo ) {
            const words = [ demo.title, demo.category ].concat( demo.tags || [] ).join( ' ' ).toLowerCase();
            if ( /carousel|slider|marquee|ticker/.test( words ) ) return 'slider';
            if ( /table|list|rows/.test( words ) ) return 'rows';
            return 'grid';
        },
    },

};
</script>
