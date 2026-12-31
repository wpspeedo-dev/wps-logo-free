<template>
	<wps-ui-field :label="label" :name="name" :field_options="frame">
		<div class="wps-ui-pills" role="radiogroup" :aria-label="label || null" :style="{ '--wps-ui-pills-columns': variant.columns || 3 }">
			<button
				type="button"
				v-for="item in items"
				:key="item.value"
				class="wps-ui-pills__item"
				role="radio"
				:class="{ 'is-on': isOn( item ) }"
				:aria-checked="isOn( item ) ? 'true' : 'false'"
				:data-value="item.value"
				@click.prevent="pick( item )"
			>
				<wps-ui-icon v-if="iconOf( item )" :name="iconOf( item )" :size="18"></wps-ui-icon>
				<span>{{ item.label }}</span>
			</button>
		</div>
	</wps-ui-field>
</template>

<script>
import { hostMixin } from './host';
import { optionsMixin } from './options';

/**
 * A dropdown with a few options, shown as a grid of buttons with icons.
 * variant: { icons: { [value]: icon name }, columns: 3 }
 */
export default {
	mixins: [ hostMixin, optionsMixin ],

	computed: {
		frame() {
			return Object.assign( {}, this.field_options, { ui_layout: 'block' } );
		},
	},

	methods: {
		iconOf( item ) {
			return ( this.variant.icons && this.variant.icons[ item.value ] ) || '';
		},
	},
};
</script>
