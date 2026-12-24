<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
		<div class="wps-field-color-row" :class="{ 'wps-field-color-row--dark': isDark }">
		<div class="wps-field-color-modes" v-if="hasDark" role="group">
			<button type="button" :class="{ 'is-active': !isDark }" :aria-pressed="!isDark" :aria-label="t( 'color-light', 'Light' )" :title="t( 'color-light', 'Light' )" @click.prevent.stop="setMode( 'light' )"><i aria-hidden="true" class="wps-ui-glyph wps-ui-glyph--sun"></i></button>
			<button type="button" :class="{ 'is-active': isDark, 'has-value': !!darkCssColor }" :aria-pressed="isDark" :aria-label="t( 'color-dark', 'Dark' )" :title="t( 'color-dark', 'Dark' )" @click.prevent.stop="setMode( 'dark' )"><i aria-hidden="true" class="wps-ui-glyph wps-ui-glyph--moon"></i></button>
		</div>
		<div class="wps-field-color" :class="{ 'wps-field-color--open': pickerIsOpen, 'wps-field-color--inherit': isDark && !cssColor }" :title="isDark && !cssColor ? t( 'color-dark-empty', 'Dark: same as Light' ) : ''">
			<button type="button" class="wps-btn wps-btn--back d-flex align-items-center justify-content-center" :aria-label="t( 'color-reset', 'Reset color' )" :title="t( 'color-reset', 'Reset color' )" @click.prevent="resetColor" v-if="field_options.back_enabled && !!cssColor"><i aria-hidden="true" class="wps-ui-glyph wps-ui-glyph--arrow-counter-clockwise"></i></button>
			<span class="wps-field-color--display" role="button" tabindex="0" :aria-label="swatchAriaLabel" :aria-expanded="pickerIsOpen ? 'true' : 'false'" @click.stop="togglePicker" @keydown.enter.space.prevent.stop="togglePicker" @keydown.esc="closePicker"><span :style="{ background: shownColor }"></span></span>
			<div class="wps-field-color--picker" @click.stop @input.stop @keydown.esc="closePicker">
				<sketch-picker :modelValue="shownColor" @update:modelValue="updateValue" :disableAlpha="false" :presetColors="[]" />
			</div>
		</div>
		</div>
    </field-wrapper>

</template>

<script>

import { Sketch } from '@ckpack/vue-color';
import colorMode, { setColorMode } from '@core/admin/color-mode';

export default {

	components: {
    	'sketch-picker': Sketch
  	},

	emits: ['input', 'update:modelValue', 'update:dark'],

	data: () => ({
		pickerIsOpen: false,
		color: '',
	}),

	props: {

		name: {
			type: String,
			required: false
		},

        label: {
			type: String,
            default: '',
            required: false,
        },

		className: {
			type: String,
			required: false
		},

		value: {
			type: String,
			required: false,
			default: ''
		},

		modelValue: {
			type: String,
			required: false,
			default: undefined
		},

		// The Dark Mode value; null when this color has none (free edition).
		darkValue: {
			type: String,
			required: false,
			default: null
		},

        field_options: {
            type: Object,
            required: false,
            default() {
                return {
                    separator: '',
                    label_block: false,
                    class: '',
                    description: '',
					back_enabled: true
                }
            }
        }
	},

	computed: {

		// "Choose color: Title Color, #1a1a1a" for screen readers.
		swatchAriaLabel() {
			const parts = [ this.label, this.shownColor ].filter( Boolean ).join( ', ' );
			const base  = this.t( 'color-pick', 'Choose color' );
			return parts ? base + ': ' + parts : base;
		},
		hasDark() {
			return typeof this.darkValue === 'string';
		},
		isDark() {
			return this.hasDark && colorMode.mode === 'dark';
		},
		lightValue() {
			if ( typeof this.modelValue === 'string' ) return this.modelValue;
			return this.value || '';
		},
		// The value being edited: Light, or Dark in dark mode.
		currentValue() {
			return this.isDark ? this.darkValue : this.lightValue;
		},
		cssColor() {
			const rgba = this.parseToRgba( this.currentValue );
			return rgba ? this.formatRgba( rgba ) : '';
		},
		darkCssColor() {
			const rgba = this.hasDark ? this.parseToRgba( this.darkValue ) : null;
			return rgba ? this.formatRgba( rgba ) : '';
		},
		// What the swatch shows: an empty Dark value uses the Light one.
		shownColor() {
			if ( this.cssColor ) return this.cssColor;
			if ( ! this.isDark ) return '';
			const rgba = this.parseToRgba( this.lightValue );
			return rgba ? this.formatRgba( rgba ) : '';
		}
	},

	mounted() {
		this.color = this.cssColor;
		this._onSketchInputCapture = this.onSketchInputCapture.bind( this );
		this._onSketchChangeCapture = this.onSketchChangeCapture.bind( this );
		this.$el.addEventListener( 'input', this._onSketchInputCapture, true );
		this.$el.addEventListener( 'change', this._onSketchChangeCapture, true );
		jQuery('body').on('click', () => { this.pickerIsOpen = false });
		Events.$on('iconpicker:hide', () => { this.pickerIsOpen = false });
	},

	beforeUnmount() {
		clearTimeout( this._channelTimer );
		if ( this._onSketchInputCapture ) {
			this.$el.removeEventListener( 'input', this._onSketchInputCapture, true );
		}
		if ( this._onSketchChangeCapture ) {
			this.$el.removeEventListener( 'change', this._onSketchChangeCapture, true );
		}
	},

	methods: {

		getFieldLabel( el ) {
			if ( !el || !el.classList || !el.classList.contains( 'vc-input__input' ) ) return '';
			const wrap = el.closest( '.vc-editable-input' );
			const label = wrap && wrap.querySelector( '.vc-input__label' );
			return label ? label.textContent.trim().toLowerCase() : '';
		},

		hexDigitCount( raw ) {
			return String( raw || '' ).replace( /^#/, '' ).trim().length;
		},

		currentRgba() {
			return this.parseToRgba( this.currentValue ) || { r: 0, g: 0, b: 0, a: 1 };
		},

		clampChannel( channel, raw ) {
			const num = Number( String( raw ).trim() );
			if ( Number.isNaN( num ) ) return null;
			if ( channel === 'a' ) {
				return Math.min( 1, Math.max( 0, num ) );
			}
			return Math.min( 255, Math.max( 0, Math.round( num ) ) );
		},

		isAlphaComplete( raw ) {
			const s = String( raw ).trim();
			if ( s === '1' || /^1\.0+$/.test( s ) ) return true;
			return /^0\.\d+$/.test( s );
		},

		commitChannel( channel, raw ) {
			const next = this.clampChannel( channel, raw );
			if ( next === null ) return;
			const rgba = { ...this.currentRgba(), [channel]: next };
			this.commitRgba( rgba );
		},

		scheduleChannelCommit( channel, raw ) {
			clearTimeout( this._channelTimer );
			this._channelTimer = setTimeout( () => {
				this.commitChannel( channel, raw );
			}, 350 );
		},

		onSketchInputCapture( e ) {
			const label = this.getFieldLabel( e.target );
			if ( ! label ) return;
			e.stopImmediatePropagation();
			clearTimeout( this._channelTimer );

			if ( label === 'hex' ) {
				const digits = this.hexDigitCount( e.target.value );
				if ( digits === 6 || digits === 8 ) this.commitFromRaw( e.target.value );
				return;
			}

			if ( label === 'r' || label === 'g' || label === 'b' ) {
				const digits = String( e.target.value ).trim();
				if ( digits.length >= 3 ) {
					this.commitChannel( label, digits );
				} else if ( digits !== '' ) {
					this.scheduleChannelCommit( label, digits );
				}
				return;
			}

			if ( label === 'a' ) {
				if ( this.isAlphaComplete( e.target.value ) ) {
					this.commitChannel( 'a', e.target.value );
				} else if ( String( e.target.value ).trim() !== '' ) {
					this.scheduleChannelCommit( 'a', e.target.value );
				}
			}
		},

		onSketchChangeCapture( e ) {
			const label = this.getFieldLabel( e.target );
			if ( ! label ) return;
			e.stopImmediatePropagation();
			clearTimeout( this._channelTimer );

			if ( label === 'hex' ) {
				this.commitFromRaw( e.target.value );
				return;
			}

			if ( label === 'r' || label === 'g' || label === 'b' || label === 'a' ) {
				this.commitChannel( label, e.target.value );
			}
		},

		parseToRgba( input ) {
			if ( input == null || input === '' ) return null;

			if ( typeof input === 'object' ) {
				if ( input.rgba && typeof input.rgba.r !== 'undefined' ) {
					return {
						r: input.rgba.r,
						g: input.rgba.g,
						b: input.rgba.b,
						a: typeof input.rgba.a === 'number' ? input.rgba.a : 1
					};
				}
				if ( typeof input.r !== 'undefined' ) {
					return {
						r: input.r,
						g: input.g,
						b: input.b,
						a: typeof input.a === 'number' ? input.a : 1
					};
				}
				if ( input.hex ) return this.parseToRgba( input.hex );
				return null;
			}

			const str = String( input ).trim();
			if ( ! str ) return null;

			const rgbMatch = str.match( /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i );
			if ( rgbMatch ) {
				return {
					r: Math.round( Number( rgbMatch[1] ) ),
					g: Math.round( Number( rgbMatch[2] ) ),
					b: Math.round( Number( rgbMatch[3] ) ),
					a: rgbMatch[4] !== undefined ? Number( rgbMatch[4] ) : 1
				};
			}

			let hex = str.replace( /^#/, '' );
			if ( /^[0-9a-f]{3}$/i.test( hex ) ) {
				hex = hex.split( '' ).map( c => c + c ).join( '' );
			}

			if ( /^[0-9a-f]{6}$/i.test( hex ) ) {
				return {
					r: parseInt( hex.slice( 0, 2 ), 16 ),
					g: parseInt( hex.slice( 2, 4 ), 16 ),
					b: parseInt( hex.slice( 4, 6 ), 16 ),
					a: 1
				};
			}

			if ( /^[0-9a-f]{8}$/i.test( hex ) ) {
				return {
					r: parseInt( hex.slice( 0, 2 ), 16 ),
					g: parseInt( hex.slice( 2, 4 ), 16 ),
					b: parseInt( hex.slice( 4, 6 ), 16 ),
					a: Math.round( ( parseInt( hex.slice( 6, 8 ), 16 ) / 255 ) * 100 ) / 100
				};
			}

			return null;
		},

		formatRgba( rgba ) {
			if ( ! rgba || typeof rgba.r === 'undefined' ) return '';
			const r = Math.round( Number( rgba.r ) );
			const g = Math.round( Number( rgba.g ) );
			const b = Math.round( Number( rgba.b ) );
			const a = typeof rgba.a === 'number' ? rgba.a : 1;
			if ( a >= 1 ) return `rgb(${r}, ${g}, ${b})`;
			return `rgba(${r}, ${g}, ${b}, ${a})`;
		},

		commitFromRaw( raw ) {
			const rgba = this.parseToRgba( raw );
			if ( ! rgba ) return;
			this.commitRgba( rgba );
		},

		commitRgba( rgba ) {
			const color = this.formatRgba( rgba );
			if ( ! color || color === this.cssColor ) return;
			this.emitColor( color );
		},

		resetColor() {
			this.emitColor( '' );
		},

		emitColor( color ) {
			if ( this.isDark ) {
				this.$emit( 'update:dark', color );
			} else {
				this.$emit( 'input', color );
				this.$emit( 'update:modelValue', color );
			}
			this.color = color;
		},

		setMode( mode ) {
			setColorMode( mode );
		},

		t( key, fallback ) {
			const text = typeof this.trans_ === 'function' ? this.trans_( key ) : '';
			return text || fallback;
		},

		updateValue( payload ) {
			const rgba = this.parseToRgba( payload );
			if ( ! rgba ) return;
			this.commitRgba( rgba );
		},

		togglePicker() {
			this.pickerIsOpen = !this.pickerIsOpen;
		},

		// Esc closes the picker and gives focus back to the swatch.
		closePicker() {
			if ( ! this.pickerIsOpen ) return;
			this.pickerIsOpen = false;
			const swatch = this.$el.querySelector && this.$el.querySelector( '.wps-field-color--display' );
			if ( swatch ) swatch.focus();
		}

	}
}
</script>
