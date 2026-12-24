<template>
	<div class="wps-ui-seg" :class="{ 'wps-ui-seg--block': block, 'wps-ui-seg--icons': iconsOnly }" role="group" :aria-label="label || null">
		<button
			type="button"
			v-for="option in options"
			:key="option.value"
			class="wps-ui-seg__item"
			:class="{ 'is-on': option.value === modelValue }"
			:aria-pressed="option.value === modelValue ? 'true' : 'false'"
			:aria-label="iconsOnly ? option.label : null"
			:data-wps-ui-tip="iconsOnly ? option.label : null"
			:disabled="option.disabled || null"
			@click="$emit( 'update:modelValue', option.value )"
		>
			<wps-ui-icon v-if="option.icon" :name="option.icon" :size="iconSize"></wps-ui-icon>
			<span v-if="! iconsOnly">{{ option.label }}</span>
		</button>
	</div>
</template>

<script>
/**
 * One choice out of a few, side by side.
 * options: [ { value, label, icon?, disabled? } ]
 */
export default {
	emits: [ 'update:modelValue' ],

	props: {
		modelValue: { type: [ String, Number, Boolean ], default: '' },
		options: { type: Array, required: true },
		label: { type: String, default: '' },
		block: { type: Boolean, default: false },
		iconsOnly: { type: Boolean, default: false },
		iconSize: { type: [ Number, String ], default: 15 },
	},
};
</script>
