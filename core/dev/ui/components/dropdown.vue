<template>
	<wps-ui-menu class="wps-ui-dropdown" :class="{ 'wps-ui-dropdown--block': block }" :align="block ? 'start' : align" ref="menu" @open="onOpen" @close="onClose" @keydown="onKey">
		<template #trigger="{ open }">
			<button type="button" class="wps-ui-btn wps-ui-dropdown__trigger" :class="{ 'is-open': open }" ref="trigger" aria-haspopup="menu" :aria-expanded="open ? 'true' : 'false'" :aria-label="label ? label + ': ' + currentLabel : null">
				<wps-ui-icon v-if="icon" :name="icon" :size="15" class="wps-ui-dropdown__icon"></wps-ui-icon>
				<i v-else-if="current && current.iconClass" :class="[ current.iconClass, 'wps-ui-dropdown__icon' ]" aria-hidden="true"></i>
				<span class="wps-ui-dropdown__value">{{ currentLabel }}</span>
				<wps-ui-icon name="chevron-down" :size="15" class="wps-ui-dropdown__chevron"></wps-ui-icon>
			</button>
		</template>
		<div class="wps-ui-dropdown__title" v-if="label && ! hideTitle">{{ label }}</div>
		<button
			v-for="option in options" :key="option.value"
			type="button" class="wps-ui-menu__item wps-ui-dropdown__item" :class="{ 'is-on': option.value === modelValue }"
			role="menuitemradio" :aria-checked="option.value === modelValue ? 'true' : 'false'" :disabled="option.disabled"
			@click="$emit( 'update:modelValue', option.value )"
		>
			<i v-if="option.iconClass" :class="[ option.iconClass, 'wps-ui-dropdown__item-icon' ]" aria-hidden="true"></i>
			<span class="wps-ui-grow">{{ option.label }}</span>
			<span class="wps-ui-badge wps-ui-dropdown__note" v-if="option.note">{{ option.note }}</span>
			<wps-ui-icon name="check" :size="15" v-if="option.value === modelValue"></wps-ui-icon>
		</button>
	</wps-ui-menu>
</template>

<script>
/**
 * One value out of a short list, in the look of the menus: a button that
 * shows the value, and a menu with a check on the chosen line. In place of a
 * native select where the list is short and the screen is ours.
 *
 * options: [ { value, label, iconClass?, disabled?, note? } ]: iconClass is
 * an icon font class shown before the label, note a small badge after it
 * (such as "Pro" on a disabled line). label: what is chosen here, for screen
 * readers and as the small heading of the list. icon: an icon before the value.
 * hideTitle: keep the label for screen readers only, when the value already
 * says what the list is (such as "20 per page").
 * block: as wide as its column, like a select in a form.
 * Keys: Enter or Space opens, the arrows, Home and End move, Escape closes.
 */
import Menu from './menu.vue';
import Icon from './icon.vue';

export default {
	components: { 'wps-ui-menu': Menu, 'wps-ui-icon': Icon },

	emits: [ 'update:modelValue' ],

	props: {
		modelValue: { type: [ String, Number ], default: '' },
		options: { type: Array, default: () => [] },
		label: { type: String, default: '' },
		icon: { type: String, default: '' },
		align: { type: String, default: 'end' },
		block: { type: Boolean, default: false },
		hideTitle: { type: Boolean, default: false },
	},

	computed: {
		current() {
			return this.options.find( ( option ) => option.value === this.modelValue ) || null;
		},

		currentLabel() {
			return this.current ? this.current.label : '';
		},
	},

	methods: {
		items() {
			return Array.from( this.$refs.menu.$el.querySelectorAll( '.wps-ui-dropdown__item:not(:disabled)' ) );
		},

		// The chosen line gets the focus, so the arrows start from it.
		onOpen() {
			this.$nextTick( () => {
				const items = this.items();
				const chosen = items.find( ( item ) => item.classList.contains( 'is-on' ) ) || items[ 0 ];
				if ( chosen ) chosen.focus();
			} );
		},

		onClose() {
			if ( this.$refs.trigger && this.$refs.menu.$el.contains( document.activeElement ) ) this.$refs.trigger.focus();
		},

		onKey( event ) {
			const items = this.items();
			const open = items.length > 0;

			if ( ! open ) {
				if ( event.key === 'ArrowDown' || event.key === 'ArrowUp' ) {
					event.preventDefault();
					this.$refs.menu.show();
				}
				return;
			}

			const at = items.indexOf( document.activeElement );
			let to = -1;

			if ( event.key === 'ArrowDown' ) to = at < items.length - 1 ? at + 1 : 0;
			else if ( event.key === 'ArrowUp' ) to = at > 0 ? at - 1 : items.length - 1;
			else if ( event.key === 'Home' ) to = 0;
			else if ( event.key === 'End' ) to = items.length - 1;
			else if ( event.key === 'Tab' ) this.$refs.menu.close();

			if ( to > -1 ) {
				event.preventDefault();
				items[ to ].focus();
			}
		},
	},
};
</script>
