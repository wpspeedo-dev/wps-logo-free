<template>

	<field-wrapper :label="label" :name="name" :field_options="field_options">
		<div :class="['wps-field--custom-image-size d-flex align-items-center']">

			<span class="wps-field-sigle wps-field-sigle--text" v-tooltip="{ container: '.wps-field--custom-image-size', content: field_options.tooltips.width, placement: 'top' }">
				<span>W</span>
				<input ref="width" placeholder="Width" class="wps-field-input" type="text" :value="currentValue.width" @input="updateInput($event, 'width')">
			</span>

			<span class="wps-field-sigle wps-field-sigle--text" v-tooltip="{ container: '.wps-field--custom-image-size', content: field_options.tooltips.height, placement: 'top' }">
				<span>H</span>
				<input ref="height" placeholder="Height" class="wps-field-input" type="text" :value="currentValue.height" @input="updateInput($event, 'height')">
			</span>

			<span class="wps-field-sigle wps-field-sigle--switcher" v-tooltip="{ container: '.wps-field--custom-image-size', content: field_options.tooltips.crop, placement: 'top' }">
				<input-switcher
					ref="crop"
					:field_options="{ separator: '', label_block: false }"
					:value="currentValue.crop"
					:modelValue="currentValue.crop"
					@update:modelValue="setValue($event, 'crop')"
					@input="setValue($event, 'crop')"
				></input-switcher>
			</span>

			<span class="wps-field-sigle wps-field-sigle--apply" v-tooltip="{ container: '.wps-field--custom-image-size', content: field_options.tooltips.apply, placement: 'top' }">
				<button class="wps-btn btn-sm btn-secondary" @click="applyCustomSize"><i class="wps-ui-glyph wps-ui-glyph--floppy-disk"></i><span>Apply</span></button>
			</span>

		</div>
	</field-wrapper>

</template>

<script>

const EMPTY_VALUE = () => ({
	width: '',
	height: '',
	crop: false,
});

export default {

	props: {

		name: {
			type: String,
			default: '',
			required: false,
		},

		label: {
			type: String,
			default: '',
			required: false,
		},

		value: {
			type: [Object, Array, String, Boolean, Number, null],
			required: false,
			default: EMPTY_VALUE,
		},

		modelValue: {
			type: [Object, Array, String, Boolean, Number, null],
			required: false,
			default: undefined,
		},

		field_options: {
			type: Object,
			required: false,
			default() {
				return {
					tooltips: {
						width: '',
						height: '',
						crop: '',
						apply: '',
					},
					separator: '',
					label_block: true,
					class: '',
					description: ''
				}
			}
		}

	},

	emits: ['input', 'update:modelValue'],

	computed: {

		currentValue() {
			const raw = typeof this.modelValue !== 'undefined' ? this.modelValue : this.value;
			const base = EMPTY_VALUE();

			if ( raw && typeof raw === 'object' && ! Array.isArray( raw ) ) {
				return {
					...base,
					...raw,
					crop: raw.crop === 'true' || raw.crop === true || raw.crop === 1 || raw.crop === '1',
				};
			}

			return base;
		},

	},

	mounted() {
		this.ensureObjectValue();
		this.$forceUpdate();
	},

	methods: {

		getEventBus() {
			if ( typeof Events !== 'undefined' && Events ) return Events;
			if ( window.Events ) return window.Events;
			return null;
		},

		ensureObjectValue() {
			const raw = typeof this.modelValue !== 'undefined' ? this.modelValue : this.value;
			if ( raw && typeof raw === 'object' && ! Array.isArray( raw ) ) {
				return;
			}
			this.emitValue( this.currentValue );
		},

		emitValue( nextValue ) {
			this.$emit( 'input', nextValue );
			this.$emit( 'update:modelValue', nextValue );
		},

		applyCustomSize() {
			const eventBus = this.getEventBus();
			if ( eventBus && eventBus.$emit ) {
				eventBus.$emit( 'Apply:Custom:Image:Size' );
			}
		},

		setValue( val, pos ) {
			const nextValue = {
				...this.currentValue,
				[pos]: val,
			};
			this.emitValue( nextValue );
			this.$forceUpdate();
		},

		updateInput( event, pos ) {
			let val = '';
			if ( event.target.value.length ) {
				val = Number( event.target.value );
				if ( isNaN( val ) ) val = event.target.value.replace( /\D/g, '' );
			}
			this.setValue( val, pos );
		},

	}

}
</script>
