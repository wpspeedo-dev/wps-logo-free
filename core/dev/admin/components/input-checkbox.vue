<template>
	<div class="custom-checkbox" :class="{ 'is-checked': currentValue }">
		<label :for="id">
			<input type="checkbox" :name="name" :class="className" :id="id" :checked="currentValue" :required="required" @change="updateInput">
			<span class="input-label" v-if="label">{{ label }}</span>
		</label>
	</div>
</template>

<script>
export default {
	props: {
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
			type: Boolean,
			required: false,
			default: false
		},
		modelValue: {
			type: Boolean,
			required: false,
			default: undefined
		},
		required: {
			type: Boolean,
			required: false,
			default: false
		},
		label: {
			type: String,
			required: false
		},
	},
	emits: ['input', 'update:modelValue'],
	computed: {
		currentValue() {
			if ( typeof this.modelValue === 'boolean' ) return this.modelValue;
			return this.value;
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