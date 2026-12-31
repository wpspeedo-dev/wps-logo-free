<template>
	<button type="button" class="wps-ui-btn wps-ui-btn--primary wps-ui-save" :class="[ state && 'is-' + state, quiet && 'is-quiet' ]" :disabled="disabled && ! state" :aria-busy="state === 'saving' ? 'true' : null" @click="press">
		<slot></slot>
		<span class="wps-ui-save__mark" aria-hidden="true">
			<span class="wps-ui-spinner" v-if="state === 'saving'"></span>
			<wps-ui-icon v-else :key="icon" :name="icon" :size="16" :stroke="state === 'saved' ? 2.6 : 1.8"></wps-ui-icon>
		</span>
	</button>
</template>

<script>
/**
 * Save button: a save icon, which turns into a loader while the save runs and
 * into a check mark once it is done. The label and the width stay the same.
 *
 *   <wps-ui-save :saving="saving" :done="saves" @save="save">Save</wps-ui-save>
 *
 * saving: a save is on its way; a press does nothing then.
 * done: a number that goes up with every save that worked. A save that failed
 * leaves it, so no check mark shows.
 *
 * While the page is locked for the save (showLoader()), .wps-ui-busy stays
 * clear and without its own loader: this one says it (is-quiet).
 */
import Icon from './icon.vue';

// A quick save is over before the eye sees the loader.
const SHORTEST = 450;
const CHECK_STAYS = 1800;
// hideLoader() takes the lock off a moment after the answer.
const LOCK_STAYS = 400;

export default {
	components: { 'wps-ui-icon': Icon },

	props: {
		saving: { type: Boolean, default: false },
		done: { type: Number, default: 0 },
		disabled: { type: Boolean, default: false },
	},

	emits: [ 'save' ],

	data() {
		return {
			// '' | 'saving' | 'saved'
			state: '',
			quiet: false,
		};
	},

	computed: {
		icon() {
			return this.state === 'saved' ? 'check' : 'save';
		},
	},

	watch: {
		// After the page is drawn: "done" can change together with it.
		saving: {
			flush: 'post',
			handler( saving ) {
				window.clearTimeout( this.timer );
				window.clearTimeout( this.quietTimer );
				if ( saving ) return this.start();
				this.quietTimer = window.setTimeout( () => {
					this.quiet = false;
				}, LOCK_STAYS );
				this.timer = window.setTimeout( this.finish, Math.max( 0, SHORTEST - ( Date.now() - this.startedAt ) ) );
			},
		},
	},

	mounted() {
		if ( this.saving ) this.start();
	},

	beforeUnmount() {
		window.clearTimeout( this.timer );
		window.clearTimeout( this.quietTimer );
	},

	methods: {
		press() {
			// Not the disabled attribute: that would take the keyboard focus away.
			// Asks "saving", not the state: the loader turns a moment longer than a
			// quick save, and a new change can be saved in that moment.
			if ( this.disabled || this.saving ) return;
			this.$emit( 'save' );
		},

		start() {
			this.startedAt = Date.now();
			this.doneBefore = this.done;
			this.state = 'saving';
			this.quiet = true;
		},

		finish() {
			if ( this.done === this.doneBefore ) {
				this.state = '';
				return;
			}
			this.state = 'saved';
			this.timer = window.setTimeout( () => {
				this.state = '';
			}, CHECK_STAYS );
		},
	},
};
</script>
