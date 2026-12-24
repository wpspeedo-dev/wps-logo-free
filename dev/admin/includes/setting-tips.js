/**
 * The tip of a setting: a question mark next to its label shows a short text
 * on hover, focus or a tap, and for some settings a drawing of every option
 * (tip-pictures.js). The texts are Setting_Tips (PHP), given to the browser
 * as the `tip` of a control.
 *
 * The mark in the editor and on the Settings page is the one of the core
 * (core/dev/ui/fields/field.vue, host "explain"); a heading and the logo form
 * print theirs with setting-tip.vue. One tip element sits on the body, so a
 * scrolling panel never cuts it off.
 */

import { picturesOf } from './tip-pictures';

const MARK = '.wps-ui-field__explain';
const ID = 'wps-setting-tip';
const GAP = 8;
const EDGE = 8;
const DELAY = 120;

let tip = null;
let current = null;
let timer = 0;

/**
 * Whether a control has something to say.
 *
 * @param {Object} field Control.
 * @return {boolean} True for a tip or drawings.
 */
export function hasTip( field ) {
	return !! field && !! ( field.tip || picturesOf( field.name ).length );
}

/**
 * The host "explain" of a page whose marks only show a tip.
 *
 * @param {Function} getField Gives the control of a name.
 * @return {Object} { has, open }
 */
export function tipHost( getField ) {
	return {
		has: ( name ) => hasTip( getField( name ) ),
		// On a mouse the tip already shows; a tap opens it.
		open: () => {},
	};
}

function data() {
	return window._wps_logo_data || {};
}

function text( key ) {
	return ( data().translations || {} )[ key ] || '';
}

function fieldOf( mark ) {
	const holder = mark.closest( '[data-field]' );
	if ( ! holder ) return null;
	const fields = mark.closest( '.wps-settings-wrapper' ) ? data().settings : data().fields;
	return ( fields || {} )[ holder.getAttribute( 'data-field' ) ] || null;
}

// The name of an option as the control shows it, without the mark of a Pro option.
function optionLabel( field, value ) {
	if ( value === 'on' || value === 'off' ) return text( 'ex-' + value );
	const option = ( field.options || [] ).find( ( item ) => String( item.value ) === value );
	if ( ! option ) return '';
	const prefix = text( 'ui-pro-prefix' );
	const label = String( option.label );
	return prefix && label.indexOf( prefix ) === 0 ? label.slice( prefix.length ) : label;
}

function fill( field ) {
	tip.textContent = '';

	const pictures = picturesOf( field.name )
		.map( ( picture ) => ( { ...picture, label: optionLabel( field, picture.value ) } ) )
		.filter( ( picture ) => picture.label );

	if ( pictures.length ) {
		const list = document.createElement( 'span' );
		list.className = 'wps-tip__pictures wps-tip__pictures--' + ( pictures.length === 2 || pictures.length === 4 ? 2 : 3 );
		pictures.forEach( ( picture ) => {
			const item = document.createElement( 'span' );
			item.className = 'wps-tip__picture';
			item.innerHTML = picture.svg; // Our own drawing, never input.
			const label = document.createElement( 'span' );
			label.textContent = picture.label;
			item.appendChild( label );
			list.appendChild( item );
		} );
		tip.appendChild( list );
	}

	if ( field.tip ) {
		const line = document.createElement( 'span' );
		line.className = 'wps-tip__text';
		line.textContent = field.tip;
		tip.appendChild( line );
	}

	tip.classList.toggle( 'has-pictures', pictures.length > 0 );
}

function place() {
	const box = current.getBoundingClientRect();
	const viewWidth = document.documentElement.clientWidth;
	const viewHeight = document.documentElement.clientHeight;
	const width = tip.offsetWidth;
	const height = tip.offsetHeight;

	// Above the mark, so the setting itself stays in sight; below it when there is no room.
	const above = box.top - GAP - height >= EDGE;
	const top = above ? box.top - GAP - height : Math.min( box.bottom + GAP, Math.max( EDGE, viewHeight - EDGE - height ) );
	const center = box.left + ( box.width / 2 );
	const left = Math.max( EDGE, Math.min( center - ( width / 2 ), viewWidth - EDGE - width ) );

	tip.style.top = Math.round( top ) + 'px';
	tip.style.left = Math.round( left ) + 'px';
	tip.style.setProperty( '--wps-tip-arrow', Math.round( center - left ) + 'px' );
	tip.classList.toggle( 'is-above', above );
}

function show() {
	const field = current && current.isConnected ? fieldOf( current ) : null;
	if ( ! hasTip( field ) ) return;

	if ( ! tip ) {
		tip = document.createElement( 'div' );
		tip.id = ID;
		tip.className = 'wps-ui wps-tip';
		tip.setAttribute( 'role', 'tooltip' );
		document.body.appendChild( tip );
	}

	fill( field );
	tip.classList.add( 'is-on' );
	current.setAttribute( 'aria-describedby', ID );
	place();
}

function hide() {
	clearTimeout( timer );
	if ( current ) current.removeAttribute( 'aria-describedby' );
	current = null;
	if ( tip ) tip.classList.remove( 'is-on' );
}

function open( mark, now ) {
	if ( mark === current ) return;
	hide();
	current = mark;
	timer = setTimeout( show, now ? 0 : DELAY );
}

function markOf( node ) {
	return node && node.nodeType === 1 ? node.closest( MARK ) : null;
}

/**
 * Called once for each admin screen with settings.
 */
export function installSettingTips() {
	if ( window.wpsLogoSettingTips ) return;
	window.wpsLogoSettingTips = true;

	document.addEventListener( 'mouseover', ( event ) => {
		const mark = markOf( event.target );
		if ( mark ) {
			open( mark, false );
		} else if ( current && document.activeElement !== current ) {
			hide();
		}
	}, true );

	document.addEventListener( 'focusin', ( event ) => {
		const mark = markOf( event.target );
		if ( mark && mark.matches( ':focus-visible' ) ) open( mark, true );
	}, true );

	document.addEventListener( 'focusout', hide, true );
	document.addEventListener( 'scroll', hide, true );
	window.addEventListener( 'blur', hide );

	// A tap shows the tip; a tap elsewhere closes it.
	document.addEventListener( 'click', ( event ) => {
		const mark = markOf( event.target );
		if ( mark ) {
			open( mark, true );
		} else {
			hide();
		}
	}, true );

	document.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Escape' ) hide();
	}, true );
}
