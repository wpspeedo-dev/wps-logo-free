<template>
	<div class="wps-ui-fields" :class="variant && variant.width ? 'wps-ui-fields--' + variant.width : null" v-if="! field.dark_of">
		<component
			v-if="fieldComponent"
			:is="fieldComponent"
			v-bind="getCommonProps( field )"
			:value="getFieldValue( field )"
			:modelValue="getFieldValue( field )"
			v-on="getFieldListeners( field )"
		/>
	</div>
</template>

<script>
import Legacy from '../../admin/components/fields-template.vue';
import { hostMixin } from './host';
import framed from './framed';

import Heading from './heading.vue';
import Text from './text.vue';
import NumberInput from './number.vue';
import Select from './select';
import Switcher from './switcher.vue';
import Slider from './slider.vue';
import Color from './color.vue';
import ShownItems from './shown-items.vue';

import LegacyTextarea from '../../admin/components/input-textarea.vue';

/**
 * Picks the control for a field, as the old template does, but from the new
 * set. The values and the events are the old ones: nothing about what is
 * saved changes here.
 *
 * A page can give a control another look through wpsUiHost.variants, by the
 * control's name: { display_type: { component: 'wps-ui-field-pills', ... } }.
 */
export default {
	extends: Legacy,
	mixins: [ hostMixin ],

	components: {
		'field-heading': Heading,
		'input-text': Text,
		'input-textarea': framed( LegacyTextarea ),
		'input-increment': NumberInput,
		'input-select': Select,
		'input-switcher': Switcher,
		'input-slider': Slider,
		'input-color': Color,
		'input-shown-items': ShownItems,
	},

	computed: {
		variant() {
			const variants = this.uiHost().variants;
			return ( variants && variants[ this.field.name ] ) || null;
		},

		fieldComponent() {
			if ( this.variant && this.variant.component ) return this.variant.component;
			// A dropdown of several options that asks to be the zones of a view.
			if ( this.field.type === 'select' && this.field.multiple && this.field.zones ) {
				return 'input-shown-items';
			}
			return Legacy.computed.fieldComponent.call( this );
		},
	},

	methods: {
		getCommonProps( field ) {
			const props = Legacy.methods.getCommonProps.call( this, field );
			if ( this.variant && this.variant.component ) props.variant = this.variant;
			return props;
		},
	},
};
</script>
