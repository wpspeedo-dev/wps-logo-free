<template>
    <div class="wps-field--wrapper" v-if="!field.dark_of">
        <component
            v-if="fieldComponent"
            :is="fieldComponent"
            v-bind="getCommonProps(field)"
            :value="getFieldValue(field)"
            :modelValue="getFieldValue(field)"
            v-on="getFieldListeners(field)"
        />
    </div>
</template>

<script>
export default {
    // The page's field by name, to reach a color's Dark Mode field.
    inject: {
        wpsEditorField: { default: null },
    },

    props: {
        field: {
            type: Object,
            required: true,
        },
        conditionValues: {
            type: Object,
            default: null,
        },
    },

    computed: {
        fieldComponent() {
            const map = {
                heading: 'field-heading',
                upgrade_notice: 'upgrade-notice',
                text: 'input-text',
                hidden: 'input-hidden',
                textarea: 'input-textarea',
                wysiwyg: 'input-wysiwyg',
                code: 'editor-cm',
                number: 'input-increment',
                select: 'input-select',
                switcher: 'input-switcher',
                slider: 'input-slider',
                dimensions: 'input-dimensions',
                custom_image_size: 'custom-image-size',
                breakpoint_bar: 'input-breakpoint-bar',
                repeater: 'repeater',
                icon: 'input-icon',
                color: 'input-color',
                choose: 'input-choose',
                font: 'input-select',
            }
            return map[this.field.type] || null
        },
    },

    methods: {
        normalizeFieldValue(value) {
            if (value && typeof value === 'object' && value.target && typeof value.target.value !== 'undefined') {
                return value.target.value;
            }
            return value;
        },

        getFieldValue(field) {
            if (typeof field.value !== 'undefined') {
                // A saved option that is not offered now (for example after a
                // change of theme) reads as the default, as on the front end.
                // The saved value stays until the user picks another one.
                if ( this.hasOptionConditions( field ) && typeof field.default !== 'undefined' ) {
                    const offered = this.getOfferedOptions( field );
                    if ( ! offered.some( option => option.value == field.value ) && offered.some( option => option.value == field.default ) ) {
                        return field.default;
                    }
                }
                return field.value;
            }
            return '';
        },

        hasOptionConditions( field ) {
            return Array.isArray( field.options ) && field.options.some( option => option && option.condition );
        },

        // Options with a condition (as a control has one) are listed only
        // while it holds, e.g. only on the themes that can show the option.
        getOfferedOptions( field ) {
            if ( ! this.hasOptionConditions( field ) || ! this.conditionValues || typeof this._checkCondition !== 'function' ) return field.options;
            return field.options.filter( option => ! option.condition || this._checkCondition( { condition: option.condition }, this.conditionValues ) );
        },

        updateFieldValue(value) {
            // Native input events from the Sketch hex/RGB fields must not
            // overwrite the stored color (they carry "FF8844" without #).
            if ( this.field.type === 'color' && value && typeof value === 'object' && value.target ) {
                return;
            }
            this.field.value = this.normalizeFieldValue(value);
        },

        getFieldListeners(field) {
            // Repeater mutates its array value by reference; attaching a generic @input
            // listener causes bubbled native input events to overwrite the whole array.
            if (field && field.type === 'repeater') {
                return {};
            }
            const listeners = {
                input: this.updateFieldValue,
                'update:modelValue': this.updateFieldValue,
            };
            const darkField = this.getDarkField( field );
            if ( darkField ) {
                listeners['update:dark'] = ( value ) => { darkField.value = value; };
            }
            return listeners;
        },

        getDarkField( field ) {
            if ( ! field || field.type !== 'color' || ! field.dark_key || typeof this.wpsEditorField !== 'function' ) return null;
            return this.wpsEditorField( field.dark_key ) || null;
        },

        getCommonProps(field) {
            let label = field.label;
            // label_map: other labels by the value of the setting label_map_key.
            if ( field.label_map && field.label_map_key && this.conditionValues ) {
                const action = this.conditionValues[ field.label_map_key ];
                if ( action && field.label_map[ action ] ) {
                    label = field.label_map[ action ];
                }
            }
            const props = {
                label: label,
                name: field.name,
                placeholder: typeof field.placeholder === 'string' ? field.placeholder : '',
                options: this.getOfferedOptions( field ),
                multiple: field.multiple,
                tooltips: field.tooltips,
                field_options: this.getFieldOptions(field),
                text: field.text,
                icon: field.icon,
                fields: field.fields,
            }
            if ( field.type === 'repeater' && this.conditionValues ) {
                props.conditionValues = this.conditionValues;
            }
            const darkField = this.getDarkField( field );
            if ( darkField ) {
                props.darkValue = typeof darkField.value === 'string' ? darkField.value : '';
            }
            return props;
        },
    },
}
</script>