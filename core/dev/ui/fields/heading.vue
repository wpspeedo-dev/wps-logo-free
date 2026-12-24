<template>
	<p class="wps-ui-hint" v-if="! label && headingDescription">
		<wps-ui-icon name="info" :size="15"></wps-ui-icon>
		<span>{{ headingDescription }}</span>
	</p>
	<div class="wps-ui-heading" v-else>
		<div class="wps-ui-heading__title"><span>{{ label }}</span></div>
		<p class="wps-ui-heading__text" v-if="headingDescription">{{ headingDescription }}</p>
	</div>
</template>

<script>
import Legacy from '../../admin/components/field-heading.vue';
import Icon from '../components/icon.vue';

/**
 * A heading inside a section. A heading with a description and no label is a
 * hint for the whole section: the text with an info icon, in a soft box.
 */
export default {
	extends: Legacy,
	components: { 'wps-ui-icon': Icon },
};
</script>
