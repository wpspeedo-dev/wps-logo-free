<template>
	<div class="wps-ui-group" :class="{ 'is-open': uiOpen, 'has-data': !! field.value }" :data-field="field.name">

		<div class="wps-ui-group__head">
			<span class="wps-ui-field__label">{{ groupLabel }}</span>
			<span class="wps-ui-group__actions">
				<button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm" v-if="field.value" :aria-label="resetLabel" :data-wps-ui-tip="resetLabel" data-wps-ui-tip-pos="top" @click.prevent="resetPopover"><wps-ui-icon name="reset" :size="14"></wps-ui-icon></button>
				<button type="button" class="wps-ui-group__toggle" :class="{ 'is-on': uiOpen }" :aria-expanded="uiOpen ? 'true' : 'false'" :aria-label="editLabel" :data-wps-ui-tip="editLabel" data-wps-ui-tip-pos="end" @click.prevent="togglePopover"><wps-ui-icon name="edit" :size="14"></wps-ui-icon></button>
			</span>
		</div>

		<div class="wps-ui-field__help" v-if="groupHelp">{{ groupHelp }}</div>

		<div class="wps-ui-group__fields" v-show="uiOpen">
			<template v-for="_field in groupItems">
				<wps-ui-fields :field="_field" :key="_field.name" :condition-values="conditionValues" v-if="checkCondition( _field )"></wps-ui-fields>
			</template>
		</div>

	</div>
</template>

<script>
import Legacy from '../../admin/components/field-popover.vue';
import { hostMixin, uiText } from './host';

/**
 * A group of controls behind a pencil button (typography, background).
 * It opens in place and stays open until the pencil is pressed again; the
 * old one floated over the panel and closed on any click outside it.
 */
export default {
	extends: Legacy,
	mixins: [ hostMixin ],

	data: () => ( { uiOpen: false } ),

	computed: {
		// label_map, description_map: another label and a help text by the
		// value of the setting label_map_key, as in fields-template.vue.
		groupLabel() {
			return this.mapped( this.field.label_map ) || this.field.label;
		},

		groupHelp() {
			return this.mapped( this.field.description_map ) || this.field.description || '';
		},

		resetLabel() {
			return uiText( this, 'ui-reset', 'Reset' );
		},

		editLabel() {
			return uiText( this, 'ui-edit', 'Edit' );
		},
	},

	methods: {
		mapped( map ) {
			const key = this.field.label_map_key;
			return ( map && key && this.conditionValues && map[ this.conditionValues[ key ] ] ) || '';
		},

		checkCondition( field ) {
			const host = this.uiHost();
			if ( typeof host.settingsValues === 'function' ) {
				return this._checkCondition( field, host.settingsValues(), host.currentDevice ? host.currentDevice() : 'desktop' );
			}
			return this._checkCondition( field, this.$parent.getSettingsValues(), this.$parent.currentDevice );
		},

		// As before: opening the group turns it on.
		togglePopover() {
			this.uiOpen = ! this.uiOpen;
			this.field.value = 'yes';
			if ( this.uiOpen ) this.refreshSliders();
		},

		resetPopover() {
			this.uiOpen = false;
			Legacy.methods.resetPopover.call( this );
		},

		// Sliders measure themselves; the ones in the group were hidden until now.
		refreshSliders() {
			this.$nextTick( () => {
				if ( window.Events ) window.Events.$emit( 'input-range:refresh' );
			} );
		},
	},
};
</script>
