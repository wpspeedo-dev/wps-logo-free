<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
		<div class="wps-field-choose d-flex">
            <template v-for="(option, option_key) in $attrs.options" :key="option_key">
                <div class="wps-choose-option">
                    <input :id="name + '_' + option_key" type="radio" :name="name" :value="option_key" :checked="option_key == currentValue" @change="updateInput" @click="toggleOption">
                    <label class="d-flex align-items-center justify-content-center" :for="name + '_' + option_key" v-tooltip.top="option.title"><i :class="option.icon"></i></label>
                </div>
            </template>
		</div>
    </field-wrapper>

</template>

<script>
export default {
    
	props: {

		name: {
			type: String,
			required: false
		},

        label: {
			type: String,
            default: '',
            required: false,
        },

		className: {
			type: String,
			required: false
		},

		value: {
			type: String,
			required: false
		},
		modelValue: {
			type: String,
			required: false,
			default: undefined
		},

        field_options: {
            type: Object,
            required: false,
            default() {
                return {
                    separator: '',
                    label_block: false,
                    class: '',
                    description: '',
                    toggle: true
                }
            }
        }
	},
	emits: ['input', 'update:modelValue'],

    data: () => ({
        val: ''
    }),

    mounted() {
        this.val = this.currentValue;
    },

    computed: {
        currentValue() {
            if ( typeof this.modelValue !== 'undefined' ) return this.modelValue;
            return this.value;
        }
    },

    watch: {
        currentValue(newValue) {
            this.val = newValue;
        }
    },

	methods: {
		
        updateInput(event) {
            this.val = event.target.value;
			this.$emit( 'input', this.val );
            this.$emit( 'update:modelValue', this.val );
		},

        toggleOption(event) {
            if ( this.field_options.toggle && this.val == event.target.value ) {
                this.val = '';
                this.$emit( 'input', this.val );
                this.$emit( 'update:modelValue', this.val );
                event.target.checked = false;
            }
        }

	}
}
</script>