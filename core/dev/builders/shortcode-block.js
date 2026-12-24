/**
 * The block with a shortcode dropdown (PHP: Core\Block_Embed).
 *
 * @param {Object} options
 * @param {Object} options.metadata    Content of block.json.
 * @param {Object} options.icon        SVG element of the icon.
 * @param {Object} options.data        `{prefix}_block_data`: select_shortcode, shortcodes.
 * @param {string} options.action      `{prefix}_block_data`, sent with the preview request.
 * @param {string} options.initEvent   Event that starts the shortcode, `{prefix}:init`.
 * @param {string} options.classPrefix Start of the block's CSS classes.
 * @param {string} options.widget      Selector of the drawn shortcode.
 */
export function createShortcodeBlock( { metadata, icon, data, action, initEvent, classPrefix, widget } ) {

    const Blocks = window.wp.blocks;
    const ServerSideRender = window.wp.serverSideRender;
    const WithSelect = window.wp.data.withSelect;

    // Links of the preview do not leave the editor. The event name is this block's own.
    const links = `${ widget } a:not(.wps-widget--edit-link-btn)`;
    const clickEvent = `click.${ action }`;

    var initInterval;
    var editorCanvasIframeSelector = '.editor-canvas__iframe, iframe[name="editor-canvas"], .edit-post-visual-editor iframe';

    const triggerInitOn = ( win, doc ) => {
        if ( ! win ) return;

        try {
            win.dispatchEvent( new CustomEvent( initEvent, { bubbles: true } ) );
        } catch ( e ) {}

        var jq = ( win.jQuery && win.jQuery.fn ) ? win.jQuery : null;
        if ( jq ) {
            jq( win ).trigger( initEvent );
            if ( doc ) jq( doc ).trigger( initEvent );
        }
    };

    const BlockServerRenderScript = () => {
        if ( initInterval ) clearInterval( initInterval );

        var interval_count = 0;

        initInterval = setInterval( () => {
            triggerInitOn( window, document );

            // WP 7.1 always iframes the canvas. Frontend scripts listen on the
            // iframe window, so parent-document trigger never reaches them.
            jQuery( editorCanvasIframeSelector ).each( function() {
                try {
                    var iframeWin = this.contentWindow;
                    var iframeDoc = this.contentDocument || ( iframeWin && iframeWin.document );
                    if ( ! iframeWin || ! iframeDoc ) return;

                    triggerInitOn( iframeWin, iframeDoc );

                    var $iframeBody = jQuery( iframeDoc.body );
                    $iframeBody.trigger( 'click' );
                    $iframeBody.off( clickEvent ).on( clickEvent, links, e => e.preventDefault() );
                } catch ( err ) {}
            });

            if ( interval_count > 50 ) clearInterval( initInterval );
            interval_count++;
        }, 200);

        jQuery('body').on( 'click', links, e => e.preventDefault() );
    }
    
    const BlockDisplay = ({ setAttributes, attributes, className }) => {
    
        const shortcodeID = attributes.shortcode;
    
        const updateShortcodeID = event => setAttributes({ shortcode: event.target.value });
    
        const getShortcodeOptions = () => Object.entries( data.shortcodes ).map( _shcode => <option value={_shcode[0]} key={_shcode[0]}>{_shcode[1]}</option> );
    
        BlockServerRenderScript();
    
        return <div className={ `${ classPrefix }--block` }>
    
            <div className={ `${ classPrefix }--toolbar` }>
    
                <label>{ data.select_shortcode }</label>
    
                <select onChange={updateShortcodeID} value={shortcodeID}>
                    { getShortcodeOptions() }
                </select>
    
            </div>
            
            <ServerSideRender className={ className } block={ metadata.name } urlQueryArgs={{ action }} attributes={{ shortcode: shortcodeID }} />
    
        </div>
    }

    Blocks.registerBlockType( metadata, {
        icon,
        edit: WithSelect( () => {} )( BlockDisplay )
    });
}
