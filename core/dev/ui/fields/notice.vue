<template>
	<wps-ui-field :label="label" :field_options="field_options">
		<a class="wps-ui-badge wps-ui-badge--pro wps-ui-notice" v-if="upgradeUrl" :href="upgradeUrl" target="_blank" rel="noopener">{{ text }}</a>
		<span class="wps-ui-badge wps-ui-badge--pro wps-ui-notice" v-else>{{ text }}</span>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/upgrade-notice.vue';
import { hostMixin } from './host';

/**
 * A control of the paid edition, shown locked in the free edition.
 */
export default {
	extends: Legacy,
	mixins: [ hostMixin ],

	computed: {
		upgradeUrl() {
			return this.uiHost().upgradeUrl || '';
		},
	},
};
</script>
