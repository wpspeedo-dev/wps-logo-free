/**
 * What a page gives to the controls it shows, through provide( 'wpsUiHost' ).
 * Every part is optional; a control falls back to what the old page offered.
 *
 *   checkCondition( field )   is this control shown now?
 *   settingsValues()          all current values, for conditions and labels
 *   currentDevice()           'desktop' | 'tablet' | ...
 *   setUnit( name, unit )     switch the unit of a control (absent: units are fixed)
 *   upgradeUrl                where a locked control sends the user
 *   variants                  { [control name]: { component, ...props } } other looks for a control
 *   zones( context )          promise of { current, theme }: the zones of a view, for the zones control (fields/zones.vue)
 *   explain                   { has( name ), open( name, label ) } controls the page can explain: each gets a question mark
 */
export const hostMixin = {
	inject: {
		wpsUiHost: { default: null },
	},

	methods: {
		uiHost() {
			return this.wpsUiHost || {};
		},

		uiCheckCondition( field ) {
			const host = this.uiHost();
			if ( typeof host.checkCondition === 'function' ) return host.checkCondition( field );
			if ( this.$parent && typeof this.$parent.checkCondition === 'function' ) return this.$parent.checkCondition( field );
			return true;
		},
	},
};

/**
 * Text of the UI itself (not of a control). The page's translations win;
 * the fallback is English.
 */
export function uiText( vm, key, fallback ) {
	const text = typeof vm.trans_ === 'function' ? vm.trans_( key ) : '';
	return text || fallback;
}
