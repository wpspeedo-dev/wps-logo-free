<template>

	<field-wrapper :label="label" :name="name" :field_options="field_options">
		<div :class="['wps-field-increment', ! field_options.has_controls && 'wps-field--no-control']">
			<button v-if="field_options.has_controls" class="wps-field-btn" @click.prevent="decrement">-</button>
			<input class="wps-field-input" :aria-label="label ? null : ( ( field_options && field_options.aria_label ) || placeholder || null )" autocomplete="off" :id="name" type="text" :value="shownNumber( value )" :placeholder="placeholder" @input="updateInput" @change="commitInput" @blur="commitInput" @keydown.up.down="changeValue($event)" @wheel="onScroll">
			<button v-if="field_options.has_controls" class="wps-field-btn" @click.prevent="increment">+</button>
		</div>
    </field-wrapper>

</template>

<script>
import typedNumber from '../includes/typed-number';

export default {

	mixins: [ typedNumber ],

	// Declared, or the typed text itself would also reach the parent (a native event).
	emits: [ 'input' ],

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
			type: [String,Number],
			required: true,
			default: '',
		},

		placeholder: {
			type: [String,Number],
			required: false,
			default: ''
		},
		
		field_options: {
			type: Object,
			required: false,
			default() {
				return {
					separator: '',
					label_block: true,
					class: '',
					description: '',
					has_controls: true
				}
			}
		},

	},

	computed: {
		min() { return Number( this.valueMin( this.field_options ) ) },
		max() { return Number( this.valueMax( this.field_options ) ) },
		step() { return Number( this.valueStep( this.field_options ) ) },
	},

	methods: {

		updateInput( event ) {
			this.typeNumber( event.target.value, '', this.canClearNumber( this.field_options.default ), this.save );
		},

		commitInput() {
			this.leaveNumber( this.value, '', this.save );
		},

		save( val ) {
			this.$emit( 'input', val );
		},

		onScroll: function( event ) {
			if ( jQuery(event.target).is(':focus') ) {
				event.preventDefault();
				this.forgetTyped();
				let val = Number( event.target.value );
				if ( isNaN(val) ) val = this.min;
				val = this.deltaValue( val, event, this.step );
				val = this.isDecimal( this.step ) ? val.toFixed(1) : val.toFixed(0);
				val = this.validateValue( val, this.min, this.max, this.step );
				this.$emit( 'input', val );
			}
		},

		changeValue: function( event ) {
			this.forgetTyped();
			let val = Number( event.target.value );
			if ( event.keyCode == 38 ) val = this.incrementValue( val, this.min, this.max, this.step );
			if ( event.keyCode == 40 ) val = this.decrementValue( val, this.min, this.max, this.step );
			this.$emit( 'input', val );
		},

		increment() {
			let val = this.incrementValue( this.value, this.min, this.max, this.step );
			this.$emit( 'input', val );
		},

		decrement() {
			let val = this.decrementValue( this.value, this.min, this.max, this.step );
			this.$emit( 'input', val );
		}
	}
}

</script>