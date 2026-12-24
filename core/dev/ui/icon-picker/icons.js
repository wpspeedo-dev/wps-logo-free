/**
 * Icon values. A picked icon is stored as { library: 'wps', icon, weight }
 * (icon is the name, "phone"; weight is light, regular or bold), or as one
 * string, "wps:phone:bold", where a setting holds a string.
 *
 * Values stored before the SVG icons are Font Awesome: { icon: 'fas fa-phone',
 * library: 'fa-solid' } or the class. They still read, and show as the icon
 * they became.
 */
import utils from '@plugin/admin/includes/utils';

const LEGACY_PREFIX = { 'fa-solid': 'fas', 'fa-regular': 'far', 'fa-brands': 'fab' };

export function iconConfig() {
	return utils.getIconConfigs() || {};
}

export function iconWeights() {
	return iconConfig().weights || [];
}

function knownWeight( weight ) {
	return iconWeights().some( item => item.name === weight ) ? weight : '';
}

// { name, weight, legacy } of an icon value. legacy: the Font Awesome class of an old value.
export function iconParts( value ) {

	const empty = { name: '', weight: '', legacy: '' };
	const library = iconConfig().library || 'wps';

	if ( ! value ) return empty;

	if ( typeof value === 'string' ) {
		const text = value.trim();
		if ( ! text ) return empty;
		if ( text.indexOf( library + ':' ) === 0 ) {
			const parts = text.split( ':' );
			return { name: parts[1] || '', weight: knownWeight( parts[2] || '' ), legacy: '' };
		}
		return { name: '', weight: '', legacy: text };
	}

	const icon = String( value.icon || '' ).trim();
	if ( ! icon ) return empty;

	if ( value.library === library ) return { name: icon, weight: knownWeight( value.weight || '' ), legacy: '' };

	// An old value may hold the bare name ("clock") with its library.
	const prefix = LEGACY_PREFIX[ value.library ];
	if ( prefix && icon.indexOf( prefix + ' ' ) !== 0 ) return { name: '', weight: '', legacy: prefix + ' ' + ( icon.indexOf( 'fa-' ) === 0 ? icon : 'fa-' + icon ) };

	return { name: '', weight: '', legacy: icon };

}

// The value as one string: "wps:phone:bold", or the class of an old value.
export function iconString( value ) {
	const parts = iconParts( value );
	if ( parts.legacy ) return parts.legacy;
	if ( ! parts.name ) return '';
	return ( iconConfig().library || 'wps' ) + ':' + parts.name + ( parts.weight ? ':' + parts.weight : '' );
}

// Address of the drawing of an icon value, for a CSS mask.
export function iconUrl( value ) {
	const text = iconString( value );
	const base = iconConfig().svgUrl;
	return text && base ? base + '&icon=' + encodeURIComponent( text ) : '';
}

// The value to store for a picked icon.
export function iconValue( name, weight ) {
	return { library: iconConfig().library || 'wps', icon: name, weight: knownWeight( weight ) };
}

// "address-book" as "Address book"; "facebook-logo" as "Facebook".
export function iconTitle( name ) {
	const text = String( name || '' ).replace( /-logo$/, '' ).replace( /^brand-/, '' ).replace( /[-_]+/g, ' ' ).trim();
	return text ? text.charAt( 0 ).toUpperCase() + text.slice( 1 ) : '';
}

// Title of any value: an old one by its Font Awesome name.
export function iconValueTitle( value ) {
	const parts = iconParts( value );
	if ( parts.name ) return iconTitle( parts.name );
	const name = parts.legacy.split( /\s+/ ).find( part => part.indexOf( 'fa-' ) === 0 ) || '';
	return iconTitle( name.slice( 3 ) );
}

// The parts of the library data ("meta", a weight), loaded once a page.
const loading = {};

export function loadIconData( part ) {

	if ( loading[ part ] ) return loading[ part ];

	loading[ part ] = fetch( iconConfig().dataUrl + '&part=' + encodeURIComponent( part ), { credentials: 'same-origin' } )
		.then( response => {
			if ( ! response.ok ) throw new Error( 'icons' );
			return response.json();
		} )
		.catch( () => {
			delete loading[ part ];
			return null;
		} );

	return loading[ part ];

}
