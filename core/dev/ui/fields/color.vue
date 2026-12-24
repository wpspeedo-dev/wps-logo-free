<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div class="wps-ui-color" :class="{ 'is-open': pickerIsOpen, 'is-dark': isDark }">

			<span class="wps-ui-color__one">
				<wps-ui-icon name="sun" :size="13" v-if="hasDark" class="wps-ui-color__mode"></wps-ui-icon>
				<button type="button" class="wps-ui-color__swatch" :class="{ 'is-empty': ! lightCssColor, 'is-editing': pickerIsOpen && ! isDark }" :aria-label="swatchLabel( 'light' )" :title="lightCssColor ? swatchLabel( 'light' ) : notSetLabel" @click.stop.prevent="openPicker( 'light' )">
					<span :style="{ background: lightCssColor }"></span>
				</button>
				<button type="button" class="wps-ui-color__clear" v-if="field_options.back_enabled && !! lightCssColor" :aria-label="clearLabel" :title="clearLabel" @click.stop.prevent="clearColor( 'light' )"><wps-ui-icon name="close" :size="8" :stroke="3.4"></wps-ui-icon></button>
			</span>

			<span class="wps-ui-color__one" v-if="hasDark">
				<wps-ui-icon name="moon" :size="13" class="wps-ui-color__mode"></wps-ui-icon>
				<button type="button" class="wps-ui-color__swatch" :class="{ 'is-empty': ! darkCssColor, 'is-editing': pickerIsOpen && isDark }" :aria-label="swatchLabel( 'dark' )" :title="darkCssColor ? swatchLabel( 'dark' ) : t( 'color-dark-empty', 'Dark: same as Light' )" @click.stop.prevent="openPicker( 'dark' )">
					<span :style="{ background: darkCssColor }"></span>
				</button>
				<button type="button" class="wps-ui-color__clear" v-if="field_options.back_enabled && !! darkCssColor" :aria-label="clearLabel" :title="clearLabel" @click.stop.prevent="clearColor( 'dark' )"><wps-ui-icon name="close" :size="8" :stroke="3.4"></wps-ui-icon></button>
			</span>

			<div class="wps-ui-color__picker" @click.stop @input.stop>
				<sketch-picker :modelValue="shownColor" @update:modelValue="updateValue" :disableAlpha="false" :presetColors="[]" />
			</div>

		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-color.vue';

/**
 * A color, with its own Dark Mode value where the edition has one. The Light
 * and the Dark value each have a swatch: pressing one opens the picker for
 * that value and shows the preview in that mode.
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
		swatchLabel( mode ) {
			const name = mode == 'dark' ? this.t( 'color-dark', 'Dark' ) : this.t( 'color-light', 'Light' );
			return this.hasDark ? ( this.label ? this.label + ': ' + name : name ) : ( this.label || name );
		},

		openPicker( mode ) {
			const sameMode = ( mode == 'dark' ) === this.isDark;
			if ( this.pickerIsOpen && sameMode ) {
				this.pickerIsOpen = false;
				return;
			}
			// Close the picker of every other color first.
			if ( window.Events ) window.Events.$emit( 'iconpicker:hide' );
			if ( this.hasDark ) this.setMode( mode );
			this.$nextTick( () => {
				this.pickerIsOpen = true;
			} );
		},

		// The same events the old reset button sent, for one of the two values.
		clearColor( mode ) {
			if ( mode == 'dark' ) {
				this.$emit( 'update:dark', '' );
				if ( this.isDark ) this.color = '';
			} else {
				this.$emit( 'input', '' );
				this.$emit( 'update:modelValue', '' );
				if ( ! this.isDark ) this.color = '';
			}
		},
	},
};
</script>
