<template>
    <wps-ui-modal :title="label" :close-label="trans_('close')" @close="$emit( 'close' )">
        <div class="wps-explain" :data-explain="name">

            <p class="wps-explain__lead">{{ trans_( 'ex-' + key + '-lead' ) }}</p>

            <!-- A switch: what the site does with it on, and with it off. -->
            <div class="wps-explain__sides" :class="{ 'wps-explain__sides--3': sides.length == 3 }" v-if="isSwitch">
                <figure v-for="side in sides" :key="side" class="wps-explain__side" :class="{ 'is-current': isCurrent( side ) }">
                    <div class="wps-explain__tags">
                        <span class="wps-explain__state" :class="'wps-explain__state--' + side">{{ sideLabel( side ) }}</span>
                        <span class="wps-ui-badge wps-ui-badge--new" v-if="isCurrent( side )">{{ trans_('ex-current') }}</span>
                    </div>

                    <!-- The page turns dark and back; the logo section shows what the choice does. -->
                    <div class="wps-explain__browser wps-explain__night" :class="nightClass( side )" aria-hidden="true">
                        <div class="wps-explain__bar"><i></i><i></i><i></i><span class="wps-explain__url">site.com/{{ slug }}/</span>
                            <span class="wps-explain__device" v-if="key == 'os'"><wps-ui-icon class="wps-explain__day" name="sun" :size="12"></wps-ui-icon><wps-ui-icon class="wps-explain__dark" name="moon" :size="12"></wps-ui-icon></span>
                        </div>
                        <div class="wps-explain__page wps-explain__site" v-if="key != 'bg'">
                            <b class="wps-explain__h">{{ plural }}</b>
                            <div class="wps-explain__grid"><span v-for="n in 3" :key="n" class="wps-explain__card"><i :class="'wps-explain__av wps-explain__av--' + n"></i><u></u><u></u></span></div>
                        </div>
                        <div class="wps-explain__page wps-explain__bands" v-else>
                            <div class="wps-explain__band" v-for="band in [ 'light', 'dark' ]" :key="band" :class="'wps-explain__band--' + band">
                                <div class="wps-explain__grid"><span v-for="n in 3" :key="n" class="wps-explain__card"><i :class="'wps-explain__av wps-explain__av--' + n"></i><u></u><u></u></span></div>
                            </div>
                        </div>
                    </div>

                    <figcaption>{{ trans_( 'ex-' + key + '-' + side ) }}</figcaption>
                </figure>
            </div>

            <!-- A detection rule: the class shows up on the page, and the logo section turns dark. -->
            <div class="wps-explain__rules" v-else>
                <div class="wps-explain__rule" aria-hidden="true">
                    <span>{{ trans_('ex-rules-class') }}</span><span>&lt;html&gt;</span><span><b>night-mode</b></span><span>{{ trans_('ex-rules-dark') }}</span>
                </div>
                <div class="wps-explain__browser wps-explain__night is-page-night is-cards-night" aria-hidden="true">
                    <div class="wps-explain__bar"><i></i><i></i><i></i><span class="wps-explain__url">site.com/{{ slug }}/</span></div>
                    <div class="wps-explain__code">&lt;html class="<mark>night-mode</mark>"&gt;</div>
                    <div class="wps-explain__page wps-explain__site">
                        <b class="wps-explain__h">{{ plural }}</b>
                        <div class="wps-explain__grid"><span v-for="n in 3" :key="n" class="wps-explain__card"><i :class="'wps-explain__av wps-explain__av--' + n"></i><u></u><u></u></span></div>
                    </div>
                </div>
                <p class="wps-explain__caption">{{ trans_('ex-rules-caption') }}</p>
            </div>

            <p class="wps-explain__note" v-if="note">{{ note }}</p>

        </div>
    </wps-ui-modal>
</template>

<script>
/**
 * What a setting of Settings > Dark Mode does, shown as a small moving picture:
 * the site with the switch on next to the site with it off. Opened by the
 * question mark next to the label (core/dev/ui/fields/field.vue, host "explain").
 * The pictures are drawn in HTML and CSS (styles-partials/ui-explain.scss) and
 * are hidden from screen readers, which get the sentences under them.
 */

// Setting name => the key of its texts (strings.php, ex-<key>-…) and its kind.
export const EXPLAINED = {
    // Settings > Dark Mode (Pro).
    color_scheme_mode: { key: 'mode', kind: 'switch', sides: [ 'auto', 'light', 'dark' ] },
    color_scheme_palette: { key: 'palette', kind: 'switch' },
    color_scheme_os: { key: 'os', kind: 'switch', note: true },
    color_scheme_luminance: { key: 'bg', kind: 'switch' },
    color_scheme_rules: { key: 'rules', kind: 'rules', note: true },
};

// What each dark mode picture does: the page turns dark and back, and the cards follow it, stay light or stay dark.
const NIGHT = {
    'mode-auto': 'is-page-night is-cards-night',
    'mode-light': 'is-page-night',
    'mode-dark': 'is-page-night is-cards-dark',
    'palette-on': 'is-page-night is-cards-night',
    'palette-off': 'is-page-night',
    'os-on': 'is-page-night is-cards-night',
    'os-off': 'is-page-night',
    'bg-on': 'is-bg-dark',
    'bg-off': '',
};

export default {
    emits: [ 'close' ],

    props: {
        name: { type: String, required: true },
        label: { type: String, default: '' },
        // The values on the page now, saved or not.
        values: { type: Object, default: () => ( {} ) },
    },

    inject: {
        wpsEditorField: { default: null },
    },

    computed: {
        key() {
            return EXPLAINED[ this.name ].key;
        },

        kind() {
            return EXPLAINED[ this.name ].kind;
        },

        isSwitch() {
            return this.kind === 'switch';
        },

        sides() {
            return EXPLAINED[ this.name ].sides || [ 'on', 'off' ];
        },

        note() {
            return EXPLAINED[ this.name ].note ? this.trans_( 'ex-' + this.key + '-note' ) : '';
        },

        slug() {
            return 'clients';
        },

        plural() {
            return this.values.logo_plural_name || 'Logos';
        },
    },

    methods: {
        isCurrent( side ) {
            if ( this.sides.length > 2 ) return this.values[ this.name ] === side;
            return !! this.values[ this.name ] === ( side === 'on' );
        },

        // On and Off, or the name of an option as the control shows it.
        sideLabel( side ) {
            if ( side === 'on' || side === 'off' ) return this.trans_( 'ex-' + side );
            const field = this.wpsEditorField ? this.wpsEditorField( this.name ) : null;
            const option = field && ( field.options || [] ).find( item => item.value === side );
            return option ? option.label : side;
        },

        nightClass( side ) {
            return NIGHT[ this.key + '-' + side ] || '';
        },
    },
};
</script>
