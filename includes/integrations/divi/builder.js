(function($) {

    class WPS_Logo extends React.Component {
        static slug = 'wps_logo_divi';
        componentDidMount() {
            this.start();
        }
        componentDidUpdate( before ) {
            if ( before.__shortcode !== this.props.__shortcode ) this.start();
        }
        // The carousel, the filter and the marquee of the showcase that was just drawn.
        start() {
            setTimeout( () => $( window ).trigger( 'wps_logo:init' ) );
        }
        render() {
            return <div className='wps_logo_divi' dangerouslySetInnerHTML={{ __html: this.props.__shortcode }}></div>
        }
    }
    
    $(window).on('et_builder_api_ready', (event, API) => {
        API.registerModules([ WPS_Logo ]);
    });

})(jQuery);