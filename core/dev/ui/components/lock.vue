<template>
	<span class="wps-ui-lock" :title="label" :aria-label="label" role="img">
		<wps-ui-icon name="lock" :size="11" :stroke="2.2"></wps-ui-icon>
	</span>
</template>

<script>
import { uiText } from '../fields/host';

/**
 * The mark of a Pro control.
 */
export default {
	props: {
		// What the mark says. Without it: the product's word for its paid edition.
		title: { type: String, default: '' },
	},

	computed: {
		label() {
			return this.title || uiText( this, 'ui-pro', 'Pro' );
		},
	},
};
</script>
