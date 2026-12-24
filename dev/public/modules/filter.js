"use strict";

/**
 * Filter display type: the tabs of the categories show the logos of one
 * category. Every logo is on the page, so nothing is loaded: a logo that
 * does not match gets the hidden attribute.
 *
 * A matcher is a function that says whether a logo may show; the tabs are
 * one, and Pro adds the search box, the A to Z bar and more
 * (modules/pro/filter-search.js, filter-extras.js).
 *
 * With Load on Demand (Pro) the server sends the logos that match, so
 * nothing is hidden here: the state goes out with the event
 * "wps_logo:filter" and modules/pro/on-demand.js fetches them.
 *
 * Styles: dev/public/partials/style-filter.scss.
 *
 * @param {Element}    widget     The widget.
 * @param {Function[]} [plugins]  Each receives { widget, state, addMatcher, run, reset, onReset }.
 */
export function wps_logo_filter__init( widget, plugins ) {

    if ( widget.dataset.wpsFilter ) return;

    widget.dataset.wpsFilter = '1';

    const tabs      = Array.from( widget.querySelectorAll( '.wps-logo--filter-tab' ) );
    const tabsWrap  = widget.querySelector( '.wps-logo--filter-tabs' );
    const multi     = !! ( tabsWrap && tabsWrap.getAttribute( 'data-multi' ) );
    const matchAll  = !! ( tabsWrap && tabsWrap.getAttribute( 'data-multi' ) === 'all' );
    const onDemand  = widget.hasAttribute( 'data-wps-ondemand' );
    const matchers  = [];
    const resetters = [];

    let started = false;

    // What the visitor chose. Plugins add their own keys (query, letter).
    const state = { terms: [] };

    const pressed = tabs.filter( tab => tab.getAttribute( 'aria-pressed' ) === 'true' && tab.getAttribute( 'data-filter' ) !== '*' );

    state.terms = pressed.map( tab => tab.getAttribute( 'data-filter' ) );

    const start = state.terms.slice();

    function paint() {
        tabs.forEach( tab => {
            const key = tab.getAttribute( 'data-filter' ) || '*';
            const on  = key === '*' ? state.terms.length === 0 : state.terms.indexOf( key ) !== -1;
            tab.setAttribute( 'aria-pressed', on ? 'true' : 'false' );
        } );
    }

    // Group By (Pro): a group without a logo to show goes with its heading, and
    // the number in the heading shows only while it is true.
    function showGroups() {

        const groups = Array.from( widget.querySelectorAll( '.wps-logo--group' ) );

        if ( ! groups.length ) return;

        const filtering = state.terms.length > 0 || !! state.query || !! state.letter;

        let shown = 0;

        // A choice does not wait until a timeline has drawn its line.
        const line = groups[0].parentNode;

        if ( filtering && line.classList.contains( 'is-armed' ) ) {
            line.classList.remove( 'has-motion', 'is-armed', 'is-drawn' );
            // A transition that has begun runs on without the classes.
            if ( line.getAnimations ) line.getAnimations( { subtree: true } ).forEach( motion => motion.finish() );
        }

        groups.forEach( group => {
            // In a table the group is the row of its heading, before the rows of its logos.
            const place = group.matches( 'tr' ) ? group.parentNode : group;
            const items = Array.from( place.querySelectorAll( '.wps-widget--item' ) );
            const open  = items.filter( item => ! item.hidden ).length;
            const count = group.querySelector( '.wps-logo--group-count' );
            group.hidden = items.length > 0 ? open === 0 : filtering;
            if ( count ) count.hidden = open < items.length;
            if ( ! group.hidden ) shown++;
        } );

        // The columns of a timeline across: few periods keep the width they had among others.
        line.style.setProperty( '--wps-years', Math.max( Math.min( 4, groups.length ), shown ) );
    }

    function run() {

        paint();

        if ( ! onDemand ) {

            const notFound = widget.querySelector( '.wps-logo--not-found' );

            let shown = 0;

            // Filter Animation (Pro): the logos come in again with each choice, not with the page.
            if ( started && widget.classList.contains( 'wps-logo--filter-anim' ) ) {
                widget.classList.remove( 'is-filtered' );
                void widget.offsetWidth;
                widget.classList.add( 'is-filtered' );
            }

            started = true;

            widget.querySelectorAll( '.wps-row > .wps-widget--item' ).forEach( item => {
                const show = matchers.every( matcher => matcher( item ) );
                item.hidden = ! show;
                if ( show ) shown++;
            } );

            showGroups();

            if ( notFound ) notFound.hidden = shown > 0;
        }

        widget.dispatchEvent( new CustomEvent( 'wps_logo:filter', { detail: state } ) );
    }

    // The tabs
    matchers.push( item => {
        if ( ! state.terms.length ) return true;
        const terms = ( item.getAttribute( 'data-terms' ) || '' ).split( ' ' );
        const has   = term => terms.indexOf( term ) !== -1;
        return matchAll ? state.terms.every( has ) : state.terms.some( has );
    } );

    // A logo of two categories stands in both groups: only the chosen ones stay.
    matchers.push( item => {
        if ( ! state.terms.length ) return true;
        const group = item.closest( '[data-group]' );
        const term  = group ? group.getAttribute( 'data-group' ) : '';
        return ! term || state.terms.indexOf( term ) !== -1;
    } );

    tabs.forEach( tab => {
        tab.addEventListener( 'click', () => {

            const key = tab.getAttribute( 'data-filter' ) || '*';

            if ( key === '*' ) {
                state.terms = [];
            } else if ( multi ) {
                const at = state.terms.indexOf( key );
                if ( at === -1 ) state.terms.push( key ); else state.terms.splice( at, 1 );
                // Without an "All" tab one category stays chosen.
                if ( ! state.terms.length && ! tabs.some( other => other.getAttribute( 'data-filter' ) === '*' ) ) state.terms = [ key ];
            } else {
                state.terms = [ key ];
            }

            run();
        } );
    } );

    function reset() {
        state.terms = tabs.some( tab => tab.getAttribute( 'data-filter' ) === '*' ) ? [] : start.slice();
        resetters.forEach( resetter => resetter() );
        run();
    }

    ( plugins || [] ).forEach( plugin => plugin( {
        widget,
        state,
        start,
        addMatcher: matcher => matchers.push( matcher ),
        onReset: resetter => resetters.push( resetter ),
        run,
        reset,
    } ) );

    run();
}
