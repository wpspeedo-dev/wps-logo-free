/**
 * The Upgrade screen: plans and prices from Freemius, in our look.
 *
 * Two readings of the same screen. trial: the visitor came for the trial and
 * the site may still have one, so every heading and button speaks of the trial.
 * buy: everything else; a small trial link stays while a trial is possible.
 * A site on a trial or with a license sees its own state instead.
 */
import { esc, fmt } from './util';
import { preview, heroPreview } from './previews';

const ICONS = {
	clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
	lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
	chat: '<path d="M4 5h16v11H9l-5 4V5z"/>',
	calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9.5 14l2 2 3.5-3.5"/>',
};

const icon = ( name ) => '<span class="wps-logo-fs__ico wps-logo-fs__ico--' + name + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICONS[ name ] + '</svg></span>';

const STARS = '<span class="wps-logo-fs__stars" aria-hidden="true">★★★★★</span>';

// Text of a string that may hold HTML, without running or loading anything in it.
const plain = ( html ) => ( new window.DOMParser().parseFromString( String( html || '' ), 'text/html' ).body.textContent || '' ).replace( /\s+/g, ' ' ).trim();

const CYCLES = { monthly: 'monthly_price', annual: 'annual_price', lifetime: 'lifetime_price' };

export function initUpgrade( data ) {

	const root = document.getElementById( 'wps-logo-fs-upgrade' );
	if ( ! root ) return;

	const t = data.i18n;
	const state = { cycle: data.cycle, currency: data.currency, pricing: null };

	const fail = () => {
		root.innerHTML = '<div class="wps-logo-fs__page"><section class="wps-logo-fs__card wps-logo-fs__error">'
			+ '<h1 class="wps-logo-fs__h2">' + esc( t.error_title ) + '</h1><p>' + esc( t.error_text ) + '</p>'
			+ '<div class="wps-logo-fs__actions wps-logo-fs__actions--plain">'
			+ '<button type="button" class="wps-ui-btn" data-retry>' + esc( t.retry ) + '</button>'
			+ '<a class="wps-ui-btn wps-ui-btn--primary" href="' + esc( data.urls.pricing ) + '" target="_blank" rel="noopener noreferrer">' + esc( t.see_site ) + ' &nearr;</a>'
			+ '</div></section>'
			+ '<p class="wps-logo-fs__foot"><a href="' + esc( data.urls.classic ) + '">' + esc( t.classic ) + '</a></p></div>';
		root.querySelector( '[data-retry]' ).addEventListener( 'click', load );
	};

	function load() {
		root.innerHTML = '<p class="wps-logo-fs__loading">…</p>';

		const query = Object.keys( data.request ).map( ( key ) => encodeURIComponent( key ) + '=' + encodeURIComponent( data.request[ key ] ) ).join( '&' );

		window.fetch( data.ajax_url + '?' + query + ( data.mode === 'trial' ? '&trial=true' : '' ), { credentials: 'same-origin' } )
			.then( ( response ) => response.json() )
			.then( ( answer ) => {
				if ( ! answer || ! answer.success || ! answer.data || ! Array.isArray( answer.data.plans ) ) throw new Error( 'pricing' );
				state.pricing = answer.data;
				if ( ! packages().length ) throw new Error( 'plans' );
				draw();
			} )
			.catch( fail );
	}

	/* ----- Data ----- */

	const paidPlans = () => state.pricing.plans.filter( ( plan ) => ! plan.is_hidden && Array.isArray( plan.pricing ) && plan.pricing.length );

	const currencies = () => {
		const list = [];
		paidPlans().forEach( ( plan ) => plan.pricing.forEach( ( price ) => {
			if ( ! price.is_hidden && list.indexOf( price.currency ) === -1 ) list.push( price.currency );
		} ) );
		return list;
	};

	const cycles = () => Object.keys( CYCLES ).filter( ( cycle ) => paidPlans().some( ( plan ) => plan.pricing.some( ( price ) => ! price.is_hidden && price[ CYCLES[ cycle ] ] !== null && price[ CYCLES[ cycle ] ] !== undefined ) ) );

	// One card for each number of sites of each paid plan.
	function packages() {
		const plans = paidPlans();
		const list = [];

		plans.forEach( ( plan ) => {
			plan.pricing
				.filter( ( price ) => ! price.is_hidden && price.currency === state.currency && price[ CYCLES[ state.cycle ] ] !== null && price[ CYCLES[ state.cycle ] ] !== undefined )
				.sort( ( a, b ) => ( a.licenses || Infinity ) - ( b.licenses || Infinity ) )
				.forEach( ( price ) => list.push( { plan, price, single: plans.length === 1 } ) );
		} );

		return list;
	}

	const money = ( amount ) => {
		const digits = Math.round( amount * 100 ) % 100 === 0 ? 0 : 2;
		try {
			return new Intl.NumberFormat( undefined, { style: 'currency', currency: state.currency.toUpperCase(), minimumFractionDigits: digits, maximumFractionDigits: digits } ).format( amount );
		} catch {
			return state.currency.toUpperCase() + ' ' + amount.toFixed( digits );
		}
	};

	const checkout = ( item, trial, cycle ) => {
		// The same parameters the pricing screen of Freemius sends.
		const params = {
			plan_id: item.plan.id,
			plan_name: item.plan.name,
			pricing_id: item.price.id,
			currency: state.currency,
		};
		if ( item.price.licenses ) params.licenses = item.price.licenses;
		if ( trial ) params.trial = 'true';

		return data.checkout_url.replace( '__CYCLE__', encodeURIComponent( cycle || state.cycle ) ) + '&' + Object.keys( params ).map( ( key ) => key + '=' + encodeURIComponent( params[ key ] ) ).join( '&' );
	};

	/* ----- Draw ----- */

	function draw() {

		if ( currencies().indexOf( state.currency ) === -1 ) state.currency = currencies()[ 0 ];
		if ( cycles().indexOf( state.cycle ) === -1 ) state.cycle = cycles().indexOf( 'annual' ) > -1 ? 'annual' : cycles()[ 0 ];

		const trial = data.mode === 'trial';
		const days = t.trial_days_n;
		const refundDays = state.pricing.plugin && state.pricing.plugin.money_back_period ? parseInt( state.pricing.plugin.money_back_period, 10 ) : 0;
		const usage = data.usage || {};

		let title = t.buy_title;
		let sub = ( usage.logos > 0 && ! data.is_paying ) ? fmt( t.buy_sub, usage.logos, usage.shortcodes ) : t.buy_sub_plain;
		let heroCta = t.see_plans;
		let plansTitle = t.plans_title;

		if ( data.is_paying ) {
			title = t.change_title;
			sub = t.change_sub;
		} else if ( data.is_trial ) {
			title = fmt( t.running_title, data.trial_days );
			sub = t.running_sub;
		} else if ( trial ) {
			title = fmt( t.trial_title, days );
			sub = fmt( t.trial_sub, days );
			heroCta = t.choose_trial;
			plansTitle = t.plans_title_trial;
		}

		let html = '<div class="wps-logo-fs__page">';

		if ( data.trial_used ) {
			html += '<p class="wps-logo-fs__notice">' + esc( t.used_notice ) + ' <a href="' + esc( data.urls.contact ) + '">' + esc( t.used_contact ) + '</a></p>';
		}

		// Heading
		html += '<div class="wps-logo-fs__hero"><div class="wps-logo-fs__hero-text">'
			+ '<span class="wps-logo-fs__kicker">' + esc( t.kicker ) + '</span>'
			+ '<h1 class="wps-logo-fs__hero-title">' + esc( title ) + '</h1>'
			+ '<p class="wps-logo-fs__hero-sub">' + esc( sub ) + '</p>'
			+ '<div class="wps-logo-fs__hero-cta"><a class="wps-ui-btn wps-ui-btn--flame wps-logo-fs__big" href="#wps-logo-fs-plans">' + esc( heroCta ) + '</a>'
			+ ( data.rating ? '<span class="wps-logo-fs__rating-short">' + STARS + ' ' + esc( fmt( t.rating_short, data.rating.rating ) ) + '</span>' : '' )
			+ '</div></div>' + heroPreview( t.features[ 0 ][ 1 ] + '. ' + t.features[ 1 ][ 1 ] ) + '</div>';

		// What Pro adds
		html += '<section class="wps-logo-fs__adds"><div class="wps-logo-fs__adds-head"><h2 class="wps-logo-fs__h2">' + esc( t.adds_title ) + '</h2>'
			+ '<span class="wps-logo-fs__small" data-count></span>'
			+ '<button type="button" class="wps-logo-fs__arrow" data-dir="-1" aria-label="' + esc( t.prev ) + '">&lsaquo;</button>'
			+ '<button type="button" class="wps-logo-fs__arrow" data-dir="1" aria-label="' + esc( t.next ) + '">&rsaquo;</button></div>'
			+ '<div class="wps-logo-fs__car" tabindex="0">'
			+ t.features.map( ( feature ) => '<article class="wps-logo-fs__feature">' + preview( feature[ 0 ], feature[ 1 ] ) + '<div><h3>' + esc( feature[ 1 ] ) + '</h3><p>' + esc( feature[ 2 ] ) + '</p></div></article>' ).join( '' )
			+ '</div><div class="wps-logo-fs__dots" aria-hidden="true"></div></section>';

		// Plans
		html += '<section id="wps-logo-fs-plans" class="wps-logo-fs__plans"><h2 class="wps-logo-fs__plans-title">' + esc( plansTitle ) + '</h2><div class="wps-logo-fs__switches">';

		if ( cycles().length > 1 ) {
			html += '<div class="wps-logo-fs__seg" role="group" aria-label="' + esc( t.billing ) + '">'
				+ cycles().map( ( cycle ) => '<button type="button" data-cycle="' + cycle + '"' + ( cycle === state.cycle ? ' class="is-on" aria-pressed="true"' : ' aria-pressed="false"' ) + '>' + esc( t[ cycle ] ) + '</button>' ).join( '' )
				+ '</div>';
		}

		if ( currencies().length > 1 ) {
			html += '<label class="wps-logo-fs__currency">' + esc( t.currency ) + ' <select class="wps-ui-select" data-currency>'
				+ currencies().map( ( currency ) => '<option value="' + esc( currency ) + '"' + ( currency === state.currency ? ' selected' : '' ) + '>' + esc( currency.toUpperCase() ) + '</option>' ).join( '' )
				+ '</select></label>';
		}

		html += '</div><div class="wps-logo-fs__plan-grid">' + cards( trial, days ) + '</div>';

		if ( trial ) {
			html += '<p class="wps-logo-fs__under">' + esc( fmt( t.trial_under, days ) ) + '</p>';
		} else if ( data.can_trial ) {
			html += '<p class="wps-logo-fs__under">' + esc( t.not_ready ) + ' <a href="' + esc( data.trial_url ) + '">' + esc( fmt( t.try_free, days ) ) + '</a></p>';
		}

		html += '<p class="wps-logo-fs__under wps-logo-fs__under--quiet">' + esc( t.custom ) + ' <a href="' + esc( data.urls.contact ) + '">' + esc( t.contact_us ) + '</a></p></section>';

		// Every plan includes
		html += '<section class="wps-logo-fs__card wps-logo-fs__includes"><div class="wps-logo-fs__includes-head"><div><h2 class="wps-logo-fs__h2">' + esc( t.includes_title ) + '</h2><p class="wps-logo-fs__small">' + esc( t.includes_sub ) + '</p></div>'
			+ '<a class="wps-ui-btn" href="' + esc( data.urls.compare ) + '" target="_blank" rel="noopener noreferrer">' + esc( t.compare ) + ' &nearr;</a></div>'
			+ '<ul>' + t.includes.map( ( item ) => '<li>' + esc( item ) + '</li>' ).join( '' ) + '</ul></section>';

		// Trust
		const point = ( name, head, text ) => '<div class="wps-logo-fs__point">' + icon( name ) + '<div><strong>' + esc( head ) + '</strong><span>' + esc( text ) + '</span></div></div>';

		html += '<section class="wps-logo-fs__trust' + ( refundDays ? '' : ' wps-logo-fs__trust--plain' ) + '">'
			+ ( refundDays ? '<div class="wps-logo-fs__guarantee"><span class="wps-logo-fs__seal"><strong>' + refundDays + '</strong><em>' + esc( t.days ) + '</em></span><div><strong>' + esc( t.guarantee ) + '</strong><span>' + esc( fmt( t.guarantee_sub, refundDays ) ) + '</span><small>' + esc( t.guarantee_note ) + '</small></div></div>' : '' )
			+ ( trial ? point( 'clock', fmt( t.trial_badge, days ), t.trial_badge_sub ) : point( 'calendar', t.cancel_any, t.cancel_any_sub ) )
			+ point( 'lock', t.secure, t.secure_sub )
			+ point( 'chat', t.support, t.support_sub )
			+ '</section>';

		// Reviews: the ones we picked from WordPress.org, then those Freemius sends.
		const reviews = ( data.reviews || [] ).slice();
		const same = ( value ) => String( value || '' ).trim().toLowerCase();

		( state.pricing.reviews || [] )
			.filter( ( review ) => review && review.text && ( review.rate === undefined || review.rate >= 80 ) )
			.sort( ( a, b ) => ( b.is_featured ? 1 : 0 ) - ( a.is_featured ? 1 : 0 ) )
			.forEach( ( review ) => {
				// A review may be on both places, and Freemius sends its text as HTML.
				if ( reviews.length >= 6 || reviews.some( ( other ) => same( other.name ) === same( review.name ) || same( other.title ) === same( review.title ) ) ) return;

				let text = plain( review.text );
				if ( text.length > 240 ) text = text.slice( 0, 240 ).replace( /\s+\S*$/, '' ) + '…';

				reviews.push( { title: plain( review.title ), text, name: plain( review.name ), source: 'freemius' } );
			} );

		if ( reviews.length ) {
			html += '<section class="wps-logo-fs__reviews"><div class="wps-logo-fs__reviews-head">'
				+ ( data.rating
					? '<span class="wps-logo-fs__score">' + esc( data.rating.rating ) + '</span><div>' + STARS + '<span class="wps-logo-fs__small">' + esc( fmt( t.rating_long, data.rating.count ) ) + '</span></div>'
					: '<h2 class="wps-logo-fs__h2">' + esc( t.reviews_title ) + '</h2>' )
				+ '<a href="' + esc( data.urls.reviews ) + '" target="_blank" rel="noopener noreferrer">' + esc( t.read_reviews ) + ' &nearr;</a></div><div class="wps-logo-fs__review-grid">'
				+ reviews.map( ( review, index ) => '<figure class="wps-logo-fs__review">' + STARS
					+ ( review.title ? '<strong>“' + esc( review.title ) + '”</strong>' : '' )
					+ '<blockquote>' + esc( review.text ) + '</blockquote>'
					+ '<figcaption><i class="fsp-av fsp-av--' + 'abcde'.charAt( index % 5 ) + '">' + esc( ( review.name || '?' ).charAt( 0 ).toUpperCase() ) + '</i><span><b>' + esc( review.name ) + '</b>' + esc( review.source === 'freemius' ? t.src_freemius : t.src_wporg ) + '</span></figcaption></figure>' ).join( '' )
				+ '</div></section>';
		}

		// Questions
		const faq = ( trial ? [ 'trial' ] : ( refundDays ? [ 'refund' ] : [] ) ).concat( [ 'change', 'expire', 'sites' ] );
		html += '<section class="wps-logo-fs__card wps-logo-fs__faq"><h2 class="wps-logo-fs__h2">' + esc( t.faq_title ) + '</h2>'
			+ faq.map( ( key, index ) => '<details' + ( index === 0 ? ' open' : '' ) + '><summary>' + esc( t.faq[ key ][ 0 ] ) + '</summary><p>' + esc( t.faq[ key ][ 1 ] ) + '</p></details>' ).join( '' )
			+ '</section>';

		// Last call
		if ( ! data.is_paying ) {
			html += '<section class="wps-logo-fs__final"><h2>' + esc( trial ? fmt( t.final_trial, days ) : t.final_buy ) + '</h2>'
				+ '<a class="wps-ui-btn wps-ui-btn--flame wps-logo-fs__big" href="#wps-logo-fs-plans">' + esc( trial ? t.start_free : t.upgrade ) + '</a></section>';
		}

		html += '<p class="wps-logo-fs__foot"><a href="' + esc( data.urls.classic ) + '">' + esc( t.classic ) + '</a></p></div>';

		root.innerHTML = html;
		bind();
	}

	function cards( trial, days ) {

		const list = packages();
		const perSite = ( item ) => item.price.licenses ? item.price[ CYCLES[ state.cycle ] ] / item.price.licenses : Infinity;

		// Best value: the lowest price per site among the plans for a set number of sites.
		let best = null;
		list.forEach( ( item ) => {
			if ( item.price.licenses > 1 && ( ! best || perSite( item ) < perSite( best ) ) ) best = item;
		} );
		if ( list.length < 3 ) best = null;

		return list.map( ( item ) => {

			const price = item.price;
			const amount = price[ CYCLES[ state.cycle ] ];
			const key = price.licenses ? String( price.licenses ) : 'unlimited';
			const named = item.single && t.plan_names[ key ];
			const sites = ! price.licenses ? t.unlimited_sites : ( price.licenses === 1 ? t.one_site : fmt( t.n_sites, price.licenses ) );
			const name = named ? named[ 0 ] : ( item.single ? sites : item.plan.title + ' · ' + sites );
			const isBest = item === best;
			const current = data.license && String( data.license.pricing_id ) === String( price.id ) && ( !! data.license.lifetime === ( state.cycle === 'lifetime' ) );

			let unit = state.cycle === 'lifetime' ? t.once : ( state.cycle === 'monthly' ? t.per_month : t.per_year );
			let note = '';
			if ( price.licenses > 1 ) note = fmt( state.cycle === 'lifetime' ? t.per_site_once : t.per_site, money( amount / price.licenses ) );
			else if ( state.cycle === 'annual' ) note = fmt( t.about_month, money( amount / 12 ) );

			let other = '';
			if ( state.cycle !== 'lifetime' && price.lifetime_price ) other = fmt( t.lifetime_note, money( price.lifetime_price ) );
			else if ( state.cycle === 'lifetime' && price.annual_price ) other = fmt( t.yearly_note, money( price.annual_price ) + ' ' + t.per_year );

			let cta;
			if ( current ) {
				cta = '<span class="wps-logo-fs__current">' + esc( t.current_plan ) + '</span>';
			} else if ( trial ) {
				cta = '<a class="wps-ui-btn wps-ui-btn--flame wps-logo-fs__big" href="' + esc( checkout( item, true ) ) + '">' + esc( fmt( t.start_trial, days ) ) + '</a>'
					+ '<a class="wps-logo-fs__skip" href="' + esc( checkout( item, false ) ) + '">' + esc( t.skip_trial ) + '</a>';
			} else {
				cta = '<a class="wps-ui-btn wps-ui-btn--flame wps-logo-fs__big" href="' + esc( checkout( item, false ) ) + '">' + esc( data.is_paying ? t.change_to : ( data.is_trial ? t.upgrade_now : t.upgrade ) ) + '</a>';
			}

			return '<article class="wps-logo-fs__plan' + ( isBest ? ' is-best' : '' ) + ( current ? ' is-current' : '' ) + '">'
				+ '<div class="wps-logo-fs__plan-head"><h3>' + esc( name ) + '</h3>' + ( isBest ? '<span class="wps-logo-fs__best">' + esc( t.best_value ) + '</span>' : '' ) + '</div>'
				+ ( named ? '<p class="wps-logo-fs__plan-fit">' + esc( named[ 1 ] ) + '</p>' : '' )
				+ '<p class="wps-logo-fs__price"><strong>' + esc( money( amount ) ) + '</strong> <span>' + esc( unit ) + '</span></p>'
				+ '<p class="wps-logo-fs__plan-note">' + esc( note ) + '</p>'
				+ '<ul><li><strong>' + esc( sites ) + '</strong></li><li>' + esc( t.every_feature ) + '</li><li>' + esc( state.cycle === 'lifetime' ? t.support_lifetime : t.support_updates ) + '</li></ul>'
				+ '<div class="wps-logo-fs__plan-cta">' + cta + '</div>'
				+ ( other ? '<p class="wps-logo-fs__plan-other">' + esc( other ) + '</p>' : '' )
				+ '</article>';
		} ).join( '' );
	}

	function bind() {

		root.querySelectorAll( '[data-cycle]' ).forEach( ( button ) => button.addEventListener( 'click', () => {
			state.cycle = button.getAttribute( 'data-cycle' );
			redrawPlans();
		} ) );

		const currency = root.querySelector( '[data-currency]' );
		if ( currency ) currency.addEventListener( 'change', () => {
			state.currency = currency.value;
			redrawPlans();
		} );

		// The row of features: arrows move one screen of cards, the dots show where it is.
		const car = root.querySelector( '.wps-logo-fs__car' );
		const dots = root.querySelector( '.wps-logo-fs__dots' );
		const count = root.querySelector( '[data-count]' );
		const arrows = root.querySelectorAll( '.wps-logo-fs__arrow' );
		if ( ! car ) return;

		const total = car.children.length;
		const step = () => ( car.children[ 1 ] ? car.children[ 1 ].offsetLeft - car.children[ 0 ].offsetLeft : car.clientWidth ) || 1;
		const visible = () => Math.max( 1, Math.round( car.clientWidth / step() ) );
		const pages = () => Math.max( 1, Math.ceil( total / visible() ) );
		const rtl = window.getComputedStyle( car ).direction === 'rtl';

		const update = () => {
			const first = Math.min( total - 1, Math.round( Math.abs( car.scrollLeft ) / step() ) );
			const last = Math.min( total, first + visible() );
			const page = Math.min( pages() - 1, Math.round( first / visible() ) );
			const end = Math.abs( car.scrollLeft ) + car.clientWidth >= car.scrollWidth - 2;

			if ( count ) count.textContent = ( first + 1 ) + ' – ' + last + ' / ' + total;
			if ( dots.children.length !== pages() ) dots.innerHTML = new Array( pages() + 1 ).join( '<i></i>' );
			Array.from( dots.children ).forEach( ( dot, index ) => dot.classList.toggle( 'is-on', end ? index === pages() - 1 : index === page ) );
			arrows[ 0 ].disabled = first === 0;
			arrows[ 1 ].disabled = end;
		};

		arrows.forEach( ( arrow ) => arrow.addEventListener( 'click', () => {
			const by = parseInt( arrow.getAttribute( 'data-dir' ), 10 ) * visible() * step() * ( rtl ? -1 : 1 );
			car.scrollBy( { left: by, behavior: window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ? 'auto' : 'smooth' } );
		} ) );

		car.addEventListener( 'scroll', () => window.requestAnimationFrame( update ), { passive: true } );
		window.addEventListener( 'resize', update );
		update();
	}

	function redrawPlans() {
		const scroll = window.scrollY;
		draw();
		window.scrollTo( 0, scroll );
	}

	load();
}
