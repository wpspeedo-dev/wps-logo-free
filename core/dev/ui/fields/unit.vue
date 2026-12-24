<template>
	<span class="wps-ui-unit" v-if="units.length > 1 && canSwitch" ref="root">
		<button type="button" class="wps-ui-unit__toggle" :aria-expanded="open ? 'true' : 'false'" @click.stop.prevent="open = ! open">
			<span>{{ unit }}</span>
			<wps-ui-icon name="chevron-down" :size="11" :stroke="2.2"></wps-ui-icon>
		</button>
		<span class="wps-ui-unit__list" v-if="open" role="listbox">
			<button type="button" v-for="_unit in units" :key="_unit" role="option" :aria-selected="_unit == unit ? 'true' : 'false'" :class="{ 'is-on': _unit == unit }" @click.stop.prevent="choose( _unit )">{{ _unit }}</button>
		</span>
	</span>
	<span class="wps-ui-unit wps-ui-unit--fixed" v-else-if="showFixed && units.length">{{ unit }}</span>
</template>

<script>
import { hostMixin } from './host';

/**
 * The unit of a size (px, %, em...). A dropdown when the control has more
 * than one unit and the page can switch it; otherwise plain text.
 */
export default {
	mixins: [ hostMixin ],

	props: {
		name: { type: String, default: '' },
		field_options: { type: Object, required: true },
		showFixed: { type: Boolean, default: false },
	},

	data: () => ( { open: false } ),

	computed: {
		units() {
			const units = this.field_options.size_units;
			return units && units.length ? units : [];
		},

		unit() {
			return this.field_options.unit || this.units[0] || 'px';
		},

		canSwitch() {
			return typeof this.uiHost().setUnit === 'function';
		},
	},

	mounted() {
		this.onDocClick = ( event ) => {
			if ( this.open && this.$refs.root && ! this.$refs.root.contains( event.target ) ) this.open = false;
		};
		document.addEventListener( 'click', this.onDocClick );
	},

	unmounted() {
		document.removeEventListener( 'click', this.onDocClick );
	},

	methods: {
		choose( unit ) {
			this.open = false;
			if ( unit != this.unit ) this.uiHost().setUnit( this.name, unit );
		},
	},
};
</script>
