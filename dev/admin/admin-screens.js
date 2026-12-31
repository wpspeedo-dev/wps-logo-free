/**
 * The bar and the taxonomy screens that WordPress draws for the post type
 * (includes/admin/admin-header.php, includes/traits/taxonomy.php).
 */

// The bar: the same behaviour as the header of the admin app (ui-header.vue).
( function() {
	var header = document.querySelector( '.wps-logo-admin-bar .wps-ui-header' );
	if ( ! header ) return;

	var nav = header.querySelector( '.wps-ui-header__nav' ), button = header.querySelector( '.wps-ui-header__menu' );

	// When the screens scroll sideways, the open one is shown.
	var on = nav.querySelector( '.is-on' );
	if ( on && nav.scrollWidth > nav.clientWidth ) {
		var box = nav.getBoundingClientRect(), item = on.getBoundingClientRect();
		nav.scrollLeft += item.left - box.left - ( box.width - item.width ) / 2;
	}

	// On a small screen the screens are in a menu under the button.
	function setOpen( open ) {
		header.classList.toggle( 'is-menu-open', open );
		button.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
	}
	button.addEventListener( 'click', function( e ) {
		e.stopPropagation();
		setOpen( ! header.classList.contains( 'is-menu-open' ) );
	} );
	document.addEventListener( 'click', function( e ) {
		if ( ! header.contains( e.target ) ) setOpen( false );
	} );
	document.addEventListener( 'keydown', function( e ) {
		if ( e.key === 'Escape' && header.classList.contains( 'is-menu-open' ) ) {
			setOpen( false );
			button.focus();
		}
	} );
} )();

// Taxonomies stays the current item of the menu on the screen of a taxonomy.
if (window.location.href.indexOf('/edit-tags.php') > -1) {
	const menuItem = document.querySelector(`a[href='edit.php?post_type=wps-logos&page=wps-logo-taxonomies']`);
	if (menuItem && menuItem.parentElement) {
		menuItem.parentElement.classList.add('current');
	}
}

jQuery(function($) {

	// The WordPress parts of the screen, in their new places:
	// Screen Options and Help right under the header, where people
	// look for them, and the search over the list.
	const $taxbar = $('.wps-ui-taxbar');
	if ( ! $taxbar.length ) return;

	$('#screen-meta').insertBefore( $taxbar );
	$('#screen-meta-links').prependTo( $taxbar );

	const $search = $('#wpbody-content form.search-form');
	const $listWrap = $('#col-right > .col-wrap');
	if ( $search.length && $listWrap.length ) {
		$search.prependTo( $listWrap );
		$search.find('#tag-search-input').attr( 'placeholder', $search.find('#search-submit').val() );
	}
	$('body').addClass('wps-logo-terms-ready');

	// On a small screen the taxonomies are a menu under the picker.
	const $switch = $taxbar.find('.wps-ui-taxbar__switch');
	const $picker = $switch.find('.wps-ui-taxbar__picker');

	function setSwitchOpen( open ) {
		$switch.toggleClass( 'is-open', open );
		$picker.attr( 'aria-expanded', open ? 'true' : 'false' );
	}

	$picker.on('click', function( e ) {
		e.stopPropagation();
		setSwitchOpen( ! $switch.hasClass('is-open') );
	});

	$(document).on('click', function( e ) {
		if ( ! $( e.target ).closest( $switch ).length ) setSwitchOpen( false );
	}).on('keydown', function( e ) {
		if ( e.key === 'Escape' && $switch.hasClass('is-open') ) {
			setSwitchOpen( false );
			$picker.trigger('focus');
		}
	});

	const $form = $('#wps-logo--taxonomy-settings-form');

	if ( ! $form.length ) return;

	const $state = $form.find('.wps-ui-taxbar__state');

	function update_field_visibility() {
		const taxOn = $('#wps-logo--enable_taxonomy').is(':checked');
		const archiveOn = $('#wps-logo--enable_tax_archive').is(':checked');
		$form.toggleClass( 'is-tax-off', ! taxOn ).toggleClass( 'is-archive-off', ! archiveOn );
		$('#wps-logo--enable_taxonomy').closest('.wps-ui-switch').toggleClass( 'is-on', taxOn );
		$('#wps-logo--enable_tax_archive').closest('.wps-ui-switch').toggleClass( 'is-on', archiveOn );
	}

	update_field_visibility();

	// The settings are open only when asked for; the choice is kept.
	const $toggle = $form.find('[data-action="toggle-taxonomy-settings"]');
	const storeKey = 'wps_logo_taxonomy_settings_open';

	function setOpen( open, save ) {
		$form.toggleClass( 'is-open', open );
		$toggle.attr( 'aria-expanded', open ? 'true' : 'false' );
		if ( save ) {
			try { window.localStorage.setItem( storeKey, open ? '1' : '0' ); } catch ( err ) { /* Not kept. */ }
		}
	}

	if ( ! $form.data('keep-open') ) {
		let stored = null;
		try { stored = window.localStorage.getItem( storeKey ); } catch ( err ) { /* Not kept. */ }
		setOpen( stored === '1', false );
	}

	$toggle.on('click', function( e ) {
		e.stopPropagation();
		setOpen( ! $form.hasClass('is-open'), true );
	});

	// A closed bar opens on a click anywhere on it; only the Settings button closes it.
	$form.find('.wps-ui-taxbar__bar').on('click', function( e ) {
		if ( $form.hasClass('is-open') || $( e.target ).closest('a, button, input, label').length ) return;
		setOpen( true, true );
	});

	$('#wps-logo--enable_taxonomy, #wps-logo--enable_tax_archive').on('change', update_field_visibility);

	$form.on('input change', function() {
		$state.addClass('is-dirty').text( $form.data( 'dirty-text' ) );
	});

	$form.on('submit', function(e) {
		e.preventDefault();
		const $button = $form.find('[data-action="save-taxonomy"]').prop( 'disabled', true );
		const data = {
			action: 'wpspeedo_logo_ajax_handler',
			route: 'save_taxonomy_settings',
			taxonomy: $form.data( 'taxonomy' ),
			_wpnonce: $form.data( 'nonce' ),
			settings: $(this).serializeArray()
		};
		$.post(window.ajaxurl, data, function(response) {
			if ( response.success && response.data.tax_page_url ) {
				window.location.href = response.data.tax_page_url;
			} else {
				$button.prop( 'disabled', false );
			}
		}).fail(function() {
			$button.prop( 'disabled', false );
		});
	});
});
