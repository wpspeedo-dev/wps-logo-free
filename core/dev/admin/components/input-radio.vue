<template>
	<div class="custom-radio" :class="{ 'is-checked': checked }">
		<label :for="id">
			<input type="radio" :name="name" :class="className" :id="id" :value="value" :checked="isChecked" :required="required" @change="updateInput">
			<span class="input-ui"></span>
			<span class="input-label">{{ label }}</span>
		</label>
	</div>
</template>

<script>
export default {
	props: {
		model: {
			type: String,
			required: false
		},
		modelValue: {
			type: String,
			required: false,
			default: undefined
		},
		name: {
			type: String,
			required: false
		},
		className: {
			type: String,
			required: false
		},
		id: {
			type: String,
			required: false
		},
		value: {
			type: String,
			required: false
		},
		required: {
			type: Boolean,
			required: false,
			default: false
		},
		checked: {
			type: Boolean,
			required: false,
			default: false
		},
		label: {
			type: String,
			required: true
		},
	},
	emits: ['input', 'update:model', 'update:modelValue'],
	computed: {
		currentModel() {
			if ( typeof this.modelValue !== 'undefined' ) return this.modelValue;
			return this.model;
		},
		isChecked() {
			if ( typeof this.currentModel !== 'undefined' ) return this.currentModel === this.value;
			return this.checked;
		}
	},
	methods: {
		updateInput: function(event) {
			const selectedValue = event.target.value;
			this.$emit('input', selectedValue);
			this.$emit('update:model', selectedValue);
			this.$emit('update:modelValue', selectedValue);
		}
	}
}
</script>
