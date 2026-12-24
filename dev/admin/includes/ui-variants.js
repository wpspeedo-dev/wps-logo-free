import icons from '@core/ui/icons';

/**
 * Other looks for a few shortcode controls in the new editor, by control
 * name. The controls themselves (options, values, Free / Pro) come from PHP
 * as before; this only says how a few of them are drawn. The lists of
 * shortcodes take the icon and the name of a display type from here too.
 */

const DISPLAY_TYPE_ICONS = {
	'grid': 'layout-grid',
	'carousel': 'layout-carousel',
	'vertical-carousel': 'layout-carousel-vertical',
	'marquee': 'layout-ticker',
	'filter': 'layout-filter',
	'hub': 'layout-hub',
	'inline': 'layout-inline',
};

// Icons the shared set of the core does not have.
Object.assign( icons, {
	'layout-carousel-vertical': '<rect x="5" y="7" width="14" height="10" rx="1.5"/><path d="M8 3h8M8 21h8"/>',
	'layout-hub': '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4" r="1.8"/><circle cx="20" cy="12" r="1.8"/><circle cx="12" cy="20" r="1.8"/><circle cx="4" cy="12" r="1.8"/>',
	'layout-inline': '<path d="M3 6h18M3 18h12M3 12h4M17 12h4"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.5"/>',
} );

// The icon of a shortcode's display type, for a list of shortcodes.
export function displayTypeIcon( shortcode ) {
	return DISPLAY_TYPE_ICONS[ displayTypeOf( shortcode ) ] || 'layout-grid';
}

// The name of a shortcode's display type as the editor shows it, without the
// mark the Free edition puts in front of a Pro option.
export function displayTypeLabel( vm, shortcode ) {
	const value = displayTypeOf( shortcode );
	const field = ( vm.getShortcodeFields() || {} ).display_type;
	const option = ( ( field && field.options ) || [] ).find( item => item.value === value );
	if ( ! option || ! option.label ) return value;
	const prefix = vm.trans_( 'ui-pro-prefix' );
	const label = String( option.label );
	return prefix && label.indexOf( prefix ) === 0 ? label.slice( prefix.length ) : label;
}

function displayTypeOf( shortcode ) {
	return shortcode.settings && shortcode.settings.display_type ? shortcode.settings.display_type.value : '';
}

// Theme values are "<group>-<number>": tile-01.
const THEME_GROUPS = [
	{ key: 'tile', string: 'ui-theme-tile' },
	{ key: 'list', string: 'ui-theme-list' },
	{ key: 'table', string: 'ui-theme-table' },
	{ key: 'hub', string: 'ui-theme-hub' },
];

function themeMeta( vm ) {
	const meta = {};
	const field = ( vm.getShortcodeFields() || {} ).theme;
	const options = ( field && field.options ) || [];
	const base = vm.getPluginUrl() + 'images/themes/';
	options.forEach( option => {
		const value = String( option.value );
		meta[ value ] = { group: value.replace( /-\d+$/, '' ), thumb: base + value + '.webp' };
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
				free: vm.trans_( 'ui-free' ),
				freeOnly: vm.trans_( 'ui-free-only' ),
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
