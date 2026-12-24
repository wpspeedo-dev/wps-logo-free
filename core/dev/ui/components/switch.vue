<template>
	<span class="wps-ui-switch" :class="{ 'is-on': modelValue, 'is-disabled': disabled }">
		<input type="checkbox" role="switch" :id="id || null" :checked="modelValue" :disabled="disabled" :aria-checked="modelValue ? 'true' : 'false'" :aria-label="label || null" @change="$emit( 'update:modelValue', $event.target.checked )">
		<span class="wps-ui-switch__track"></span>
	</span>
</template>

<script>
/**
 * On/off switch.
 */
export default {
	emits: [ 'update:modelValue' ],

	props: {
		modelValue: { type: Boolean, default: false },
		id: { type: String, default: '' },
		label: { type: String, default: '' },
		disabled: { type: Boolean, default: false },
	},
};
</script>
