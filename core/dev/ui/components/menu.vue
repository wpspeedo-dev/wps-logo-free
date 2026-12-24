<template>
	<div class="wps-ui-menu" ref="root" @keydown.esc="close">
		<span @click.stop="toggle">
			<slot name="trigger" :open="open"></slot>
		</span>
		<div class="wps-ui-menu__list" ref="list" :class="[ align === 'start' && 'wps-ui-menu__list--start', up && 'wps-ui-menu__list--up' ]" :style="fixedStyle" v-if="open" role="menu" @click="close">
			<slot :close="close"></slot>
		</div>
	</div>
</template>

<script>
/**
 * A dropdown menu. The trigger slot opens it; a click outside, on an item
 * or Escape closes it. Items are .wps-ui-menu__item buttons.
 *
 * fixed: place the list against the window, for a menu inside a box that
 * scrolls (a table). It then closes when anything scrolls.
 */
export default {
	emits: [ 'open', 'close' ],

	props: {
		align: { type: String, default: 'end' },
		up: { type: Boolean, default: false },
		fixed: { type: Boolean, default: false },
	},

	data: () => ( { open: false, fixedStyle: null } ),

	mounted() {
		this.onDocClick = ( event ) => {
			if ( this.open && this.$refs.root && ! this.$refs.root.contains( event.target ) ) this.close();
		};
		document.addEventListener( 'click', this.onDocClick );
		// A scroll event can arrive a frame after the scroll that brought the
		// trigger into view, so close only when the trigger did move.
		this.onMove = () => {
			const now = this.$refs.root ? this.$refs.root.getBoundingClientRect() : null;
			if ( ! now || ! this.placedAt || Math.abs( now.top - this.placedAt.top ) > 1 || Math.abs( now.left - this.placedAt.left ) > 1 ) this.close();
		};
	},

	unmounted() {
		document.removeEventListener( 'click', this.onDocClick );
		this.unwatchMove();
	},

	methods: {
		toggle() {
			this.open ? this.close() : this.show();
		},

		show() {
			this.open = true;
			this.$emit( 'open' );
			if ( this.fixed ) this.place();
		},

		close() {
			if ( ! this.open ) return;
			this.open = false;
			this.fixedStyle = null;
			this.unwatchMove();
			this.$emit( 'close' );
		},

		// Under the trigger, on the side "align" names; above it when there
		// is no room below.
		place() {
			const from = this.$refs.root.getBoundingClientRect();
			this.placedAt = { top: from.top, left: from.left };
			const page = document.documentElement;
			const rtl = getComputedStyle( this.$refs.root ).direction === 'rtl';
			const toRight = ( this.align === 'end' ) !== rtl;

			const style = { position: 'fixed', top: ( from.bottom + 6 ) + 'px', bottom: 'auto', left: 'auto', right: 'auto', visibility: 'hidden' };
			if ( toRight ) style.right = Math.max( 8, page.clientWidth - from.right ) + 'px';
			else style.left = Math.max( 8, from.left ) + 'px';
			this.fixedStyle = style;

			this.$nextTick( () => {
				if ( ! this.open || ! this.$refs.list ) return;
				const height = this.$refs.list.offsetHeight;
				const below = from.bottom + 6 + height <= page.clientHeight - 8;
				const top = ( below || from.top - 6 - height < 8 ) ? from.bottom + 6 : from.top - 6 - height;
				this.fixedStyle = Object.assign( {}, style, { top: top + 'px', visibility: 'visible' } );
				window.addEventListener( 'scroll', this.onMove, true );
				window.addEventListener( 'resize', this.onMove );
			} );
		},

		unwatchMove() {
			window.removeEventListener( 'scroll', this.onMove, true );
			window.removeEventListener( 'resize', this.onMove );
		},
	},
};
</script>
