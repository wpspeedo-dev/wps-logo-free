/**
 * The design system's tooltip for every `title` inside `.wps-ui`.
 *
 * The browser draws a `title` in its own grey box, which looks like no part of
 * the admin UI. While the pointer (or the keyboard focus) is on an element with
 * a `title` inside `.wps-ui`, this takes the title away, so the browser shows
 * nothing, and shows a tip with the look of `data-wps-ui-tip` instead. When
 * the pointer leaves, the title goes back, so the markup keeps it. The tip
 * sits on the page itself (position: fixed), so a scrolling panel, such as
 * the settings panel of the editor, never cuts it off.
 *
 * Elements with `data-wps-ui-tip` keep their own CSS tip.
 */

const GAP = 8;
const EDGE = 8;
const DELAY = 250;

let tip = null;
let tipText = null;
let current = null;
let currentTitle = '';
let timer = 0;

function tipElement() {
	if ( ! tip ) {
		tip = document.createElement( 'div' );
		tip.className = 'wps-ui wps-ui-tooltip';
		tip.setAttribute( 'aria-hidden', 'true' );
		tipText = document.createElement( 'span' );
		tip.appendChild( tipText );
		document.body.appendChild( tip );
	}
	return tip;
}

function targetOf( node ) {
	if ( ! node || node.nodeType !== 1 ) {
		return null;
	}
	const el = node.closest( '[title]' );
	if ( ! el || el.hasAttribute( 'data-wps-ui-tip' ) || ! el.closest( '.wps-ui' ) ) {
		return null;
	}
	return el;
}

function place() {
	const box = current.getBoundingClientRect();
	const width = tip.offsetWidth;
	const height = tip.offsetHeight;
	const viewWidth = document.documentElement.clientWidth;
	const viewHeight = document.documentElement.clientHeight;

	// Below the element, or above it when there is no room below.
	let top = box.bottom + GAP;
	let above = false;
	if ( top + height > viewHeight - EDGE && box.top - GAP - height >= EDGE ) {
		top = box.top - GAP - height;
		above = true;
	}

	// Centered on the element, but never past the edge of the window. The
	// arrow stays on the middle of the element.
	const center = box.left + ( box.width / 2 );
	const left = Math.max( EDGE, Math.min( center - ( width / 2 ), viewWidth - EDGE - width ) );

	tip.style.top = Math.round( top ) + 'px';
	tip.style.left = Math.round( left ) + 'px';
	tip.style.setProperty( '--wps-ui-tooltip-arrow', Math.round( center - left ) + 'px' );
	tip.classList.toggle( 'is-above', above );
}

function show() {
	if ( ! current || ! currentTitle || ! current.isConnected ) {
		return;
	}
	tipElement();
	tipText.textContent = currentTitle;
	tip.classList.add( 'is-on' );
	place();
}

function release() {
	clearTimeout( timer );
	// Give the title back, unless the screen has set a new one meanwhile.
	if ( current && currentTitle && ! current.hasAttribute( 'title' ) ) {
		current.setAttribute( 'title', currentTitle );
	}
	current = null;
	currentTitle = '';
	if ( tip ) {
		tip.classList.remove( 'is-on' );
	}
}

function take( el, now ) {
	if ( el === current ) {
		return;
	}
	release();

	const title = el.getAttribute( 'title' ) || '';
	if ( ! title.trim() ) {
		return;
	}
	el.removeAttribute( 'title' );
	current = el;
	currentTitle = title;
	timer = setTimeout( show, now ? 0 : DELAY );
}

function onOver( event ) {
	// Moving onto a part of the element whose title is taken (an icon inside
	// a button) keeps its tip.
	if ( current && current.contains( event.target ) ) {
		return;
	}
	const el = targetOf( event.target );
	if ( el ) {
		take( el, false );
	} else {
		release();
	}
}

function onOut( event ) {
	if ( current && ( ! event.relatedTarget || ! current.contains( event.relatedTarget ) ) ) {
		release();
	}
}

function onFocusIn( event ) {
	const el = targetOf( event.target );
	if ( el && el === event.target && el.matches( ':focus-visible' ) ) {
		take( el, true );
	}
}

function onKeyDown( event ) {
	if ( event.key === 'Escape' ) {
		release();
	}
}

/**
 * Called once by the UI plugin (index.js); a second call does nothing.
 */
export function installTooltips() {
	if ( typeof document === 'undefined' || window.wpsUiTooltips ) {
		return;
	}
	window.wpsUiTooltips = true;

	document.addEventListener( 'mouseover', onOver, true );
	document.addEventListener( 'mouseout', onOut, true );
	document.addEventListener( 'focusin', onFocusIn, true );
	document.addEventListener( 'focusout', release, true );
	document.addEventListener( 'mousedown', release, true );
	document.addEventListener( 'scroll', release, true );
	document.addEventListener( 'keydown', onKeyDown, true );
	window.addEventListener( 'blur', release );
}
