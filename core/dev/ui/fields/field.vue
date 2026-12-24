<template>
	<div :class="fieldClasses" :data-field="name">
		<div class="wps-ui-field__main">

			<div class="wps-ui-field__head" v-if="label || field_options.responsive">
				<label class="wps-ui-field__label" :for="name || null" v-if="label">{{ label }}</label>

				<button type="button" class="wps-ui-field__explain" v-if="explains" :aria-label="explainLabel" :data-wps-ui-tip="explainText" data-wps-ui-tip-pos="top" @click.stop.prevent="wpsUiHost.explain.open( name, label )"><wps-ui-icon name="help" :size="16"></wps-ui-icon></button>

				<wps-ui-lock v-if="field_options.type == 'upgrade_notice'"></wps-ui-lock>

				<span class="wps-ui-devices" v-if="field_options.responsive" role="group">
					<button
						type="button"
						v-for="device in get_devices()"
						:key="device.name"
						:class="{ 'is-on': currentDevice == device.name }"
						:aria-label="device.title"
						:aria-pressed="currentDevice == device.name ? 'true' : 'false'"
						:data-wps-ui-tip="device.title"
						data-wps-ui-tip-pos="top"
						@click.stop.prevent="$changeDevice( device.name )"
					><wps-ui-icon :name="deviceIcon( device.name )" :size="12"></wps-ui-icon></button>
				</span>

				<wps-ui-unit v-if="field_options.size_units && ! unitInside" class="wps-ui-field__unit" :name="name" :field_options="field_options"></wps-ui-unit>
			</div>

			<div class="wps-ui-field__control">
				<slot></slot>
			</div>

		</div>

		<div class="wps-ui-field__help" v-if="field_options.description" v-html="field_options.description"></div>
	</div>
</template>

<script>
import { mapActions, mapState } from 'pinia';
import { useShortcodeStore } from '@plugin/admin/store';
import { uiText } from './host';

// Controls that sit beside their label; every other control goes below it.
const INLINE = [ 'switcher', 'number', 'color', 'choose', 'upgrade_notice', 'popover_toggle' ];

/**
 * The frame of every control: label, device buttons, unit, help text.
 * Takes the same props as the old wrapper, so the old controls fit in it.
 */
export default {
	inject: {
		wpsUiHost: { default: null },
	},

	props: {
		name: { type: String, default: '' },
		label: { type: String, default: '' },
		field_options: {
			type: Object,
			default: () => ( { separator: '', label_block: false, class: '', description: '' } ),
		},
	},

	computed: {
		// The page can explain this control: a question mark opens what it shows.
		explains() {
			const explain = this.wpsUiHost && this.wpsUiHost.explain;
			return !! ( explain && this.name && explain.has( this.name ) );
		},

		explainText() {
			return uiText( this, 'ui-explain', 'What is this?' );
		},

		explainLabel() {
			return this.explainText + ' ' + this.label;
		},

		...mapState( useShortcodeStore, [ 'currentDevice' ] ),

		inline() {
			if ( this.field_options.ui_layout ) return this.field_options.ui_layout == 'inline';
			return INLINE.includes( this.field_options.type );
		},

		// The slider shows its unit inside its number box.
		unitInside() {
			return this.field_options.type == 'slider';
		},

		fieldClasses() {
			const classes = [ 'wps-ui-field', 'wps-ui-field--' + String( this.field_options.type || 'plain' ).replace( /_/g, '-' ) ];
			classes.push( this.inline ? 'wps-ui-field--inline' : 'wps-ui-field--block' );
			if ( ! this.label && ! this.field_options.responsive ) classes.push( 'wps-ui-field--no-label' );
			if ( this.field_options.class ) classes.push( this.field_options.class );
			if ( this.field_options.separator ) classes.push( 'wps-ui-field--sep-' + this.field_options.separator );
			if ( this.field_options.divider ) classes.push( 'wps-ui-field--divider-' + this.field_options.divider );
			return classes;
		},
	},

	methods: {
		...mapActions( useShortcodeStore, { $changeDevice: 'changeDevice' } ),

		deviceIcon( name ) {
			return { desktop: 'desktop', tablet: 'tablet', small_tablet: 'tablet-landscape', mobile: 'mobile' }[ name ] || 'desktop';
		},
	},
};
</script>
