/**
 * Makes the style sheet of the Divi Builder plugin out of the front end styles
 * (dev/public/style-divi.scss).
 *
 * Divi Builder puts every module into #et-boc and there takes the padding,
 * border, background, color and more off every element ("#et-boc .et-l div").
 * An id beats any number of classes, so the cards came out bare. This keeps the
 * declarations that reset touches and gives their selectors two ids more: they
 * win over Divi and stand to each other as before.
 *
 * The rest stays in style.min.css alone. Above all the custom properties: there
 * the settings of a shortcode have to win over the defaults.
 */
const IDS = ':not(#_):not(#_)';

const RESET = new RegExp( '^(' + [
	'margin', 'padding', 'border', 'outline', 'background', 'color', 'box-shadow', 'text-shadow', 'transition', 'vertical-align',
	'text-align', 'text-decoration', 'text-transform', 'font', 'line-height', 'letter-spacing', 'list-style', 'quotes', 'display',
	'(min-|max-)?(width|height)', 'box-sizing', '-webkit-appearance', 'appearance',
].join( '|' ) + ')(-|$)' );

// Divi says "a { text-decoration: none !important }" and "p { color: inherit !important }".
const OWN_PARAGRAPH = /--(section-(label|text)|spotlight-about|story-name|timeline-range|not-found|detail-(text|desc|eyebrow))(?![\w-])/;

const PSEUDO_ELEMENT = /(::[\w-]+(\([^)]*\))?|:(before|after))$/;

const lift = selector => {
	const end = selector.match( PSEUDO_ELEMENT );
	return end ? selector.slice( 0, end.index ) + IDS + end[ 0 ] : selector + IDS;
};

const plugin = () => ( {
	postcssPlugin: 'wps-logo-divi',

	OnceExit( root ) {

		root.walkAtRules( /^(-webkit-)?(keyframes|property|font-face)$/, rule => { rule.remove(); } );

		root.walkDecls( decl => {
			if ( ! RESET.test( decl.prop ) ) decl.remove();
		} );

		root.walkRules( rule => {
			if ( ! rule.nodes.some( node => node.type === 'decl' ) ) {
				rule.remove();
				return;
			}
			rule.walkDecls( /^(text-decoration.*|color)$/, decl => {
				if ( decl.prop !== 'color' || OWN_PARAGRAPH.test( rule.selector ) ) decl.important = true;
			} );
			rule.selectors = rule.selectors.map( lift );
		} );

		root.walkAtRules( rule => {
			if ( rule.nodes && ! rule.nodes.length ) rule.remove();
		} );
	},
} );

plugin.postcss = true;

module.exports = plugin;
