<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div class="wps-ui-color" :class="{ 'is-open': pickerIsOpen }">

			<span class="wps-ui-color__one">
				<button type="button" class="wps-ui-color__swatch" :class="{ 'is-empty': ! lightCssColor, 'is-editing': pickerIsOpen }" :aria-label="swatchLabel( 'light' )" :title="lightCssColor ? swatchLabel( 'light' ) : notSetLabel" @click.stop.prevent="openPicker( 'light' )">
					<span :style="{ background: lightCssColor }"></span>
				</button>
				<button type="button" class="wps-ui-color__clear" v-if="field_options.back_enabled && !! lightCssColor" :aria-label="clearLabel" :title="clearLabel" @click.stop.prevent="clearColor( 'light' )"><wps-ui-icon name="close" :size="8" :stroke="3.4"></wps-ui-icon></button>
			</span>

			<div class="wps-ui-color__picker" @click.stop @input.stop>
				<sketch-picker :modelValue="shownColor" @update:modelValue="updateValue" :disableAlpha="false" :presetColors="[]" />
			</div>

		</div>
	</wps-ui-field>
</template>

<script>
import Events from '@core/admin/includes/events';
import Legacy from '../../admin/components/input-color.vue';

/**
 * A color: pressing the swatch opens the picker.
 */
export default {
	extends: Legacy,

	computed: {
		lightCssColor() {
			const rgba = this.parseToRgba( this.lightValue );
			return rgba ? this.formatRgba( rgba ) : '';
		},

		notSetLabel() {
			return this.t( 'ui-color-not-set', 'Not set' );
		},

		clearLabel() {
			return this.t( 'ui-clear', 'Clear' );
		},
	},

	methods: {
		swatchLabel( ) {
			return this.label || this.t( 'color-light', 'Light' );
		},

		openPicker( ) {
			if ( this.pickerIsOpen ) {
				this.pickerIsOpen = false;
				return;
			}
			// Close the picker of every other color first.
			Events.$emit( 'iconpicker:hide' );
			this.$nextTick( () => {
				this.pickerIsOpen = true;
			} );
		},

		// The same events the old reset button sent.
		clearColor( ) {
			this.$emit( 'input', '' );
			this.$emit( 'update:modelValue', '' );
			this.color = '';
		},
	},
};
</script>
