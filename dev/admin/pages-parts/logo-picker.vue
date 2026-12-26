<template>
	<wps-ui-field :label="label" :name="name" :field_options="frame">
		<div class="wps-logo-picker" @focusout="leave">

			<ul class="wps-logo-picker__chosen" v-if="ids.length" :aria-label="label">
				<li
					v-for="( id, index ) in ids"
					:key="id"
					class="wps-logo-picker__chip"
					:class="{ 'is-gone': isGone( id ), 'is-dragged': dragged === index, 'is-over': over === index && dragged !== index }"
					:draggable="ordered ? 'true' : null"
					:tabindex="ordered ? 0 : null"
					@dragstart="dragStart( $event, index )"
					@dragover.prevent="over = index"
					@drop.prevent="drop( index )"
					@dragend="dragged = over = null"
					@keydown="onChipKey( $event, index )"
				>
					<img v-if="known[ id ] && known[ id ].image" :src="known[ id ].image" alt="" loading="lazy">
					<span class="wps-logo-picker__name">{{ nameOf( id ) }}<small v-if="noteOf( id )">{{ noteOf( id ) }}</small></span>
					<button type="button" class="wps-logo-picker__remove" :aria-label="trans_( 'ui-remove' ) + ': ' + nameOf( id )" @click.prevent="remove( id )"><wps-ui-icon name="close" :size="11"></wps-ui-icon></button>
				</li>
			</ul>

			<div class="wps-logo-picker__search">
				<wps-ui-icon name="search" :size="15"></wps-ui-icon>
				<input
					class="wps-ui-input"
					type="text"
					role="combobox"
					autocomplete="off"
					spellcheck="false"
					:id="name"
					:value="query"
					:placeholder="placeholderText"
					:aria-label="label"
					aria-autocomplete="list"
					:aria-expanded="open ? 'true' : 'false'"
					:aria-controls="listId"
					:aria-activedescendant="open && matches[ active ] ? listId + '-' + matches[ active ].id : null"
					@input.stop="type( $event.target.value )"
					@keydown="onKey"
				>
			</div>

			<ul class="wps-logo-picker__list" role="listbox" :id="listId" :aria-label="label" v-show="open">
				<li
					v-for="( logo, index ) in matches"
					:key="logo.id"
					:id="listId + '-' + logo.id"
					role="option"
					:aria-selected="index === active ? 'true' : 'false'"
					:class="{ 'is-active': index === active }"
					@mouseenter="active = index"
					@mousedown.prevent="choose( logo )"
				>
					<span class="wps-logo-picker__thumb"><img v-if="logo.image" :src="logo.image" alt=""></span>
					<span class="wps-logo-picker__name">{{ logo.title }}<small>{{ logo.note || '#' + logo.id }}</small></span>
				</li>
				<li class="wps-logo-picker__state" v-if="! matches.length" role="status">{{ searching ? trans_( 'ui-searching' ) : trans_( 'ui-nothing-found' ) }}</li>
			</ul>

		</div>
	</wps-ui-field>
</template>

<script>
/**
 * Chooses logos by name: a few letters bring the logos that match from the
 * server (route get_logos), so a site with thousands of logos never loads them
 * all here. The setting keeps the ids of the logos; the names shown are the ones
 * they have now.
 *
 * variant: { single: true, empty: 'The logo of this site' } takes one logo and
 * keeps its id, '0' for none. { ordered: ( values ) => true } tells from the settings
 * whether the chosen ones can change places.
 */
const WAIT = 250;

export default {
	inject: {
		wpsUiHost: { default: null },
	},

	props: {
		label: { type: String, default: '' },
		name: { type: String, default: '' },
		placeholder: { type: String, default: '' },
		modelValue: { default: () => [] },
		field_options: { type: Object, default: () => ( {} ) },
		variant: { type: Object, default: () => ( {} ) },
	},

	emits: [ 'update:modelValue' ],

	data() {
		return {
			query: '',
			found: [],
			known: {},
			// The ids asked from the server, to tell a deleted logo from one not read yet.
			asked: {},
			searching: false,
			open: false,
			active: 0,
			dragged: null,
			over: null,
			turn: 0,
			timer: null,
		};
	},

	computed: {
		frame() {
			return Object.assign( {}, this.field_options, { ui_layout: 'block' } );
		},

		listId() {
			return 'wps-logo-picker-' + this.name;
		},

		ids() {
			const value = this.modelValue;
			const list = Array.isArray( value ) ? value : [ value ];
			return list.map( item => String( item && typeof item === 'object' ? item.value : item ) ).filter( id => parseInt( id, 10 ) > 0 );
		},

		ordered() {
			if ( ! this.variant.ordered || this.ids.length < 2 ) return false;
			const values = this.wpsUiHost && this.wpsUiHost.settingsValues ? this.wpsUiHost.settingsValues() : {};
			return !! this.variant.ordered( values || {} );
		},

		matches() {
			return this.found.filter( logo => ! this.ids.includes( String( logo.id ) ) );
		},

		placeholderText() {
			if ( this.variant.single && ! this.ids.length && this.variant.empty ) return this.variant.empty;
			return this.placeholder || this.trans_( 'ui-logo-search' );
		},
	},

	watch: {
		ids: {
			immediate: true,
			handler: 'readNames',
		},
	},

	beforeUnmount() {
		window.clearTimeout( this.timer );
		this.turn++;
	},

	methods: {
		read( data ) {
			return new Promise( ( resolve, reject ) => {
				this.ajax( { data: Object.assign( { route: 'get_logos' }, data ) } )
					.then( answer => resolve( ( answer && Array.isArray( answer.data ) && answer.data ) || [] ) )
					.fail( reject );
			} );
		},

		// The names of the chosen logos, as they are now.
		readNames() {
			const missing = this.ids.filter( id => ! this.known[ id ] && ! this.asked[ id ] );
			if ( ! missing.length ) return;
			missing.forEach( id => { this.asked[ id ] = 'waiting'; } );
			this.read( { ids: missing.join( ',' ) } ).then( logos => {
				this.remember( logos );
				missing.forEach( id => { this.asked[ id ] = 'done'; } );
			} ).catch( () => missing.forEach( id => { delete this.asked[ id ]; } ) );
		},

		remember( logos ) {
			logos.forEach( logo => { this.known[ logo.id ] = logo; } );
		},

		isGone( id ) {
			return ! this.known[ id ] && this.asked[ id ] === 'done';
		},

		nameOf( id ) {
			return this.known[ id ] ? this.known[ id ].title : '#' + id;
		},

		noteOf( id ) {
			if ( this.isGone( id ) ) return this.trans_( 'ui-logo-deleted' );
			return this.known[ id ] ? this.known[ id ].note : '';
		},

		type( text ) {
			this.query = text;
			this.active = 0;
			window.clearTimeout( this.timer );
			const mine = ++this.turn;
			if ( ! text.trim() ) {
				this.close();
				return;
			}
			this.searching = true;
			this.open = true;
			this.timer = window.setTimeout( () => {
				this.read( { s: text.trim() } ).then( logos => {
					if ( mine !== this.turn ) return;
					this.found = logos;
					this.remember( logos );
					this.searching = false;
				} ).catch( () => {
					if ( mine !== this.turn ) return;
					this.found = [];
					this.searching = false;
				} );
			}, WAIT );
		},

		close() {
			this.open = false;
			this.searching = false;
			this.found = [];
		},

		choose( logo ) {
			this.remember( [ logo ] );
			this.turn++;
			window.clearTimeout( this.timer );
			this.query = '';
			this.close();
			this.save( this.variant.single ? [ String( logo.id ) ] : this.ids.concat( String( logo.id ) ) );
		},

		remove( id ) {
			this.save( this.ids.filter( item => item !== id ) );
		},

		save( ids ) {
			this.$emit( 'update:modelValue', this.variant.single ? ( ids[ 0 ] || '0' ) : ids );
		},

		onKey( event ) {
			if ( event.key === 'Backspace' && ! this.query && this.ids.length ) {
				this.remove( this.ids[ this.ids.length - 1 ] );
				return;
			}
			if ( ! this.open ) return;
			const count = this.matches.length;
			if ( event.key === 'ArrowDown' || event.key === 'ArrowUp' ) {
				event.preventDefault();
				if ( count ) this.active = ( this.active + ( event.key === 'ArrowDown' ? 1 : count - 1 ) ) % count;
			} else if ( event.key === 'Enter' ) {
				event.preventDefault();
				if ( this.matches[ this.active ] ) this.choose( this.matches[ this.active ] );
			} else if ( event.key === 'Escape' ) {
				event.stopPropagation();
				this.close();
			}
		},

		leave( event ) {
			if ( ! event.currentTarget.contains( event.relatedTarget ) ) this.close();
		},

		move( from, to ) {
			if ( from === null || from === to || to < 0 || to >= this.ids.length ) return;
			const ids = this.ids.slice();
			ids.splice( to, 0, ids.splice( from, 1 )[ 0 ] );
			this.save( ids );
		},

		dragStart( event, index ) {
			this.dragged = index;
			event.dataTransfer.effectAllowed = 'move';
			event.dataTransfer.setData( 'text/plain', String( index ) );
		},

		drop( index ) {
			this.move( this.dragged, index );
			this.dragged = this.over = null;
		},

		onChipKey( event, index ) {
			if ( ! this.ordered || event.target !== event.currentTarget ) return;
			const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[ event.key ];
			if ( ! step ) return;
			event.preventDefault();
			const to = index + step;
			const list = event.currentTarget.parentNode;
			this.move( index, to );
			this.$nextTick( () => list.children[ to ] && list.children[ to ].focus() );
		},
	},
};
</script>
