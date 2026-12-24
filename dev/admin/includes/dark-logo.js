/**
 * Logo edit screen: the image pickers of "Logo for Dark Backgrounds",
 * "Square Mark" and "Image on Hover" (Data::print_image_box()). One image
 * each, stored as attachment id.
 */
jQuery( function( $ ) {

    if ( typeof wp === 'undefined' || ! wp.media ) return;

    $( '.wps-dark-logo' ).each( function() { init( $( this ) ); } );

} );

function init( $box ) {

    const $ = jQuery;

    let frame = null;

    function open( event ) {

        event.preventDefault();

        if ( ! frame ) {

            frame = wp.media( { library: { type: 'image' }, multiple: false } );

            frame.on( 'select', function() {

                const image = frame.state().get( 'selection' ).first().toJSON();
                const url   = ( image.sizes && image.sizes.medium ) ? image.sizes.medium.url : image.url;

                $box.find( '.wps-dark-logo__id' ).val( image.id );
                $box.find( '.wps-dark-logo__preview' ).empty().append( $( '<img>', { src: url, alt: '' } ) );
                $box.addClass( 'has-image' );

            } );

        }

        frame.open();

    }

    $box.on( 'click', '.wps-dark-logo__choose, .wps-dark-logo__preview', open );

    $box.on( 'click', '.wps-dark-logo__remove', function( event ) {
        event.preventDefault();
        $box.find( '.wps-dark-logo__id' ).val( '' );
        $box.find( '.wps-dark-logo__preview' ).empty();
        $box.removeClass( 'has-image' );
    } );

}
