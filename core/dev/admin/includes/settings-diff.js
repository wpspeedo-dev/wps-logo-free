/**
 * Labels and readable values for shortcode settings, shared by the history
 * panel and the AI assistant's proposals.
 */

const DEVICE_STRINGS = {
    tablet: 'tablet',
    small_tablet: 'small-tablet',
    mobile: 'mobile',
};

export default {

    methods: {

        plain( text ) {
            return String( text == null ? '' : text ).replace( /<[^>]*>/g, '' ).trim();
        },

        fieldLabel( field ) {
            let label = this.plain( field.label ) || field.name;
            const device = field.responsive && field.responsive.max;
            if ( device && DEVICE_STRINGS[ device ] ) label += ' (' + this.trans_( DEVICE_STRINGS[ device ] ) + ')';
            return label;
        },

        // Equal for settings whose storage differs only in type (0 and "0").
        signature( setting ) {
            if ( setting == null ) return 'null';
            const value = ( typeof setting === 'object' && 'value' in setting ) ? setting.value : setting;
            const unit = ( setting && typeof setting === 'object' && setting.unit ) || '';
            return JSON.stringify( [ value, unit ], ( key, item ) => {
                if ( typeof item === 'boolean' ) return item ? '1' : '';
                if ( typeof item === 'number' ) return String( item );
                return item;
            } );
        },

        rawValue( setting ) {
            if ( setting == null ) return null;
            return ( typeof setting === 'object' && 'value' in setting ) ? setting.value : setting;
        },

        isEmpty( value ) {
            return value === null || value === undefined || value === '' || ( Array.isArray( value ) && ! value.length );
        },

        colorOf( field, setting ) {
            if ( field.type !== 'color' ) return '';
            const value = this.rawValue( setting );
            return ( typeof value === 'string' && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test( value.trim() ) ) ? value.trim() : '';
        },

        optionLabel( field, value ) {
            const options = field.options;
            if ( Array.isArray( options ) ) {
                const option = options.find( item => item && item.value == value );
                if ( option ) return this.plain( option.label );
            } else if ( options && typeof options === 'object' && value in options ) {
                const option = options[ value ];
                if ( option && typeof option === 'object' ) return this.plain( option.title || option.label || value );
                return this.plain( option );
            }
            return String( value );
        },

        formatValue( field, setting ) {
            const value = this.rawValue( setting );
            const unit = ( setting && typeof setting === 'object' && setting.unit ) || '';

            if ( field.type === 'switcher' ) return value ? this.trans_('history-on') : this.trans_('history-off');

            if ( field.type === 'popover_toggle' ) return this.isEmpty( value ) ? this.trans_('history-off') : this.trans_('history-on');

            if ( this.isEmpty( value ) ) return this.trans_('history-not-set');

            if ( Array.isArray( value ) ) {
                return value.map( item => ( item && typeof item === 'object' ) ? this.short( item ) : this.optionLabel( field, item ) ).join( ', ' );
            }

            if ( typeof value === 'object' ) {
                // Dimensions: { top, right, bottom, left, ... }.
                const sides = [ 'top', 'right', 'bottom', 'left' ].filter( side => side in value );
                if ( sides.length ) return sides.map( side => ( value[ side ] === '' ? '-' : value[ side ] ) ).join( ' ' ) + ( unit ? ' ' + unit : '' );
                return this.short( value );
            }

            if ( field.options ) return this.optionLabel( field, value );

            return this.short( String( value ) + ( unit ? unit : '' ) );
        },

        short( value ) {
            const text = typeof value === 'string' ? value : JSON.stringify( value );
            return text.length > 80 ? text.slice( 0, 77 ) + '…' : text;
        },

        escapeHTML( text ) {
            const div = document.createElement( 'div' );
            div.textContent = String( text );
            return div.innerHTML;
        },

    },

};
