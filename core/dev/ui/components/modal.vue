<template>
	<teleport to="body">
		<div class="wps-ui wps-ui-overlay" :class="{ 'wps-ui-overlay--side': side, 'is-closing': closing }" @mousedown.self="onBackdrop" @keydown.esc.stop="close">
			<div :class="boxClasses" role="dialog" aria-modal="true" :aria-label="title || null" ref="box" tabindex="-1">
				<div class="wps-ui-modal__head" v-if="title || $slots.head">
					<slot name="head">
						<h2 class="wps-ui-modal__title">{{ title }}</h2>
					</slot>
					<button type="button" class="wps-ui-iconbtn" :aria-label="closeLabel" @click="close">
						<wps-ui-icon name="close" :size="18"></wps-ui-icon>
					</button>
				</div>
				<div class="wps-ui-modal__body" :class="{ 'wps-ui-modal__body--flush': flush }">
					<slot></slot>
				</div>
				<div class="wps-ui-modal__foot" v-if="$slots.foot">
					<slot name="foot"></slot>
				</div>
			</div>
		</div>
	</teleport>
</template>

<script>
/**
 * Modal dialog, or a panel on the side of the screen (side).
 * size: '' | 'wide' | 'sm'.
 *
 * It opens and closes with a short fade and scale (CSS, _components.scss).
 * The close button, Escape and the backdrop play the close first, then emit
 * close; a parent that removes the modal itself closes it at once.
 */
const CLOSE_MS = 160;

export default {
	emits: [ 'close' ],

	props: {
		title: { type: String, default: '' },
		size: { type: String, default: '' },
		side: { type: Boolean, default: false },
		flush: { type: Boolean, default: false },
		closeLabel: { type: String, default: 'Close' },
		closeOnBackdrop: { type: Boolean, default: true },
	},

	data() {
		return { closing: false };
	},

	computed: {
		boxClasses() {
			if ( this.side ) return [ 'wps-ui-side', this.size && 'wps-ui-side--' + this.size ];
			return [ 'wps-ui-modal', this.size && 'wps-ui-modal--' + this.size ];
		},
	},

	mounted() {
		// The focus goes to the element marked data-wps-ui-autofocus, else to
		// the box; it stays where it is when the screen already put it inside.
		this.$nextTick( () => {
			const box = this.$refs.box;
			if ( ! box ) return;
			const first = box.querySelector( '[data-wps-ui-autofocus]' );
			if ( first ) first.focus();
			else if ( ! box.contains( document.activeElement ) ) box.focus();
		} );
	},

	beforeUnmount() {
		clearTimeout( this.closeTimer );
	},

	methods: {
		onBackdrop() {
			if ( this.closeOnBackdrop ) this.close();
		},

		close() {
			if ( this.closing ) return;
			const still = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
			if ( still ) {
				this.$emit( 'close' );
				return;
			}
			this.closing = true;
			this.closeTimer = setTimeout( () => {
				this.closing = false;
				this.$emit( 'close' );
			}, CLOSE_MS );
		},
	},
};
</script>
