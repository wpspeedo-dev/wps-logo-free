/**
 * Typing into a number field that has limits.
 *
 * "2" on the way to "200" is not the value yet. While someone types, the
 * field shows the typed text as it is, and only a number inside the limits is
 * saved (so the preview still follows). Leaving the field, or Enter, brings a
 * number outside the limits to its end; what is no number gives the value back.
 *
 * Needs validateValue() and `min`, `max`, `step` of the component. `key` tells
 * the boxes of one field apart (the four sides of a spacing).
 */
export default {

	data() {
		return { typed: null };
	},

	methods: {

		shownNumber( value, key = '' ) {
			return this.typed && this.typed.key === key ? this.typed.text : value;
		},

		typeNumber( text, key, canBeEmpty, save ) {

			this.typed = { key, text };
			text = text.trim();

			if ( text === '' ) {
				if ( canBeEmpty ) save( '' );
				return;
			}

			const number = Number( text );
			if ( isNaN( number ) || number < this.min || ( this.max && number > this.max ) ) return;

			save( this.validateValue( number, this.min, this.max, this.step ) );

		},

		leaveNumber( value, key, save ) {

			if ( ! this.typed || this.typed.key !== key ) return;

			const text = this.typed.text.trim();
			this.typed = null;

			// An empty box is saved while typing where it may be empty.
			if ( text === '' || isNaN( Number( text ) ) ) return;

			const next = this.validateValue( text, this.min, this.max, this.step );
			if ( String( next ) !== String( value ) ) save( next );

		},

		// The arrows, the wheel and the buttons change the value itself.
		forgetTyped() {
			this.typed = null;
		},

		// A field without a default can be cleared again, and one that says so.
		canClearNumber( standard ) {
			return standard === '' || standard === null || standard === undefined || !! this.field_options.can_be_empty;
		},

	},

};
