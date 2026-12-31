"use strict";

/**
 * Filter display type: the tabs of the categories show the logos of one
 * category. Every logo is on the page, so nothing is loaded: a logo that
 * does not match gets the hidden attribute.
 *
 * A matcher is a function that says whether a logo may show; the tabs are one.
 *
 * Styles: dev/public/partials/style-filter.scss.
 */

export function wps_logo_filter__init( widget ) {

    if ( widget.dataset.wpsFilter ) return;

    widget.dataset.wpsFilter = '1';

    const tabs      = Array.from( widget.querySelectorAll( '.wps-logo--filter-tab' ) );
    const matchers  = [];

    // What the visitor chose.
    const state = { terms: [] };

    const pressed = tabs.filter( tab => tab.getAttribute( 'aria-pressed' ) === 'true' && tab.getAttribute( 'data-filter' ) !== '*' );

    state.terms = pressed.map( tab => tab.getAttribute( 'data-filter' ) );

    function paint() {
        tabs.forEach( tab => {
            const key = tab.getAttribute( 'data-filter' ) || '*';
            const on  = key === '*' ? state.terms.length === 0 : state.terms.indexOf( key ) !== -1;
            tab.setAttribute( 'aria-pressed', on ? 'true' : 'false' );
        } );
    }

    function run() {

        paint();

            const notFound = widget.querySelector( '.wps-logo--not-found' );

            let shown = 0;

            widget.querySelectorAll( '.wps-row > .wps-widget--item' ).forEach( item => {
                const show = matchers.every( matcher => matcher( item ) );
                item.hidden = ! show;
                if ( show ) shown++;
            } );

            if ( notFound ) notFound.hidden = shown > 0;

        widget.dispatchEvent( new CustomEvent( 'wps_logo:filter', { detail: state } ) );
    }

    // The tabs
    matchers.push( item => {
        if ( ! state.terms.length ) return true;
        const terms = ( item.getAttribute( 'data-terms' ) || '' ).split( ' ' );
        const has   = term => terms.indexOf( term ) !== -1;
        return state.terms.some( has );
    } );

    tabs.forEach( tab => {
        tab.addEventListener( 'click', () => {

            const key = tab.getAttribute( 'data-filter' ) || '*';

            if ( key === '*' ) {
                state.terms = [];
            } else {
                state.terms = [ key ];
            }

            run();
        } );
    } );

    run();
}
