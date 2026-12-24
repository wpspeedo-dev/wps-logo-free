<template>
	<span class="wps-ui-glyph" aria-hidden="true" :style="style"></span>
</template>

<script>
import { iconUrl } from '../icon-picker/icons';

/**
 * A stored icon value, drawn: a box masked with the icon, in the colour of
 * the text around it. value is { library, icon, weight }, "wps:phone:bold",
 * or an old Font Awesome value.
 */
export default {
	props: {
		value: { type: [ Object, String ], default: null },
	},

	computed: {
		style() {
			const url = iconUrl( this.value );
			return url ? { '--wps-ui-glyph': 'url("' + url + '")' } : {};
		},
	},
};
</script>
