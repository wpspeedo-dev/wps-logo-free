/**
 * Shared by the other looks of a dropdown (pills, segmented, gallery): they
 * take the dropdown's options and send the value the dropdown would send.
 */
export const optionsMixin = {
	emits: [ 'input', 'update:modelValue' ],
	inheritAttrs: false,

	props: {
		name: { type: String, default: '' },
		label: { type: String, default: '' },
		value: { type: [ String, Number, Boolean ], default: '' },
		modelValue: { type: [ String, Number, Boolean ], default: undefined },
		options: { type: [ Array, Object ], default: () => [] },
		field_options: { type: Object, default: () => ( {} ) },
		variant: { type: Object, default: () => ( {} ) },
	},

	computed: {
		currentValue() {
			return typeof this.modelValue !== 'undefined' ? this.modelValue : this.value;
		},

		// [ { value, label, locked } ]; the mark of a locked option is cut off its label.
		items() {
			const prefix = this.uiHost().lockedPrefix || '';
			const list = Array.isArray( this.options ) ? this.options : Object.keys( this.options || {} ).map( value => ( { value, label: this.options[ value ] } ) );
			return list.map( option => {
				let label = String( option.label );
				if ( prefix && label.indexOf( prefix ) === 0 ) label = label.slice( prefix.length );
				return { value: option.value, label, locked: !! option.disabled };
			} );
		},

		currentItem() {
			return this.items.find( item => item.value == this.currentValue ) || null;
		},
	},

	methods: {
		isOn( item ) {
			return item.value == this.currentValue;
		},

		pick( item ) {
			if ( item.locked || this.isOn( item ) ) return;
			this.$emit( 'input', item.value );
			this.$emit( 'update:modelValue', item.value );
		},
	},
};
