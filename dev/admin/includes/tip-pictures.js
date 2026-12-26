/**
 * Small drawings of what the options of a setting do, for the tip of the
 * setting (setting-tips.js). The names under them are the options themselves,
 * so a drawing needs no text of its own.
 *
 * A drawing is 64 x 40. Each part is "kind x y w h", one after the other:
 *   t tile   o outline only   a accent   l line of text   d dark   w white
 *   c circle in the accent (x y are the middle, w the radius)
 *   p pointer (x y is its tip)
 *   anything else that starts with < is SVG
 * Settings > Dark Mode has moving pictures instead (pages-parts/setting-explain.vue).
 */

const RADIUS = { t: 2, o: 2, a: 1.5, l: 1, d: 2, w: 1 };

function draw( parts ) {
	return parts.map( ( part ) => {
		if ( part.charAt( 0 ) === '<' ) return part;
		const [ kind, x, y, w, h ] = part.split( ' ' );
		if ( kind === 'c' ) return `<circle class="is-a" cx="${ x }" cy="${ y }" r="${ w }"/>`;
		if ( kind === 'p' ) return `<path class="is-p" d="M${ x } ${ y }l0 9 2.4-2.2 1.8 3.8 1.9-.9-1.8-3.7 3.2-.2z"/>`;
		return `<rect class="is-${ kind }" x="${ x }" y="${ y }" width="${ w }" height="${ h }" rx="${ Math.min( RADIUS[ kind ] || 0, h / 2 ) }"/>`;
	} ).join( '' );
}

// Rows of equal tiles, with a mark in each: columns, rows and where they stand.
function tiles( columns, rows, x, y, w, h, gap = 3, mark = true ) {
	const parts = [];
	for ( let row = 0; row < rows; row++ ) {
		for ( let column = 0; column < columns; column++ ) {
			const left = x + ( column * ( w + gap ) );
			const top = y + ( row * ( h + gap ) );
			parts.push( `t ${ left } ${ top } ${ w } ${ h }` );
			if ( mark ) parts.push( `a ${ left + ( w * .25 ) } ${ top + ( h / 2 ) - 1.5 } ${ w * .5 } 3` );
		}
	}
	return parts;
}

const LINE = '<path class="is-line" d="';
const WIDE = [ 't 4 6 17 12', 'a 8 10.5 9 3', 't 23.5 6 17 12', 'a 27.5 10.5 9 3', 't 43 6 17 12', 'a 47 10.5 9 3' ];

// One tile with a logo, for the settings of a tile.
const LOGO = 'a 23 16 18 8';

const PICTURES = {

	card_action: {
		link: [ 't 6 8 24 24', 'a 12 17 12 5', 'p 22 22', LINE + 'M40 27L54 13M44 13h10v10"/>' ],
		popup: [ ...tiles( 4, 2, 4, 5, 12, 13, 3, false ), 'd 14 8 36 24', 'c 20 14 3', 'w 26 13 18 2', 'w 18 21 28 2', 'w 18 25 20 2' ],
		'side-panel': [ ...tiles( 4, 2, 4, 5, 12, 13, 3, false ), 'd 38 2 24 36', 'c 45 10 3', 'w 42 17 16 2', 'w 42 21 16 2', 'w 42 25 10 2' ],
		expand: [ ...tiles( 4, 1, 4, 3, 12, 11 ), 'd 4 18 56 18', 'c 12 27 4', 'w 21 23 32 2', 'w 21 28 24 2' ],
		single: [ 'o 8 3 48 34', 'l 8 9 48 1', 'c 19 18 5', 'l 28 15 22 2', 'l 28 20 16 2', 'l 14 29 36 2' ],
	},

	grid_layout: {
		grid: tiles( 4, 3, 4, 3, 12, 9.5 ),
		masonry: [ 't 4 3 17 14', 't 4 20 17 17', 't 23.5 3 17 20', 't 23.5 26 17 11', 't 43 3 17 9', 't 43 15 17 22', 'a 8 8.5 9 3', 'a 8 27 9 3', 'a 27.5 11.5 9 3', 'a 27.5 30 9 3', 'a 47 6 9 3', 'a 47 24.5 9 3' ],
		staggered: [ ...tiles( 1, 2, 4, 3, 12, 13 ), ...tiles( 1, 2, 19, 8, 12, 13 ), ...tiles( 1, 2, 34, 3, 12, 13 ), ...tiles( 1, 2, 49, 8, 12, 13 ) ],
		justified: [ 't 4 4 26 14', 't 33 4 10 14', 't 46 4 14 14', 't 4 21 12 14', 't 19 21 14 14', 't 36 21 24 14', 'a 9 9.5 16 3', 'a 35 9.5 6 3', 'a 49 9.5 8 3', 'a 7 26.5 6 3', 'a 22 26.5 8 3', 'a 41 26.5 14 3' ],
		mosaic: [ 't 4 3 27 27', 'a 9 14 17 5', 't 34 3 12 12', 't 49 3 12 12', 't 34 18 27 12', 'a 37 7.5 6 3', 'a 52 7.5 6 3', 'a 40 22.5 15 3', 't 4 33 12 5', 't 19 33 12 5', 't 34 33 12 5', 't 49 33 12 5' ],
	},

	carousel_3d: {
		coverflow: [ '<path class="is-t" d="M5 7l12 4v18l-12 4z"/>', '<path class="is-t" d="M59 7l-12 4v18l12 4z"/>', 't 21 8 22 24', 'a 26 18 12 4' ],
		stack: [ 't 4 13 20 14', 't 40 13 20 14', 't 12 9 20 22', 't 32 9 20 22', '<rect class="is-t" x="20" y="5" width="24" height="30" rx="2"/>', 'a 26 18 12 4' ],
	},

	last_row: {
		start: [ ...WIDE, 't 4 21 17 12', 'a 8 25.5 9 3', 't 23.5 21 17 12', 'a 27.5 25.5 9 3' ],
		center: [ ...WIDE, 't 13.7 21 17 12', 'a 17.7 25.5 9 3', 't 33.2 21 17 12', 'a 37.2 25.5 9 3' ],
		stretch: [ ...WIDE, 't 4 21 26.7 12', 'a 11 25.5 13 3', 't 33.3 21 26.7 12', 'a 40 25.5 13 3' ],
	},

	stagger_pattern: {
		alternate: [ ...tiles( 1, 2, 4, 3, 12, 13 ), ...tiles( 1, 2, 19, 8, 12, 13 ), ...tiles( 1, 2, 34, 3, 12, 13 ), ...tiles( 1, 2, 49, 8, 12, 13 ) ],
		uneven: [ ...tiles( 1, 2, 4, 6, 12, 13 ), ...tiles( 1, 2, 19, 2, 12, 13 ), ...tiles( 1, 2, 34, 9, 12, 13 ), ...tiles( 1, 2, 49, 4, 12, 13 ) ],
	},

	group_layout: {
		none: tiles( 4, 2, 4, 5.5, 12, 13 ),
		category: [ 'l 4 3 18 2.5', ...tiles( 4, 1, 4, 8, 12, 9 ), 'l 4 21 14 2.5', ...tiles( 4, 1, 4, 26, 12, 9 ) ],
		tiers: [ ...tiles( 2, 1, 8, 2, 22.5, 14 ), ...tiles( 3, 1, 10, 19, 12.6, 9 ), ...tiles( 5, 1, 9, 31, 7, 6, 2.7, false ) ],
		tabs: [ 'a 9 4 14 5', 't 25 4 14 5', 't 41 4 14 5', ...tiles( 4, 1, 4, 16, 12, 16 ) ],
		timeline: [ 'l 4 11 56 1.5', 'c 13 11.7 3', 'c 32 11.7 3', 'c 51 11.7 3', ...tiles( 3, 1, 6, 19, 14, 14, 5, false ) ],
		'timeline-vertical': [ 'l 10 3 1.5 34', 'c 10.7 9 3', 'c 10.7 29 3', ...tiles( 3, 2, 18, 3, 12, 13, 3, false ) ],
	},

	tier_look: {
		centered: [ ...tiles( 2, 1, 8, 2, 22.5, 14 ), ...tiles( 3, 1, 10, 19, 12.6, 9 ), ...tiles( 5, 1, 9, 31, 7, 6, 2.7, false ) ],
		rows: [ 'l 3 8 9 2', ...tiles( 2, 1, 16, 2, 21, 14 ), 'l 3 22.5 9 2', ...tiles( 4, 1, 16, 19, 9, 9, 3, false ), 'l 3 33 9 2', ...tiles( 6, 1, 16, 31, 5, 6, 3, false ) ],
	},

	timeline_look: {
		dots: [ 'l 4 11 56 1.5', 'c 13 11.7 3', 'c 32 11.7 3', 'c 51 11.7 3', 'l 8 18 10 2', 'l 27 18 10 2', 'l 46 18 10 2', ...tiles( 3, 1, 6, 24, 14, 11, 5, false ) ],
		boxes: [ 'l 4 11 56 1.5', 'a 5 7 16 9', 'a 24 7 16 9', 'a 43 7 16 9', 'w 9 10.5 8 2', 'w 28 10.5 8 2', 'w 47 10.5 8 2', ...tiles( 3, 1, 6, 22, 14, 12, 5, false ) ],
		above: [ 'l 8 5 10 2', 'l 27 5 10 2', 'l 46 5 10 2', 'l 4 14 56 1.5', 'c 13 14.7 2', 'c 32 14.7 2', 'c 51 14.7 2', ...tiles( 3, 1, 6, 22, 14, 12, 5, false ) ],
		alternate: [ 'l 31.2 2 1.5 36', 'c 32 9 3', 'c 32 27 3', ...tiles( 2, 1, 4, 4, 10, 11, 2, false ), ...tiles( 2, 1, 38, 22, 10, 11, 2, false ) ],
	},

	section_layout: {
		none: tiles( 4, 2, 4, 5.5, 12, 13 ),
		stacked: [ 'l 17 4 30 3', 'l 22 9.5 20 2', ...tiles( 4, 2, 4, 15, 12, 9 ) ],
		split: [ 'l 4 9 20 3', 'l 4 15 16 2', 'a 4 22 13 6', ...tiles( 3, 2, 29, 6, 8.6, 12, 3, false ) ],
		cta: [ ...tiles( 4, 1, 4, 5.5, 12, 13 ), ...tiles( 3, 1, 4, 21.5, 12, 13 ), 'd 49 21.5 12 13', 'w 51.5 25 7 2', 'w 52.5 29 5 2' ],
		stats: [ 'a 8 5 11 6', 'a 26 5 11 6', 'a 44 5 11 6', 'l 8 13 11 1.5', 'l 26 13 11 1.5', 'l 44 13 11 1.5', ...tiles( 4, 1, 4, 21, 12, 13 ) ],
		press: [ 'l 4 11 56 1', 'l 4 29 56 1', 'l 5 19 9 2', 'a 19 18 8 4', 'a 31 18 8 4', 'a 43 18 8 4' ],
		spotlight: [ 'd 4 3 56 19', 'c 13 12.5 5', 'w 23 9 30 2', 'w 23 14 20 2', ...tiles( 4, 1, 4, 26, 12, 10 ) ],
		bento: [ 'd 4 4 27 16', 'w 8 9 18 2', 'w 8 13.5 12 2', 't 34 4 12 16', 'a 37 10 6 4', 't 49 4 12 16', 'a 52 10.5 6 3', ...tiles( 2, 1, 4, 23, 12, 13 ), 'a 34 23 27 13', 'w 40 28.5 15 2' ],
		stories: [ 'a 5 7 9 4', 't 20 7 9 4', 't 35 7 9 4', 't 50 7 9 4', 'a 4 14 12 1.5', 'l 16 14.2 44 1', 'l 5 21 40 2.5', 'l 5 26 32 2.5', 'l 5 32 14 2' ],
	},

	section_cta_place: {
		end: [ ...tiles( 4, 1, 4, 3, 12, 9.5 ), ...tiles( 4, 1, 4, 15.5, 12, 9.5 ), ...tiles( 3, 1, 4, 28, 12, 9.5 ), 'd 49 28 12 9.5' ],
		middle: [ ...tiles( 4, 1, 4, 3, 12, 7, 3, false ), 't 4 13 12 6', 't 4 21.5 12 6', 't 49 13 12 6', 't 49 21.5 12 6', 'd 19 13 27 14.5', 'w 25 17 15 2', 'w 28 21.5 9 2', ...tiles( 4, 1, 4, 30.5, 12, 7, 3, false ) ],
		below: [ ...tiles( 4, 2, 4, 3, 12, 9.5 ), 'd 4 28 56 9', 'w 8 31.5 18 2', 'w 48 31.5 8 2' ],
	},

	section_ratio: {
		narrow: [ 'l 4 11 13 3', 'l 4 17 11 2', 'a 4 24 9 5', ...tiles( 3, 2, 22, 6, 10.6, 12.5, 3 ) ],
		normal: [ 'l 4 11 18 3', 'l 4 17 15 2', 'a 4 24 11 5', ...tiles( 3, 2, 28, 6, 8.6, 12.5, 3 ) ],
		half: [ 'l 4 11 24 3', 'l 4 17 20 2', 'a 4 24 13 5', ...tiles( 2, 2, 34, 6, 11.5, 12.5, 3 ) ],
	},

	popup_style: {
		compact: [ 'o 16 3 32 34', 'c 32 11 4', 'l 23 18 18 2.5', 'l 21 23 22 1.5', 'a 25 29 14 4' ],
		split: [ 'o 6 5 52 30', 'a 6 5 22 30', 'w 11 17 12 5', 'l 33 11 19 2.5', 'l 33 17 20 1.5', 'l 33 21 16 1.5' ],
		'case-study': [ 'o 10 2 44 36', 'c 19 9 3', 'l 26 8 18 2', 'a 15 16 9 5', 'a 28 16 9 5', 'a 41 16 9 5', 'l 15 27 34 1.5', 'l 15 31 24 1.5' ],
		browse: [ 'o 12 2 40 25', 'c 32 10 4', 'l 22 18 20 2', LINE + 'M7 11l-3 3.500 3 3.500M57 11l3 3.500-3 3.500"/>', ...tiles( 5, 1, 11, 31, 6, 6, 3, false ) ],
		media: [ 'o 12 2 40 36', 't 12 2 40 19', '<path class="is-a" d="M29 7l8 4.500-8 4.500z"/>', 'l 17 25 20 2.5', 'l 17 30.500 28 1.5' ],
	},

	caption_position: {
		below: [ 'o 12 3 40 34', 'a 23 11 18 8', 'l 24 25 16 2.5' ],
		above: [ 'o 12 3 40 34', 'l 24 10 16 2.5', 'a 23 18 18 8' ],
		beside: [ 'o 6 9 52 22', 'a 11 16 16 8', 'l 33 17 19 2.5', 'l 33 22 12 1.5' ],
		'beside-reverse': [ 'o 6 9 52 22', 'l 12 17 19 2.5', 'l 19 22 12 1.5', 'a 37 16 16 8' ],
		hover: [ 'o 12 3 40 34', 'a 23 9 18 8', 'd 12 27 40 10', 'w 23 31 14 2', 'p 40 18' ],
		overlay: [ 'd 12 3 40 34', 'w 22 17 20 2.5', 'w 26 22 12 1.5', 'p 41 25' ],
	},

	reveal_effect: {
		slide: [ 'o 12 3 40 34', 'a 23 7 18 6', 'd 12 17 40 20', 'w 20 23 24 2', 'w 24 28 16 2', LINE + 'M57 26V15M54 18l3-3 3 3"/>' ],
		brand: [ 'a 12 3 40 34', 'w 23 16 18 8' ],
		grow: [ 'o 12 3 40 34', 'a 21 8 22 10', 'l 20 23 24 2', 'l 24 28 16 2' ],
		fade: [ 'o 12 3 40 34', '<rect class="is-d" x="12" y="3" width="40" height="34" rx="2" opacity=".8"/>', 'w 20 16 24 2', 'w 24 21 16 2' ],
	},

	tile_style: {
		plain: [ 'a 8 9 12 5', 'a 26 9 12 5', 'a 44 9 12 5', 'a 8 26 12 5', 'a 26 26 12 5', 'a 44 26 12 5' ],
		hairline: [ LINE + 'M23 3v34M41 3v34M4 20h56"/>', 'a 8 9 11 5', 'a 26.500 9 11 5', 'a 45 9 11 5', 'a 8 26 11 5', 'a 26.500 26 11 5', 'a 45 26 11 5' ],
		outline: [ 'o 12 6 40 28', LOGO ],
		soft: [ 't 12 6 40 28', LOGO ],
		raised: [ '<rect class="is-shade" x="13" y="9" width="38" height="28" rx="3"/>', 'o 12 5 40 28', 'a 23 15 18 8' ],
		glass: [ 'd 4 2 56 36', '<rect x="13" y="7" width="38" height="26" rx="3" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".4"/>', 'w 23 16 18 8' ],
	},

	tile_shape: {
		auto: [ 't 8 9 48 22', 'a 19 16 26 8' ],
		square: [ '<rect class="is-t" x="16" y="4" width="32" height="32" rx="3"/>', 'a 24 16 16 8' ],
		circle: [ '<circle class="is-t" cx="32" cy="20" r="17"/>', 'a 24 16 16 8' ],
		squircle: [ '<rect class="is-t" x="15" y="3" width="34" height="34" rx="12"/>', 'a 24 16 16 8' ],
		leaf: [ '<path class="is-t" d="M31 3h17v17a17 17 0 0 1-17 17H15V20A17 17 0 0 1 31 3z"/>', 'a 24 16 16 8' ],
		hexagon: [ '<path class="is-t" d="M32 2.500l15.200 8.750v17.500L32 37.500l-15.200-8.750v-17.500z"/>', 'a 24 16 16 8' ],
		blob: [ '<path class="is-t" d="M30 3c10-1 19 5 19 15s-6 19-17 19-18-7-17-17S21 4 30 3z"/>', 'a 24 16 16 8' ],
		'blob-animated': [ '<path class="is-t" d="M30 3c10-1 19 5 19 15s-6 19-17 19-18-7-17-17S21 4 30 3z"><animate attributeName="d" dur="4s" repeatCount="indefinite" values="M30 3c10-1 19 5 19 15s-6 19-17 19-18-7-17-17S21 4 30 3z;M34 4c9 0 14 8 14 17s-9 15-18 15-16-5-15-15S25 4 34 4z;M30 3c10-1 19 5 19 15s-6 19-17 19-18-7-17-17S21 4 30 3z"/></path>', 'a 24 16 16 8' ],
	},

	logo_sizing: {
		smart: [ 'a 4 16.5 24 7', 'a 32 13 13 13', 'a 49 11.5 10 17' ],
		height: [ LINE + 'M3 13h58M3 27h58" stroke-dasharray="2 2"/>', 'a 4 13 28 14', 'a 36 13 14 14', 'a 54 13 7 14' ],
		box: [ 'o 3 9 17 22', 'o 23.500 9 17 22', 'o 44 9 17 22', 'a 3 17 17 6', 'a 23.500 11.500 17 17', 'a 48 9 9 22' ],
		natural: [ 'a 3 15 30 10', 'a 37 17 6 6', 'a 47 6 14 28' ],
	},

	single_style: {
		profile: [ 'o 6 2 52 36', 'c 14 10 4', 'l 21 9 16 2.5', 'l 10 19 25 1.5', 'l 10 23 25 1.5', 'l 10 27 18 1.5', 't 40 7 14 24' ],
		'case-study': [ 'o 6 2 52 36', 'a 6 2 52 12', 'w 11 6 16 4', 't 11 18 12 7', 't 26 18 12 7', 't 41 18 12 7', 'l 11 30 40 1.5', 'l 11 33.500 28 1.5' ],
		minimal: [ 'o 6 2 52 36', 'c 32 11 4', 'l 20 19 24 1.5', 'l 22 23 20 1.5', 'a 26 29 12 4', LINE + 'M13 17l-3 3 3 3M51 17l3 3-3 3"/>' ],
		partner: [ 'o 6 2 52 36', 't 10 5 9 7', 'l 22 7 16 2.5', 'a 44 6 10 4', 'a 10 16 9 1.5', 'l 22 16 9 1.5', 'l 34 16 9 1.5', 'l 10 22 25 1.5', 'l 10 26 25 1.5', 'l 10 30 16 1.5', 't 40 21 14 13' ],
		sponsor: [ 'o 6 2 52 36', 'd 6 2 52 17', 'w 27 5 10 6', 'w 22 13.5 20 2', 'l 10 23 25 1.5', 'l 10 27 25 1.5', 'a 10 31 10 4', 't 40 23 14 11' ],
	},

	// Off and on: the dark logo is lost, then white; the coloured one stays.
	dark_auto_white: {
		off: [ 'd 4 4 56 32', '<rect x="11" y="16" width="18" height="8" rx="1.5" fill="#33366B"/>', 'c 46 20 5' ],
		on: [ 'd 4 4 56 32', 'w 11 16 18 8', 'c 46 20 5' ],
	},

};

/**
 * The drawings of a setting: [ { value, svg } ], in the order they are shown.
 *
 * @param {string} name Name of the setting.
 * @return {Object[]} Empty when it has none.
 */
export function picturesOf( name ) {
	const pictures = PICTURES[ name ];
	if ( ! pictures ) return [];
	return Object.keys( pictures ).map( ( value ) => ( {
		value,
		svg: '<svg viewBox="0 0 64 40" aria-hidden="true" focusable="false">' + draw( pictures[ value ] ) + '</svg>',
	} ) );
}
