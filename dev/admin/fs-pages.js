/**
 * The Freemius screens in the look of the plugin (see includes/admin/freemius-pages.php).
 *
 * Account: reads the page Freemius printed and draws our cards from it. Every
 * button of ours presses the Freemius control it stands for, so the work is
 * still done by Freemius. A control this script does not know is listed under
 * "More actions", so none can go missing. If anything here fails, the Freemius
 * page is shown as it is.
 *
 * Upgrade: reads the same pricing data as the Freemius pricing app and sends
 * the visitor to the Freemius checkout.
 */
import { initUpgrade } from './fs-pages/upgrade';
import { esc, fmt, el, openModal } from './fs-pages/util';

( function () {

	const data = window._wps_logo_fs_pages;
	if ( ! data ) return;

	const start = () => {
		if ( data.page === 'account' ) initAccount( data );
		if ( data.page === 'upgrade' ) initUpgrade( data );
	};

	// After the scripts Freemius printed in the page have bound their handlers.
	if ( window.jQuery ) window.jQuery( start );
	else if ( document.readyState === 'loading' ) document.addEventListener( 'DOMContentLoaded', start );
	else start();

	/* ------------------------------------------------------------------ */

	function initAccount( data ) {

		const root = document.getElementById( 'wps-logo-fs-account' );
		const original = document.getElementById( 'wps-logo-fs-original' );
		const details = original && original.querySelector( '#fs_account_details' );

		// The Freemius page waits out of sight (see Freemius_Pages::account()); from here on it may show.
		const reveal = () => original && original.classList.remove( 'is-pending' );

		// Markup we do not know: leave the Freemius page as it is.
		if ( ! root || ! details ) return reveal();

		try {
			buildAccount( data, root, original, details );
			root.hidden = false;
			document.body.classList.add( 'wps-logo-fs-ready' );
			reveal();
		} catch ( error ) {
			root.remove();
			document.body.classList.remove( 'wps-logo-fs-ready' );
			original.querySelectorAll( '.wps-logo-fs-replaced' ).forEach( ( node ) => node.classList.remove( 'wps-logo-fs-replaced' ) );
			reveal();
			if ( window.console ) window.console.error( '[WPS Logo] Account screen: showing the Freemius view.', error );
		}
	}

	const CONTROLS = 'a, button, input[type="submit"], input[type="button"], input[type="checkbox"]';

	/**
	 * What a Freemius control does, from its own markup.
	 */
	function kindOf( node ) {

		const form = node.closest( 'form' );
		const field = form ? form.querySelector( 'input[name="fs_action"]' ) : null;
		const action = field ? field.value : '';
		const href = node.getAttribute( 'href' ) || '';

		if ( node.matches( '.fs-toggle-beta-mode' ) ) return 'beta';
		if ( node.matches( '.fs-toggle-visibility' ) ) return 'show';
		if ( node.matches( '.activate-license-trigger' ) ) return 'license';
		if ( node.matches( '.fs-activate-license' ) ) return 'activate_plan';
		if ( node.matches( '.debug-license-trigger' ) ) return 'debug';
		if ( node.id === 'fs_change_user' ) return 'change_user';
		if ( /^fs_disconnect_button/.test( node.id ) ) return 'disconnect';
		if ( node.matches( '.fs-deactivate-license' ) ) return 'deactivate';
		if ( node.matches( '.fs-cancel-trial' ) ) return 'cancel_trial';
		if ( node.matches( '.fs-upgrade' ) ) return 'upgrade';
		if ( node.matches( '.fs-change-plan' ) ) return 'change_plan';
		if ( action === 'downgrade_account' ) return 'cancel_sub';
		if ( /_sync_license$/.test( action ) && ( node.tagName === 'A' || node.type === 'submit' ) ) return 'sync';
		if ( action === 'verify_email' ) return 'verify_email';
		if ( action === 'update_user_name' ) return 'edit_name';
		if ( action === 'update_email' ) return 'edit_email';
		if ( href === '#fs_billing' ) return 'billing';
		if ( node.tagName === 'A' && /dashicons-grid-view/.test( node.innerHTML ) ) return 'change_plan';
		if ( node.tagName === 'A' && href && href !== '#' && node.closest( '.fs-field-version' ) ) return 'download';

		return 'other';
	}

	function labelOf( node ) {
		const text = ( node.tagName === 'INPUT' && node.type !== 'checkbox' ) ? node.value : ( node.closest( 'label' ) && node.type === 'checkbox' ? node.closest( 'label' ).textContent : node.textContent );
		return ( text || '' ).replace( /\s+/g, ' ' ).trim();
	}

	function controlsIn( scope ) {
		return Array.from( scope.querySelectorAll( CONTROLS ) )
			.filter( ( node ) => ! node.closest( '.fs-modal' ) && node.getAttribute( 'tabindex' ) !== '-1' )
			.map( ( node ) => ( { node, kind: kindOf( node ), label: labelOf( node ), used: false } ) )
			.filter( ( control ) => control.label || control.kind !== 'other' );
	}

	function buildAccount( data, root, original, details ) {

		const t = data.i18n;
		const box = details.closest( '.postbox' ) || details.parentNode;
		const head = box.querySelector( '.fs-header-actions' );

		/* ----- Read the Freemius page ----- */

		const rows = {};
		const order = [];

		details.querySelectorAll( 'tr' ).forEach( ( tr ) => {
			const match = tr.className.match( /fs-field-([\w-]+)/ );
			if ( ! match || tr.children.length < 2 ) return;

			const cell = tr.children[ 1 ];
			const code = cell.querySelector( 'code' );
			const secret = cell.querySelector( 'input[type="text"][readonly]' );

			rows[ match[ 1 ] ] = {
				id: match[ 1 ],
				label: tr.children[ 0 ].textContent.replace( /\s+/g, ' ' ).trim().replace( /:$/, '' ),
				value: code ? code.textContent.trim() : '',
				secret: secret ? secret.value : '',
				tags: Array.from( cell.querySelectorAll( 'label.fs-tag' ) ).map( ( tag ) => ( {
					text: tag.textContent.trim(),
					tone: /fs-success/.test( tag.className ) ? 'success' : ( /fs-error/.test( tag.className ) ? 'danger' : 'warn' ),
				} ) ),
				controls: controlsIn( tr ),
			};
			order.push( match[ 1 ] );
		} );

		const headControls = head ? controlsIn( head ) : [];
		const all = headControls.concat( ...order.map( ( id ) => rows[ id ].controls ) );

		const find = ( kind, list ) => ( list || all ).find( ( control ) => control.kind === kind && ! control.used );
		const row = ( id ) => rows[ id ] || null;

		// One of ours stands for every Freemius control of that kind with that label.
		const take = ( control ) => {
			if ( ! control ) return null;
			all.forEach( ( other ) => {
				if ( other.kind === control.kind && ( other.label === control.label || [ 'sync', 'upgrade', 'change_plan', 'billing' ].indexOf( control.kind ) > -1 ) ) other.used = true;
			} );
			control.used = true;
			return control;
		};

		/* ----- Pressing a Freemius control ----- */

		const press = ( control ) => {
			if ( [ 'cancel_sub', 'cancel_trial', 'deactivate' ].indexOf( control.kind ) > -1 ) {
				return confirmLeave( control );
			}
			if ( control.kind === 'edit_name' ) return editField( control, 'fs_user_name_', row( 'user_name' ), t.edit_name );
			if ( control.kind === 'edit_email' && ! document.querySelector( '.fs-modal-email-address-update' ) ) {
				return editField( control, 'fs_email_', row( 'email' ), t.edit_email, 'email' );
			}
			if ( control.kind === 'disconnect' ) return confirmDisconnect( control );
			control.node.click();
		};

		// Disconnect: what the connection is, then the warning of Freemius itself, in our dialog.
		// Confirming does what the Yes button of Freemius does: it sends the form of the button.
		function confirmDisconnect( control ) {
			const theirs = document.getElementById( 'fs_modal_delete_site' );
			const form = control.node.closest( 'form' );
			if ( ! theirs || ! form ) return control.node.click();

			const body = theirs.querySelector( '.fs-modal-body' );
			const yes = theirs.querySelector( '.fs-modal-footer .button-primary' );
			const no = theirs.querySelector( '.fs-modal-footer .button-close' );

			openModal( {
				title: control.label,
				close: t.close,
				body: '<p class="wps-logo-fs__lead">' + esc( t.data_text ) + '</p><div class="wps-logo-fs__panel wps-logo-fs__panel--stops wps-logo-fs__panel--text">' + ( body ? body.innerHTML : '' ) + '</div>',
				actions: [
					{ label: no ? no.textContent.trim() : t.close, classes: 'wps-ui-btn--primary', autofocus: true },
					{ label: yes ? yes.textContent.trim() : control.label, classes: 'wps-ui-btn--danger', run: () => window.HTMLFormElement.prototype.submit.call( form ) },
				],
			} );
		}

		const button = ( control, classes, label, icon ) => {
			if ( ! control ) return null;
			take( control );

			const href = control.node.tagName === 'A' ? ( control.node.getAttribute( 'href' ) || '' ) : '';
			const text = label || control.label;

			if ( href && href.charAt( 0 ) !== '#' && ! control.node.getAttribute( 'onclick' ) ) {
				const link = el( 'a', { class: 'wps-ui-btn ' + ( classes || '' ), href }, ( icon || '' ) + esc( text ) );
				if ( control.node.target ) {
					link.target = control.node.target;
					link.rel = 'noopener noreferrer';
				}
				return link;
			}

			if ( control.kind === 'billing' ) {
				return el( 'a', { class: 'wps-ui-btn ' + ( classes || '' ), href: '#fs_billing' }, ( icon || '' ) + esc( text ) );
			}

			const node = el( 'button', { type: 'button', class: 'wps-ui-btn ' + ( classes || '' ) }, ( icon || '' ) + esc( text ) );
			node.addEventListener( 'click', () => press( control ) );
			return node;
		};

		const append = ( parent, ...children ) => {
			children.forEach( ( child ) => child && parent.appendChild( child ) );
			return parent;
		};

		const tagsHtml = ( tags ) => ( tags || [] ).map( ( tag ) => '<span class="wps-logo-fs__tag wps-logo-fs__tag--' + tag.tone + '">' + esc( tag.text ) + '</span>' ).join( '' );

		/* ----- Before you cancel ----- */

		function confirmLeave( control ) {

			const usage = data.usage || {};
			const list = ( items ) => '<ul>' + items.filter( Boolean ).map( ( item ) => '<li>' + item + '</li>' ).join( '' ) + '</ul>';
			const proShortcodes = usage.pro_shortcodes > 0 ? fmt( esc( t.stop_shortcodes ), '<strong>' + usage.pro_shortcodes + '</strong>' ) : '';
			const alt = ( title, sub, href ) => href ? '<a class="wps-logo-fs__alt" href="' + esc( href ) + '"><span><strong>' + esc( title ) + '</strong><br>' + esc( sub ) + '</span><span aria-hidden="true">&rarr;</span></a>' : '';

			let view;

			if ( control.kind === 'cancel_sub' ) {
				const until = data.expires_on || data.renews_on;
				view = {
					title: t.m_sub_title,
					lead: until ? fmt( t.m_sub_lead, until ) : t.m_sub_lead_plain,
					stops: [ esc( t.stop_updates ), data.blocks ? esc( t.stop_features ) : '', proShortcodes, esc( t.stop_price ) ],
					keeps: [ esc( t.keep_content ), esc( t.keep_paid_until ), esc( t.keep_free ) ],
					alts: alt( t.alt_plan, t.alt_plan_sub, all.some( ( other ) => other.kind === 'change_plan' ) ? data.urls.upgrade : '' ) + alt( t.alt_support, t.alt_support_sub, data.urls.contact || data.urls.help ),
					keep: t.keep_sub,
				};
			} else if ( control.kind === 'cancel_trial' ) {
				view = {
					title: data.trial_days > 0 ? fmt( t.m_trial_title, data.trial_days ) : t.m_trial_title_plain,
					lead: t.m_trial_lead,
					stops: [ esc( t.stop_features_now ), proShortcodes, esc( t.stop_trial_once ) ],
					keeps: [ esc( t.keep_content ), esc( t.keep_free ), esc( t.keep_no_charge ) ],
					alts: alt( t.alt_support, t.alt_support_sub, data.urls.contact || data.urls.help ),
					keep: t.keep_trial,
				};
			} else {
				view = {
					title: t.deactivate,
					lead: t.deactivate_note,
					stops: [ esc( t.stop_features_now ), proShortcodes, esc( t.stop_auto_update ) ],
					keeps: [ esc( t.keep_license_free ), esc( t.keep_content ), esc( t.keep_subscription ) ],
					alts: all.some( ( other ) => other.kind === 'cancel_sub' ) ? '<p class="wps-logo-fs__alt wps-logo-fs__alt--note"><span><strong>' + esc( t.alt_not_cancel ) + '</strong><br>' + esc( t.alt_not_cancel_sub ) + '</span></p>' : '',
					keep: t.keep_license,
				};
			}

			const body = '<p class="wps-logo-fs__lead">' + esc( view.lead ) + '</p>'
				+ '<div class="wps-logo-fs__panel wps-logo-fs__panel--stops"><strong>' + esc( t.stops ) + '</strong>' + list( view.stops ) + '</div>'
				+ '<div class="wps-logo-fs__panel wps-logo-fs__panel--keeps"><strong>' + esc( t.keeps ) + '</strong>' + list( view.keeps ) + '</div>'
				+ ( view.alts ? '<div class="wps-logo-fs__alts"><strong>' + esc( t.other ) + '</strong>' + view.alts + '</div>' : '' )
				+ '<p class="wps-logo-fs__fine">' + esc( t.next_step ) + '</p>';

			openModal( {
				title: view.title,
				body,
				close: t.close,
				actions: [
					{ label: view.keep, classes: 'wps-ui-btn--primary', autofocus: true },
					// The same size and one click away: we show what changes, we do not hide the way out.
					{ label: control.kind === 'cancel_sub' ? t.continue_cancel : control.label, classes: 'wps-ui-btn--danger', run: () => control.node.click() },
				],
			} );
		}

		/* ----- Editing the name or the email ----- */

		function editField( control, prefix, source, title, type ) {

			const form = control.node.closest( 'form' );
			const field = form && form.querySelector( 'input[name^="' + prefix + '"]' );

			// Not the form we know: let Freemius ask in its own way.
			if ( ! field ) return control.node.click();

			// Where the email dialog of Freemius opens, near the top: the two sit in the same place.
			const modal = openModal( {
				title,
				top: true,
				body: '<label class="wps-logo-fs__field"><span>' + esc( source ? source.label : title ) + '</span><input class="wps-ui-input" type="' + ( type || 'text' ) + '" value="' + esc( source ? source.value : '' ) + '" data-wps-ui-autofocus></label>',
				close: t.close,
				actions: [
					{ label: t.close },
					{
						label: t.save,
						classes: 'wps-ui-btn--primary',
						run: () => {
							const value = modal.querySelector( 'input' ).value.trim();
							if ( ! value ) return false;
							field.value = value;
							HTMLFormElement.prototype.submit.call( form );
						},
					},
				],
			} );

			// Save is for a new value only.
			const input = modal.querySelector( 'input' );
			const save = modal.querySelector( '.wps-ui-modal__foot .wps-ui-btn--primary' );
			const start = input.value.trim();
			const check = () => {
				const value = input.value.trim();
				save.disabled = ! value || value === start || ( type === 'email' && ! input.checkValidity() );
			};
			input.addEventListener( 'input', check );
			check();
		}

		/* ----- Draw ----- */

		const page = el( 'div', { class: 'wps-logo-fs__page' } );

		// Heading
		const headActions = el( 'div', { class: 'wps-logo-fs__head-actions' } );
		const svg = ( paths ) => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + paths + '</svg>';

		// Deactivate, then Sync: what it does is in the dialog that opens before anything happens.
		append( headActions,
			button( find( 'deactivate' ), 'wps-ui-btn--danger', '', svg( '<path d="M12 3v9"/><path d="M6.4 7.2a8 8 0 1 0 11.2 0"/>' ) ),
			button( find( 'sync', headControls ) || find( 'sync' ), '', '', svg( '<path d="M20 11a8 8 0 0 0-14.3-4.6L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.6L20 16"/><path d="M20 20v-4h-4"/>' ) ),
			button( find( 'billing' ) )
		);

		page.appendChild( append(
			el( 'div', { class: 'wps-logo-fs__head' } ),
			el( 'div', {}, '<h1 class="wps-logo-fs__title">' + esc( t.account ) + '</h1><p class="wps-logo-fs__sub">' + esc( t.account_sub ) + '</p>' ),
			headActions
		) );

		const cols = el( 'div', { class: 'wps-logo-fs__cols' } );
		const main = el( 'div', { class: 'wps-logo-fs__main' } );
		const side = el( 'aside', { class: 'wps-logo-fs__side' } );
		page.appendChild( append( cols, main, side ) );

		/* License card */

		const plan = row( 'plan' );
		const bundle = row( 'bundle_plan' );
		const key = row( 'license_key' );
		const version = row( 'version' );
		const beta = row( 'beta_program' );

		const card = el( 'section', { class: 'wps-logo-fs__card wps-logo-fs__card--license' } );

		const planBadge = plan && plan.value
			? '<span class="wps-ui-badge ' + ( data.can_use_pro || data.is_paying || data.is_trial ? 'wps-ui-badge--pro' : '' ) + '">' + esc( plan.value ) + '</span>'
			: '';

		card.appendChild( el( 'div', { class: 'wps-logo-fs__card-head' },
			'<div><h2 class="wps-logo-fs__h2">' + esc( data.title ) + '</h2>'
			+ '<p class="wps-logo-fs__meta">' + planBadge + tagsHtml( plan && plan.tags ) + '</p></div>'
		) );

		const lines = el( 'dl', { class: 'wps-logo-fs__lines' } );

		const line = ( label, content ) => {
			const dd = el( 'dd' );
			( Array.isArray( content ) ? content : [ content ] ).forEach( ( part ) => {
				if ( typeof part === 'string' ) dd.insertAdjacentHTML( 'beforeend', part );
				else if ( part ) dd.appendChild( part );
			} );
			lines.appendChild( el( 'dt', {}, esc( label ) ) );
			lines.appendChild( dd );
			return dd;
		};

		// A masked key with Show and Copy; Show is there only where Freemius offers it.
		const secretLine = ( item ) => {
			const code = el( 'code', { class: 'wps-logo-fs__code' }, esc( item.value ) );
			const parts = [ code ];
			const show = find( 'show', item.controls );

			if ( show && item.secret ) {
				take( show );
				let open = false;
				const toggle = el( 'button', { type: 'button', class: 'wps-ui-btn wps-ui-btn--sm' }, esc( t.show ) );
				toggle.addEventListener( 'click', () => {
					open = ! open;
					code.textContent = open ? item.secret : item.value;
					toggle.textContent = open ? t.hide : t.show;
				} );

				const copy = el( 'button', { type: 'button', class: 'wps-ui-btn wps-ui-btn--sm' }, esc( t.copy ) );
				copy.addEventListener( 'click', () => {
					const done = () => {
						copy.textContent = t.copied;
						window.setTimeout( () => { copy.textContent = t.copy; }, 1600 );
					};
					if ( navigator.clipboard && window.isSecureContext ) navigator.clipboard.writeText( item.secret ).then( done );
					else {
						const input = el( 'input', { value: item.secret } );
						document.body.appendChild( input );
						input.select();
						document.execCommand( 'copy' );
						input.remove();
						done();
					}
				} );
				parts.push( toggle, copy );
			}
			return parts;
		};

		const rest = ( item, classes ) => item.controls.filter( ( control ) => ! control.used && control.kind !== 'show' ).map( ( control ) => button( control, classes || 'wps-ui-btn--sm' ) );

		if ( bundle ) line( bundle.label, [ '<strong>' + esc( bundle.value ) + '</strong>' + tagsHtml( bundle.tags ) ] );

		if ( key ) line( key.label, secretLine( key ).concat( rest( key ) ) );

		if ( version ) {
			line( version.label, [ '<span class="wps-logo-fs__value">' + esc( version.value ) + '</span>' + tagsHtml( version.tags ) ].concat( rest( version, 'wps-ui-btn--sm wps-ui-btn--primary' ) ) );
		}

		if ( beta ) {
			const control = find( 'beta', beta.controls );
			if ( control ) {
				take( control );
				const input = el( 'input', { type: 'checkbox' } );
				input.checked = control.node.checked;
				const sync = () => {
					input.checked = control.node.checked;
					input.disabled = control.node.disabled;
				};
				input.addEventListener( 'change', () => {
					control.node.click();
					sync();
					[ 400, 1500, 4000, 8000 ].forEach( ( wait ) => window.setTimeout( sync, wait ) );
				} );
				const label = el( 'label', { class: 'wps-logo-fs__check' } );
				label.appendChild( input );
				label.insertAdjacentHTML( 'beforeend', ' <span>' + esc( control.label ) + '</span>' );
				line( t.beta, label );
			}
		}

		if ( lines.children.length ) card.appendChild( lines );

		// What Pro does on this site.
		let usageCard = null;

		// Only when a showcase really uses Pro: the card is there to show what Pro does on this site.
		if ( data.usage && parseInt( data.usage.pro_shortcodes, 10 ) > 0 && ( data.can_use_pro || data.is_paying || data.is_trial ) ) {
			const total = Math.max( 0, parseInt( data.usage.shortcodes, 10 ) || 0 );
			const withPro = Math.min( total, parseInt( data.usage.pro_shortcodes, 10 ) || 0 );
			const share = total ? Math.round( ( withPro / total ) * 100 ) : 0;

			// A card of its own, under the license card.
			usageCard = el( 'section', { class: 'wps-logo-fs__card wps-logo-fs__card--usage' },
				'<h2 class="wps-logo-fs__h2">' + esc( t.usage_title ) + '</h2>'
				+ '<div class="wps-logo-fs__usage"><div class="wps-logo-fs__stat"><span class="wps-logo-fs__stat-ico wps-logo-fs__stat-ico--pro"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 13.5l1.2 2.6 2.8.3-2.1 1.9.6 2.7-2.5-1.4-2.5 1.4.6-2.7-2.1-1.9 2.8-.3z"/></svg></span>'
				+ '<div><span class="wps-logo-fs__stat-num">' + fmt( esc( t.usage_of ), '<b>' + withPro + '</b>', total ) + '</span>'
				+ '<span class="wps-logo-fs__stat-label">' + esc( t.usage_shortcodes ) + '</span>'
				+ '<span class="wps-logo-fs__meter" aria-hidden="true"><i style="width:' + share + '%"></i></span></div></div>'
				+ '<div class="wps-logo-fs__stat"><span class="wps-logo-fs__stat-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/></svg></span>'
				+ '<div><span class="wps-logo-fs__stat-num"><b>' + ( parseInt( data.usage.logos, 10 ) || 0 ) + '</b></span>'
				+ '<span class="wps-logo-fs__stat-label">' + esc( t.usage_logos ) + '</span></div></div></div>'
			);
		}

		// Everyday actions: what Freemius puts next to the plan, then Change plan.
		const actions = el( 'div', { class: 'wps-logo-fs__actions' } );
		const planControls = plan ? plan.controls : [];
		const hasUpgrade = all.some( ( control ) => control.kind === 'upgrade' );

		append( actions,
			button( find( 'activate_plan', planControls ), 'wps-ui-btn--primary' ),
			button( find( 'upgrade', planControls ), 'wps-ui-btn--flame' ),
			button( find( 'license', planControls ), hasUpgrade || data.is_paying ? '' : 'wps-ui-btn--primary' ),
			button( find( 'change_plan' ) )
		);
		planControls.filter( ( control ) => ! control.used && [ 'sync' ].indexOf( control.kind ) === -1 ).forEach( ( control ) => actions.appendChild( button( control ) ) );

		// Disconnect sits at the far end of the same row; its explanation is in the dialog it opens.
		const disconnect = button( find( 'disconnect' ), 'wps-ui-btn--danger wps-logo-fs__disconnect' );
		if ( disconnect ) actions.appendChild( disconnect );

		if ( actions.children.length ) card.appendChild( actions );

		// Cancelling a subscription or a trial: always in sight, in a red zone, each with what it does.
		const leave = [
			[ find( 'cancel_sub' ), t.cancel_sub, ( data.expires_on || data.renews_on ) ? fmt( t.cancel_sub_note, data.expires_on || data.renews_on ) : t.cancel_sub_plain ],
			[ find( 'cancel_trial' ), t.cancel_trial, t.cancel_trial_note ],
		].filter( ( item ) => item[ 0 ] );

		if ( leave.length ) {
			const fold = el( 'div', { class: 'wps-logo-fs__danger' }, '<h3 class="wps-logo-fs__danger-title">' + esc( t.danger ) + '</h3>' );
			const grid = el( 'div', { class: 'wps-logo-fs__danger-grid' } );
			leave.forEach( ( item ) => {
				const part = el( 'div', {}, '<strong>' + esc( item[ 1 ] ) + '</strong><span>' + esc( item[ 2 ] ) + '</span>' );
				part.appendChild( button( item[ 0 ], 'wps-ui-btn--sm wps-ui-btn--danger' ) );
				grid.appendChild( part );
			} );
			fold.appendChild( grid );
			card.appendChild( fold );
		}

		main.appendChild( card );
		if ( usageCard ) main.appendChild( usageCard );

		/* Profile card */

		const name = row( 'user_name' );
		const email = row( 'email' );

		if ( name || email ) {
			const profile = el( 'section', { class: 'wps-logo-fs__card' }, '<h2 class="wps-logo-fs__h2">' + esc( t.profile ) + '</h2>' );
			[ name, email ].filter( Boolean ).forEach( ( item ) => {
				const part = el( 'div', { class: 'wps-logo-fs__person' },
					'<div><span class="wps-logo-fs__small">' + esc( item.label ) + '</span><strong>' + esc( item.value ) + '</strong>' + tagsHtml( item.tags ) + '</div>' );
				const buttons = el( 'div', { class: 'wps-logo-fs__person-actions' } );
				item.controls.forEach( ( control ) => buttons.appendChild( button( control, 'wps-ui-btn--sm' ) ) );
				if ( buttons.children.length ) part.appendChild( buttons );
				profile.appendChild( part );
			} );
			side.appendChild( profile );
		}

		/* Technical details: every other row Freemius printed. */

		const known = [ 'plan', 'bundle_plan', 'license_key', 'version', 'beta_program', 'user_name', 'email' ];
		const technical = order.filter( ( id ) => known.indexOf( id ) === -1 );
		const debug = find( 'debug' );

		if ( technical.length || debug ) {
			const fold = el( 'details', { class: 'wps-logo-fs__card wps-logo-fs__fold' },
				'<summary><span><span class="wps-logo-fs__h2">' + esc( t.technical ) + '</span><span class="wps-logo-fs__small">' + esc( t.technical_sub ) + '</span></span>'
				+ '<svg class="wps-logo-fs__chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></summary>' );
			const list = el( 'dl', { class: 'wps-logo-fs__lines' } );

			technical.forEach( ( id ) => {
				const item = rows[ id ];
				const dd = el( 'dd' );
				const parts = item.secret || find( 'show', item.controls ) ? secretLine( item ) : [ el( 'code', { class: 'wps-logo-fs__code' }, esc( item.value ) ) ];
				parts.concat( rest( item ) ).forEach( ( part ) => part && dd.appendChild( part ) );
				if ( item.tags.length ) dd.insertAdjacentHTML( 'beforeend', tagsHtml( item.tags ) );
				list.appendChild( el( 'dt', {}, esc( item.label ) ) );
				list.appendChild( dd );
			} );

			fold.appendChild( list );
			if ( debug ) fold.appendChild( append( el( 'div', { class: 'wps-logo-fs__actions' } ), button( debug, 'wps-ui-btn--sm' ) ) );
			main.appendChild( fold );
		}

		/* Side cards */

		if ( data.urls.portal ) {
			side.appendChild( el( 'section', { class: 'wps-logo-fs__card' },
				'<h2 class="wps-logo-fs__h2">' + esc( t.portal_title ) + '</h2><p>' + esc( t.portal_text ) + '</p>'
				+ '<a class="wps-ui-btn wps-ui-btn--sm" href="' + esc( data.urls.portal ) + '" target="_blank" rel="noopener noreferrer">' + esc( t.portal_link ) + ' &nearr;</a>' ) );
		}

		side.appendChild( el( 'section', { class: 'wps-logo-fs__card' },
			'<h2 class="wps-logo-fs__h2">' + esc( t.help_title ) + '</h2><p>' + esc( t.help_text ) + '</p>'
			+ '<div class="wps-logo-fs__actions wps-logo-fs__actions--plain">'
			+ '<a class="wps-ui-btn wps-ui-btn--sm" href="' + esc( data.urls.help ) + '">' + esc( t.help_link ) + '</a>'
			+ ( data.urls.contact ? '<a class="wps-ui-btn wps-ui-btn--sm" href="' + esc( data.urls.contact ) + '">' + esc( t.contact_link ) + '</a>' : '' )
			+ '</div>' ) );

		/* Whatever is left: a Freemius control we have no place for is still offered. */

		const left = all.filter( ( control ) => ! control.used && control.kind !== 'show' );

		if ( left.length ) {
			const more = el( 'section', { class: 'wps-logo-fs__card' }, '<h2 class="wps-logo-fs__h2">' + esc( t.more ) + '</h2>' );
			const list = el( 'div', { class: 'wps-logo-fs__actions wps-logo-fs__actions--plain' } );
			left.forEach( ( control ) => {
				if ( control.used ) return;
				list.appendChild( button( control, 'wps-ui-btn--sm' ) );
			} );
			more.appendChild( list );
			main.appendChild( more );
		}

		page.appendChild( el( 'p', { class: 'wps-logo-fs__foot' }, '<a href="' + esc( data.urls.classic ) + '">' + esc( t.classic ) + '</a>' ) );

		root.appendChild( page );

		// The Freemius box we rebuilt goes out of sight; the others (sites, add-ons, billing, payments) stay, in our look.
		box.classList.add( 'wps-logo-fs-replaced' );
		const tabs = original.querySelector( '.nav-tab-wrapper' );
		if ( tabs ) tabs.classList.add( 'wps-logo-fs-replaced' );
	}
}() );
