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
import Notice from './notice.vue';
import Text from './text.vue';
import NumberInput from './number.vue';
import Select from './select';
import Switcher from './switcher.vue';
import Slider from './slider.vue';
import Dimensions from './dimensions.vue';
import ImageSize from './image-size.vue';
import Color from './color.vue';
import Choose from './choose.vue';
import Zones from './zones.vue';

import LegacyHidden from '../../admin/components/input-hidden.vue';
import LegacyTextarea from '../../admin/components/input-textarea.vue';
import LegacyCode from '../../admin/components/editor-codemirror/component/editor-cm.vue';
import Repeater from './repeater.vue';
import Breakpoints from './breakpoints.vue';
import IconControl from './icon.vue';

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
		'upgrade-notice': Notice,
		'input-text': Text,
		'input-hidden': LegacyHidden,
		'input-textarea': framed( LegacyTextarea ),
		'editor-cm': framed( LegacyCode ),
		'input-increment': NumberInput,
		'input-select': Select,
		'input-switcher': Switcher,
		'input-slider': Slider,
		'input-dimensions': Dimensions,
		'custom-image-size': ImageSize,
		'input-breakpoint-bar': Breakpoints,
		'repeater': Repeater,
		'input-icon': IconControl,
		'input-color': Color,
		'input-choose': Choose,
		'input-zones': Zones,
	},

	computed: {
		variant() {
			const variants = this.uiHost().variants;
			return ( variants && variants[ this.field.name ] ) || null;
		},

		fieldComponent() {
			if ( this.variant && this.variant.component ) return this.variant.component;
			// A dropdown of several options that asks to be the zones of a view.
			if ( this.field.type === 'select' && this.field.multiple && this.field.zones ) return 'input-zones';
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
