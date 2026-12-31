/**
 * Keeps the tooltips inside the screen, and inside a box that cuts what stands
 * out of it (CUTS). A tooltip near the edge moves sideways
 * and its arrow stays on the logo. A hidden tooltip counts too: outside the
 * screen it would make the whole page wider than the phone.
 */
const EDGE = 8;

// The slider and a line of the marquee cut at their sides.
const CUTS = '.swiper, .wps-logo--marquee-line' ;

// A logo grows under the pointer, and its tooltip with it.
const GROWS = 14;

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

    const width = document.documentElement.clientWidth;

    const list = Array.from( items || widget.querySelectorAll( '.wps-widget--item' ), ( item ) => ( { item, tip: item.querySelector( '.wps-logo--tooltip' ) } ) )
        .filter( ( { item, tip } ) => tip && item.offsetWidth );

    // First every measure, then every change, so the browser lays out the page once.
    const boxes = new Map();

    const room = ( tip ) => {
        const box = tip.closest( CUTS );
        if ( ! boxes.has( box ) ) {
            const rect = box ? box.getBoundingClientRect() : { left: 0, right: width };
            boxes.set( box, [ Math.max( EDGE, rect.left + ( box ? GROWS : 0 ) ), Math.min( width - EDGE, rect.right - ( box ? GROWS : 0 ) ) ] );
        }
        return boxes.get( box );
    };

    const outside = ( rect, shift, [ min, max ] ) => {
        const left = rect.left - shift;
        const right = rect.right - shift;
        if ( left < min ) return min - left;
        return right > max ? Math.max( max - right, min - left ) : 0;
    };

    const read = ( { tip } ) => outside( tip.getBoundingClientRect(), parseFloat( tip.style.getPropertyValue( '--wps-tip-shift' ) ) || 0, room( tip ) );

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
