<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div class="wps-ui-number" :class="{ 'wps-ui-number--steps': field_options.has_controls }">
			<input class="wps-ui-input" autocomplete="off" inputmode="decimal" :id="name" type="text" :value="shownNumber( value )" :placeholder="placeholder" @input="updateInput" @change="commitInput" @blur="commitInput" @keydown.up.down="changeValue( $event )" @wheel="onScroll">
			<span class="wps-ui-number__steps" v-if="field_options.has_controls">
				<button type="button" tabindex="-1" aria-label="+" @click.prevent="increment"><wps-ui-icon name="chevron-up" :size="10" :stroke="2.4"></wps-ui-icon></button>
				<button type="button" tabindex="-1" aria-label="-" @click.prevent="decrement"><wps-ui-icon name="chevron-down" :size="10" :stroke="2.4"></wps-ui-icon></button>
			</span>
		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-increment.vue';

export default { extends: Legacy };
</script>
