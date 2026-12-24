/**
 * WPBakery's frontend editor puts shortcodes into its canvas by script: when it
 * opens, when an element is added or changed, and with a saved template. This
 * starts the scripts of a shortcode each time one is put there.
 *
 * It watches the canvas and not the requests of WPBakery: on some openings the
 * elements come after our scripts have run, without any request.
 *
 * @param {Object} options
 * @param {string} options.initEvent jQuery event that starts the shortcode.
 * @param {string} options.widget    Selector of the shortcode's wrapper.
 */
export function watchWPBakeryPreview( { initEvent, widget = '.wps-widget' } ) {

    const watched = new WeakSet();

    const start = iframe => {
        const frame = iframe.contentWindow;
        // Not there yet: the scripts of the canvas start the shortcodes themselves.
        if ( ! frame || typeof frame.jQuery !== 'function' ) return;
        frame.jQuery( frame.document ).trigger( initEvent );
    };

    const hasWidget = node => node.nodeType === 1 && ( node.matches( widget ) || !! node.querySelector( widget ) );

    const watch = iframe => {

        // Not while it loads: an element this window touches before the scripts of
        // the canvas do fails their instanceof tests. The load event comes back here.
        const canvas = iframe.contentDocument;
        if ( ! canvas || canvas.readyState !== 'complete' || watched.has( canvas ) ) return;
        watched.add( canvas );

        let timer = 0;

        // Several elements come in one go (a template): they start together.
        const startSoon = () => {
            clearTimeout( timer );
            timer = setTimeout( () => start( iframe ), 150 );
        };

        new MutationObserver( changes => {
            if ( changes.some( change => Array.from( change.addedNodes ).some( hasWidget ) ) ) startSoon();
        } ).observe( canvas, { childList: true, subtree: true } );

        if ( canvas.querySelector( widget ) ) startSoon();
    };

    const find = () => {
        const iframe = document.querySelector( '#vc_inline-frame' );
        if ( ! iframe ) return false;
        // A canvas that loads again is a new document.
        iframe.addEventListener( 'load', () => watch( iframe ) );
        watch( iframe );
        return true;
    };

    if ( find() ) return;

    // WPBakery may add the canvas later. Outside its frontend editor there is none.
    window.addEventListener( 'load', () => {
        if ( find() || ! /[?&]vc_action=vc_inline/.test( window.location.search ) ) return;
        const wait = new MutationObserver( () => { if ( find() ) wait.disconnect(); } );
        wait.observe( document.body, { childList: true, subtree: true } );
    } );
}
