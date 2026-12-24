<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div class="wps-ui-seg wps-ui-seg--icons wps-ui-choose" role="radiogroup" :aria-label="label || null">

			<button type="button" class="wps-ui-seg__item wps-ui-choose__default" v-if="field_options.toggle" role="radio" :class="{ 'is-on': isUnset }" :aria-checked="isUnset ? 'true' : 'false'" @click.prevent="unset">{{ defaultLabel }}</button>

			<template v-for="( option, option_key ) in $attrs.options" :key="option_key">
				<button type="button" class="wps-ui-seg__item" role="radio" :class="{ 'is-on': isOn( option_key ) }" :aria-checked="isOn( option_key ) ? 'true' : 'false'" :aria-label="option.title" :data-wps-ui-tip="option.title" data-wps-ui-tip-pos="top" :data-value="option_key" @click.prevent="pick( option_key )">
					<wps-ui-icon v-if="lineIcon( option.icon )" :name="lineIcon( option.icon )" :size="15"></wps-ui-icon>
					<i v-else :class="option.icon" aria-hidden="true"></i>
				</button>
			</template>

		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-choose.vue';
import { uiText } from './host';

// The line icon for an icon class of a control, where the set has one.
const LINE_ICONS = {
	'wps-ui-glyph--eye': 'eye',
	'wps-ui-glyph--eye-slash': 'eye-off',
	'wps-ui-glyph--text-align-left': 'align-left',
	'wps-ui-glyph--text-align-center': 'align-center',
	'wps-ui-glyph--text-align-right': 'align-right',
	'wps-ui-glyph--text-align-justify': 'align-justify',
};

/**
 * One of a few options, as icons side by side. Where the old control let a
 * second click take the choice away, "Default" does the same in plain sight.
 */
export default {
	extends: Legacy,
	inheritAttrs: false,

	computed: {
		isUnset() {
			return this.currentValue === '' || this.currentValue === null || typeof this.currentValue === 'undefined';
		},

		defaultLabel() {
			return uiText( this, 'ui-default', 'Default' );
		},
	},

	methods: {
		lineIcon( icon ) {
			const match = String( icon || '' ).split( /\s+/ ).find( part => LINE_ICONS[ part ] );
			return match ? LINE_ICONS[ match ] : '';
		},

		// A value that was never saved can be a boolean (false) where the
		// option is the text 'false'. It is saved as that text and means the
		// same, so that option shows as the chosen one.
		isOn( key ) {
			return ! this.isUnset && String( key ) === String( this.currentValue );
		},

		// The same values the old radio buttons sent.
		pick( key ) {
			if ( this.isOn( key ) ) {
				if ( this.field_options.toggle ) this.unset();
				return;
			}
			this.val = key;
			this.$emit( 'input', this.val );
			this.$emit( 'update:modelValue', this.val );
		},

		unset() {
			this.val = '';
			this.$emit( 'input', this.val );
			this.$emit( 'update:modelValue', this.val );
		},
	},
};
</script>
