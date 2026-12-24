<template>
    <div class="wps-ui-fprev" :data-preview="field.type">

        <div class="wps-ui-fprev__group">
            <span class="wps-ui-fprev__where">{{ trans_('field-preview-card') }}</span>
            <div class="wps-ui-fprev__site">
                <div class="wps-ui-fprev__row">
                    <strong>{{ label }}:</strong>
                    <span class="wps-ui-fprev__value">{{ before }}<span :class="{ 'is-link': isLink }">{{ sample }}</span>{{ after }}</span>
                </div>
            </div>
        </div>

        <div class="wps-ui-fprev__group">
            <span class="wps-ui-fprev__where">{{ trans_('field-preview-edit') }}</span>
            <div class="wps-ui-fprev__site wps-ui-fprev__site--edit">
                <b>{{ label }}</b>
                <span class="wps-ui-fprev__input" :class="{ 'wps-ui-fprev__input--tall': field.type === 'editor' }">
                    <span>{{ field.type === 'date' ? sampleDate : field.placeholder }}</span>
                    <wps-ui-icon v-if="field.type === 'select'" name="chevron-down" :size="14"></wps-ui-icon>
                </span>
                <small v-if="field.help">{{ field.help }}</small>
            </div>
        </div>

    </div>
</template>

<script>
/**
 * How a custom field will look, while it is being edited: the value in the
 * tooltip of a logo, and the input on the logo edit screen. It follows
 * Field_Types::render(): the texts around the value keep one space at either
 * end, as they do when the field is saved.
 */
const SAMPLES = {
    number: '25',
    email: 'hello@example.com',
    phone: '+1 555 0100',
};

const around = ( text ) => ( text || '' ).trim() ? text.replace( /^\s+|\s+$/g, ' ' ) : '';

export default {

    props: {
        field: { type: Object, required: true },
        typeIcon: { type: String, default: '' },
        sampleDate: { type: String, default: '' },
    },

    computed: {

        label() {
            return this.field.label || this.trans_('field-new');
        },

        before() {
            return this.field.type === 'editor' ? '' : around( this.field.prefix );
        },

        after() {
            return this.field.type === 'editor' ? '' : around( this.field.suffix );
        },

        isLink() {
            return [ 'email', 'phone', 'url' ].includes( this.field.type );
        },

        sample() {
            const type = this.field.type;
            if ( type === 'date' ) return this.sampleDate;
            if ( type === 'url' ) return ( this.field.link_text || '' ).trim() || 'example.com';
            if ( type === 'select' ) return ( this.field.options_text || '' ).split( /\r?\n/ ).map( option => option.trim() ).find( Boolean ) || this.trans_('field-preview-choice');
            if ( type === 'editor' ) return this.trans_('field-preview-paragraph');
            return SAMPLES[ type ] || this.trans_('field-preview-text');
        },

    },

};
</script>
