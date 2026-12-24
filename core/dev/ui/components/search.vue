<template>
	<label class="wps-ui-search">
		<wps-ui-icon name="search" :size="16"></wps-ui-icon>
		<input class="wps-ui-input" type="search" autocomplete="off" :value="modelValue" :placeholder="placeholder" :aria-label="placeholder" @input="$emit( 'update:modelValue', $event.target.value )" @keydown.esc="$emit( 'update:modelValue', '' )">
		<button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm wps-ui-search__clear" v-if="modelValue" :aria-label="clearLabel" @click="$emit( 'update:modelValue', '' )">
			<wps-ui-icon name="close" :size="13"></wps-ui-icon>
		</button>
	</label>
</template>

<script>
/**
 * Search input.
 */
export default {
	emits: [ 'update:modelValue' ],

	props: {
		modelValue: { type: String, default: '' },
		placeholder: { type: String, default: '' },
		clearLabel: { type: String, default: 'Clear' },
	},
};
</script>
