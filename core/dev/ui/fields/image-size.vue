<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div class="wps-ui-imgsize">

			<label class="wps-ui-imgsize__one" :data-wps-ui-tip="field_options.tooltips.width" data-wps-ui-tip-pos="top">
				<span>W</span>
				<input ref="width" class="wps-ui-input" type="text" inputmode="numeric" :placeholder="field_options.tooltips.width" :aria-label="field_options.tooltips.width" :value="currentValue.width" @input="updateInput( $event, 'width' )">
			</label>

			<label class="wps-ui-imgsize__one" :data-wps-ui-tip="field_options.tooltips.height" data-wps-ui-tip-pos="top">
				<span>H</span>
				<input ref="height" class="wps-ui-input" type="text" inputmode="numeric" :placeholder="field_options.tooltips.height" :aria-label="field_options.tooltips.height" :value="currentValue.height" @input="updateInput( $event, 'height' )">
			</label>

			<span class="wps-ui-imgsize__crop">
				<wps-ui-switch ref="crop" :model-value="!! currentValue.crop" :label="field_options.tooltips.crop" @update:modelValue="setValue( $event, 'crop' )"></wps-ui-switch>
				<span>{{ field_options.tooltips.crop }}</span>
			</span>

			<button type="button" class="wps-ui-btn wps-ui-btn--sm" @click="applyCustomSize">{{ field_options.tooltips.apply }}</button>

		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/custom-image-size.vue';

export default { extends: Legacy };
</script>
