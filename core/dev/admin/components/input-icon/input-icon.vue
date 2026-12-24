<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
        <div class="wps-ui wps-ui-iconpick-wrap">
            <wps-ui-icon-picker :model-value="value" format="object" :compact="compact" @update:model-value="updateInput"></wps-ui-icon-picker>
        </div>
    </field-wrapper>

</template>

<script>
import IconPicker from '../../../ui/components/icon-picker.vue';

/**
 * Icon control of the older screens (meta boxes, term screens): the same
 * picker and icon library as the new screens.
 */
export default {

    emits: [ 'input' ],

    components: {
        'wps-ui-icon-picker': IconPicker,
    },

	props: {

        name: {
			type: String,
            default: '',
            required: false,
        },

        label: {
			type: String,
            default: '',
            required: false,
        },

		value: {
			type: Object,
			required: true,
			default() {
                return {
                    icon: '',
                    library: ''
                }
            }
		},

		placeholder: {
			type: String,
			required: false,
			default: ''
        },

        // One line, the height of an input: for a row of a repeater.
        compact: {
            type: Boolean,
            default: false,
        },

        field_options: {
            type: Object,
            required: false,
            default() {
                return {
                    separator: '',
                    label_block: true,
                    class: '',
                    description: ''
                }
            }
        }

    },

    methods: {

        updateInput( value ) {
            this.$emit( 'input', value );
        },

    }

}
</script>
