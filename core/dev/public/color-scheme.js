/**
 * Color scheme detector of the shared WPSpeedo core.
 *
 * Finds out whether the page is in light or dark mode and writes the answer
 * on the html element as `data-wpspeedo-scheme="light|dark"`. Plugin CSS switches its
 * colors on that one attribute, so a new theme only needs a new preset, never
 * new CSS.
 *
 * The file is printed inline in the head (Color_Scheme::head_script()), so the
 * first answer is there before the page paints. It then keeps watching:
 * class and data-* changes on the html element and body, the OS setting, and
 * localStorage changes from other tabs.
 *
 * Config comes from PHP in `window.wpspeedoColorSchemeConfigs` (one entry per
 * WPSpeedo plugin on the page). Layers, first match wins:
 *
 *   1. set() from code              wpspeedoColorScheme.set( 'dark' )
 *   2. forced mode                  config.mode = 'light' | 'dark'
 *   3. custom rules                 config.rules (the site admin's)
 *   4. presets                      config.presets (themes, plugins, standards)
 *   5. OS preference                config.os = true
 *   6. background brightness        config.luminance = true, per widget;
 *                                   also when layer 5 answered light
 *
 * No match: light. Layer 6 never changes the html element: it marks each widget that
 * sits on a dark background with `data-wpspeedo-auto="dark"`.
 */
( function ( w, d ) {
	'use strict';

	var ATTR = 'data-wpspeedo-scheme';
	var SOURCE_ATTR = 'data-wpspeedo-scheme-source';
	var AUTO_ATTR = 'data-wpspeedo-auto';
	var HINT_ATTR = 'data-wpspeedo-scheme-hint';
	var hinted = false;
	var root = d.documentElement;

	var configs = w.wpspeedoColorSchemeConfigs || [];

	// A second WPSpeedo plugin printed this file too: hand over its config.
	if ( w.wpspeedoColorScheme && w.wpspeedoColorScheme.version ) {
		w.wpspeedoColorScheme.refresh();
		return;
	}

	var forced = null;
	var current = { scheme: null, source: null };
	var queued = false;
	var mediaQuery = w.matchMedia ? w.matchMedia( '(prefers-color-scheme: dark)' ) : null;

	function first( key ) {
		for ( var i = 0; i < configs.length; i++ ) {
			if ( configs[ i ] && configs[ i ][ key ] !== undefined ) return configs[ i ][ key ];
		}
		return undefined;
	}

	function any( key ) {
		for ( var i = 0; i < configs.length; i++ ) {
			if ( configs[ i ] && configs[ i ][ key ] ) return true;
		}
		return false;
	}

	function all( key ) {
		var out = [];
		for ( var i = 0; i < configs.length; i++ ) {
			if ( configs[ i ] && configs[ i ][ key ] ) out = out.concat( configs[ i ][ key ] );
		}
		return out;
	}

	function osDark() {
		return !! ( mediaQuery && mediaQuery.matches );
	}

	function elementsFor( on ) {
		if ( on === 'body' ) return d.body ? [ d.body ] : [];
		if ( on === 'any' ) return [ root ].concat( d.body ? [ d.body ] : [] );
		return [ root ];
	}

	function contains( value, part ) {
		if ( value === null || value === undefined ) return false;
		if ( part === undefined || part === null || part === '' ) return true;
		return String( value ).toLowerCase().indexOf( String( part ).toLowerCase() ) !== -1;
	}

	function readStorage( key ) {
		try {
			return w.localStorage ? w.localStorage.getItem( key ) : null;
		} catch ( e ) {
			return null;
		}
	}

	function readCookie( key ) {
		var parts = ( '; ' + d.cookie ).split( '; ' + key + '=' );
		if ( parts.length < 2 ) return null;
		try {
			return decodeURIComponent( parts.pop().split( ';' ).shift() );
		} catch ( e ) {
			return null;
		}
	}

	/**
	 * Does one rule match the page now?
	 *
	 * Rule fields: on ('html' | 'body' | 'any'), and one of
	 *   cls       a class name
	 *   suffix    the end of a class name: 'dark-mode' finds `mytheme-dark-mode`.
	 *             Only a guess, so classes that name a feature or its absence
	 *             (`has-dark-mode`, `no-dark-mode`) do not count, and neither
	 *             does any of them on a page with a light background
	 *   attr      an attribute name, with `has` (part of its value) optional
	 *   selector  a CSS selector, matched anywhere in the document
	 *   storage   a localStorage key, with `has` optional
	 *   cookie    a cookie name, with `has` optional
	 *   css       the computed CSS `color-scheme` of the html element: 'dark' | 'light'
	 *   meta      the content of <meta name="color-scheme">: 'dark' | 'light'
	 */
	function matches( rule ) {
		var els, i;

		if ( ! rule ) return false;

		if ( rule.selector ) {
			try {
				return !! d.querySelector( rule.selector );
			} catch ( e ) {
				return false;
			}
		}

		if ( rule.cls ) {
			els = elementsFor( rule.on );
			for ( i = 0; i < els.length; i++ ) {
				if ( els[ i ].classList && els[ i ].classList.contains( rule.cls ) ) return true;
			}
			return false;
		}

		if ( rule.suffix ) return hasClassEnding( elementsFor( rule.on ), rule.suffix ) && ! pageIsLight();

		if ( rule.attr ) {
			els = elementsFor( rule.on );
			for ( i = 0; i < els.length; i++ ) {
				if ( els[ i ].hasAttribute( rule.attr ) && contains( els[ i ].getAttribute( rule.attr ), rule.has ) ) return true;
			}
			return false;
		}

		if ( rule.storage ) return contains( readStorage( rule.storage ), rule.has );

		if ( rule.cookie ) return contains( readCookie( rule.cookie ), rule.has );

		if ( rule.css ) {
			var scheme = w.getComputedStyle ? String( w.getComputedStyle( root ).colorScheme || '' ).trim() : '';
			return scheme === rule.css;
		}

		if ( rule.meta ) {
			var meta = d.querySelector( 'meta[name="color-scheme"]' );
			return !! meta && String( meta.getAttribute( 'content' ) || '' ).trim() === rule.meta;
		}

		return false;
	}

	// Words before `-dark-mode` that do not say the page is dark now.
	var NOT_A_STATE = /(^|[-_])(no|not|non|without|disable|disabled|off|has|have|with|support|supports|supported|enable|enables|allow|allows|use|uses|show|hide|toggle|switch|auto|default|prefers?|respect|light)[-_]/i;

	function hasClassEnding( els, suffix ) {
		var end = '-' + suffix.toLowerCase();
		for ( var i = 0; i < els.length; i++ ) {
			var names = ( els[ i ].getAttribute( 'class' ) || '' ).split( /\s+/ );
			for ( var j = 0; j < names.length; j++ ) {
				var at = names[ j ].length - end.length;
				if ( at > 0 && names[ j ].toLowerCase().indexOf( end, at ) === at && ! NOT_A_STATE.test( names[ j ].slice( 0, at + 1 ) ) ) return true;
			}
		}
		return false;
	}

	// The page itself has a solid light background. Unknown (no background, an
	// image) is not light.
	function pageIsLight() {
		var els = [ d.body, root ];
		for ( var i = 0; i < els.length; i++ ) {
			if ( ! els[ i ] ) continue;
			var style = w.getComputedStyle( els[ i ] );
			if ( style.backgroundImage && style.backgroundImage !== 'none' ) return false;
			var color = parseColor( style.backgroundColor );
			if ( color && color.a >= 0.5 ) return luminance( color ) >= 0.4;
		}
		return false;
	}

	function anyMatch( rules ) {
		if ( ! rules ) return false;
		for ( var i = 0; i < rules.length; i++ ) {
			if ( matches( rules[ i ] ) ) return true;
		}
		return false;
	}

	/**
	 * A preset answers 'dark', 'light', 'os' (the site follows the OS) or null.
	 * Signals on the page (classes, attributes) are read before stored ones
	 * (localStorage, cookies): a stored value only helps before the theme's
	 * own script has run.
	 */
	function fromPreset( preset, stored ) {
		var pick = function ( rules ) {
			var out = [];
			for ( var i = 0; rules && i < rules.length; i++ ) {
				var isStored = !! ( rules[ i ].storage || rules[ i ].cookie );
				if ( isStored === stored ) out.push( rules[ i ] );
			}
			return out;
		};

		if ( anyMatch( pick( preset.dark ) ) ) return 'dark';
		if ( anyMatch( pick( preset.light ) ) ) return 'light';
		if ( anyMatch( pick( preset.os ) ) ) return 'os';
		return null;
	}

	function resolve() {
		var i, answer, presets, rules;

		if ( forced ) return { scheme: forced, source: 'api' };

		var mode = first( 'mode' );
		if ( mode === 'light' || mode === 'dark' ) return { scheme: mode, source: 'mode' };

		rules = all( 'rules' );
		for ( i = 0; i < rules.length; i++ ) {
			if ( matches( rules[ i ] ) ) {
				return { scheme: rules[ i ].scheme === 'light' ? 'light' : 'dark', source: 'rule:' + i };
			}
		}

		presets = all( 'presets' );
		for ( var pass = 0; pass < 2; pass++ ) {
			for ( i = 0; i < presets.length; i++ ) {
				answer = fromPreset( presets[ i ], pass === 1 );
				if ( answer === 'os' ) return { scheme: osDark() ? 'dark' : 'light', source: 'preset:' + presets[ i ].id + ':os' };
				if ( answer ) return { scheme: answer, source: 'preset:' + presets[ i ].id };
			}
		}

		if ( any( 'os' ) ) return { scheme: osDark() ? 'dark' : 'light', source: 'os' };

		return { scheme: 'light', source: null };
	}

	// Background brightness, for widgets on a page where nothing else answered.

	function parseColor( value ) {
		var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/.exec( value || '' );
		if ( ! m ) return null;
		var alpha = m[ 4 ] === undefined ? 1 : ( m[ 4 ].indexOf( '%' ) > -1 ? parseFloat( m[ 4 ] ) / 100 : parseFloat( m[ 4 ] ) );
		return { r: +m[ 1 ], g: +m[ 2 ], b: +m[ 3 ], a: alpha };
	}

	function luminance( c ) {
		var ch = function ( v ) {
			v /= 255;
			return v <= 0.03928 ? v / 12.92 : Math.pow( ( v + 0.055 ) / 1.055, 2.4 );
		};
		return 0.2126 * ch( c.r ) + 0.7152 * ch( c.g ) + 0.0722 * ch( c.b );
	}

	/**
	 * 'dark' or 'light' from the first solid background behind the element,
	 * or null when an image or gradient is in the way.
	 */
	function backgroundOf( el ) {
		var node = el.parentElement;
		while ( node ) {
			var style = w.getComputedStyle( node );
			if ( style.backgroundImage && style.backgroundImage !== 'none' ) return null;
			var color = parseColor( style.backgroundColor );
			if ( color && color.a >= 0.5 ) return luminance( color ) < 0.4 ? 'dark' : 'light';
			node = node.parentElement;
		}
		return null;
	}

	// Tell the site (admins only: config.hintUrl) where the hint came up, so
	// its settings can suggest the brightness layer.
	function sendHint() {
		var url = first( 'hintUrl' );
		var data = first( 'hintData' );
		if ( ! url || ! data || ! w.navigator || ! w.navigator.sendBeacon || ! w.FormData ) return;
		try {
			var form = new FormData();
			for ( var key in data ) {
				if ( Object.prototype.hasOwnProperty.call( data, key ) ) form.append( key, data[ key ] );
			}
			form.append( 'page', w.location.href );
			w.navigator.sendBeacon( url, form );
		} catch ( e ) {
			// No hint then.
		}
	}

	function markWidgets( siteAnswered ) {
		var selectors = all( 'widgets' );
		if ( ! selectors.length || ! d.body ) return;

		var useLuminance = any( 'luminance' ) && ! siteAnswered;
		var nodes;
		try {
			nodes = d.querySelectorAll( selectors.join( ',' ) );
		} catch ( e ) {
			return;
		}

		// Nothing told the mode and the brightness layer is off: if a widget
		// still sits on a dark background, tell the admin (config.hint) once
		// that turning the layer on may help.
		if ( ! siteAnswered && ! useLuminance && any( 'hint' ) && ! hinted ) {
			for ( var h = 0; h < nodes.length; h++ ) {
				if ( backgroundOf( nodes[ h ] ) === 'dark' ) {
					hinted = true;
					root.setAttribute( HINT_ATTR, 'luminance' );
					var message = first( 'hintText' );
					if ( message && w.console ) w.console.warn( '[WPSpeedo] ' + message );
					sendHint();
					break;
				}
			}
		}

		for ( var i = 0; i < nodes.length; i++ ) {
			var answer = useLuminance ? backgroundOf( nodes[ i ] ) : null;
			if ( answer ) {
				if ( nodes[ i ].getAttribute( AUTO_ATTR ) !== answer ) nodes[ i ].setAttribute( AUTO_ATTR, answer );
			} else if ( nodes[ i ].hasAttribute( AUTO_ATTR ) ) {
				nodes[ i ].removeAttribute( AUTO_ATTR );
			}
		}
	}

	function apply() {
		queued = false;

		var next = resolve();

		if ( root.getAttribute( ATTR ) !== next.scheme ) root.setAttribute( ATTR, next.scheme );
		if ( next.source ) {
			if ( root.getAttribute( SOURCE_ATTR ) !== next.source ) root.setAttribute( SOURCE_ATTR, next.source );
		} else if ( root.hasAttribute( SOURCE_ATTR ) ) {
			root.removeAttribute( SOURCE_ATTR );
		}

		// The device setting is a guess, not a sign from the page: when it says
		// light, a widget on a dark background still gets dark colors.
		markWidgets( !! next.source && ! ( next.source === 'os' && next.scheme === 'light' ) );

		if ( next.scheme !== current.scheme || next.source !== current.source ) {
			current = next;

			if ( w.location && /[?&]wpspeedo_scheme_debug=1/.test( w.location.search ) && w.console ) {
				w.console.info( '[WPSpeedo] color scheme:', next.scheme, 'from', next.source || 'nothing (default)' );
			}

			var event;
			try {
				event = new CustomEvent( 'wpspeedo:color-scheme', { detail: { scheme: next.scheme, source: next.source } } );
			} catch ( e ) {
				event = d.createEvent( 'CustomEvent' );
				event.initCustomEvent( 'wpspeedo:color-scheme', false, false, { scheme: next.scheme, source: next.source } );
			}
			d.dispatchEvent( event );
		}
	}

	function schedule() {
		if ( queued ) return;
		queued = true;
		( w.requestAnimationFrame || function ( fn ) { return w.setTimeout( fn, 16 ); } )( apply );
	}

	function ownAttribute( name ) {
		return !! name && name.indexOf( 'data-wpspeedo-' ) === 0;
	}

	var observer = null;
	var watchingBody = false;

	function watch() {
		if ( ! w.MutationObserver ) return;

		if ( ! observer ) {
			observer = new w.MutationObserver( function ( list ) {
				for ( var i = 0; i < list.length; i++ ) {
					if ( ! ownAttribute( list[ i ].attributeName ) ) {
						schedule();
						return;
					}
				}
			} );
			observer.observe( root, { attributes: true } );
			// <meta name="color-scheme"> and stylesheets that load late.
			if ( d.head ) observer.observe( d.head, { childList: true } );
		}

		if ( d.body && ! watchingBody ) {
			watchingBody = true;
			observer.observe( d.body, { attributes: true } );
		}
	}

	w.wpspeedoColorScheme = {
		version: 1,
		get: function () {
			return current.scheme || resolve().scheme;
		},
		source: function () {
			return current.source;
		},
		/** Force a scheme from code ('light' | 'dark'), or null to detect again. */
		set: function ( scheme ) {
			forced = scheme === 'light' || scheme === 'dark' ? scheme : null;
			apply();
		},
		refresh: function () {
			configs = w.wpspeedoColorSchemeConfigs || configs;
			watch();
			apply();
		},
	};

	apply();
	watch();

	if ( mediaQuery ) {
		if ( mediaQuery.addEventListener ) mediaQuery.addEventListener( 'change', schedule );
		else if ( mediaQuery.addListener ) mediaQuery.addListener( schedule );
	}

	w.addEventListener( 'storage', schedule );

	// A page that fades to dark still has its light background when the class
	// comes (pageIsLight()): look again when the fade is over.
	d.addEventListener( 'transitionend', function ( e ) {
		if ( ( e.target === d.body || e.target === root ) && /background/.test( e.propertyName || '' ) ) schedule();
	} );

	var ready = function () {
		watch();
		apply();
	};
	if ( d.readyState === 'loading' ) d.addEventListener( 'DOMContentLoaded', ready );
	else ready();
	w.addEventListener( 'load', ready );
} )( window, document );
