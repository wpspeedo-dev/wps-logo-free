/**
 * The pictures of a gallery open large over the page, in place of a new tab.
 *
 * One native <dialog> for the page: the browser keeps the focus inside, Esc
 * closes it, and it lies over a popup or side panel that is open. Arrow keys
 * and the two buttons go through the pictures of the same gallery. Without
 * <dialog> support the link works as before.
 */

let box = null;
let links = [];
let index = 0;
let opener = null;

const labels = ( window._wps_logo_data && window._wps_logo_data.lightbox ) || {};

function button( name, label, text ) {
    const el = document.createElement( 'button' );
    el.type = 'button';
    el.className = 'wps-logo--lightbox-' + name;
    el.setAttribute( 'aria-label', label );
    el.textContent = text;
    return el;
}

function build() {

    box = document.createElement( 'dialog' );
    box.className = 'wps-logo--lightbox';
    box.setAttribute( 'aria-label', labels.title || 'Gallery' );

    const img = document.createElement( 'img' );
    img.alt = '';

    const close = button( 'close', labels.close || 'Close', '\u00d7' );
    const prev  = button( 'prev', labels.prev || 'Previous', '\u2039' );
    const next  = button( 'next', labels.next || 'Next', '\u203a' );
    const count = document.createElement( 'span' );
    count.className = 'wps-logo--lightbox-count';
    count.setAttribute( 'aria-live', 'polite' );

    box.append( close, prev, img, next, count );
    document.body.appendChild( box );

    close.addEventListener( 'click', function() { box.close(); } );
    prev.addEventListener( 'click', function() { show( index - 1 ); } );
    next.addEventListener( 'click', function() { show( index + 1 ); } );

    // A click on the dark ground closes, a click on the picture does not.
    box.addEventListener( 'click', function( event ) {
        if ( event.target === box ) box.close();
    } );

    box.addEventListener( 'keydown', function( event ) {
        if ( event.key === 'ArrowLeft' ) show( index + ( is_rtl() ? 1 : -1 ) );
        if ( event.key === 'ArrowRight' ) show( index + ( is_rtl() ? -1 : 1 ) );
        // A popup behind must not hear the keys of the pictures.
        event.stopPropagation();
    } );

    box.addEventListener( 'close', function() {
        img.removeAttribute( 'src' );
        if ( opener && opener.isConnected ) opener.focus( { preventScroll: true } );
        opener = null;
    } );

}

function is_rtl() {
    return document.documentElement.dir === 'rtl';
}

function show( to ) {

    index = ( to + links.length ) % links.length;

    const link = links[ index ];
    const img  = box.querySelector( 'img' );
    const thumb = link.querySelector( 'img' );

    img.src = link.href;
    img.alt = thumb ? thumb.alt : '';

    const many = links.length > 1;
    box.querySelector( '.wps-logo--lightbox-prev' ).hidden = ! many;
    box.querySelector( '.wps-logo--lightbox-next' ).hidden = ! many;
    box.querySelector( '.wps-logo--lightbox-count' ).textContent = many ? ( index + 1 ) + ' / ' + links.length : '';

}

export function wps_logo_lightbox__init() {

    if ( typeof window.HTMLDialogElement === 'undefined' ) return;

    document.addEventListener( 'click', function( event ) {

        if ( event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey ) return;

        const link = event.target.closest ? event.target.closest( '.wps-logo--detail-gallery a' ) : null;

        if ( ! link ) return;

        event.preventDefault();

        if ( ! box ) build();

        links  = Array.prototype.slice.call( link.parentNode.querySelectorAll( 'a' ) );
        opener = link;

        show( links.indexOf( link ) );

        if ( ! box.open ) box.showModal();

    } );

}
