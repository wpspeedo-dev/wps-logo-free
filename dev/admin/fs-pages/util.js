/**
 * Small helpers for the Freemius screens.
 */

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = ( value ) => String( value === null || value === undefined ? '' : value ).replace( /[&<>"']/g, ( char ) => ENTITIES[ char ] );

/**
 * sprintf for %s and %1$s.
 */
export const fmt = ( text, ...args ) => {
	let next = 0;
	return String( text ).replace( /%(?:(\d+)\$)?s/g, ( match, index ) => {
		const value = index ? args[ index - 1 ] : args[ next++ ];
		return value === undefined ? '' : value;
	} );
};

export const el = ( tag, attrs, html ) => {
	const node = document.createElement( tag );
	Object.keys( attrs || {} ).forEach( ( key ) => node.setAttribute( key, attrs[ key ] ) );
	if ( html ) node.innerHTML = html;
	return node;
};

/**
 * A modal in the design system's look.
 * actions: [ { label, classes, run, autofocus } ]; run() returning false keeps it open.
 */
export const openModal = ( { title, body, actions, close, top } ) => {

	const overlay = el( 'div', { class: 'wps-ui wps-ui-overlay wps-logo-fs-overlay' + ( top ? ' wps-logo-fs-overlay--top' : '' ) } );
	const modal = el( 'div', { class: 'wps-ui-modal wps-logo-fs__modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' } );
	const last = document.activeElement;

	const shut = () => {
		document.removeEventListener( 'keydown', onKey, true );
		if ( last && last.focus ) last.focus();
		// The same short close as the Vue modal; none when motion is reduced.
		if ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) {
			overlay.remove();
			return;
		}
		overlay.classList.add( 'is-closing' );
		setTimeout( () => overlay.remove(), 160 );
	};

	const onKey = ( event ) => {
		if ( event.key === 'Escape' ) {
			event.stopPropagation();
			shut();
			return;
		}
		if ( event.key === 'Enter' && event.target.tagName === 'INPUT' && foot.lastChild ) {
			event.preventDefault();
			foot.lastChild.click();
			return;
		}
		if ( event.key !== 'Tab' ) return;

		// Keep the focus inside the dialog.
		const items = modal.querySelectorAll( 'a[href], button:not([disabled]), input, select, textarea' );
		if ( ! items.length ) return;
		const first = items[ 0 ];
		const final = items[ items.length - 1 ];
		if ( event.shiftKey && document.activeElement === first ) {
			event.preventDefault();
			final.focus();
		} else if ( ! event.shiftKey && document.activeElement === final ) {
			event.preventDefault();
			first.focus();
		}
	};

	const head = el( 'div', { class: 'wps-ui-modal__head' }, '<h2 class="wps-ui-modal__title">' + esc( title ) + '</h2>' );
	const x = el( 'button', { type: 'button', class: 'wps-ui-iconbtn', 'aria-label': close || 'Close' },
		'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>' );
	x.addEventListener( 'click', shut );
	head.appendChild( x );

	const foot = el( 'div', { class: 'wps-ui-modal__foot' } );
	let focus = null;

	( actions || [] ).forEach( ( action ) => {
		const button = el( 'button', { type: 'button', class: 'wps-ui-btn ' + ( action.classes || '' ) }, esc( action.label ) );
		button.addEventListener( 'click', () => {
			if ( action.run && action.run() === false ) return;
			shut();
		} );
		if ( action.autofocus ) focus = button;
		foot.appendChild( button );
	} );

	modal.appendChild( head );
	modal.appendChild( el( 'div', { class: 'wps-ui-modal__body' }, body ) );
	modal.appendChild( foot );
	overlay.appendChild( modal );

	overlay.addEventListener( 'mousedown', ( event ) => {
		if ( event.target === overlay ) shut();
	} );
	document.addEventListener( 'keydown', onKey, true );

	document.body.appendChild( overlay );
	( modal.querySelector( '[data-wps-ui-autofocus]' ) || focus || modal ).focus();

	return modal;
};
