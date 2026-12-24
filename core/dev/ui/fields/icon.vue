<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<wps-ui-icon-picker :model-value="value" format="object" @update:model-value="update"></wps-ui-icon-picker>
	</wps-ui-field>
</template>

<script>
import IconPicker from '../components/icon-picker.vue';

/**
 * Icon control: the picked icon and the library, in the frame of a control.
 */
export default {
	emits: [ 'input' ],

	components: {
		'wps-ui-icon-picker': IconPicker,
	},

	props: {
		name: { type: String, default: '' },
		label: { type: String, default: '' },
		value: { type: Object, default: () => ( { icon: '', library: '' } ) },
		placeholder: { type: String, default: '' },
		field_options: { type: Object, default: () => ( {} ) },
	},

	methods: {
		update( value ) {
			this.$emit( 'input', value );
		},
	},
};
</script>
