<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
        <textarea ref="textarea" class="wps-field-input wps-field-inputarea" :id="name" :value="value" :placeholder="placeholder" @input="updateInput"></textarea>
    </field-wrapper>

</template>

<script>

export default {

    mounted() {

        this.height();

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
			type: String,
			required: true,
			default: ''
		},

		placeholder: {
			type: String,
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

	methods: {

        updateInput( event ) {
            this.$emit( 'input', event.target.value );
        },

        height() {
            let element = this.$refs.textarea;
            element.style.height = "1px";
            element.style.height = element.scrollHeight + parseFloat( jQuery(element).css('border-top-width') ) + parseFloat( jQuery(element).css('border-bottom-width') ) + "px";
        }

	},

    watch: {

        value() {

            this.height();

        }

    }

}
</script>