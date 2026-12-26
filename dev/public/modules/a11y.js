"use strict";

/**
 * Accessibility helpers of the front end, Free and Pro.
 *
 * - wps_logo_status__init(): after a tab, a search or a letter a screen
 *   reader hears how many logos are shown (WCAG 4.1.3).
 * - wps_logo_motion__init(): logos that move by themselves stand still while
 *   the keyboard is on them, and can be stopped by a button (WCAG 2.2.2). When
 *   the showcase prints no Pause Button, one appears on keyboard focus only,
 *   so the look of the showcase stays as it was set.
 * - wps_logo_still__init(): the same for motion made by CSS alone, Hub Motion
 *   and the animated blob.
 * - wps_logo_focus__item(): the keyboard goes on at a logo, also at one without a link.
 *
 * Styles: dev/public/partials/style-tile.scss.
 */

function texts() {
    return ( window._wps_logo_data && window._wps_logo_data.a11y ) || {};
}

/**
 * Says the number of logos in view after a choice of the visitor.
 *
 * @param {Element} widget The widget.
 */
export function wps_logo_status__init( widget ) {

    if ( widget.wpsLogoStatus || ! widget.querySelector( '.wps-logo--filter-bar' ) ) return;

    widget.wpsLogoStatus = true;

    const status = document.createElement( 'div' );

    status.className = 'wps-logo--sr';
    status.setAttribute( 'role', 'status' );
    widget.appendChild( status );

    let timer = 0;

    const say = () => {
        window.clearTimeout( timer );
        // While someone types in the search box only the last answer counts.
        timer = window.setTimeout( () => {
            const count = Array.from( widget.querySelectorAll( '.wps-row > .wps-widget--item:not(.wps-logo--slide-copy)' ) ).filter( item => item.getClientRects().length ).length;
            const words = texts();
            status.textContent = count === 1 ? ( words.result || '1 logo shown' ) : ( words.results || '%d logos shown' ).replace( '%d', count );
        }, 500 );
    };

    // With Load on Demand the logos come later, with their own event.
    widget.addEventListener( widget.hasAttribute( 'data-wps-ondemand' ) ? 'wps_logo:loaded' : 'wps_logo:filter', say );
}

/**
 * Lets the keyboard stop what moves by itself.
 *
 * @param {Object}   args
 * @param {Element}  args.moving The element whose logos move.
 * @param {boolean}  args.button Add the button that shows on keyboard focus.
 * @param {Function} args.hold   Called with true to stop and false to go on.
 */
export function wps_logo_motion__init( { moving, button, hold } ) {

    if ( ! moving || moving.wpsLogoMotion ) return;

    moving.wpsLogoMotion = true;

    let focused = false;
    let paused  = false;

    const update = () => hold( focused || paused );

    // A click also puts the focus on a logo; only the keyboard holds it.
    moving.addEventListener( 'focusin', event => {
        if ( focused || ! event.target.matches( ':focus-visible' ) ) return;
        focused = true;
        update();
    } );

    moving.addEventListener( 'focusout', event => {
        if ( ! focused || moving.contains( event.relatedTarget ) ) return;
        focused = false;
        update();
    } );

    if ( ! button ) return;

    const words  = texts();
    const toggle = document.createElement( 'button' );

    toggle.type        = 'button';
    toggle.className   = 'wps-logo--motion-toggle';
    toggle.textContent = words.pause || 'Pause';

    toggle.addEventListener( 'click', () => {
        paused = ! paused;
        toggle.textContent = paused ? ( words.play || 'Play' ) : ( words.pause || 'Pause' );
        update();
    } );

    // Before the logos, so the keyboard meets it first.
    moving.parentNode.insertBefore( toggle, moving );
}

/**
 * Hub Motion and the animated blob never end: the same button stops them.
 *
 * @param {Element} widget The widget.
 */
export function wps_logo_still__init( widget ) {

    const moving = widget.matches( '[class*="wps-logo-hub-motion--"]' ) ? widget.querySelector( '.wps-logo--hub' )
        : widget.matches( '.wps-logo-blob-motion--always' ) ? widget.querySelector( '.wps-logo--wrapper-inner, .wps-row' ) : null;

    if ( ! moving || ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) ) return;

    // A carousel or marquee of blobs has a button of its own already.
    if ( widget.querySelector( '.wps-logo--motion-toggle' ) ) return;

    wps_logo_motion__init( { moving, button: true, hold: still => widget.classList.toggle( 'is-still', still ) } );
}

/**
 * Moves the keyboard to a logo that has just come in.
 *
 * @param {Element} item The box of the logo.
 */
export function wps_logo_focus__item( item ) {

    if ( ! item ) return;

    let target = item.querySelector( 'a, button, [tabindex]' );

    if ( ! target ) {
        target = item;
        target.tabIndex = -1;
    }

    target.focus( { preventScroll: true } );
}
