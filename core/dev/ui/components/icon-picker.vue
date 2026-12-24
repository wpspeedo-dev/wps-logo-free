<template>
	<div class="wps-ui-iconpick" :class="{ 'is-empty': ! current, 'is-disabled': disabled, 'wps-ui-iconpick--compact': compact }">

		<button type="button" class="wps-ui-iconpick__preview" :disabled="disabled" :aria-label="current ? text( 'icon-change', 'Change' ) : text( 'icon-choose', 'Choose Icon' )" @click="open">
			<wps-ui-glyph v-if="shown" :value="shown"></wps-ui-glyph>
			<wps-ui-icon v-else name="plus" :size="18"></wps-ui-icon>
		</button>

		<button type="button" class="wps-ui-iconpick__text" :disabled="disabled" @click="open">
			<strong>{{ current ? title : ( placeholder ? text( 'icon-default', 'Default icon' ) : text( 'icon-none', 'No icon' ) ) }}</strong>
			<code v-if="current && ! compact">{{ detail }}</code>
			<span v-else-if="! compact">{{ text( 'icon-choose-hint', 'Pick one from the library' ) }}</span>
		</button>

		<span class="wps-ui-iconpick__actions">
			<wps-ui-button size="sm" :disabled="disabled" data-action="choose-icon" @click="open">{{ current ? text( 'icon-change', 'Change' ) : text( 'icon-choose', 'Choose Icon' ) }}</wps-ui-button>
			<button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm wps-ui-iconpick__remove" v-if="current && ! disabled" :aria-label="text( 'icon-remove', 'Remove icon' )" :data-wps-ui-tip="text( 'icon-remove', 'Remove icon' )" data-wps-ui-tip-pos="end" data-action="remove-icon" @click="clear">
				<wps-ui-icon name="close" :size="15"></wps-ui-icon>
			</button>
		</span>

	</div>
</template>

<script>
import Icon from './icon.vue';
import Button from './button.vue';
import { openIconLibrary } from '../icon-picker/index';
import Glyph from './glyph.vue';
import { iconParts, iconString, iconValue, iconValueTitle, iconWeights } from '../icon-picker/icons';

/**
 * An icon setting: what is picked, with a button that opens the icon library.
 * modelValue is { library, icon, weight } (format "object") or one string,
 * "wps:phone:bold" (format "class"). placeholder is the icon shown, faded,
 * while nothing is picked; compact
 * keeps it to the height of an input.
 */
export default {
	emits: [ 'update:modelValue', 'change' ],

	components: {
		'wps-ui-icon': Icon,
		'wps-ui-button': Button,
		'wps-ui-glyph': Glyph,
	},

	props: {
		modelValue: { type: [ Object, String ], default: null },
		format: { type: String, default: '' },
		placeholder: { type: String, default: '' },
		disabled: { type: Boolean, default: false },
		compact: { type: Boolean, default: false },
	},

	computed: {
		asClass() {
			return this.format ? this.format === 'class' : typeof this.modelValue === 'string';
		},

		current() {
			return iconString( this.modelValue );
		},

		shown() {
			return this.current || this.placeholder;
		},

		title() {
			return iconValueTitle( this.modelValue ) || this.current;
		},

		// "phone · Bold" under the title; the class of an old value.
		detail() {
			const parts = iconParts( this.modelValue );
			if ( ! parts.name ) return parts.legacy;
			const weight = iconWeights().find( item => item.name === parts.weight );
			return parts.name + ( weight ? ' · ' + weight.label : '' );
		},
	},

	methods: {
		text( key, fallback ) {
			const value = typeof this.trans_ === 'function' ? this.trans_( key ) : '';
			return value || fallback;
		},

		open() {
			if ( this.disabled ) return;
			openIconLibrary( this.modelValue, icon => this.set( icon ) );
		},

		clear() {
			this.set( null );
		},

		set( icon ) {
			let value;
			if ( this.asClass ) value = icon ? iconString( icon ) : '';
			else value = icon ? iconValue( icon.icon, icon.weight ) : { icon: '', library: '' };
			this.$emit( 'update:modelValue', value );
			this.$emit( 'change', value );
		},
	},
};
</script>
