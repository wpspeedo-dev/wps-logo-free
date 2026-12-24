<template>
	<header class="wps-ui-header" :class="{ 'is-menu-open': menuOpen }">

		<component :is="homeTo ? 'router-link' : 'span'" :to="homeTo || null" class="wps-ui-header__brand">
			<wps-ui-logo :size="28"></wps-ui-logo>
			<span>{{ product }}</span>
		</component>

		<nav ref="nav" id="wps-ui-header-nav" class="wps-ui-header__nav" :aria-label="product" @click="onNavClick">
			<template v-for="item in items" :key="item.key || item.label">
				<a v-if="item.href" class="wps-ui-header__link" :class="{ 'is-on': item.active }" :href="item.href">{{ item.label }}</a>
				<router-link v-else class="wps-ui-header__link" :class="{ 'is-on': item.active }" :to="item.to" :aria-current="item.active ? 'page' : null">{{ item.label }}</router-link>
			</template>
		</nav>

		<div class="wps-ui-header__side">
			<slot></slot>
			<button ref="menuButton" type="button" class="wps-ui-iconbtn wps-ui-header__menu" aria-controls="wps-ui-header-nav" :aria-expanded="menuOpen ? 'true' : 'false'" :aria-label="menuLabel" @click.stop="menuOpen = ! menuOpen">
				<svg v-if="menuOpen" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>
				<svg v-else width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
			</button>
		</div>

	</header>
</template>

<script>
import Logo from './logo.vue';

/**
 * The bar on top of every screen of a product: the mark with the product's
 * short name, the screens, and a few actions on the right (default slot).
 * On a small screen the screens are in a menu that opens from the button on
 * the right.
 *
 * items: [ { label, to | href, active } ]
 */
export default {
	components: { 'wps-ui-logo': Logo },

	props: {
		product: { type: String, default: '' },
		homeTo: { type: String, default: '' },
		items: { type: Array, default: () => [] },
		menuLabel: { type: String, default: 'Menu' },
	},

	data() {
		return { menuOpen: false };
	},

	watch: {
		items() {
			this.menuOpen = false;
			this.$nextTick( this.showActive );
		},
	},

	mounted() {
		this.showActive();
		document.addEventListener( 'click', this.onOutside );
		document.addEventListener( 'keydown', this.onKey );
	},

	beforeUnmount() {
		document.removeEventListener( 'click', this.onOutside );
		document.removeEventListener( 'keydown', this.onKey );
	},

	methods: {
		// When the screens scroll sideways, the open one is shown.
		showActive() {
			const nav = this.$refs.nav;
			const on = nav && nav.querySelector( '.is-on' );
			if ( ! on || nav.scrollWidth <= nav.clientWidth ) return;
			const box = nav.getBoundingClientRect();
			const item = on.getBoundingClientRect();
			nav.scrollLeft += item.left - box.left - ( box.width - item.width ) / 2;
		},

		onNavClick( e ) {
			if ( e.target.closest( 'a' ) ) this.menuOpen = false;
		},

		onOutside( e ) {
			if ( this.menuOpen && ! this.$el.contains( e.target ) ) this.menuOpen = false;
		},

		onKey( e ) {
			if ( this.menuOpen && e.key === 'Escape' ) {
				this.menuOpen = false;
				this.$refs.menuButton.focus();
			}
		},
	},
};
</script>
