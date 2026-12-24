<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<span class="wps-ui-switch" :class="{ 'is-on': currentValue }">
			<input type="checkbox" role="switch" :id="name" :value="currentValue" :checked="currentValue" :aria-checked="currentValue ? 'true' : 'false'" :aria-label="label ? null : name" @change="updateInput">
			<span class="wps-ui-switch__track"></span>
		</span>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-switcher.vue';

export default { extends: Legacy };
</script>
