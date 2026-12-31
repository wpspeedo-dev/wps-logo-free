import icons from '@core/ui/icons';

/**
 * Other looks for a few shortcode controls in the new editor, by control
 * name. The controls themselves (options, values) come from PHP
 * as before; this only says how a few of them are drawn. The lists of
 * shortcodes take the icon and the name of a display type from here too.
 */

const DISPLAY_TYPE_ICONS = {
	'grid': 'layout-grid',
	'carousel': 'layout-carousel',
	'marquee': 'layout-ticker',
	'filter': 'layout-filter',
};

// Three small pictures of what this plugin shows, for the AI assistant: on its
// first screen and for the designs to pick from.
export const aiTiles = [
	'<svg viewBox="0 0 24 24" fill="none" stroke="#1F2FD6" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 4v16"/></svg>',
	'<svg viewBox="0 0 24 24" fill="none" stroke="#C2410C" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 2l8 9-8 11-8-11z"/><path d="M4 11h16"/></svg>',
	'<svg viewBox="0 0 24 24" fill="none" stroke="#0E7A4B" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5"/></svg>',
];

// The icon of a shortcode's display type, for a list of shortcodes.
export function displayTypeIcon( shortcode ) {
	return DISPLAY_TYPE_ICONS[ displayTypeOf( shortcode ) ] || 'layout-grid';
}

// The name of a shortcode's display type as the editor shows it.
export function displayTypeLabel( vm, shortcode ) {
	const value = displayTypeOf( shortcode );
	const field = ( vm.getShortcodeFields() || {} ).display_type;
	const option = ( ( field && field.options ) || [] ).find( item => item.value === value );
	return option && option.label ? String( option.label ) : value;
}

function displayTypeOf( shortcode ) {
	return shortcode.settings && shortcode.settings.display_type ? shortcode.settings.display_type.value : '';
}

// Theme values are "<group>-<number>": tile-01.
const THEME_GROUPS = [
	{ key: 'tile', string: 'ui-theme-tile' },
	{ key: 'list', string: 'ui-theme-list' },
	{ key: 'table', string: 'ui-theme-table' },
];

function themeMeta( vm ) {
	const meta = {};
	const field = ( vm.getShortcodeFields() || {} ).theme;
	const options = ( field && field.options ) || [];
	const base = vm.getPluginUrl() + 'images/themes/';
	options.forEach( option => {
		const value = String( option.value );
		let folder = base;
		meta[ value ] = { group: value.replace( /-\d+$/, '' ), thumb: folder + value + '.webp' };
	} );
	return meta;
}

export default function uiVariants( vm ) {
	return {
		display_type: {
			component: 'wps-ui-field-pills',
			columns: 3,
			icons: DISPLAY_TYPE_ICONS,
		},
		theme: {
			component: 'wps-ui-field-gallery',
			meta: themeMeta( vm ),
			groups: THEME_GROUPS.map( group => ( { key: group.key, label: vm.trans_( group.string ) } ) ),
			labels: {
				title: vm.trans_( 'ui-theme-title' ),
				search: vm.trans_( 'ui-theme-search' ),
				browse: vm.trans_( 'ui-browse' ),
				all: vm.trans_( 'ui-all' ),
				cancel: vm.trans_( 'cancel' ),
				use: vm.trans_( 'ui-use' ),
				empty: vm.trans_( 'ui-nothing-found' ),
				close: vm.trans_( 'close' ),
				clear: vm.trans_( 'ui-clear' ),
			},
		},
		...orderVariants( vm ),
	};
}

// Every Order control (Query, When filtering, Filters Order) is two small
// buttons on the row of its Order By dropdown.
function orderVariants( vm ) {
	const variants = {};
	const fields = vm.getShortcodeFields() || {};
	Object.keys( fields ).forEach( name => {
		if ( ! isOrder( fields[ name ] ) ) return;
		const partner = name.replace( /order$/, 'orderby' );
		const paired = partner !== name && !! fields[ partner ];
		variants[ name ] = {
			component: 'wps-ui-field-segmented',
			icons: { ASC: 'sort-asc', DESC: 'sort-desc' },
			short: { ASC: vm.trans_( 'ui-order-asc' ), DESC: vm.trans_( 'ui-order-desc' ) },
			width: paired ? 'fit' : '',
		};
		if ( paired ) variants[ partner ] = { width: 'grow' };
	} );
	return variants;
}

// A dropdown whose only options are ASC and DESC.
function isOrder( field ) {
	if ( ! field || field.type !== 'select' || ! Array.isArray( field.options ) ) return false;
	return field.options.map( option => String( option.value ) ).sort().join() === 'ASC,DESC';
}
