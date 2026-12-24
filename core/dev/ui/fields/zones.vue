<template>
	<wps-ui-field :label="label" :name="name" :field_options="frame">
		<div class="wps-ui-zones" :class="{ 'is-loading': loading }">

			<p class="wps-ui-zones__state" v-if="! zones.length">{{ loading || ! probe ? text( 'loading', 'Reading the zones of this theme' ) : text( 'none', 'Add an item first: the zones are read from one of them.' ) }}</p>

			<section
				v-for="zone in zones"
				:key="zone.id"
				class="wps-ui-zones__zone"
				:class="{ 'is-over': over && over.list === zone.id, 'is-lines': zone.kind === 'lines' }"
				:data-zone="zone.id"
				@dragover="dragOver( $event, zone, zone.items.length )"
				@drop.prevent="drop( zone, zone.items.length )"
			>
				<header class="wps-ui-zones__head">
					<span class="wps-ui-zones__name">{{ zone.label }}</span>
					<span class="wps-ui-zones__main" v-if="zone.main">{{ text( 'main', 'main zone' ) }}</span>
				</header>

				<ul class="wps-ui-zones__chips" :aria-label="zone.label">
					<li
						v-for="( item, index ) in zone.items"
						:key="item.token"
						class="wps-ui-zones__chip"
						:class="{ 'is-fixed': fixed, 'is-dragged': dragged && dragged.token === item.token, 'is-before': isOver( zone, index ) }"
						:data-item="item.token"
						:draggable="fixed ? 'false' : 'true'"
						:tabindex="fixed && item.pinned ? null : 0"
						:aria-label="fixed ? item.label : item.label + '. ' + text( 'keys', 'Arrow keys move it, Delete removes it.' )"
						@dragstart="dragStart( $event, zone, item )"
						@dragover.stop="dragOver( $event, zone, index )"
						@drop.prevent.stop="drop( zone, index )"
						@dragend="dragEnd"
						@keydown="onKey( $event, zone, index )"
					>
						<span class="wps-ui-zones__grip" aria-hidden="true" v-if="! fixed"><wps-ui-icon name="grip" :size="12"></wps-ui-icon></span>
						<span class="wps-ui-zones__label">{{ item.label }}</span>
						<button type="button" class="wps-ui-zones__remove" v-if="! item.pinned" tabindex="-1" :title="text( 'remove', 'Remove' )" :aria-label="text( 'remove', 'Remove' ) + ': ' + item.label" @click.prevent.stop="remove( zone, index )"><wps-ui-icon name="close" :size="11"></wps-ui-icon></button>
					</li>
					<li class="wps-ui-zones__empty" v-if="! zone.items.length">{{ text( 'empty', 'Nothing here. Drag an item in, or add one.' ) }}</li>
				</ul>

				<div class="wps-ui-zones__actions">
				<label class="wps-ui-zones__add" v-if="! fixed || choices( zone, false ).length || lockedChoices.length">
					<wps-ui-icon name="plus" :size="12"></wps-ui-icon>
					<span>{{ text( 'add', 'Add' ) }}</span>
					<select :aria-label="text( 'add', 'Add' ) + ': ' + zone.label" @change="add( $event, zone )">
						<option value="">{{ text( 'add', 'Add' ) }}</option>
						<option v-for="option in choices( zone, false )" :key="option.value" :value="option.value">{{ option.label }}</option>
						<optgroup v-if="fieldChoices( zone ).length" :label="text( 'fields', 'Single lines' )">
							<option v-for="option in fieldChoices( zone )" :key="'field-' + option.value" :value="option.value">{{ option.label }}</option>
						</optgroup>
						<optgroup v-if="choices( zone, true ).length" :label="text( 'again', 'Show once more' )">
							<option v-for="option in choices( zone, true )" :key="option.value" :value="option.value">{{ option.label }}</option>
						</optgroup>
						<option v-for="option in lockedChoices" :key="'locked-' + option.value" value="" disabled>{{ option.label }}</option>
					</select>
				</label>
				<label class="wps-ui-zones__style" :class="{ 'is-set': zone.style }" v-if="zone.styled">
					<span class="wps-ui-zones__style-name">{{ text( 'style', 'Info as' ) }}:</span>
					<span class="wps-ui-zones__style-value">{{ zone.style ? styles[ zone.style ] : text( 'as_theme', 'Theme default' ) }}</span>
					<wps-ui-icon name="chevron-down" :size="11"></wps-ui-icon>
					<select :value="zone.style" :aria-label="text( 'style', 'Info as' ) + ': ' + zone.label" @change="setStyle( zone, $event.target.value )">
						<option value="">{{ text( 'as_theme', 'Theme default' ) }}</option>
						<option v-for="( styleLabel, styleKey ) in styles" :key="styleKey" :value="styleKey">{{ styleLabel }}</option>
					</select>
				</label>
				</div>
			</section>

			<p class="wps-ui-zones__note" v-if="fixed && zones.length">{{ text( 'fixed', 'Items show in the order of the theme.' ) }}</p>

			<div class="wps-ui-zones__foot" v-if="zones.length && isSet">
				<button type="button" class="wps-ui-zones__reset" @click.prevent="reset"><wps-ui-icon name="reset" :size="13"></wps-ui-icon><span>{{ text( 'reset', 'As the theme has it' ) }}</span></button>
			</div>

		</div>
	</wps-ui-field>
</template>

<script>
import { hostMixin } from './host';

const MAIN_ZONES = [ 'content', 'below_photo', 'rows', 'left' ];

/**
 * The zones of a view: one tag field per zone of the chosen theme. What a
 * zone lists shows there, in that order. It is another look of a dropdown
 * that takes several options (`multiple`) and saves one flat list of tokens:
 *
 *   [ '@content', 'name', 'info', '@footer', 'social', '#info', 'email', 'mobile' ]
 *
 * `@zone` starts a zone, `#list` starts the lines of a list item (a box of
 * lines), everything else is an item. A token is unique in the list, so
 * an item shown a second time is `divider~2`. An empty list means: as the
 * theme has it, with the older Show/Hide settings.
 *
 * A control asks for it with `zones`:
 *
 *   zones: {
 *     context: 'general',            // sent to the page when it is asked for the zones
 *     items: { name: 'Name', ... },  // what a zone can list
 *     lines: { email: 'Email', ... },// what a list item can list
 *     lists: { info: 'Lines of ...' },// list items: key => label of their lines
 *     zones: { content: 'Content' }, // labels of the zones
 *     depends: [ 'theme' ],          // settings that change which zones there are
 *     switches: [ 'social', ... ], prefix: 'show_', // older settings kept in step ('true' / 'false')
 *     fill: { info: [ 'email', ... ] }, // lines a list item gets when it comes in with none
 *     fields: { email: 'Email' },   // lines a zone can also list by themselves, outside a list item
 *     styles: { icon: 'Icon' }, styled: [ 'info' ], // how the lines of a zone show, saved as `!icon` (`!icon~2`) after the zone;
 *                                   // offered while the zone lists a `styled` item or a field
 *     fixed: true, free: [ 'social', ... ], // a lower edition: only the `free` items are added and removed, each in the
 *                                   // place the theme has for it; no dragging, no lists of lines, the rest shows locked
 *     text: { add, remove, empty, reset, loading, none, main, again, keys },
 *   }
 *
 * The page tells which zones the theme has through wpsUiHost.zones( context ),
 * a promise of { current, theme, all } (lists of tokens): `current` is what shows
 * now (the start, while nothing is saved), `theme` what the theme shows by itself,
 * `all` what it shows with everything turned on (where a fixed item goes).
 */
export default {
	mixins: [ hostMixin ],
	emits: [ 'input', 'update:modelValue' ],
	inheritAttrs: false,

	inject: {
		wpsEditorField: { default: null },
	},

	props: {
		name: { type: String, default: '' },
		label: { type: String, default: '' },
		value: { type: [ Array, String, Object ], default: () => [] },
		modelValue: { type: [ Array, String, Object ], default: undefined },
		options: { type: [ Array, Object ], default: () => [] },
		field_options: { type: Object, default: () => ( {} ) },
	},

	data() {
		return { probe: null, loading: false, asked: 0, timer: null, dragged: null, over: null };
	},

	computed: {
		frame() {
			return Object.assign( {}, this.field_options, { ui_layout: 'block' } );
		},

		config() {
			return this.field_options.zones && typeof this.field_options.zones === 'object' ? this.field_options.zones : {};
		},

		// The saved tokens, as plain text.
		sequence() {
			const raw = typeof this.modelValue !== 'undefined' ? this.modelValue : this.value;
			if ( ! Array.isArray( raw ) ) return [];
			return raw
				.map( item => ( item && typeof item === 'object' ? item.value : item ) )
				.filter( item => typeof item === 'string' && item !== '' );
		},

		isSet() {
			return this.sequence.length > 0;
		},

		// Only what shows can change: every item keeps the place the theme has for it.
		fixed() {
			return !! this.config.fixed;
		},

		free() {
			return this.config.free || [];
		},

		// How the lines of a zone can show.
		styles() {
			return ! this.fixed && this.config.styles && ! Array.isArray( this.config.styles ) ? this.config.styles : {};
		},

		// Lines a zone can list by themselves.
		fields() {
			return ! this.fixed && this.config.fields && ! Array.isArray( this.config.fields ) ? this.config.fields : {};
		},

		// Labels of everything a zone can list.
		itemLabels() {
			return Object.assign( {}, this.fields, this.config.items || {} );
		},

		// What a higher edition adds, shown locked in the list to add from.
		lockedChoices() {
			if ( ! this.fixed ) return [];
			const prefix = this.uiHost().lockedPrefix || '';
			const labels = this.config.items || {};
			return Object.keys( labels ).filter( key => ! this.free.includes( key ) && ! this.shownKeys.includes( key ) ).map( key => ( { value: key, label: prefix + labels[ key ] } ) );
		},

		shownKeys() {
			return [].concat( ...Object.values( this.model.zones ) ).map( this.keyOf );
		},

		// Zones and lists as they are now: saved, or as the page shows them.
		model() {
			const saved = this.parse( this.isSet ? this.sequence : ( this.probe ? this.probe.current : [] ) );
			const shown = this.parse( this.probe ? this.probe.current : [] );
			const theme = this.parse( this.probe ? ( this.probe.theme.length ? this.probe.theme : this.probe.current ) : [] );

			if ( this.fixed ) return this.fixedModel( saved );

			const keys = theme.order.length ? theme.order : saved.order;
			const main = MAIN_ZONES.find( key => keys.includes( key ) ) || keys[ 0 ] || '';
			const zones = {};
			const styles = {};
			keys.forEach( key => {
				zones[ key ] = ( saved.zones[ key ] || [] ).slice();
				if ( saved.styles[ key ] && saved.styles[ key ] in this.styles ) styles[ key ] = saved.styles[ key ];
			} );

			// Zones saved for another theme go to the main zone.
			saved.order.forEach( key => {
				if ( ! keys.includes( key ) && main ) zones[ main ].push( ...saved.zones[ key ] );
			} );

			const lists = {};
			Object.keys( this.config.lists || {} ).forEach( key => {
				lists[ key ] = ( saved.lists[ key ] || shown.lists[ key ] || [] ).slice();
			} );

			return { keys, main, zones, lists, styles };
		},

		zones() {
			const model = this.model;
			const config = this.config;
			const out = model.keys.map( key => ( {
				id: '@' + key,
				key,
				kind: 'items',
				label: ( config.zones && config.zones[ key ] ) || key,
				main: ! this.fixed && key === model.main && model.keys.length > 1,
				style: ( model.styles && model.styles[ key ] ) || '',
				styled: Object.keys( this.styles ).length > 0 && model.zones[ key ].some( token => ( config.styled || [] ).includes( this.keyOf( token ) ) || this.keyOf( token ) in this.fields ),
				items: model.zones[ key ].map( token => ( { token, label: this.labelOf( token, this.itemLabels ), pinned: this.fixed && ! this.free.includes( this.keyOf( token ) ) } ) ),
			} ) );

			if ( this.fixed ) return out;

			// The lines of a list item, while a zone shows that item.
			const listed = [].concat( ...Object.values( model.zones ) ).map( this.keyOf );
			Object.keys( model.lists ).forEach( key => {
				if ( ! listed.includes( key ) ) return;
				out.push( {
					id: '#' + key,
					key,
					kind: 'lines',
					label: config.lists[ key ],
					main: false,
					items: model.lists[ key ].map( token => ( { token, label: this.labelOf( token, config.lines ) } ) ),
				} );
			} );

			return out;
		},

		// Changes when the theme may have other zones.
		themeSignature() {
			return JSON.stringify( ( this.config.depends || [] ).map( key => this.hostValues()[ key ] ) );
		},

		// Changes when what the page shows may be different; only matters while nothing is saved.
		shownSignature() {
			if ( this.isSet ) return '';
			const values = this.hostValues();
			const prefix = this.config.prefix || '';
			return JSON.stringify( Object.keys( values ).filter( key => prefix && key.indexOf( prefix ) === 0 && key !== this.name ).map( key => values[ key ] ) );
		},
	},

	watch: {
		themeSignature() { this.askSoon(); },
		shownSignature( now, before ) { if ( now && before ) this.askSoon(); },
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

		hostValues() {
			const host = this.uiHost();
			return ( typeof host.settingsValues === 'function' && host.settingsValues() ) || {};
		},

		// `divider~2` is the item `divider`.
		keyOf( token ) {
			const at = token.indexOf( '~' );
			return at < 0 ? token : token.slice( 0, at );
		},

		labelOf( token, labels ) {
			const key = this.keyOf( token );
			return ( labels && labels[ key ] ) || key;
		},

		parse( tokens ) {
			const out = { order: [], zones: {}, lists: {}, styles: {} };
			let into = null;
			let zone = '';
			( tokens || [] ).forEach( token => {
				// `!icon`: how the lines of the zone show.
				if ( token[ 0 ] === '!' ) {
					if ( zone ) out.styles[ zone ] = this.keyOf( token ).slice( 1 );
					return;
				}
				if ( token[ 0 ] === '@' || token[ 0 ] === '#' ) {
					const key = token.slice( 1 );
					const group = token[ 0 ] === '@' ? out.zones : out.lists;
					if ( ! group[ key ] ) {
						group[ key ] = [];
						if ( token[ 0 ] === '@' ) out.order.push( key );
					}
					into = group[ key ];
					zone = token[ 0 ] === '@' ? key : '';
					return;
				}
				if ( into && ! into.includes( token ) ) into.push( token );
			} );
			return out;
		},

		// Fixed: the zones and the order are those of the theme with everything on;
		// the saved list only says which of the items show.
		fixedModel( saved ) {
			const probe = this.probe || { current: [], theme: [], all: [] };
			const place = this.parse( probe.all.length ? probe.all : probe.current );
			const shown = [].concat( ...Object.values( saved.zones ) ).map( this.keyOf );
			const zones = {};
			place.order.forEach( key => {
				// What this edition cannot turn off shows as the page has it.
				zones[ key ] = place.zones[ key ].filter( token => shown.includes( this.keyOf( token ) ) || ! this.free.includes( this.keyOf( token ) ) );
			} );
			return { keys: place.order, main: '', zones, lists: {}, styles: {}, place };
		},

		askSoon() {
			clearTimeout( this.timer );
			this.timer = setTimeout( () => this.ask(), 350 );
		},

		// Ask the page which zones the theme has.
		ask() {
			const host = this.uiHost();
			if ( typeof host.zones !== 'function' ) {
				this.probe = { current: [], theme: [], all: [] };
				return;
			}
			const turn = ++this.asked;
			this.loading = true;
			Promise.resolve( host.zones( this.config.context || '' ) ).then( answer => {
				if ( turn !== this.asked ) return;
				const list = value => ( Array.isArray( value ) ? value.filter( token => typeof token === 'string' ) : [] );
				this.probe = { current: list( answer && answer.current ), theme: list( answer && answer.theme ), all: list( answer && answer.all ) };
			} ).catch( () => {
				if ( turn === this.asked && ! this.probe ) this.probe = { current: [], theme: [], all: [] };
			} ).then( () => {
				if ( turn === this.asked ) this.loading = false;
			} );
		},

		// A copy of the zones and lists to change, then save.
		edit( change ) {
			const model = this.model;
			const lists = { '@': {}, '#': {}, styles: Object.assign( {}, model.styles ) };
			model.keys.forEach( key => { lists[ '@' ][ key ] = model.zones[ key ].slice(); } );
			Object.keys( model.lists ).forEach( key => { lists[ '#' ][ key ] = model.lists[ key ].slice(); } );

			change( id => lists[ id[ 0 ] ][ id.slice( 1 ) ], lists );

			const tokens = [];
			[ '@', '#' ].forEach( mark => {
				Object.keys( lists[ mark ] ).forEach( key => {
					tokens.push( mark + key );
					// A token is unique in the list: a second zone with the same style gets `!icon~2`.
					if ( mark === '@' && lists.styles[ key ] ) {
						let style = '!' + lists.styles[ key ];
						for ( let count = 2; tokens.includes( style ); count++ ) style = '!' + lists.styles[ key ] + '~' + count;
						tokens.push( style );
					}
					tokens.push( ...lists[ mark ][ key ] );
				} );
			} );

			this.send( tokens );
			this.mirror( [].concat( ...Object.values( lists[ '@' ] ) ).map( this.keyOf ) );
		},

		send( value ) {
			this.$emit( 'input', value );
			this.$emit( 'update:modelValue', value );
		},

		// Keep the older Show/Hide settings in step, for conditions of other controls and older versions.
		mirror( shown ) {
			if ( typeof this.wpsEditorField !== 'function' ) return;
			const prefix = this.config.prefix || '';
			( this.config.switches || [] ).forEach( key => {
				const field = this.wpsEditorField( prefix + key );
				if ( ! field || ! this.takes( field, 'true' ) || ! this.takes( field, 'false' ) ) return;
				if ( shown === null ) {
					field.value = 'default' in field ? field.default : '';
					return;
				}
				field.value = shown.includes( key ) ? 'true' : 'false';
			} );
		},

		takes( field, value ) {
			const options = field.options;
			if ( Array.isArray( options ) ) return options.some( option => String( option && typeof option === 'object' ? option.value : option ) === value );
			return !! options && typeof options === 'object' && value in options;
		},

		reset() {
			this.send( [] );
			this.mirror( null );
			this.askSoon();
		},

		// What a zone can still take: items not shown yet, or (again) those shown already.
		choices( zone, again ) {
			if ( this.fixed ) {
				if ( again || zone.kind !== 'items' ) return [];
				const here = ( this.model.place.zones[ zone.key ] || [] ).map( this.keyOf );
				return here.filter( key => this.free.includes( key ) && ! this.shownKeys.includes( key ) ).map( key => ( { value: key, label: this.labelOf( key, this.config.items ) } ) );
			}
			const labels = ( zone.kind === 'lines' ? this.config.lines : ( again ? this.itemLabels : this.config.items ) ) || {};
			const used = [].concat( ...this.zones.filter( other => other.kind === zone.kind ).map( other => other.items.map( item => this.keyOf( item.token ) ) ) );
			return Object.keys( labels )
				.filter( key => used.includes( key ) === again )
				.map( key => ( { value: key, label: labels[ key ] } ) );
		},

		// The lines a zone can list by themselves and does not list yet.
		fieldChoices( zone ) {
			if ( this.fixed || zone.kind !== 'items' ) return [];
			const used = [].concat( ...this.zones.filter( other => other.kind === 'items' ).map( other => other.items.map( item => this.keyOf( item.token ) ) ) );
			return Object.keys( this.fields ).filter( key => ! used.includes( key ) ).map( key => ( { value: key, label: this.fields[ key ] } ) );
		},

		setStyle( zone, style ) {
			this.edit( ( list, lists ) => {
				if ( style && style in this.styles ) lists.styles[ zone.key ] = style;
				else delete lists.styles[ zone.key ];
			} );
		},

		// A token no list has yet: `divider`, then `divider~2`.
		freeToken( key, lists ) {
			const taken = [].concat( ...Object.values( lists[ '@' ] ), ...Object.values( lists[ '#' ] ) );
			if ( ! taken.includes( key ) ) return key;
			let count = 2;
			while ( taken.includes( key + '~' + count ) ) count++;
			return key + '~' + count;
		},

		add( event, zone ) {
			const key = event.target.value;
			event.target.value = '';
			if ( ! key ) return;
			if ( this.fixed ) return this.sendFixed( this.shownKeys.concat( key ) );
			this.edit( ( list, lists ) => {
				list( zone.id ).push( this.freeToken( key, lists ) );
				// A list item that comes in without lines gets the usual ones.
				const lines = lists[ '#' ][ key ];
				const usual = ( this.config.fill && this.config.fill[ key ] ) || [];
				if ( zone.kind !== 'items' || ! lines || lines.length ) return;
				usual.forEach( line => {
					if ( this.config.lines && line in this.config.lines ) lines.push( this.freeToken( line, lists ) );
				} );
			} );
		},

		remove( zone, index ) {
			if ( this.fixed ) {
				const gone = this.keyOf( zone.items[ index ].token );
				if ( ! this.free.includes( gone ) ) return;
				return this.sendFixed( this.shownKeys.filter( key => key !== gone ) );
			}
			this.edit( list => list( zone.id ).splice( index, 1 ) );
		},

		// Fixed: save what shows, every item in the theme's own place.
		sendFixed( shown ) {
			const place = this.model.place;
			const tokens = [];
			place.order.forEach( key => {
				tokens.push( '@' + key, ...place.zones[ key ].filter( token => shown.includes( this.keyOf( token ) ) || ! this.free.includes( this.keyOf( token ) ) ) );
			} );
			this.send( tokens );
			this.mirror( shown );
		},

		// Move an item to a place of a list of the same kind.
		move( from, token, to, index ) {
			this.edit( list => {
				const source = list( from );
				const target = list( to );
				const at = source.indexOf( token );
				if ( at < 0 || ! target ) return;
				source.splice( at, 1 );
				if ( source === target && at < index ) index--;
				target.splice( Math.max( 0, Math.min( index, target.length ) ), 0, token );
			} );
		},

		onKey( event, zone, index ) {
			const key = event.key;
			const token = zone.items[ index ].token;
			let handled = true;

			if ( key === 'Delete' || key === 'Backspace' ) {
				this.remove( zone, index );
			} else if ( this.fixed ) {
				handled = false;
			} else if ( ( key === 'ArrowLeft' || key === 'ArrowUp' ) && index > 0 ) {
				this.move( zone.id, token, zone.id, index - 1 );
			} else if ( ( key === 'ArrowRight' || key === 'ArrowDown' ) && index < zone.items.length - 1 ) {
				this.move( zone.id, token, zone.id, index + 2 );
			} else {
				handled = false;
			}

			if ( ! handled ) return;
			event.preventDefault();
			this.$nextTick( () => {
				const chip = this.$el && this.$el.querySelector ? this.$el.querySelector( '[data-item="' + token + '"]' ) : null;
				if ( chip ) chip.focus();
			} );
		},

		dragStart( event, zone, item ) {
			if ( this.fixed ) return event.preventDefault();
			this.dragged = { list: zone.id, kind: zone.kind, token: item.token };
			if ( event.dataTransfer ) {
				event.dataTransfer.effectAllowed = 'move';
				// Firefox starts a drag only with data.
				event.dataTransfer.setData( 'text/plain', item.label );
			}
		},

		dragOver( event, zone, index ) {
			if ( ! this.dragged || this.dragged.kind !== zone.kind ) return;
			event.preventDefault();
			this.over = { list: zone.id, index };
		},

		isOver( zone, index ) {
			return !! this.over && this.over.list === zone.id && this.over.index === index;
		},

		drop( zone, index ) {
			const dragged = this.dragged;
			this.dragEnd();
			if ( ! dragged || dragged.kind !== zone.kind ) return;
			this.move( dragged.list, dragged.token, zone.id, index );
		},

		dragEnd() {
			this.dragged = null;
			this.over = null;
		},
	},
};
</script>
