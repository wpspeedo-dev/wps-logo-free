<template>
    <div class="wps-usage">

        <template v-if="total === 1 && places.length === 1">
            <a
                v-if="places[0].edit_url"
                :class="chipClass( places[0], true )"
                :href="places[0].edit_url"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="placeLabel( places[0] )"
                v-tooltip="tooltip( places[0] )"
            >
                <span class="wps-usage-chip__id" v-if="places[0].id">#{{ places[0].id }}</span>
                <span class="wps-usage-chip__title">{{ places[0].title }}</span>
            </a>
            <span v-else :class="chipClass( places[0], true )" v-tooltip="tooltip( places[0] )">
                <span class="wps-usage-chip__id" v-if="places[0].id">#{{ places[0].id }}</span>
                <span class="wps-usage-chip__title">{{ places[0].title }}</span>
            </span>
        </template>

        <template v-else>
            <template v-for="( place, index ) in inlinePlaces" :key="index">
                <a
                    v-if="place.edit_url"
                    :class="chipClass( place )"
                    :href="place.edit_url"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="placeLabel( place )"
                    v-tooltip="tooltip( place )"
                >{{ chipText( place ) }}</a>
                <span v-else :class="chipClass( place )" v-tooltip="tooltip( place )">{{ chipText( place ) }}</span>
            </template>

            <VDropdown
                v-if="hiddenCount > 0"
                container="body"
                placement="bottom-start"
                :distance="6"
                :triggers="[ 'click' ]"
                :auto-hide="true"
                :no-auto-focus="true"
                popper-class="wps-usage-popover"
                v-model:shown="open"
            >
                <button
                    type="button"
                    class="wps-usage-more"
                    :aria-expanded="open ? 'true' : 'false'"
                    aria-haspopup="dialog"
                    :aria-label="sprintf( trans_('usage-show-all'), total )"
                >{{ sprintf( trans_('usage-more'), hiddenCount ) }}</button>

                <template #popper>
                    <div class="wps-usage-popover__box" role="dialog" :aria-label="sprintf( trans_('usage-places'), total )" @keydown.esc.stop="open = false">
                        <div class="wps-usage-popover__head">
                            <strong>{{ sprintf( trans_('usage-places'), total ) }}</strong>
                            <button ref="close" type="button" class="wps-usage-popover__close" :aria-label="trans_('close')" @click="open = false"><i class="wps-ui-glyph wps-ui-glyph--x"></i></button>
                        </div>

                        <div class="wps-usage-popover__filter" v-if="places.length > 8">
                            <input ref="filter" type="search" v-model="filter" :placeholder="trans_('usage-filter')" :aria-label="trans_('usage-filter')">
                        </div>

                        <ul class="wps-usage-popover__list">
                            <li v-for="( place, index ) in filteredPlaces" :key="index" :class="[ 'wps-usage-popover__item', isDraft( place ) ? 'is-draft' : '' ]">
                                <span class="wps-usage-popover__id">{{ place.id ? '#' + place.id : '—' }}</span>
                                <span class="wps-usage-popover__main">
                                    <span class="wps-usage-popover__title" :title="place.title">{{ place.title }}</span>
                                    <span class="wps-usage-popover__meta" v-if="meta( place )">{{ meta( place ) }}</span>
                                </span>
                                <span class="wps-usage-popover__actions">
                                    <a v-if="place.edit_url" :href="place.edit_url" target="_blank" rel="noopener noreferrer" :aria-label="sprintf( trans_('usage-edit-place'), place.title )">{{ trans_('edit') }}</a>
                                    <a v-if="place.view_url" :href="place.view_url" target="_blank" rel="noopener noreferrer" :aria-label="sprintf( trans_('usage-view-place'), place.title )">{{ trans_('view') }}</a>
                                </span>
                            </li>
                            <li v-if="! filteredPlaces.length" class="wps-usage-popover__none">{{ trans_('usage-no-match') }}</li>
                        </ul>

                        <div class="wps-usage-popover__foot" v-if="unlisted > 0">{{ sprintf( trans_('usage-and-more'), unlisted ) }}</div>
                    </div>
                </template>
            </VDropdown>
        </template>

    </div>
</template>

<script>

// How many places show as chips in the row before "+N more".
const INLINE_MAX = 4;

export default {

    props: {
        row: { type: Object, default: null },
    },

    data() {
        return {
            open: false,
            filter: '',
        };
    },

    computed: {

        places() {
            return this.row && Array.isArray( this.row.locations ) ? this.row.locations : [];
        },

        total() {
            return Math.max( this.row && this.row.count ? Number( this.row.count ) : 0, this.places.length );
        },

        // Up to INLINE_MAX chips; with more places, one slot goes to "+N more".
        inlinePlaces() {
            if ( this.total <= INLINE_MAX && this.places.length === this.total ) return this.places;
            return this.places.slice( 0, INLINE_MAX - 1 );
        },

        hiddenCount() {
            return Math.max( 0, this.total - this.inlinePlaces.length );
        },

        // Places the scan counted but did not keep (very large sites).
        unlisted() {
            return Math.max( 0, this.total - this.places.length );
        },

        filteredPlaces() {
            const term = this.filter.trim().toLowerCase();
            if ( ! term ) return this.places;
            return this.places.filter( place => {
                return String( place.title || '' ).toLowerCase().includes( term )
                    || String( place.id || '' ).includes( term.replace( /^#/, '' ) );
            } );
        },

    },

    watch: {
        open( shown ) {
            if ( ! shown ) return;
            this.filter = '';
            // Move focus into the popover once it is placed, so keyboard users land in it.
            setTimeout( () => {
                const target = this.$refs.filter || this.$refs.close;
                if ( target ) target.focus();
            }, 60 );
        },
    },

    methods: {

        isDraft( place ) {
            return !! ( place && place.status && place.status !== 'publish' );
        },

        chipClass( place, wide = false ) {
            return [
                'wps-usage-chip',
                wide ? 'wps-usage-chip--wide' : '',
                this.isDraft( place ) ? 'is-draft' : '',
                place.context === 'widget' ? 'is-widget' : '',
            ];
        },

        chipText( place ) {
            if ( place.id ) return '#' + place.id;
            return place.type_label || place.title;
        },

        meta( place ) {
            const parts = [];
            if ( place.type_label ) parts.push( place.type_label );
            if ( place.status_label ) parts.push( place.status_label );
            if ( place.context_label ) parts.push( place.context_label );
            return parts.join( ' · ' );
        },

        placeLabel( place ) {
            const meta = this.meta( place );
            return meta ? place.title + ' (' + meta + ')' : place.title;
        },

        tooltip( place ) {
            return {
                content: this.placeLabel( place ),
                container: 'body',
                placement: 'top',
            };
        },

    },

};
</script>
