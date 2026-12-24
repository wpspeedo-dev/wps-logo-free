<template>
	<wps-ui-field :label="label" :name="name" :field_options="frame">

		<div class="wps-ui-gallery-card">
			<span class="wps-ui-gallery-card__thumb">
				<img v-if="currentItem && thumbOf( currentItem )" :src="thumbOf( currentItem )" alt="" loading="lazy" @error="hideImage">
			</span>
			<span class="wps-ui-gallery-card__text">
				<strong>{{ currentItem ? currentItem.label : '' }}</strong>
				<small v-if="currentItem && groupLabelOf( currentItem )">{{ groupLabelOf( currentItem ) }}</small>
			</span>
			<button type="button" class="wps-ui-btn wps-ui-btn--sm" :data-action="'browse-' + name" @click.prevent="openBrowser">{{ text( 'browse', 'Browse' ) }}</button>
		</div>

		<wps-ui-modal v-if="open" size="wide" flush :close-label="text( 'close', 'Close' )" @close="open = false">

			<template #head>
				<div class="wps-ui-grow">
					<h2 class="wps-ui-modal__title">{{ text( 'title', label ) }}</h2>
					<p class="wps-ui-muted wps-ui-sm" v-if="text( 'description', '' )">{{ text( 'description', '' ) }}</p>
				</div>
				<wps-ui-search class="wps-ui-gallery__search" v-model="search" :placeholder="text( 'search', 'Search' )" :clear-label="text( 'clear', 'Clear' )"></wps-ui-search>
			</template>

			<div class="wps-ui-gallery">

				<div class="wps-ui-gallery__bar">
					<div class="wps-ui-gallery__groups" role="group">
						<button type="button" class="wps-ui-gallery__group" :class="{ 'is-on': group == '' }" :aria-pressed="group == '' ? 'true' : 'false'" @click="group = ''">{{ text( 'all', 'All' ) }} <span>{{ visibleItems.length }}</span></button>
						<button type="button" class="wps-ui-gallery__group" v-for="_group in groups" :key="_group.key" :class="{ 'is-on': group == _group.key }" :aria-pressed="group == _group.key ? 'true' : 'false'" @click="group = _group.key">{{ _group.label }} <span>{{ countOf( _group.key ) }}</span></button>
					</div>
					<label class="wps-ui-gallery__free" v-if="hasLocked">
						<wps-ui-switch v-model="freeOnly"></wps-ui-switch>
						<span>{{ text( 'freeOnly', 'Free designs only' ) }}</span>
					</label>
				</div>

				<div class="wps-ui-gallery__grid" v-if="shownItems.length">
					<button
						type="button"
						v-for="item in shownItems"
						:key="item.value"
						class="wps-ui-gallery__item"
						:class="{ 'is-on': item.value == picked, 'is-locked': item.locked }"
						:aria-pressed="item.value == picked ? 'true' : 'false'"
						:aria-disabled="item.locked ? 'true' : null"
						:data-value="item.value"
						@click="choose( item )"
						@dblclick="choose( item, true )"
					>
						<span class="wps-ui-gallery__thumb"><img v-if="thumbOf( item )" :src="thumbOf( item )" alt="" loading="lazy" @error="hideImage"></span>
						<span class="wps-ui-gallery__meta">
							<strong>{{ item.label }}</strong>
							<wps-ui-lock v-if="item.locked"></wps-ui-lock>
							<span class="wps-ui-badge" v-else-if="hasLocked">{{ text( 'free', 'Free' ) }}</span>
							<wps-ui-icon v-if="item.value == picked" name="check" :size="16" :stroke="2.4" class="wps-ui-gallery__check"></wps-ui-icon>
						</span>
					</button>
				</div>

				<wps-ui-empty v-else icon="search" :title="text( 'empty', 'Nothing found' )"></wps-ui-empty>

			</div>

			<template #foot>
				<button type="button" class="wps-ui-btn" @click="open = false">{{ text( 'cancel', 'Cancel' ) }}</button>
				<button type="button" class="wps-ui-btn wps-ui-btn--primary" data-action="gallery-use" :disabled="! pickedItem" @click="apply">{{ useLabel }}</button>
			</template>

		</wps-ui-modal>

	</wps-ui-field>
</template>

<script>
import { hostMixin } from './host';
import { optionsMixin } from './options';

/**
 * A dropdown with many options that are easier to pick by eye: the current
 * one on a card, all of them in a window with pictures, groups and search.
 *
 * variant: {
 *   meta: { [value]: { group, thumb } },
 *   groups: [ { key, label } ],
 *   labels: { title, description, search, browse, all, free, freeOnly, cancel, use ('Use %s'), empty, close, clear },
 * }
 */
export default {
	mixins: [ hostMixin, optionsMixin ],

	data: () => ( {
		open: false,
		search: '',
		group: '',
		freeOnly: false,
		picked: '',
	} ),

	computed: {
		frame() {
			return Object.assign( {}, this.field_options, { ui_layout: 'block' } );
		},

		groups() {
			return this.variant.groups || [];
		},

		hasLocked() {
			return this.items.some( item => item.locked );
		},

		// After search and the free switch, before the group.
		visibleItems() {
			const needle = this.search.trim().toLowerCase();
			return this.items.filter( item => {
				if ( this.freeOnly && item.locked ) return false;
				if ( needle && item.label.toLowerCase().indexOf( needle ) === -1 ) return false;
				return true;
			} );
		},

		shownItems() {
			if ( ! this.group ) return this.visibleItems;
			return this.visibleItems.filter( item => this.groupOf( item ) == this.group );
		},

		pickedItem() {
			return this.items.find( item => item.value == this.picked ) || null;
		},

		useLabel() {
			const format = this.text( 'use', 'Use %s' );
			return format.replace( '%s', this.pickedItem ? this.pickedItem.label : '' ).trim();
		},
	},

	methods: {
		text( key, fallback ) {
			return ( this.variant.labels && this.variant.labels[ key ] ) || fallback;
		},

		// A picture that is not there leaves the plain tile.
		hideImage( event ) {
			event.target.style.visibility = 'hidden';
		},

		metaOf( item ) {
			return ( this.variant.meta && this.variant.meta[ item.value ] ) || {};
		},

		thumbOf( item ) {
			return this.metaOf( item ).thumb || '';
		},

		groupOf( item ) {
			return this.metaOf( item ).group || '';
		},

		groupLabelOf( item ) {
			const group = this.groups.find( _group => _group.key == this.groupOf( item ) );
			return group ? group.label : '';
		},

		countOf( group ) {
			return this.visibleItems.filter( item => this.groupOf( item ) == group ).length;
		},

		openBrowser() {
			this.search = '';
			this.group = '';
			this.picked = this.currentValue;
			this.open = true;
		},

		choose( item, applyNow ) {
			if ( item.locked ) return;
			this.picked = item.value;
			if ( applyNow ) this.apply();
		},

		apply() {
			if ( this.pickedItem ) this.pick( this.pickedItem );
			this.open = false;
		},
	},
};
</script>
