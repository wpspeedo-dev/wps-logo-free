<template>
	<svg class="wps-ui-icon" :class="{ 'wps-ui-icon--dir': directional }" :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="stroke" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" v-html="paths"></svg>
</template>

<script>
import icons from '../icons';

// Icons that point along the reading direction (back, next, "becomes").
// They turn around in a right-to-left language: scss/_components.scss.
const DIRECTIONAL = [ 'chevron-left', 'chevron-right', 'arrow-right' ];

/**
 * A line icon from core/dev/ui/icons.js.
 */
export default {
	props: {
		name: { type: String, required: true },
		size: { type: [ Number, String ], default: 16 },
		stroke: { type: [ Number, String ], default: 1.8 },
	},

	computed: {
		paths() {
			return icons[ this.name ] || '';
		},

		directional() {
			return DIRECTIONAL.includes( this.name );
		},
	},
};
</script>
