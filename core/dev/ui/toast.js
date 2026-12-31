/**
 * Toasts: the short messages in the corner after an action ("Shortcode
 * deleted.", "Something went wrong!"). Plain DOM, so a screen without Vue
 * (the order column of a WordPress list) shows the same ones.
 *
 *   import { toast, dismissToasts } from '@core/ui/toast';
 *   toast( { type: 'success', message: 'Saved.' } );
 *
 * type: success | error | warning | info.
 * delay: seconds on the screen, 0 = until it is closed. An error stays by
 *   default, the others leave by themselves. The time stops while the pointer
 *   or the focus is on the toast.
 * action: { text, url } adds a link that opens in a new tab.
 * title: a heading above the message. note: a small line below everything.
 * actions: buttons, each { text, primary, url } or { text, primary, run, keep }:
 *   a click calls run and closes the toast, unless keep.
 *
 * The message is plain text: tags are dropped, never drawn. The look is in
 * scss/_toast.scss.
 */
import icons from './icons';

const ICONS = { success: 'check', error: 'error', warning: 'warning', info: 'info' };
const DELAYS = { success: 4, error: 0, warning: 6, info: 6 };

// More than this at once hides the screen: the oldest leaves.
const MAX = 3;

// The way out in _toast.scss.
const LEAVE_MS = 160;

// Above the bar with the Save button, see place().
const GAP = 16;

let root = null;
let list = [];

function svg( name, size, stroke ) {
	return `<svg class="wps-ui-icon" width="${ size }" height="${ size }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${ stroke }" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ icons[ name ] }</svg>`;
}

// The server escapes some of its messages (&#039;), so they are read as HTML
// and only the text is kept. A parsed document runs and loads nothing.
function plainText( message ) {
	return new DOMParser().parseFromString( String( message ), 'text/html' ).body.textContent.trim();
}

function container() {
	if ( ! root || ! root.isConnected ) {
		root = document.createElement( 'div' );
		root.className = 'wps-ui wps-ui-toasts';
		document.body.appendChild( root );
	}
	return root;
}

// The toasts sit above a Save bar at the foot of the window, not on its button.
function place() {
	const bar = document.querySelector( '.wps-ui-savebar' );
	const top = bar && bar.offsetHeight ? bar.getBoundingClientRect().top : window.innerHeight;
	const covered = Math.max( 0, window.innerHeight - top );
	root.style.setProperty( '--wps-ui-toasts-bottom', covered ? `${ Math.round( covered + GAP ) }px` : '' );
}

function remove( item ) {
	if ( item.leaving ) return;
	item.leaving = true;
	clearTimeout( item.timer );
	list = list.filter( other => other !== item );
	item.el.classList.add( 'is-leaving' );
	setTimeout( () => item.el.remove(), LEAVE_MS );
	if ( typeof item.onClose === 'function' ) item.onClose();
}

function start( item ) {
	clearTimeout( item.timer );
	if ( item.delay > 0 ) item.timer = setTimeout( () => remove( item ), item.delay * 1000 );
}

function button( { text, primary, url } ) {
	const el = document.createElement( url ? 'a' : 'button' );
	el.className = 'wps-ui-btn wps-ui-btn--sm' + ( primary ? ' wps-ui-btn--primary' : '' );
	el.textContent = text;
	if ( url ) {
		el.href = url;
		el.target = '_blank';
		el.rel = 'noopener';
	} else {
		el.type = 'button';
	}
	return el;
}

function build( { type, text, closeLabel, action, title, note } ) {
	const el = document.createElement( 'div' );
	el.className = `wps-ui-toast wps-ui-toast--${ type }`;
	// A screen reader reads an error at once, the others when it is free.
	el.setAttribute( 'role', type === 'error' ? 'alert' : 'status' );

	const mark = document.createElement( 'span' );
	mark.className = 'wps-ui-toast__mark';
	mark.innerHTML = svg( ICONS[ type ], 16, 2.2 );

	const body = document.createElement( 'div' );
	body.className = 'wps-ui-toast__body';
	const message = document.createElement( 'p' );
	message.className = 'wps-ui-toast__text';
	message.textContent = text;
	if ( title ) {
		const heading = document.createElement( 'p' );
		heading.className = 'wps-ui-toast__title';
		heading.textContent = title;
		body.appendChild( heading );
		message.classList.add( 'has-title' );
	}
	body.appendChild( message );

	if ( action && action.url && action.text ) {
		const link = document.createElement( 'a' );
		link.className = 'wps-ui-toast__action';
		link.href = action.url;
		link.target = '_blank';
		link.rel = 'noopener';
		link.textContent = action.text;
		body.appendChild( link );
	}

	const row = document.createElement( 'div' );
	row.className = 'wps-ui-toast__buttons';
	if ( note ) {
		const small = document.createElement( 'p' );
		small.className = 'wps-ui-toast__note';
		small.textContent = note;
		body.append( row, small );
	} else {
		body.appendChild( row );
	}

	const close = document.createElement( 'button' );
	close.type = 'button';
	close.className = 'wps-ui-iconbtn wps-ui-iconbtn--sm wps-ui-toast__close';
	close.setAttribute( 'aria-label', closeLabel );
	close.innerHTML = svg( 'close', 15, 1.8 );

	el.append( mark, body, close );
	return { el, close, row };
}

export function dismissToasts( type = '' ) {
	list.filter( item => ! type || item.type === type ).forEach( remove );
}

export function toast( options = {} ) {
	const type = ICONS[ options.type ] ? options.type : 'info';
	const text = plainText( options.message || '' );
	if ( ! text ) return null;

	const delay = Number.isFinite( options.delay ) ? options.delay : DELAYS[ type ];

	// It worked now: the error of the try before is over.
	if ( type === 'success' ) dismissToasts( 'error' );

	// The same message again takes the place of the first.
	list.filter( item => item.type === type && item.text === text ).forEach( remove );
	while ( list.length >= MAX ) remove( list[0] );

	const { el, close, row } = build( { type, text, closeLabel: options.closeLabel || 'Close', action: options.action, title: options.title, note: options.note } );
	const item = { el, type, text, delay, onClose: options.onClose, timer: 0, leaving: false };

	const hold = () => clearTimeout( item.timer );
	const resume = () => {
		if ( ! item.leaving && ! el.matches( ':hover' ) && ! el.contains( document.activeElement ) ) start( item );
	};
	el.addEventListener( 'mouseenter', hold );
	el.addEventListener( 'focusin', hold );
	el.addEventListener( 'mouseleave', resume );
	el.addEventListener( 'focusout', () => setTimeout( resume ) );
	close.addEventListener( 'click', () => remove( item ) );
	( options.actions || [] ).forEach( action => {
		const el = button( action );
		if ( action.run ) el.addEventListener( 'click', () => {
			if ( ! action.keep ) remove( item );
			action.run();
		} );
		row.appendChild( el );
	} );

	list.push( item );
	container().appendChild( el );
	place();
	start( item );

	return { close: () => remove( item ) };
}
