/**
 * Keeps the tooltips inside the screen. A tooltip near the edge moves sideways
 * and its arrow stays on the logo; one that opens at the side changes to the
 * other side when that has the room. A hidden tooltip counts too: outside the
 * screen it would make the whole page wider than the phone.
 */
const EDGE = 8;

// Closed with Escape: it stays away until the pointer or the keyboard leaves the logo.
const OFF = 'is-tip-off';

let bound = false;

function bind_escape() {

    if ( bound ) return;
    bound = true;

    document.addEventListener( 'keydown', ( event ) => {
        if ( event.key !== 'Escape' ) return;
        document.querySelectorAll( '.wps-logo--has-tooltip .wps-widget--item' ).forEach( ( item ) => {
            if ( item.matches( ':hover, :focus-within' ) ) item.classList.add( OFF );
        } );
    } );
}

export function wps_logo_tooltip__place( widget, items ) {

    const side = widget.classList.contains( 'wps-logo-tip-pos--right' ) || widget.classList.contains( 'wps-logo-tip-pos--left' );
    const width = document.documentElement.clientWidth;

    const list = Array.from( items || widget.querySelectorAll( '.wps-widget--item' ), ( item ) => ( { item, tip: item.querySelector( '.wps-logo--tooltip' ) } ) )
        .filter( ( { item, tip } ) => tip && item.offsetWidth );

    // First every measure, then every change, so the browser lays out the page once.
    const outside = ( rect, shift ) => {
        const left = rect.left - shift;
        const right = rect.right - shift;
        if ( left < EDGE ) return EDGE - left;
        return right > width - EDGE ? Math.max( width - EDGE - right, EDGE - left ) : 0;
    };

    const read = ( { tip } ) => outside( tip.getBoundingClientRect(), parseFloat( tip.style.getPropertyValue( '--wps-tip-shift' ) ) || 0 );

    if ( side ) {
        list.forEach( ( { item } ) => item.classList.remove( 'is-tip-other' ) );
        const first = list.map( read );
        list.forEach( ( { item }, i ) => item.classList.toggle( 'is-tip-other', first[ i ] !== 0 ) );
        const second = list.map( read );
        // No room on either side: back to the chosen one.
        list.forEach( ( { item }, i ) => {
            if ( second[ i ] !== 0 ) item.classList.remove( 'is-tip-other' );
        } );
    }

    const shifts = list.map( read );
    list.forEach( ( { tip }, i ) => tip.style.setProperty( '--wps-tip-shift', Math.round( shifts[ i ] ) + 'px' ) );
}

export function wps_logo_tooltip_place__init( widget ) {

    if ( ! widget.classList.contains( 'wps-logo--has-tooltip' ) ) return;

    bind_escape();

    [ 'pointerout', 'focusout' ].forEach( ( name ) => {
        widget.addEventListener( name, ( event ) => {
            const item = event.target.closest( '.wps-widget--item' );
            if ( item && ! item.contains( event.relatedTarget ) ) item.classList.remove( OFF );
        } );
    } );

    // A line that moves is measured when the pointer comes; the rest also when the size changes.
    const moves = widget.matches( '.wps-logo--type-marquee, .wps-logo--type-carousel' );

    [ 'pointerover', 'focusin' ].forEach( ( name ) => {
        widget.addEventListener( name, ( event ) => {
            const item = event.target.closest( '.wps-widget--item' );
            if ( item && ! item.contains( event.relatedTarget ) ) wps_logo_tooltip__place( widget, [ item ] );
        } );
    } );

    if ( moves ) return;

    wps_logo_tooltip__place( widget );

    if ( 'ResizeObserver' in window ) new ResizeObserver( () => wps_logo_tooltip__place( widget ) ).observe( widget );
}
