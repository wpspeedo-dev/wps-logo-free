const config = Object.assign({}, window._wps_logo_data);

// const shapes_data = Object.assign({}, window._wps_logo_data.shapes_data);
// const fonts_data = window._wps_logo_data.fonts_data;

const fields = window._wps_logo_data.fields;
const tabs = window._wps_logo_data.tabs;
const settings = window._wps_logo_data.settings;

// delete window._wps_logo_data.nonce;
// delete window._wps_logo_data.siteurl;
// delete window._wps_logo_data.ajaxurl;
// delete window._wps_logo_data.adminurl;
// delete window._wps_logo_data.action;
// delete window._wps_logo_data.pluginurl;


import notify from '@core/admin/includes/notify';
import conditions from '@core/admin/includes/conditions';

// Routes that read the settings of a shortcode as JSON too.
const SETTINGS_AS_JSON = [ 'create_shortcode', 'update_shortcode', 'temp_save_settings', 'ai_chat', 'ai_demo_fields' ];

const utils = {

	// A value the page was given (window._wps_logo_data), for the shared core.
	getAdminData( key ) {
		return config[ key ];
	},

	// Key of something the browser remembers for this plugin.
	getStorageKey( name ) {
		return 'wps_logo_' + name;
	},

	// The codes that put a shortcode on a page.
	getShortcodeCode( id ) {
		return `[wpspeedo-logo id=${ id }]`;
	},

	getShortcodePhpCode( id ) {
		return `<?php echo get_wps_logo(${ id }); ?>`;
	},

	// The Pro pricing page on wpspeedo.com: every "Upgrade to Pro" link goes there,
	// in a new tab. Only the Upgrade menu item keeps the plugin's own Upgrade page.
	// `place` says where the link was clicked.
	getUpgradeUrl( place = 'editor' ) {
		return 'https://wpspeedo.com/logo/pricing/?utm_source=wp-admin&utm_campaign=plugin&utm_medium=' + encodeURIComponent( place );
	},

	// The request parameter that asks the site for the preview of a shortcode.
	getPreviewParam() {
		return 'wps_logo_sh_preview';
	},

	// The list of what the plugin shows: the logos.
	getItemsUrl() {
		return this.getAdminURL() + 'edit.php?post_type=wps-logos';
	},

	getVersion() {
		return config.version;
	},

	getPluginLogo() {
		return this.getPluginUrl() + 'images/logo.svg';
	},

	getPluginUrl() {
		return config.pluginurl;
	},

	// What a form field would hold: text, no empty lists or objects.
	formValue( value ) {
		if ( value === null || value === undefined ) return '';
		if ( typeof value !== 'object' ) return String( value );
		const isList = Array.isArray( value );
		const out = isList ? [] : {};
		Object.keys( value ).forEach( key => {
			const item = this.formValue( value[ key ] );
			if ( item === undefined ) return;
			isList ? out.push( item ) : out[ key ] = item;
		} );
		return Object.keys( out ).length ? out : undefined;
	},

	ajax( _options, extendData = true ) {

		let options = jQuery.extend({}, {
			url: this.getAjaxUrl(),
			type: 'POST',
			cache: false,
			data: {}
		}, _options );

		if ( extendData ) {
			options.data = jQuery.extend({}, {
				action: config.action,
				_ajax_nonce: this.getNonce()
			}, options.data );
		}

		// A shortcode has more settings than PHP takes as form fields: past
		// max_input_vars (1000 by default) it drops the rest without a word.
		if ( options.data.settings && typeof options.data.settings === 'object' && SETTINGS_AS_JSON.includes( options.data.route ) ) {
			options.data = jQuery.extend( {}, options.data, { settings: JSON.stringify( this.formValue( options.data.settings ) || {} ) } );
		}

		return jQuery.ajax( options );
		
	},

	getAjaxUrl() {
		return config.ajaxurl;
	},

	getNonce() {
		return config.nonce;
	},

	getShortcodeFields() {
		return fields;
	},

	getSettingFields() {
		return settings;
	},

	isProActive() {
		return config.is_pro;
	},

	showUpgrade() {
		return config.show_upgrade;
	},

	getShortcodeTabs() {
		return Object.values(tabs);
	},

	copyToClipboard() {

		new Clipboard('.wps-copy-holder', {
			target(trigger) {
				return jQuery(trigger).parent().find('.wps-code-input')[0];
			}
		}).on('success', (e) => e.clearSelection() );

		new Clipboard('.wps-copy-holder-v2', {
			target(trigger) {
				return jQuery(trigger).parent().find('.wps-code-input-v2')[0];
			}
		}).on('success', (e) => e.clearSelection() );

	},
	
	getSiteURL() {
		return config.siteurl;
	},
	
	getAdminURL() {
		return config.adminurl;
	},

	nonReactive(data) {
		return JSON.parse( JSON.stringify( data ) );
	},

	notify( data ) {
		notify( data );
	},

	notifyError( response ) {

		if ( response && response.responseJSON && response.responseJSON.data ) {
			return notify({
				message: response.responseJSON.data,
				clearAll: true
			});			
		}

	},

	getGoogleFontStyles( font ) {

		let fontStyles = [];

		font.split('@font-face').forEach( style => {

			let weightIndex = style.indexOf('font-weight:');

			if ( weightIndex < 0 ) return;

			let isItalic = style.search('italic;') > -1;
			let weight = style.substr( weightIndex+12, 4 );
			let item = weight + (isItalic ? 'italic' : '');

			if ( fontStyles.indexOf(item) > -1 ) return;

			fontStyles.push( weight + (isItalic ? 'italic' : '') );

		});

		return fontStyles;
		
	},

	isSVG( file ) {

		if ( ! file ) return false;

		let ext = file.split('.').pop();

		return ext == 'svg';

	},

	_checkCondition( field, values, device ) {

		if ( field.responsive && device != field.responsive.max ) return false;

		let con = field.condition;
		let cons = field.conditions;

		if ( cons && ! conditions.check( cons, values ) ) {
			return false;
		}

		if ( ! con || _.isEmpty(con) ) return true;

		var hasFields = _.filter( con, function( conditionValue, conditionName ) {

			let conditionNameParts = conditionName.match( /([a-z_\-0-9]+)(?:\[([a-z_]+)])?(!?)$/i ),
				conditionRealName = conditionNameParts[ 1 ],
				conditionSubKey = conditionNameParts[ 2 ],
				isNegativeCondition = !! conditionNameParts[ 3 ],
				controlValue = values[ conditionRealName ];

			if ( undefined === controlValue ) return true;

			if ( conditionSubKey && 'object' === typeof controlValue ) {
				controlValue = controlValue[ conditionSubKey ];
			}

			var isContains;

			if ( _.isArray( conditionValue ) && ! _.isEmpty( conditionValue ) ) {
				isContains = _.includes( conditionValue, controlValue );
			} else if ( _.isArray( controlValue ) && ! _.isEmpty( controlValue ) ) {
				isContains = _.includes( controlValue, conditionValue );
			} else {
				isContains = _.isEqual( conditionValue, controlValue );
			}

			return isNegativeCondition ? isContains : ! isContains;
		});

		return _.isEmpty( hasFields );;

	},

	getFieldOptions( field_data ) {

		let options = {}
		let excluded = ['value', 'name', 'label', 'placeholder', 'options', 'fields', 'multiple'];

		for ( let _field in field_data ) {
			if ( _.includes(excluded, _field) ) continue;
			options[_field] = field_data[_field];
		}
		
		return options;

	},

	getRanges( unit ) {
		
		const units = {
			'px': {
				min: 0,
				max: 100,
				step: 1,
			},
			'em': {
				min: 0,
				max: 10,
				step: 0.1,
			},
			'rem': {
				min: 0,
				max: 10,
				step: 0.1,
			},
			'%': {
				min: 0,
				max: 100,
				step: 1,
			},
			'deg': {
				min: 0,
				max: 360,
				step: 1,
			},
			'vh': {
				min: 0,
				max: 100,
				step: 1,
			},
			'vw': {
				min: 0,
				max: 100,
				step: 1,
			},
		}

		if ( unit && unit in units ) return units[unit];

		return units;

	},

	isDecimal( number ) {
		return number % 1 != 0;
	},

	validateValue( val, min, max, step ) {

		if ( val === '' && min === '' ) return '';

		val = Number(val);

		if ( isNaN(val) ) val = min;

		val = this.isDecimal(step) ? val.toFixed(1) : val.toFixed(0);

		val = Number(val);

		if ( max && val > max ) val = max;
		if ( (min || min === 0) && val < min ) val = min;

		return val;

	},

	incrementValue( val, min, max, step ) {

		val = this.validateValue( val, min, max, step );

		val += step;

		return this.validateValue( val, min, max, step );

	},

	decrementValue( val, min, max, step ) {

		val = this.validateValue( val, min, max, step );

		val -= step;

		val = this.validateValue( val, min, max, step );

		return val;

	},

	deltaValue( val, event, step = 1 ) {

		step = Number(step);

		val += ( event.deltaY * ( - (0.1 * step) ) );

		return val;

	},

	valueMin( field_options ) {

		if ( field_options.range && field_options.unit && field_options.range[field_options.unit] ) {
			return field_options.range[field_options.unit].min;
		}

		let min = field_options.min;

		return ( min || min === 0 ) ? min : '';

	},

	valueMax( field_options ) {

		if ( field_options.range && field_options.unit && field_options.range[field_options.unit] ) {
			return field_options.range[field_options.unit].max;
		}

		return field_options.max || '';

	},

	valueStep( field_options ) {

		if ( field_options.range && field_options.unit && field_options.range[field_options.unit] ) {
			return field_options.range[field_options.unit].step;
		}
		
		return field_options.step || 1;

	},

	getIconConfigs() {
		if ( window._wps_logo_data && window._wps_logo_data.icon_data ) {
			return window._wps_logo_data.icon_data;
		}
		return config.icon_data || {};
	},

	debounced( fn, time = 50, key = 'default' ) {
		if ( ! window.deb_time_handles ) window.deb_time_handles = {};
		if ( window.deb_time_handles[key] ) clearTimeout( window.deb_time_handles[key] );
		window.deb_time_handles[key] = setTimeout( fn, time );
	},

	showLoader() {
		jQuery('body').addClass('wps-loader--active');
	},

	hideLoader() {
		this.debounced( () => {
			jQuery('body').removeClass('wps-loader--active');
		}, 250 );
	},

	get_field_values( fields ) {
		
		let _fields = {};

		_.mapObject( fields, field => {

			_fields[field.name] = {
				value: field.value
			};
			
			if ( field.unit ) _fields[field.name]['unit'] = field.unit;

		});

		return _fields;
		
	},

	get_devices() {
		return [
			{
				name: 'desktop',
				title: this.trans_('desktop'),
				icon: 'wps-ui-glyph wps-ui-glyph--desktop'
			},
			{
				name: 'tablet',
				title: this.trans_('tablet'),
				icon: 'wps-ui-glyph wps-ui-glyph--device-tablet'
			},
			{
				name: 'small_tablet',
				title: this.trans_('small-tablet'),
				icon: 'wps-ui-glyph wps-ui-glyph--device-mobile'
			},
			{
				name: 'mobile',
				title: this.trans_('mobile'),
				icon: 'wps-ui-glyph wps-ui-glyph--device-mobile'
			},
		]
	},

	excludeTabs( field ) {
		if ( field.tabs_wrapper || field.type == 'tabs' || field.type == 'tab' ) return false;
		return true;
	},

	excludeGroups( field ) {
		if ( field.tabs_wrapper || field.type == 'popover_toggle' || field.innerGroup ) return false;
		return true;
	},

	onlyTabs( field ) {
		if ( field.tabs_wrapper || field.type == 'tabs' || field.type == 'tab' ) return true;
		return false;
	},

	trans_( ref ) {
		return config.translations[ref];
	},

	sprintf( format, ...args ) {
		// %s, numbered %1$s and a literal %%, as in the PHP strings.
		let i = 0;
		return String( format ).replace( /%%|%(\d+)\$s|%s/g, ( match, position ) => {
			if ( match === '%%' ) return '%';
			if ( position ) return args[ position - 1 ];
			return args[ i++ ];
		} );
	},

	getDemoDataStatus() {
		return config.demo_data_status;
	},

	_updateDemoDataStatus( data_status = {} ) {
		config.demo_data_status = Object.assign( {}, config.demo_data_status, data_status );
	},
	
}

export default utils;