"use strict";

import { wps_logo_motion__init } from "./a11y.js";

/**
 * Marquee display type: lines of logos that move by themselves.
 *
 * PHP prints the logos of a line once, as one group. This fills the line with
 * copies of the group (hidden from screen readers and the keyboard) and moves
 * the track by the width of one group per round, so the loop has no jump. The
 * time of a round comes from the Speed setting, in pixels a second, so every
 * line moves at the same speed whatever it holds.
 *
 * Styles: dev/public/partials/style-marquee.scss.
 *
 * @param {Element} widget The widget.
 */
export function wps_logo_marquee__init( widget ) {

    const marquee = widget.querySelector( '.wps-logo--marquee' );

    if ( ! marquee || marquee.dataset.wpsMarquee ) return;

    marquee.dataset.wpsMarquee = '1';

    let settings = {};

    try {
        settings = JSON.parse( widget.getAttribute( 'data-marquee-settings' ) || '{}' ) || {};
    } catch {
        settings = {};
    }

    const speed = Math.min( 300, Math.max( 10, parseInt( settings.speed, 10 ) || 50 ) );

    // Upwards and Downwards: every line is a column, and the sizes are heights.
    const vertical = !! settings.vertical;

    if ( settings.pause_on_hover ) marquee.classList.add( 'is-hover-pause' );

    const lines = Array.from( marquee.querySelectorAll( '.wps-logo--marquee-line' ) );

    // The layout size, to a part of a pixel: an entrance makes the marquee smaller
    // for a moment, so what the eye sees does not count.
    const lengthOf = el => parseFloat( window.getComputedStyle( el )[ vertical ? 'height' : 'width' ] ) || 0;

    function fill() {

        const width = marquee.clientWidth;
        const room  = vertical ? marquee.clientHeight : width;

        if ( ! width || ! room ) return;

        // The logos take their width from the width of the marquee.
        marquee.style.setProperty( '--wps-marquee-width', width + 'px' );

        lines.forEach( line => {

            const track = line.querySelector( '.wps-logo--marquee-track' );
            const group = track && track.querySelector( '.wps-logo--marquee-group' );

            if ( ! group ) return;

            const groupWidth = lengthOf( group );

            if ( ! groupWidth ) return;

            // The track has to be at least one group wider than the line.
            const needed = Math.ceil( room / groupWidth ) + 1;
            const copies = track.querySelectorAll( '.wps-logo--marquee-group' );

            for ( let index = copies.length; index < needed; index++ ) {
                const copy = group.cloneNode( true );
                copy.setAttribute( 'aria-hidden', 'true' );
                copy.querySelectorAll( 'a, [tabindex]' ).forEach( el => el.setAttribute( 'tabindex', '-1' ) );
                track.appendChild( copy );
            }

            for ( let index = copies.length - 1; index >= needed; index-- ) {
                copies[ index ].remove();
            }

            track.style.setProperty( '--wps-marquee-shift', groupWidth + 'px' );
            track.style.setProperty( '--wps-marquee-duration', ( groupWidth / speed ).toFixed( 2 ) + 's' );

        } );

        marquee.classList.add( 'is-ready' );
    }

    fill();

    // Images that load later and a new width of the page change the sizes.
    if ( 'ResizeObserver' in window ) {
        let frame = 0;
        const observer = new ResizeObserver( () => {
            if ( frame ) return;
            frame = window.requestAnimationFrame( () => {
                frame = 0;
                fill();
            } );
        } );
        observer.observe( marquee );
        const firstGroup = marquee.querySelector( '.wps-logo--marquee-group' );
        if ( firstGroup ) observer.observe( firstGroup );
    } else {
        window.addEventListener( 'resize', fill );
        window.addEventListener( 'load', fill );
    }

    // The keyboard never has to follow a moving logo.
    wps_logo_motion__init( {
        moving: marquee,
        button: ! widget.querySelector( '.wps-logo--marquee-toggle' ) && ! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ),
        hold: still => marquee.classList.toggle( 'is-held', still ),
    } );
}
