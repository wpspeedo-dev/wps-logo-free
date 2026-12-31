<template>
	<wps-ui-field :label="label" :name="name" :field_options="frame">
		<div class="wps-ui-shown" :class="{ 'is-loading': loading }">

			<p class="wps-ui-shown__state" v-if="! groups.length">{{ loading || ! probe ? text( 'loading', 'Reading the design' ) : text( 'none', 'Nothing to choose in this design.' ) }}</p>

			<div v-for="group in groups" :key="group.key" class="wps-ui-shown__group" role="group" :aria-label="group.label" :data-zone="'@' + group.key">
				<span class="wps-ui-shown__name" v-if="groups.length > 1">{{ group.label }}</span>
				<label v-for="item in group.items" :key="item.key" class="wps-ui-shown__item" :data-item="item.key">
					<wps-ui-switch :model-value="item.shown" @update:model-value="toggle( item.key, $event )"></wps-ui-switch>
					<span>{{ item.label }}</span>
				</label>
			</div>

			<button type="button" class="wps-ui-shown__reset" v-if="groups.length && saved.length" @click.prevent="reset"><wps-ui-icon name="reset" :size="13"></wps-ui-icon><span>{{ text( 'reset', 'As the theme has it' ) }}</span></button>

		</div>
	</wps-ui-field>
</template>

<script>
import { hostMixin } from './host';

/**
 * What an item shows: a switch for each part, in the place and the order the
 * design has for it. It is another look of a dropdown that takes several
 * options (`multiple`, `zones`) and saves one flat list, the zones of the
 * design with what shows in them:
 *
 *   [ '@content', 'name', 'description', '@end', 'button' ]
 *
 * An empty list means: as the design has it. The control gives `zones`:
 *
 *   zones: {
 *     context: 'card',                  // sent to the page when it is asked for the zones
 *     items: { name: 'Name', ... },     // what can be switched
 *     zones: { content: 'Content' },    // labels of the zones
 *     depends: [ 'theme' ],             // settings that change which zones there are
 *     prefix: 'show_',                  // older settings that say what shows while nothing is saved
 *     text: { loading, none, reset },
 *   }
 *
 * The page tells which zones the design has through wpsUiHost.zones( context ),
 * a promise of { current, all } (lists as above): what shows now, and what the
 * design shows with everything turned on.
 */
export default {
	mixins: [ hostMixin ],
	emits: [ 'input', 'update:modelValue' ],
	inheritAttrs: false,

	props: {
		name: { type: String, default: '' },
		label: { type: String, default: '' },
		value: { type: [ Array, String, Object ], default: () => [] },
		modelValue: { type: [ Array, String, Object ], default: undefined },
		field_options: { type: Object, default: () => ( {} ) },
	},

	data() {
		return { probe: null, loading: false, asked: 0, timer: null };
	},

	computed: {
		frame() {
			return Object.assign( {}, this.field_options, { ui_layout: 'block' } );
		},

		config() {
			return this.field_options.zones || {};
		},

		// The saved list, as plain text.
		saved() {
			const list = typeof this.modelValue !== 'undefined' ? this.modelValue : this.value;
			if ( ! Array.isArray( list ) ) return [];
			return list.map( item => ( item && typeof item === 'object' ? item.value : item ) ).filter( item => typeof item === 'string' && item );
		},

		shown() {
			return this.saved.length ? this.saved : ( this.probe ? this.probe.current : [] );
		},

		// Every zone and item of the design, in its order.
		design() {
			if ( ! this.probe ) return [];
			return this.probe.all.length ? this.probe.all : this.probe.current;
		},

		// The zones that have something to switch.
		groups() {
			const groups = [];
			const labels = this.config.items || {};
			this.design.forEach( token => {
				if ( token[ 0 ] === '@' ) {
					const key = token.slice( 1 );
					groups.push( { key, label: ( this.config.zones || {} )[ key ] || key, items: [] } );
				} else if ( groups.length && token in labels ) {
					groups[ groups.length - 1 ].items.push( { key: token, label: labels[ token ], shown: this.shown.includes( token ) } );
				}
			} );
			return groups.filter( group => group.items.length );
		},

		// Changes when the page may have other zones, or shows something else while nothing is saved.
		signature() {
			const values = ( typeof this.uiHost().settingsValues === 'function' && this.uiHost().settingsValues() ) || {};
			const prefix = this.saved.length ? '' : this.config.prefix;
			const keys = ( this.config.depends || [] ).concat( Object.keys( values ).filter( key => prefix && key.indexOf( prefix ) === 0 ) );
			return JSON.stringify( keys.map( key => values[ key ] ) );
		},
	},

	watch: {
		signature() { this.askSoon(); },
	},

	mounted() {
		this.ask();
	},

	beforeUnmount() {
		clearTimeout( this.timer );
	},

	methods: {
		text( key, fallback ) {
			return ( this.config.text && this.config.text[ key ] ) || fallback;
		},

		askSoon() {
			clearTimeout( this.timer );
			this.timer = setTimeout( () => this.ask(), 350 );
		},

		ask() {
			const host = this.uiHost();
			const turn = ++this.asked;
			const list = value => ( Array.isArray( value ) ? value.filter( token => typeof token === 'string' ) : [] );
			this.loading = true;
			Promise.resolve( typeof host.zones === 'function' ? host.zones( this.config.context || '' ) : null ).then( answer => {
				if ( turn === this.asked ) this.probe = { current: list( answer && answer.current ), all: list( answer && answer.all ) };
			} ).catch( () => {
				if ( turn === this.asked && ! this.probe ) this.probe = { current: [], all: [] };
			} ).then( () => {
				if ( turn === this.asked ) this.loading = false;
			} );
		},

		// What cannot be switched here stays in the list as it is.
		toggle( key, on ) {
			const labels = this.config.items || {};
			this.send( this.design.filter( token => {
				if ( token === key ) return on;
				return token[ 0 ] === '@' || ! ( token in labels ) || this.shown.includes( token );
			} ) );
		},

		reset() {
			this.send( [] );
			this.askSoon();
		},

		send( value ) {
			this.$emit( 'input', value );
			this.$emit( 'update:modelValue', value );
		},
	},
};
</script>
