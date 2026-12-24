<template>
	<wps-ui-modal size="wide" flush :close-label="text( 'close', 'Close' )" @close="$emit( 'close' )">

		<template #head>
			<wps-ui-logo class="wps-ui-iconlib__mark" :size="26"></wps-ui-logo>
			<h2 class="wps-ui-modal__title">{{ text( 'icon-library', 'Icon Library' ) }}</h2>
			<span class="wps-ui-iconlib__total" v-if="! loading && ! failed" aria-live="polite">{{ countText }}</span>
			<wps-ui-search class="wps-ui-iconlib__search" v-model="query" :placeholder="text( 'icon-search', 'Search icons' )" :clear-label="text( 'icon-search-clear', 'Clear search' )" data-wps-ui-autofocus></wps-ui-search>
		</template>

		<div class="wps-ui-iconlib">

			<nav class="wps-ui-iconlib__nav" :aria-label="text( 'icon-library', 'Icon Library' )">

				<p class="wps-ui-iconlib__group">{{ text( 'icon-style', 'Style' ) }}</p>
				<button type="button" class="wps-ui-iconlib__set" :class="{ 'is-on': style === 'all' }" data-style="all" @click="setStyle( 'all' )">
					<span>{{ text( 'icon-style-all', 'All' ) }}</span>
				</button>
				<button type="button" v-for="weight in weights" :key="weight.name" class="wps-ui-iconlib__set" :class="{ 'is-on': style === weight.name }" :data-style="weight.name" @click="setStyle( weight.name )">
					<span>{{ weight.label }}</span>
				</button>

				<p class="wps-ui-iconlib__group">{{ text( 'icon-category', 'Category' ) }}</p>
				<button type="button" class="wps-ui-iconlib__set" :class="{ 'is-on': category === 'all' }" @click="setCategory( 'all' )">
					<span>{{ text( 'icon-all', 'All Icons' ) }}</span>
					<span class="wps-ui-iconlib__count">{{ number( total ) }}</span>
				</button>
				<button type="button" v-for="item in categories" :key="item.name" class="wps-ui-iconlib__set" :class="{ 'is-on': category === item.name }" @click="setCategory( item.name )">
					<span>{{ item.label }}</span>
					<span class="wps-ui-iconlib__count">{{ number( item.count ) }}</span>
				</button>

				<div class="wps-ui-iconlib__request" v-if="requestUrl">
					<strong>{{ text( 'icon-request-title', 'Can’t find your icon?' ) }}</strong>
					<span>{{ text( 'icon-request-text', 'Tell us which icon you need, and we will add it.' ) }}</span>
					<a :href="requestUrl" target="_blank" rel="noopener noreferrer">{{ text( 'icon-request', 'Request an icon' ) }}<wps-ui-icon name="arrow-right" :size="14"></wps-ui-icon></a>
				</div>

			</nav>

			<div class="wps-ui-iconlib__main" ref="grid" @scroll.passive="onScroll">

				<div class="wps-ui-iconlib__state" v-if="loading">
					<span class="wps-ui-spinner"></span>
				</div>

				<div class="wps-ui-iconlib__state" v-else-if="failed">
					<p>{{ text( 'icon-load-failed', 'The icons could not be loaded. Close this and try again.' ) }}</p>
				</div>

				<div class="wps-ui-iconlib__state" v-else-if="! filtered.length">
					<wps-ui-icon name="search" :size="22"></wps-ui-icon>
					<p>{{ sprintfText( text( 'icon-none-found', 'No icons match “%s”.' ), query ) }}</p>
					<template v-if="requestUrl">
						<p class="wps-ui-iconlib__state-sub">{{ text( 'icon-request-title', 'Can’t find your icon?' ) }} {{ text( 'icon-request-text', 'Tell us which icon you need, and we will add it.' ) }}</p>
						<a class="wps-ui-btn wps-ui-btn--primary" :href="requestUrl" target="_blank" rel="noopener noreferrer">{{ text( 'icon-request', 'Request an icon' ) }}</a>
					</template>
				</div>

				<div class="wps-ui-iconlib__grid" role="listbox" :aria-label="text( 'icon-library', 'Icon Library' )" v-else>
					<button
						type="button"
						v-for="item in visible"
						:key="item.key"
						class="wps-ui-iconlib__item"
						:class="{ 'is-on': isSelected( item ) }"
						role="option"
						:aria-selected="isSelected( item ) ? 'true' : 'false'"
						:title="item.title + ( item.weightLabel ? ' · ' + item.weightLabel : '' )"
						:data-icon="item.key"
						@click="select( item )"
						@dblclick="select( item ); insert()"
					>
						<svg :viewBox="item.box" aria-hidden="true" focusable="false"><path :d="item.path" :fill-rule="item.rule || null"></path></svg>
						<span>{{ item.title }}</span>
						<em v-if="item.weightLabel && style === 'all'">{{ item.weightLabel }}</em>
					</button>
				</div>

			</div>

		</div>

		<template #foot>
			<div class="wps-ui-iconlib__picked">
				<template v-if="selected">
					<span class="wps-ui-iconlib__picked-icon" aria-hidden="true"><svg :viewBox="selected.box" focusable="false"><path :d="selected.path" :fill-rule="selected.rule || null"></path></svg></span>
					<span class="wps-ui-iconlib__picked-text">
						<strong>{{ selected.title }}</strong>
						<code>{{ selected.name }}{{ selected.weightLabel ? ' · ' + selected.weightLabel : '' }}</code>
					</span>
				</template>
				<span class="wps-ui-iconlib__hint" v-else>{{ text( 'icon-pick-hint', 'Click an icon to pick it. Double-click inserts it at once.' ) }}</span>
			</div>
			<wps-ui-button @click="$emit( 'close' )">{{ text( 'cancel', 'Cancel' ) }}</wps-ui-button>
			<wps-ui-button variant="primary" :disabled="! selected" data-action="insert-icon" @click="insert">{{ text( 'icon-insert', 'Insert Icon' ) }}</wps-ui-button>
		</template>

	</wps-ui-modal>
</template>

<script>
import WpsUiLogo from '../shell/logo.vue';
import { iconConfig, iconParts, iconTitle, iconValue, iconWeights, loadIconData } from './icons';

const STEP = 210;

/**
 * The icon library. On the left: Style (All, Light, Regular, Bold) and
 * Category. With All, every icon shows once per weight, so a search for
 * "facebook" puts the light, the regular and the bold logo side by side.
 * The drawings of a weight load when that weight is first shown.
 */
export default {
	components: { WpsUiLogo },
	emits: [ 'close', 'insert' ],

	props: {
		value: { type: [ Object, String ], default: null },
	},

	data() {
		return {
			weights: iconWeights(),
			meta: {},
			own: {},
			paths: {},
			loading: true,
			failed: false,
			query: '',
			style: 'all',
			category: 'all',
			selected: null,
			limit: STEP,
		};
	},

	computed: {
		// Every icon name: our own brand icons, then the set.
		names() {
			return Object.keys( this.own ).concat( Object.keys( this.meta ) );
		},

		// How many drawings each icon of the set has in the chosen style.
		weightCount() {
			return this.style === 'all' ? this.weights.length : 1;
		},

		// Counted like the header: with Style All, an icon of the set counts
		// once per weight, so All Icons is the header total.
		categories() {
			const counts = {};
			Object.keys( this.meta ).forEach( name => {
				String( this.meta[ name ][0] || '' ).split( ',' ).forEach( key => { counts[ key ] = ( counts[ key ] || 0 ) + this.weightCount; } );
			} );
			counts.brands = ( counts.brands || 0 ) + Object.keys( this.own ).length;
			return ( iconConfig().categories || [] ).map( item => ( { name: item.name, label: item.label, count: counts[ item.name ] || 0 } ) ).filter( item => item.count );
		},

		shownWeights() {
			return this.weights.filter( weight => ( this.style === 'all' || this.style === weight.name ) && this.paths[ weight.name ] );
		},

		filtered() {

			const words = this.query.trim().toLowerCase().split( /\s+/ ).filter( Boolean );
			const items = [];

			this.names.forEach( name => {

				const own = this.own[ name ];
				const meta = this.meta[ name ];
				const categories = own ? 'brands' : String( meta[0] || '' );

				if ( this.category !== 'all' && categories.split( ',' ).indexOf( this.category ) < 0 ) return;

				if ( words.length ) {
					const hay = name + ' ' + ( own ? '' : String( meta[1] || '' ) );
					if ( ! words.every( word => hay.indexOf( word ) > -1 ) ) return;
				}

				// Our own icons have one drawing, whatever the weight.
				if ( own ) {
					items.push( { key: name, name, weight: '', weightLabel: '', title: iconTitle( name ), box: '0 0 ' + own[0] + ' ' + own[1], path: own[2], rule: own[3] } );
					return;
				}

				this.shownWeights.forEach( weight => {
					const path = this.paths[ weight.name ][ name ];
					if ( path ) items.push( { key: name + ':' + weight.name, name, weight: weight.name, weightLabel: weight.label, title: iconTitle( name ), box: '0 0 256 256', path, rule: '' } );
				} );

			} );

			return items;
		},

		visible() {
			return this.filtered.slice( 0, this.limit );
		},

		// Every icon of the chosen style: own icons once, the set once per weight.
		total() {
			return Object.keys( this.own ).length + Object.keys( this.meta ).length * this.weightCount;
		},

		requestUrl() {
			const url = String( iconConfig().requestUrl || '' );
			return /^https:\/\//.test( url ) ? url : '';
		},

		countText() {
			return String( this.text( 'icon-count', '%1$s of %2$s icons' ) )
				.replace( '%1$s', this.number( this.filtered.length ) )
				.replace( '%2$s', this.number( this.total ) );
		},
	},

	watch: {
		query() {
			this.resetScroll();
		},
	},

	async mounted() {

		// The current icon: its weight first, so it is picked and in view at once.
		const current = iconParts( this.value );
		const first = current.weight || iconConfig().defaultWeight || 'regular';

		const [ meta ] = await Promise.all( [ loadIconData( 'meta' ), this.loadWeight( first ) ] );

		if ( ! meta || ! this.paths[ first ] ) {
			this.failed = true;
			this.loading = false;
			return;
		}

		this.meta = meta.icons || {};
		this.own = meta.own || {};
		this.loading = false;

		if ( current.name ) {
			const key = this.own[ current.name ] ? current.name : current.name + ':' + first;
			const found = this.filtered.find( item => item.key === key );
			if ( found ) {
				this.selected = found;
				this.$nextTick( () => this.scrollToSelected() );
			}
		}

		// The other weights, for Style: All.
		this.weights.forEach( weight => this.loadWeight( weight.name ) );

	},

	methods: {
		text( key, fallback ) {
			const value = typeof this.trans_ === 'function' ? this.trans_( key ) : '';
			return value || fallback;
		},

		number( value ) {
			return Number( value ).toLocaleString();
		},

		sprintfText( format, value ) {
			return String( format ).replace( '%s', value );
		},

		async loadWeight( name ) {
			if ( this.paths[ name ] ) return;
			const data = await loadIconData( name );
			if ( data ) this.paths = Object.assign( {}, this.paths, { [ name ]: Object.freeze( data ) } );
		},

		setStyle( name ) {
			this.style = name;
			this.resetScroll();
		},

		setCategory( name ) {
			this.category = name;
			this.resetScroll();
		},

		isSelected( item ) {
			return !! this.selected && this.selected.key === item.key;
		},

		select( item ) {
			this.selected = item;
		},

		insert() {
			if ( ! this.selected ) return;
			this.$emit( 'insert', iconValue( this.selected.name, this.selected.weight ) );
		},

		resetScroll() {
			this.limit = STEP;
			if ( this.$refs.grid ) this.$refs.grid.scrollTop = 0;
		},

		onScroll( event ) {
			const el = event.target;
			if ( el.scrollTop + el.clientHeight > el.scrollHeight - 300 && this.limit < this.filtered.length ) {
				this.limit += STEP;
			}
		},

		scrollToSelected() {
			const index = this.filtered.findIndex( item => item.key === this.selected.key );
			if ( index < 0 ) return;
			if ( index >= this.limit ) this.limit = index + STEP;
			this.$nextTick( () => {
				const grid = this.$refs.grid;
				const item = grid && grid.querySelector( '.wps-ui-iconlib__item.is-on' );
				if ( item ) grid.scrollTop = item.offsetTop - grid.clientHeight / 2 + item.offsetHeight / 2;
			} );
		},
	},
};
</script>
