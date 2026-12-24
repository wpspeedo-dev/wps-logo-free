<template>
	<section class="wps-ui-section" :class="{ 'is-open': open }" :data-section="name || null">
		<h3 class="wps-ui-section__head">
			<button type="button" class="wps-ui-section__toggle" :aria-expanded="open ? 'true' : 'false'" @click="$emit( 'toggle' )">
				<span class="wps-ui-section__title">{{ title }}</span>
				<wps-ui-icon :name="open ? 'chevron-down' : 'chevron-right'" :size="17"></wps-ui-icon>
			</button>
		</h3>
		<div class="wps-ui-section__fields" v-if="open">
			<slot></slot>
		</div>
	</section>
</template>

<script>
/**
 * One group of controls in the editor panel, folded or open.
 */
export default {
	emits: [ 'toggle' ],

	props: {
		name: { type: String, default: '' },
		title: { type: String, default: '' },
		open: { type: Boolean, default: false },
	},
};
</script>
