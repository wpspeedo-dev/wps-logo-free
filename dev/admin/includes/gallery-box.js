/**
 * Logo edit screen: the Gallery box (Data::metabox_gallery_content()).
 * A list of image ids in one hidden field; the order is the order shown.
 */
jQuery( function( $ ) {

    const $box = $( '#wps-logo-gallery' );

    if ( ! $box.length || typeof wp === 'undefined' || ! wp.media ) return;

    const $list = $box.find( '.wps-logo-gallery__list' );
    const MAX = 12;

    let frame = null;

    function sync() {
        const ids = $list.children().map( function() { return $( this ).data( 'id' ); } ).get();
        $box.find( '.wps-logo-gallery__ids' ).val( ids.join( ',' ) );
    }

    function add( image ) {

        if ( $list.children().length >= MAX || $list.children( '[data-id="' + image.id + '"]' ).length ) return;

        const url = ( image.sizes && image.sizes.thumbnail ) ? image.sizes.thumbnail.url : image.url;

        $( '<span>', { 'class': 'wps-logo-gallery__item', 'data-id': image.id } )
            .append(
                $( '<span>', { 'class': 'wps-logo-gallery__move', role: 'button', tabindex: 0, 'aria-label': $box.attr( 'data-move-text' ), 'aria-describedby': 'wps-logo-gallery-help' } )
                    .append( $( '<img>', { src: url, alt: '' } ) )
            )
            .append( $( '<button>', { type: 'button', 'class': 'wps-logo-gallery__remove', 'aria-label': $box.attr( 'data-remove-text' ), html: '&times;' } ) )
            .appendTo( $list );

    }

    $box.on( 'click', '.wps-logo-gallery__add', function( event ) {

        event.preventDefault();

        if ( ! frame ) {
            frame = wp.media( { library: { type: 'image' }, multiple: 'add' } );
            frame.on( 'select', function() {
                frame.state().get( 'selection' ).each( function( attachment ) { add( attachment.toJSON() ); } );
                sync();
            } );
        }

        frame.open();

    } );

    $box.on( 'click', '.wps-logo-gallery__remove', function( event ) {
        event.preventDefault();
        const $item = $( this ).closest( '.wps-logo-gallery__item' );
        const $near = $item.next().add( $item.prev() ).first();
        $item.remove();
        // The focus stays in the box.
        ( $near.length ? $near.find( '.wps-logo-gallery__remove' ) : $box.find( '.wps-logo-gallery__add' ) ).trigger( 'focus' );
        sync();
    } );

    // The order without a mouse: the arrow keys move the picture that has the focus.
    $box.on( 'keydown', '.wps-logo-gallery__move', function( event ) {

        const back = event.key === 'ArrowLeft' || event.key === 'ArrowUp';

        if ( ! back && event.key !== 'ArrowRight' && event.key !== 'ArrowDown' ) return;

        event.preventDefault();

        const $item = $( this ).closest( '.wps-logo-gallery__item' );
        const $near = back ? $item.prev() : $item.next();

        if ( ! $near.length ) return;

        if ( back ) $item.insertBefore( $near ); else $item.insertAfter( $near );

        $( this ).trigger( 'focus' );
        sync();

        const $status = $box.find( '.wps-logo-gallery__status' );
        $status.text( $status.attr( 'data-text' ).replace( '%1$d', $item.index() + 1 ).replace( '%2$d', $list.children().length ) );
    } );

    if ( $.fn.sortable ) $list.sortable( { tolerance: 'pointer', update: sync } );

} );
