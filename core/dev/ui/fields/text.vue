<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<input class="wps-ui-input" :id="name" :type="inputType" :value="value" :placeholder="normalizedPlaceholder" @input="updateInput">
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-text.vue';

export default { extends: Legacy };
</script>
