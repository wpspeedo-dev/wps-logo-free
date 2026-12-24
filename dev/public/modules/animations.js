/**
 * Entrance animation (Advance > Animation), with partials/style-animations.scss.
 *
 * The widget carries the settings as attributes (Shortcode_Loader):
 * data-wps-anim (the animation), data-wps-anim-order (sequence, together)
 * and data-wps-anim-repeat. This module only adds and removes classes and one CSS variable, so the logos stay visible when it does not
 * run. It does nothing on a widget without data-wps-anim.
 *
 *  - arms the widget (.wps-anim--armed): its logos start hidden
 *  - grid and filter: each logo comes in when it scrolls into view, the logos
 *    of one batch one after another (the delay stops growing after 12 steps,
 *    so a long list never waits)
 *  - carousel: the slides in view come in once, the others show at once
 *  - marquee: the whole strip comes in once, never each logo
 *  - logos already scrolled past (page opened at an #anchor) show at once
 *  - nothing at all when the visitor asks for reduced motion
 *
 * The live preview of the editor calls window.WPSLogoAnimations.replay( widget ).
 */

const ITEM = '.wps-widget--item';
const MAX_STEPS = 12;

// More orders: name => function that sets the step of each entry (pro/animation-orders.js).
export const ORDERS = {};

function matches( query ) {
	return !! ( window.matchMedia && window.matchMedia( query ).matches );
}

function toArray( list ) {
	return Array.prototype.slice.call( list );
}

// A CSS time of the widget in ms ("600ms" or ".6s").
function cssTime( widget, name, fallback ) {
	const value = window.getComputedStyle( widget ).getPropertyValue( name ).trim();
	const number = parseFloat( value );
	if ( ! value || isNaN( number ) ) return fallback;
	return value.indexOf( 'ms' ) > -1 ? number : number * 1000;
}

function isRtl() {
	return document.dir === 'rtl' || document.documentElement.dir === 'rtl';
}

// Reading order: top to bottom, then left to right (right to left in RTL).
function byPosition( a, b ) {
	if ( Math.abs( a.rect.top - b.rect.top ) > 8 ) return a.rect.top - b.rect.top;
	return isRtl() ? b.rect.left - a.rect.left : a.rect.left - b.rect.left;
}

// The step of each logo of a batch: how many delays it waits.
function steps( items, order ) {

	const list = items.map( function( el ) {
		return { el: el, rect: el.getBoundingClientRect() };
	} ).sort( byPosition );

	if ( order === 'together' ) {
		list.forEach( function( entry ) { entry.step = 0; } );
		return list;
	}

	if ( ORDERS[ order ] && list.length ) {
		ORDERS[ order ]( list );
		return list;
	}

	list.forEach( function( entry, i ) { entry.step = i; } );
	return list;
}

function reveal( widget, items ) {
	const duration = cssTime( widget, '--wps-anim-duration', 600 );
	const stagger = cssTime( widget, '--wps-anim-stagger', 70 );
	const order = widget.getAttribute( 'data-wps-anim-order' ) || 'sequence';

	steps( items, order ).forEach( function( entry ) {
		const el = entry.el;
		const step = Math.min( entry.step, MAX_STEPS );
		el.style.setProperty( '--wps-i', step );
		// The start state must be painted before the logo moves.
		void el.offsetWidth;
		el.classList.add( 'wps-anim--in' );
		window.clearTimeout( el.__wpsLogoAnimTimer );
		el.__wpsLogoAnimTimer = window.setTimeout( function() {
			el.classList.add( 'wps-anim--done' );
			el.style.removeProperty( '--wps-i' );
		}, duration + step * stagger + 60 );
	} );
}

function showNow( items ) {
	items.forEach( function( el ) {
		el.classList.add( 'wps-anim--in', 'wps-anim--done' );
	} );
}

function reset( items ) {
	items.forEach( function( el ) {
		window.clearTimeout( el.__wpsLogoAnimTimer );
		el.classList.remove( 'wps-anim--in', 'wps-anim--done' );
		el.style.removeProperty( '--wps-i' );
	} );
}

function typeOf( widget ) {
	const match = widget.className.match( /wps-logo--type-(grid|carousel|marquee|filter)/ );
	return match ? match[1] : 'grid';
}

// What comes in: the logos, or in a marquee the strip.
function targets( widget ) {
	if ( typeOf( widget ) === 'marquee' ) return toArray( widget.querySelectorAll( '.wps-logo--marquee' ) );
	return toArray( widget.querySelectorAll( ITEM ) );
}

function setup( widget ) {

	if ( widget.__wpsLogoAnimObserver ) return;

	const repeat = widget.hasAttribute( 'data-wps-anim-repeat' );
	const type = typeOf( widget );
	const whole = type === 'carousel' || type === 'marquee';

	widget.classList.add( 'wps-anim--armed' );

	const observer = new IntersectionObserver( function( entries ) {

		// Carousel and marquee: one entry, the widget itself.
		if ( whole ) {
			const entry = entries[ entries.length - 1 ];
			const all = targets( widget );
			if ( ! entry.isIntersecting ) {
				if ( repeat && entry.boundingClientRect.top > 0 ) reset( all );
				return;
			}
			const width = window.innerWidth;
			const visible = [];
			const hidden = [];
			all.forEach( function( el ) {
				if ( el.classList.contains( 'wps-anim--in' ) ) return;
				const rect = el.getBoundingClientRect();
				( type === 'marquee' || ( rect.right > 0 && rect.left < width ) ? visible : hidden ).push( el );
			} );
			showNow( hidden );
			reveal( widget, visible );
			if ( ! repeat ) observer.disconnect();
			return;
		}

		const batch = [];
		entries.forEach( function( entry ) {
			const el = entry.target;
			if ( entry.isIntersecting ) {
				if ( ! el.classList.contains( 'wps-anim--in' ) ) batch.push( el );
				if ( ! repeat ) observer.unobserve( el );
			} else if ( entry.boundingClientRect.bottom < 0 && ! el.classList.contains( 'wps-anim--in' ) ) {
				// Scrolled past before it was seen: no animation above the fold line.
				showNow( [ el ] );
				if ( ! repeat ) observer.unobserve( el );
			} else if ( repeat && entry.boundingClientRect.top > 0 ) {
				reset( [ el ] );
			}
		} );
		if ( batch.length ) reveal( widget, batch );

	}, { threshold: whole ? 0.15 : 0.1, rootMargin: '0px 0px -4% 0px' } );

	widget.__wpsLogoAnimObserver = observer;

	if ( whole ) {
		observer.observe( widget );
	} else {
		targets( widget ).forEach( function( el ) {
			// A logo hidden by a filter tab has no box: it shows when its tab opens.
			if ( el.hidden ) showNow( [ el ] );
			else observer.observe( el );
		} );
	}
}

function teardown( widget ) {
	if ( widget.__wpsLogoAnimObserver ) {
		widget.__wpsLogoAnimObserver.disconnect();
		widget.__wpsLogoAnimObserver = null;
	}
	reset( toArray( widget.querySelectorAll( ITEM + ', .wps-logo--marquee' ) ) );
	widget.classList.remove( 'wps-anim--armed' );
}

export function wps_logo_animations__init( widget ) {

	if ( ! widget || ! widget.hasAttribute( 'data-wps-anim' ) ) return;
	if ( ! ( 'IntersectionObserver' in window ) ) return;
	if ( matches( '(prefers-reduced-motion: reduce)' ) ) return;

	setup( widget );
}

// For the live preview of the editor: play the entrance again.
window.WPSLogoAnimations = {
	replay: function( widget ) {
		if ( ! widget ) return;
		teardown( widget );
		wps_logo_animations__init( widget );
	},
};
