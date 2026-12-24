<template>

	<field-wrapper :label="label" :name="name" :field_options="field_options">
		<div :class="['wps-field--dimensions d-flex align-items-center', currentValue.linked && 'wps-field--is-linked' ]">
			<span class="wps-dimension-single" v-tooltip.top="field_options.tooltips.top"><input ref="top" class="wps-field-input" type="text" :value="currentValue.top" :placeholder="normalizedPlaceholder[0]" @wheel="onScroll($event, 'top')" @keydown.up.down="changeValue($event, 'top')" @input="updateInput($event, 'top')"></span>
			<span class="wps-dimension-single" v-tooltip.top="field_options.tooltips.right"><input ref="right" class="wps-field-input" type="text" :value="currentValue.right" :placeholder="normalizedPlaceholder[1]" @wheel="onScroll($event, 'right')" @keydown.up.down="changeValue($event, 'right')" @input="updateInput($event, 'right')"></span>
			<span class="wps-dimension-single" v-tooltip.top="field_options.tooltips.bottom"><input ref="bottom" class="wps-field-input" type="text" :value="currentValue.bottom" :placeholder="normalizedPlaceholder[2]" @wheel="onScroll($event, 'bottom')" @keydown.up.down="changeValue($event, 'bottom')" @input="updateInput($event, 'bottom')"></span>
			<span class="wps-dimension-single" v-tooltip.top="field_options.tooltips.left"><input ref="left" class="wps-field-input" type="text" :value="currentValue.left" :placeholder="normalizedPlaceholder[3]" @wheel="onScroll($event, 'left')" @keydown.up.down="changeValue($event, 'left')" @input="updateInput($event, 'left')"></span>
			<button class="wps-field-btn" v-tooltip.top="field_options.tooltips.link" @click="toggleLinked"><i class="wps-ui-glyph wps-ui-glyph--link"></i></button>
		</div>
	</field-wrapper>

</template>

<script>

export default {

	props: {

        name: {
			type: String,
            default: '',
            required: false,
        },

        label: {
			type: String,
            default: '',
            required: false,
        },

		value: {
			type: [Object, String, Boolean],
			required: false,
			default: function() {
				return {
					top: '',
					right: '',
					bottom: '',
					left: '',
					linked: true,
				}
			}
		},
		modelValue: {
			type: [Object, String, Boolean],
			required: false,
			default: undefined
		},

		placeholder: {
			type: [Array, String, Boolean],
			required: false,
			default: function() {
				return [0, 30, 0, 30];
			}
		},
        
        field_options: {
            type: Object,
            required: false,
            default() {
                return {
					tooltips: {
						top: '',
						right: '',
						bottom: '',
						left: '',
						link: '',
					},
                    separator: '',
                    label_block: true,
                    class: '',
                    description: ''
                }
            }
        }

	},
	emits: ['input', 'update:modelValue'],

	computed: {

		currentValue() {
			const raw = typeof this.modelValue !== 'undefined' ? this.modelValue : this.value;
			const base = {
				top: '',
				right: '',
				bottom: '',
				left: '',
				linked: true,
			};

			if ( raw && typeof raw === 'object' ) {
				return {
					...base,
					...raw,
					linked: raw.linked == 'true' ? true : !!raw.linked
				};
			}

			return base;
		},

		min() { return this.valueMin( this.field_options ) },
		max() { return this.valueMax( this.field_options ) },
		step() { return this.valueStep( this.field_options ) },
		normalizedPlaceholder() {
			if ( Array.isArray( this.placeholder ) ) {
				return [
					this.placeholder[0] ?? '',
					this.placeholder[1] ?? '',
					this.placeholder[2] ?? '',
					this.placeholder[3] ?? ''
				];
			}

			const fallback = (typeof this.placeholder === 'string' || typeof this.placeholder === 'number')
				? this.placeholder
				: '';
			return [fallback, fallback, fallback, fallback];
		},

	},

	mounted() {

		if ( this.currentValue.top && this.currentValue.linked ) {
			this.setValue( this.currentValue.top, 'top' );
		}

		this.$forceUpdate();

	},
	
	methods: {

		emitValue( nextValue ) {
			this.$emit('input', nextValue);
			this.$emit('update:modelValue', nextValue);
		},

		toggleLinked() {
			const nextValue = {
				...this.currentValue,
				linked: !this.currentValue.linked
			};
			if ( nextValue.linked ) {
				nextValue.right = nextValue.top;
				nextValue.bottom = nextValue.top;
				nextValue.left = nextValue.top;
			}
			this.emitValue( nextValue );
			this.$forceUpdate();

		},

		setValue( val, pos ) {
			const nextValue = { ...this.currentValue };

			if ( nextValue.linked ) {
				nextValue.top = val;
				nextValue.right = val;
				nextValue.bottom = val;
				nextValue.left = val;
			} else {
				nextValue[pos] = val;
			}
			this.emitValue( nextValue );

			this.$forceUpdate();

		},

		onScroll: function( event, pos ) {

			if ( ! event.target.matches( ':focus' ) ) {
				return;
			}

			event.preventDefault();

			let val = Number( event.target.value );

			if ( isNaN(val) ) val = this.min;

			val = this.deltaValue( val, event, this.step );

			val = this.isDecimal( this.step ) ? val.toFixed(1) : val.toFixed(0);

			val = this.validateValue( val, this.min, this.max, this.step );

			this.setValue( val, pos );

		},

		changeValue: function( event, pos ) {

			if ( jQuery(event.target).is(':focus') ) {

				event.preventDefault();

				let val = Number( event.target.value );

				if ( event.keyCode == 38 ) val = this.incrementValue( val, this.min, this.max, this.step );

				if ( event.keyCode == 40 ) val = this.decrementValue( val, this.min, this.max, this.step );

				this.setValue( val, pos );

			}

		},

		updateInput: function( event, pos ) {

			let val = this.validateValue( event.target.value, this.min, this.max, this.step );

			this.setValue( val, pos );
			
		},

	}

}
</script>