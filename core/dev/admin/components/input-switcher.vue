<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
		<div class="wps-field-switcher" :class="{ 'is-checked': currentValue }">
			<label class="switcher--button">
				<input type="checkbox" :id="name" :value="currentValue" :checked="currentValue" @change="updateInput">
			</label>
		</div>
    </field-wrapper>

</template>

<script>
export default {
    emits: ['input', 'update:modelValue'],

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
			type: [Boolean, String, Number],
			required: false,
			default: false
		},

		modelValue: {
			type: [Boolean, String, Number],
			required: false,
			default: undefined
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
		currentValue() {
			const raw = typeof this.modelValue !== 'undefined' ? this.modelValue : this.value;
			return raw === true || raw === 'true' || raw === 1 || raw === '1';
		}
	},

	methods: {
		updateInput: function(event) {
            const checked = !!event.target.checked;
			this.$emit('input', checked);
			this.$emit('update:modelValue', checked);
		}
	}
}
</script>
