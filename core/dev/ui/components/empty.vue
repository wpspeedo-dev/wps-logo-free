<template>
	<div class="wps-ui-empty">
		<span class="wps-ui-empty__icon" v-if="icon"><wps-ui-icon :name="icon" :size="22"></wps-ui-icon></span>
		<div class="wps-ui-empty__title" v-if="title">{{ title }}</div>
		<div class="wps-ui-empty__text" v-if="text">{{ text }}</div>
		<slot></slot>
	</div>
</template>

<script>
/**
 * What a list shows when it has nothing to show.
 */
export default {
	props: {
		icon: { type: String, default: '' },
		title: { type: String, default: '' },
		text: { type: String, default: '' },
	},
};
</script>
