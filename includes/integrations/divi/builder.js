(function($) {

    class WPS_Logo extends React.Component {
        static slug = 'wps_logo_divi';
        render() {
            return <div className='wps_logo_divi' dangerouslySetInnerHTML={{ __html: this.props.__shortcode }}></div>
        }
    }
    
    $(window).on('et_builder_api_ready', (event, API) => {
        API.registerModules([ WPS_Logo ]);
    });

})(jQuery);