import $ from "jquery";
import { wps_logo__debounce } from "./debounce.js";

"use strict";

/**
 * Finds the logo widgets on the page and starts each one once.
 *
 * The widget markup is visible from the start: nothing here shows or hides it.
 * Starting a widget means running the script part of it (carousel, filter grid,
 * masonry, modal, load more and so on) through the `process` callback.
 *
 * A widget starts only when it is rendered. Swiper and Isotope measure the
 * widget, and a widget in a closed tab, accordion or <details> has no size. Such a
 * widget waits, and starts when its panel opens. So ten tabs with ten carousels
 * run one carousel, not ten.
 *
 * Order for one widget, the same as it always was:
 *   1. process( $widget )                  the modules, in the order script(-pro).js lists them
 *   2. class wps-widget--loaded            other code looks for it (filter relayout, editors)
 *   3. window "resize", debounced 30 ms    lets the modules and the theme measure again
 *
 * Page builders call it again through the "wps_logo:init" event after they add
 * or replace a widget. Running it twice is safe: a started widget is skipped.
 *
 * @param {Function} process Receives the jQuery widget. Runs once per widget.
 * @return {Function} The init function.
 */
export function wps_logo__boot( process ) {

    const WIDGET = '.wps-widget.wps-widget--logo';
    const EDITOR_FRAMES = '.editor-canvas__iframe, iframe[name="editor-canvas"], .edit-post-visual-editor iframe';

    // Widgets that wait for their panel to open.
    const waiting = new Set();

    let resizeObserver = null;
    let mutationObserver = null;
    let listening = false;

    function getWidgets() {

        let $widgets = $( WIDGET );

        if ( $widgets.length ) return $widgets;

        // Block editor: this script runs in the parent window, the widgets are in the canvas iframe.
        try {
            document.querySelectorAll( EDITOR_FRAMES ).forEach( function( iframe ) {
                if ( iframe.contentDocument ) {
                    $widgets = $widgets.add( $( iframe.contentDocument ).find( WIDGET ) );
                }
            });
        } catch ( e ) {} // eslint-disable-line no-unused-vars

        return $widgets;
    }

    function isStarted( widget ) {
        return !! $( widget ).data( 'wps_widget__processed' ) || widget.classList.contains( 'wps-widget--loaded' );
    }

    function isRendered( widget ) {

        // jQuery of this window sees every node of an editor iframe as hidden.
        if ( widget.ownerDocument !== document ) return true;

        return $( widget ).parent().is( ':visible' );
    }

    /*
     * The Elementor panel makes the elements of the preview in its own window. Swiper takes only
     * elements of the window it runs in, and leaves the arrows and the dots of the others alone:
     * a copy made here goes in their place. It has to happen here, right before the start, because
     * in the editor this script can run before any script of the Elementor integration.
     */
    function ownElement( widget ) {

        if ( widget.ownerDocument !== document || widget instanceof window.HTMLElement || ! widget.parentNode ) return widget;

        const copy = document.importNode( widget, true );
        widget.replaceWith( copy );

        return copy;
    }

    function start( element ) {

        waiting.delete( element );
        if ( resizeObserver ) resizeObserver.unobserve( element );

        const widget = ownElement( element );
        const $widget = $( widget );

        $widget.data( 'wps_widget__processed', 1 );

        // One broken widget must not stop the other widgets on the page.
        try {
            process( $widget );
        } catch ( error ) {
            if ( window.console && window.console.error ) window.console.error( 'WPS Logo:', error );
        }

        $widget.addClass( 'wps-widget--loaded' );

        wps_logo__debounce( function() { $( window ).trigger( 'resize' ); }, 30, 'wpsLogoWindowResize' )();
    }

    /*
     * Waiting for a closed panel to open.
     *
     * No single signal covers every tab plugin and every browser, so three are used.
     * Each one only asks "is a waiting widget rendered now?", which costs almost nothing:
     *
     *   - ResizeObserver on the widget: it gets a size when the panel opens, however
     *     the panel is opened (class, style, hidden or open attribute, CSS state).
     *   - MutationObserver on the document: any attribute change above the widget.
     *     Covers browsers without ResizeObserver (Safari before 13.4).
     *   - User input and page events: a tab opens because someone tapped, clicked or
     *     pressed a key. Checked right after the event and again a little later, for
     *     panels that open with an animation.
     *
     * All three stop when nothing is waiting.
     */
    function checkWaiting() {

        waiting.forEach( function( widget ) {
            if ( ! widget.isConnected ) {
                waiting.delete( widget );
                if ( resizeObserver ) resizeObserver.unobserve( widget );
                return;
            }
            if ( isStarted( widget ) ) {
                waiting.delete( widget );
                return;
            }
            if ( isRendered( widget ) ) start( widget );
        });

        if ( ! waiting.size ) stopWatching();
    }

    // Layout work must not run inside an observer callback, so the check waits for the
    // next frame. At most one check per 100 ms: a page that animates with script changes
    // attributes on every frame.
    let frame = 0;
    let timer = 0;
    let lastCheck = 0;

    function scheduleCheck() {

        if ( frame || timer || ! waiting.size ) return;

        const run = function() {
            timer = 0;
            frame = window.requestAnimationFrame( function() {
                frame = 0;
                lastCheck = Date.now();
                checkWaiting();
            });
        };

        const since = Date.now() - lastCheck;

        if ( since >= 100 ) {
            run();
        } else {
            timer = window.setTimeout( run, 100 - since );
        }
    }

    function scheduleCheckTwice() {
        scheduleCheck();
        if ( ! waiting.size ) return;
        wps_logo__debounce( checkWaiting, 350, 'wpsLogoWaitingCheck' )();
        wps_logo__debounce( checkWaiting, 1000, 'wpsLogoWaitingCheckLate' )();
    }

    const INPUT_EVENTS = [ 'click', 'touchend', 'pointerup', 'keyup', 'transitionend', 'animationend' ];
    const WINDOW_EVENTS = [ 'load', 'pageshow', 'resize', 'orientationchange', 'hashchange' ];

    function startWatching() {

        if ( listening ) return;
        listening = true;

        if ( 'MutationObserver' in window ) {
            mutationObserver = new MutationObserver( scheduleCheck );
            mutationObserver.observe( document.documentElement, { attributes: true, subtree: true } );
        }

        INPUT_EVENTS.forEach( function( name ) {
            document.addEventListener( name, scheduleCheckTwice, { capture: true, passive: true } );
        });

        WINDOW_EVENTS.forEach( function( name ) {
            window.addEventListener( name, scheduleCheckTwice, { passive: true } );
        });
    }

    function stopWatching() {

        if ( ! listening ) return;
        listening = false;

        if ( mutationObserver ) {
            mutationObserver.disconnect();
            mutationObserver = null;
        }

        INPUT_EVENTS.forEach( function( name ) {
            document.removeEventListener( name, scheduleCheckTwice, { capture: true } );
        });

        WINDOW_EVENTS.forEach( function( name ) {
            window.removeEventListener( name, scheduleCheckTwice );
        });
    }

    function wait( widget ) {

        if ( waiting.has( widget ) ) return;
        waiting.add( widget );

        if ( 'ResizeObserver' in window ) {
            if ( ! resizeObserver ) resizeObserver = new ResizeObserver( scheduleCheck );
            resizeObserver.observe( widget );
        }

        startWatching();
    }

    function init() {

        getWidgets().each( function() {

            // Markup from older versions hides the widget inline until the script shows it.
            // A page cache can serve that markup for a long time.
            if ( this.style.visibility === 'hidden' ) {
                this.style.visibility = '';
                this.style.opacity = '';
            }

            if ( isStarted( this ) ) return;

            if ( isRendered( this ) ) {
                start( this );
            } else {
                wait( this );
            }
        });
    }

    init();

    $( window ).on( 'wps_logo:init', init );

    return init;
}

/**
 * Calls back each time a started widget is rendered again after it was not, such as
 * when its tab is opened a second time. For modules that must measure again.
 *
 * @param {Element}  widget   The widget element.
 * @param {Function} callback Runs in the frame after the widget got a size.
 */
export function wps_logo__on_shown_again( widget, callback ) {

    if ( ! ( 'ResizeObserver' in window ) ) return;

    let wasRendered = widget.getClientRects().length > 0;

    new ResizeObserver( function() {

        const isRendered = widget.getClientRects().length > 0;

        if ( isRendered && ! wasRendered ) window.requestAnimationFrame( callback );

        wasRendered = isRendered;

    }).observe( widget );
}
