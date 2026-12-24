/* global wpsLogoBulkUpload */

// "Add Many Logos" on the list of logos: pick or drop any number of images in
// the Media Library window, and each one becomes a logo named after its file.
jQuery( function( $ ) {

	'use strict';

	const config = window.wpsLogoBulkUpload;
	const $title = $( '.wrap .page-title-action' ).first();

	if ( ! config || ! $title.length || ! window.wp || ! wp.media ) return;

	const $button = $( '<a href="#" class="page-title-action wps-logo-bulk-upload" role="button"></a>' ).text( config.i18n.button );
	const $status = $( '<span class="wps-logo-bulk-upload-status" role="status" aria-live="polite" style="margin-inline-start:10px"></span>' );

	$title.after( $status ).after( $button );

	let frame = null;
	let busy = false;

	function send( ids ) {

		busy = true;
		$button.attr( 'aria-disabled', 'true' );
		$status.text( config.i18n.working );

		$.post( config.url, {
			action: config.action,
			_wpnonce: config.nonce,
			ids: ids,
		} ).done( function( response ) {
			if ( response && response.success ) {
				$status.text( response.data.message );
				window.location.reload();
				return;
			}
			$status.text( response && response.data ? String( response.data ) : config.i18n.failed );
		} ).fail( function() {
			$status.text( config.i18n.failed );
		} ).always( function() {
			busy = false;
			$button.removeAttr( 'aria-disabled' );
		} );
	}

	// It is a button for a screen reader, so the space bar presses it too.
	$button.on( 'keydown', function( event ) {
		if ( event.key !== ' ' ) return;
		event.preventDefault();
		$button.trigger( 'click' );
	} );

	$button.on( 'click', function( event ) {

		event.preventDefault();

		if ( busy ) return;

		if ( ! frame ) {

			frame = wp.media( {
				title: config.i18n.title,
				button: { text: config.i18n.select },
				library: { type: 'image' },
				multiple: 'add',
			} );

			frame.on( 'select', function() {
				const ids = frame.state().get( 'selection' ).map( function( attachment ) {
					return attachment.id;
				} );
				if ( ids.length ) send( ids );
			} );
		}

		frame.open();
	} );

} );
