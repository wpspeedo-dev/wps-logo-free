<template>
	<div class="wps-ui-page" :class="{ 'wps-ui-page--narrow': narrow }">

		<div class="wps-ui-page__head" v-if="title || $slots.actions">
			<div class="wps-ui-grow">
				<h1 class="wps-ui-h1" v-if="title">{{ title }}</h1>
				<p class="wps-ui-page__lead" v-if="lead">{{ lead }}</p>
			</div>
			<div class="wps-ui-page__actions" v-if="$slots.actions">
				<slot name="actions"></slot>
			</div>
		</div>

		<slot></slot>

	</div>
</template>

<script>
/**
 * The body of a screen under the header: title, one line about it, actions
 * on the right, then the content.
 */
export default {
	props: {
		title: { type: String, default: '' },
		lead: { type: String, default: '' },
		narrow: { type: Boolean, default: false },
	},
};
</script>
