/**
 * The small moving pictures of the Upgrade screen: what each Pro feature looks
 * like, drawn in HTML and CSS (dev/admin/fs-pages.scss), so no image is loaded.
 * They are pictures: hidden from screen readers, which get the label instead.
 */
import { esc } from './util';

const LOGOS = [
	[ 'NV', 'Northvale', 'Partner', 'a', 0 ],
	[ 'LM', 'Lumen', 'Client', 'b', 1 ],
	[ 'KT', 'Kite', 'Client', 'b', 0 ],
	[ 'AR', 'Arbor', 'Sponsor', 'c', 0 ],
	[ 'PX', 'Pixel', 'Partner', 'd', 0 ],
	[ 'SO', 'Solis', 'Client', 'e', 1 ],
];

const tile = ( p, dim ) => '<div class="fsp-m' + ( dim && ! p[ 4 ] ? ' fsp-dim' : '' ) + '"><i class="fsp-av fsp-av--' + p[ 3 ] + '">' + p[ 0 ] + '</i><b>' + p[ 1 ] + '</b><span>' + p[ 2 ] + '</span></div>';
const pills = '<div class="fsp-pills"><span class="fsp-pill fsp-pill--all">All</span><span class="fsp-pill">Partners</span><span class="fsp-pill fsp-pill--on">Clients</span><span class="fsp-pill">Sponsors</span></div>';
const pick = ( ...indexes ) => indexes.map( ( index ) => LOGOS[ index ] );
const rowOf = ( p, classes ) => '<div class="fsp-row ' + ( classes || '' ) + '"><em>⋮⋮</em><i class="fsp-dot fsp-av--' + p[ 3 ] + '"></i><b>' + p[ 1 ] + '</b><span>' + p[ 2 ] + '</span></div>';
const slider = ( label, classes ) => '<div class="fsp-slider"><span>' + label + '</span><u><i class="' + ( classes || '' ) + '"></i></u></div>';
const themed = ( classes, label ) => '<div class="fsp-theme ' + classes + '">' + pick( 0, 1, 2 ).map( ( p ) => '<div><i>' + p[ 0 ] + '</i><b>' + p[ 1 ].split( ' ' )[ 0 ] + '</b></div>' ).join( '' ) + '<small>' + label + '</small></div>';

const PREVIEWS = {
	filter: () => pills + '<div class="fsp-grid fsp-grid--4">' + pick( 0, 1, 2, 5 ).map( ( p ) => tile( p, true ) ).join( '' ) + '</div>',

	themes: () => themed( 'fsp-theme--1', 'One colour' ) + themed( 'fsp-theme--2', 'Brand fill' ) + themed( 'fsp-theme--3', 'Dark mode' ),

	order: () => rowOf( LOGOS[ 0 ] ) + rowOf( LOGOS[ 1 ], 'fsp-down' ) + rowOf( LOGOS[ 2 ], 'fsp-up' ) + rowOf( LOGOS[ 3 ] ),

	marquee: () => [ '', ' fsp-ticker--back' ].map( ( classes ) => '<div class="fsp-ticker' + classes + '"><div>' + LOGOS.concat( LOGOS ).map( ( p ) => '<span><i class="fsp-dot fsp-av--' + p[ 3 ] + '"></i><b>' + p[ 1 ] + '</b></span>' ).join( '' ) + '</div></div>' ).join( '' ),

	type: () => '<div class="fsp-sliders">' + slider( 'Font size', 'fsp-grow' ) + slider( 'Spacing' ) + slider( 'Radius' ) + '</div>'
		+ '<div class="fsp-sample"><b class="fsp-type">Northvale</b><span>Partner</span></div>',

};

/**
 * A feature picture. label is what a screen reader gets.
 */
export const preview = ( key, label ) => '<div class="fsp fsp--' + key + '" role="img" aria-label="' + esc( label ) + '"><div class="fsp__in" aria-hidden="true">' + ( PREVIEWS[ key ] ? PREVIEWS[ key ]() : '' ) + '</div></div>';

/**
 * The large picture next to the heading: the logos of one category, picked in the filter.
 */
export const heroPreview = ( label ) => '<div class="fsp-hero" role="img" aria-label="' + esc( label ) + '"><div aria-hidden="true">'
	+ '<div class="fsp-hero__bar"><i></i><i></i><i></i><span>yoursite.com/clients</span><b>PRO</b></div>'
	+ '<div class="fsp-hero__body">' + pills + '<div class="fsp-grid fsp-grid--3">' + LOGOS.map( ( p ) => tile( p, true ) ).join( '' ) + '</div>'
	+ '</div></div></div>';
