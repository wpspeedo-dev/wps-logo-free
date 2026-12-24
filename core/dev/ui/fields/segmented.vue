<template>
	<wps-ui-field :label="label" :name="name" :field_options="frame">
		<div class="wps-ui-seg wps-ui-seg--block" role="radiogroup" :aria-label="label || null">
			<button
				type="button"
				v-for="item in items"
				:key="item.value"
				class="wps-ui-seg__item"
				role="radio"
				:class="{ 'is-on': isOn( item ) }"
				:aria-checked="isOn( item ) ? 'true' : 'false'"
				:disabled="item.locked || null"
				:data-value="item.value"
				:aria-label="shortOf( item ) ? item.label : null"
				:data-wps-ui-tip="shortOf( item ) ? item.label : null"
				:data-wps-ui-tip-pos="shortOf( item ) ? 'top' : null"
				@click.prevent="pick( item )"
			>
				<wps-ui-icon v-if="iconOf( item )" :name="iconOf( item )" :size="14"></wps-ui-icon>
				<span>{{ shortOf( item ) || item.label }}</span>
				<wps-ui-lock v-if="item.locked"></wps-ui-lock>
			</button>
		</div>
	</wps-ui-field>
</template>

<script>
import { hostMixin } from './host';
import { optionsMixin } from './options';

/**
 * A dropdown with two or three options, shown side by side.
 * variant: { icons: { [value]: icon name }, short: { [value]: short text } }
 * With a short text the button shows that, and the option's own label is its
 * name for screen readers and its tooltip.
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

		shortOf( item ) {
			return ( this.variant.short && this.variant.short[ item.value ] ) || '';
		},
	},
};
</script>
