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

const LINE = '<path class="is-line" d="';
const WIDE = [ 't 4 6 17 12', 'a 8 10.5 9 3', 't 23.5 6 17 12', 'a 27.5 10.5 9 3', 't 43 6 17 12', 'a 47 10.5 9 3' ];

// One tile with a logo, for the settings of a tile.
const LOGO = 'a 23 16 18 8';

const PICTURES = {

	card_action: {
		link: [ 't 6 8 24 24', 'a 12 17 12 5', 'p 22 22', LINE + 'M40 27L54 13M44 13h10v10"/>' ],
		single: [ 'o 8 3 48 34', 'l 8 9 48 1', 'c 19 18 5', 'l 28 15 22 2', 'l 28 20 16 2', 'l 14 29 36 2' ],
	},

	last_row: {
		start: [ ...WIDE, 't 4 21 17 12', 'a 8 25.5 9 3', 't 23.5 21 17 12', 'a 27.5 25.5 9 3' ],
		center: [ ...WIDE, 't 13.7 21 17 12', 'a 17.7 25.5 9 3', 't 33.2 21 17 12', 'a 37.2 25.5 9 3' ],
		stretch: [ ...WIDE, 't 4 21 26.7 12', 'a 11 25.5 13 3', 't 33.3 21 26.7 12', 'a 40 25.5 13 3' ],
	},

	tile_style: {
		plain: [ 'a 8 9 12 5', 'a 26 9 12 5', 'a 44 9 12 5', 'a 8 26 12 5', 'a 26 26 12 5', 'a 44 26 12 5' ],
		hairline: [ LINE + 'M23 3v34M41 3v34M4 20h56"/>', 'a 8 9 11 5', 'a 26.500 9 11 5', 'a 45 9 11 5', 'a 8 26 11 5', 'a 26.500 26 11 5', 'a 45 26 11 5' ],
		outline: [ 'o 12 6 40 28', LOGO ],
		soft: [ 't 12 6 40 28', LOGO ],
		raised: [ '<rect class="is-shade" x="13" y="9" width="38" height="28" rx="3"/>', 'o 12 5 40 28', 'a 23 15 18 8' ],
	},

	tile_shape: {
		auto: [ 't 8 9 48 22', 'a 19 16 26 8' ],
		square: [ '<rect class="is-t" x="16" y="4" width="32" height="32" rx="3"/>', 'a 24 16 16 8' ],
		circle: [ '<circle class="is-t" cx="32" cy="20" r="17"/>', 'a 24 16 16 8' ],
	},

	logo_sizing: {
		smart: [ 'a 4 16.5 24 7', 'a 32 13 13 13', 'a 49 11.5 10 17' ],
		height: [ LINE + 'M3 13h58M3 27h58" stroke-dasharray="2 2"/>', 'a 4 13 28 14', 'a 36 13 14 14', 'a 54 13 7 14' ],
		box: [ 'o 3 9 17 22', 'o 23.500 9 17 22', 'o 44 9 17 22', 'a 3 17 17 6', 'a 23.500 11.500 17 17', 'a 48 9 9 22' ],
		natural: [ 'a 3 15 30 10', 'a 37 17 6 6', 'a 47 6 14 28' ],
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
