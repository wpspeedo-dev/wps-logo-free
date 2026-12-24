<template>
	<component :is="tag" :class="classes" :type="tag === 'button' ? type : null" :disabled="tag === 'button' ? disabled : null" :href="href || null">
		<span class="wps-ui-spinner" v-if="loading"></span>
		<wps-ui-icon v-else-if="icon" :name="icon" :size="iconSize"></wps-ui-icon>
		<slot></slot>
	</component>
</template>

<script>
/**
 * Button. variant: default | primary | ai | flame | ghost | danger | danger-fill.
 * With href it renders a link that looks the same.
 */
import Icon from './icon.vue';

export default {
	// Its own icon, so it works in apps that did not register the whole UI kit.
	components: { 'wps-ui-icon': Icon },

	props: {
		variant: { type: String, default: '' },
		size: { type: String, default: '' },
		icon: { type: String, default: '' },
		iconSize: { type: [ Number, String ], default: 16 },
		type: { type: String, default: 'button' },
		href: { type: String, default: '' },
		block: { type: Boolean, default: false },
		disabled: { type: Boolean, default: false },
		loading: { type: Boolean, default: false },
	},

	computed: {
		tag() {
			return this.href ? 'a' : 'button';
		},

		classes() {
			return [
				'wps-ui-btn',
				this.variant && 'wps-ui-btn--' + this.variant,
				this.size && 'wps-ui-btn--' + this.size,
				this.block && 'wps-ui-btn--block',
				this.disabled && 'is-disabled',
			];
		},
	},
};
</script>
