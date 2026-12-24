<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div :class="[ 'wps-ui-dimensions', currentValue.linked && 'is-linked' ]">
			<label class="wps-ui-dimensions__one"><input ref="top" class="wps-ui-input" type="text" inputmode="decimal" autocomplete="off" :value="currentValue.top" :placeholder="normalizedPlaceholder[0]" :aria-label="field_options.tooltips.top" @wheel="onScroll( $event, 'top' )" @keydown.up.down="changeValue( $event, 'top' )" @input="updateInput( $event, 'top' )"><span>{{ field_options.tooltips.top }}</span></label>
			<label class="wps-ui-dimensions__one"><input ref="right" class="wps-ui-input" type="text" inputmode="decimal" autocomplete="off" :value="currentValue.right" :placeholder="normalizedPlaceholder[1]" :aria-label="field_options.tooltips.right" @wheel="onScroll( $event, 'right' )" @keydown.up.down="changeValue( $event, 'right' )" @input="updateInput( $event, 'right' )"><span>{{ field_options.tooltips.right }}</span></label>
			<label class="wps-ui-dimensions__one"><input ref="bottom" class="wps-ui-input" type="text" inputmode="decimal" autocomplete="off" :value="currentValue.bottom" :placeholder="normalizedPlaceholder[2]" :aria-label="field_options.tooltips.bottom" @wheel="onScroll( $event, 'bottom' )" @keydown.up.down="changeValue( $event, 'bottom' )" @input="updateInput( $event, 'bottom' )"><span>{{ field_options.tooltips.bottom }}</span></label>
			<label class="wps-ui-dimensions__one"><input ref="left" class="wps-ui-input" type="text" inputmode="decimal" autocomplete="off" :value="currentValue.left" :placeholder="normalizedPlaceholder[3]" :aria-label="field_options.tooltips.left" @wheel="onScroll( $event, 'left' )" @keydown.up.down="changeValue( $event, 'left' )" @input="updateInput( $event, 'left' )"><span>{{ field_options.tooltips.left }}</span></label>
			<button type="button" class="wps-ui-dimensions__link" :class="{ 'is-on': currentValue.linked }" :aria-pressed="currentValue.linked ? 'true' : 'false'" :aria-label="field_options.tooltips.link" :data-wps-ui-tip="field_options.tooltips.link" data-wps-ui-tip-pos="end" @click="toggleLinked"><wps-ui-icon name="link" :size="15"></wps-ui-icon></button>
		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-dimensions.vue';

export default { extends: Legacy };
</script>
