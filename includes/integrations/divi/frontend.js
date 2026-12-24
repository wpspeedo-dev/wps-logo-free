(function($){
    $.deparam = $.deparam || function( uri ) {
        if (uri === undefined) {
            uri = window.location.search;
        }
        var queryString = {};
        uri.replace(
            new RegExp(
                "([^?=&]+)(=([^&#]*))?", "g"),
                function($0, $1, $2, $3) { queryString[$1] = $3; }
        );
        return queryString;
    };
})(jQuery);

(function($) {
        
    $(document).ajaxComplete(function( event, xhr, options ) {

        if ( ! ('data' in options) ) return;

        var obj = $.deparam(options.data);

        if ( ! (obj.action && obj.computed_property && obj.module_type) ) return;

        if ( ! (obj.action == 'et_pb_process_computed_property' && obj.computed_property == '__shortcode' && obj.module_type == 'wps_logo_divi') ) return;

        var interval_count = 0;
        var interval = setInterval(function() {
            
            $(document).trigger( 'wps_logo:init' );

            if ( interval && interval_count > 19 ) clearInterval( interval );
            interval_count ++;

        }, 100);

    });

})(jQuery);