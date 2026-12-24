<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
        <input class="wps-field-input" :aria-label="label ? null : ( ( field_options && field_options.aria_label ) || placeholder || null )" :id="name" :type="inputType" :value="value" :placeholder="normalizedPlaceholder" @input="updateInput">
    </field-wrapper>

</template>

<script>

export default {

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
			type: [String, Number],
			required: false,
			default: ''
		},

		placeholder: {
			type: [String, Boolean],
			required: false,
			default: ''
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
    computed: {
        inputType() {
            const allowed = [ 'text', 'number', 'email', 'tel', 'url', 'date' ];
            const type = this.field_options && this.field_options.input_type;
            return allowed.includes( type ) ? type : 'text';
        },
        normalizedPlaceholder() {
            return typeof this.placeholder === 'string' ? this.placeholder : '';
        }
    },

	methods: {

        updateInput( event ) {
            this.$emit( 'input', event.target.value );
        },

	}
}
</script>