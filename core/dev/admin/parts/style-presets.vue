<template>
    <div class="wps-ui-presets" :class="'wps-ui-presets--' + group.kind" :data-presets="group.kind">

        <div class="wps-ui-presets__head">
            <h3 class="wps-ui-presets__title">{{ group.title }}</h3>
            <p class="wps-ui-presets__lead">{{ group.lead }}</p>
        </div>

        <!-- Pro: the product says so (PHP), this only shows it. -->
        <p class="wps-ui-note wps-ui-note--pro wps-ui-presets__locked" v-if="group.locked">
            <wps-ui-icon name="lock" :size="14"></wps-ui-icon>
            <span>{{ trans_('presets-locked') }}</span>
            <a v-if="upgradeUrl" :href="upgradeUrl" target="_blank" rel="noopener">{{ trans_('upgrade-to-pro') }}</a>
        </p>

        <template v-else>

            <div class="wps-ui-presets__grid" role="group" :aria-label="group.title">
                <button
                    type="button"
                    v-for="item in shownItems"
                    :key="item.id"
                    class="wps-ui-presets__item"
                    :class="{ 'is-on': inUse( item ) }"
                    :data-preset="item.id"
                    :aria-label="sprintf( trans_('presets-apply'), item.label )"
                    :aria-pressed="inUse( item ) ? 'true' : 'false'"
                    @click="apply( item )"
                >
                    <span class="wps-ui-presets__swatch" v-if="group.kind == 'colors'" aria-hidden="true">
                        <span
                            v-for="mode in modes"
                            :key="mode"
                            class="wps-ui-presets__card"
                            :class="'is-' + mode"
                            :style="cardStyle( item, mode )"
                        >
                            <i class="wps-ui-presets__dot"></i>
                            <i class="wps-ui-presets__line is-heading"></i>
                            <i class="wps-ui-presets__line is-accent"></i>
                            <i class="wps-ui-presets__line is-text"></i>
                        </span>
                    </span>
                    <span class="wps-ui-presets__name">
                        <strong>{{ item.label }}</strong>
                        <small v-if="item.note">{{ item.note }}</small>
                    </span>
                    <span class="wps-ui-presets__check" v-if="inUse( item )" :data-wps-ui-tip="trans_('presets-in-use')"><wps-ui-icon name="check" :size="13" :stroke="2.6"></wps-ui-icon><span class="wps-ui-sr">{{ trans_('presets-in-use') }}</span></span>
                </button>
            </div>

            <button type="button" class="wps-ui-linkbtn wps-ui-presets__more" v-if="items.length > visible" :aria-expanded="expanded ? 'true' : 'false'" @click="expanded = ! expanded">
                {{ trans_( expanded ? 'presets-show-less' : 'presets-show-all' ) }}
                <wps-ui-icon :name="expanded ? 'chevron-up' : 'chevron-down'" :size="14"></wps-ui-icon>
            </button>

            <div class="wps-ui-presets__done" v-if="last" role="status">
                <wps-ui-icon name="check" :size="14"></wps-ui-icon>
                <span>{{ sprintf( trans_('presets-applied'), last.label ) }}</span>
                <button type="button" class="wps-ui-linkbtn" data-action="preset-undo" @click="undo">{{ trans_('presets-undo') }}</button>
            </div>

        </template>

    </div>
</template>

<script>
/**
 * Ready-made palettes on top of a tab of the shortcode editor: one click fills
 * many settings at once. The product gives the palettes (admin data
 * `style_presets`, see the product's PHP), the page fills the settings
 * (`applySettings`, `restoreSettings`) and the preview. Nothing is saved: the
 * editor has unsaved changes until Save, and Undo puts back the values from
 * before the last click.
 *
 * An item: { id, label, note, swatches: { light, dark }, match: [ keys ],
 * settings: { key: value | [ light, dark ] }, variants: { kind: settings } }.
 * The kind comes from a setting (the theme): `variantKey`, `variants`.
 */
export default {

    props: {
        group: { type: Object, required: true },
        variantKey: { type: String, default: '' },
        variants: { type: Object, default: () => ( {} ) },
        variantDefault: { type: String, default: '' },
        values: { type: Object, required: true },
        hasField: { type: Function, required: true },
        applySettings: { type: Function, required: true },
        restoreSettings: { type: Function, required: true },
        darkColors: { type: Boolean, default: false },
        upgradeUrl: { type: String, default: '' },
    },

    data() {
        return {
            expanded: false,
            last: null,
            visible: 6,
        };
    },

    computed: {
        items() {
            return this.group.items || [];
        },
        shownItems() {
            return this.expanded ? this.items : this.items.slice( 0, this.visible );
        },
        // A palette shows its Dark colors only where colors have a Dark value.
        modes() {
            return this.darkColors ? [ 'light', 'dark' ] : [ 'light' ];
        },
        kind() {
            if ( ! this.variantKey ) return '';
            return this.variants[ this.values[ this.variantKey ] ] || this.variantDefault;
        },
    },

    methods: {

        // The settings an item fills for the kind on screen.
        settingsOf( item ) {
            const variant = ( item.variants && item.variants[ this.kind ] ) || {};
            return Object.assign( {}, item.settings || {}, variant );
        },

        apply( item ) {
            const snapshot = this.applySettings( this.settingsOf( item ) );
            // Undo goes back to before the first of several clicks in a row.
            this.last = { label: item.label, snapshot: this.last ? Object.assign( {}, snapshot, this.last.snapshot ) : snapshot };
        },

        undo() {
            if ( ! this.last ) return;
            this.restoreSettings( this.last.snapshot );
            this.last = null;
            this.notify( { type: 'success', message: this.trans_('presets-undone') } );
        },

        // In use: every setting it names that this editor has holds its value.
        inUse( item ) {
            const settings = this.settingsOf( item );
            const keys = ( item.match || [] ).filter( key => key in settings && this.hasField( key ) );
            if ( ! keys.length ) return false;
            return keys.every( key => {
                const want = Array.isArray( settings[ key ] ) ? settings[ key ][0] : settings[ key ];
                return this.same( this.values[ key ], want );
            } );
        },

        // The same value, a color written as hex or as rgb() alike (the
        // server keeps colors as rgb()).
        same( a, b ) {
            return this.normal( a ) === this.normal( b );
        },

        normal( value ) {
            let text = String( value == null ? '' : value ).replace( /\s+/g, '' ).toLowerCase();
            let hex = text.match( /^#([0-9a-f]{3,8})$/ );
            if ( hex ) {
                let digits = hex[1];
                if ( digits.length <= 4 ) digits = digits.split( '' ).map( d => d + d ).join( '' );
                const parts = digits.match( /../g ).map( d => parseInt( d, 16 ) );
                if ( parts.length === 4 ) parts[3] = Math.round( parts[3] / 255 * 100 ) / 100;
                text = ( parts.length === 4 ? 'rgba(' : 'rgb(' ) + parts.join( ',' ) + ')';
            }
            // rgba with a full alpha is rgb.
            return text.replace( /^rgba\(([^,]+,[^,]+,[^,]+),1(\.0+)?\)$/, 'rgb($1)' );
        },

        cardStyle( item, mode ) {
            const [ card, heading, accent, text, soft ] = ( item.swatches && item.swatches[ mode ] ) || [];
            return {
                '--p-card': card,
                '--p-heading': heading,
                '--p-accent': accent,
                '--p-text': text,
                '--p-soft': soft,
            };
        },
    },
};
</script>
