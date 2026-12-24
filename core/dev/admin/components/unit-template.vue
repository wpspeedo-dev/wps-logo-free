<template>

    <div class="wps-field-units d-flex align-items-center justify-content-end wps-col-auto" v-if="size_units && size_units.length > 1">
        <button :key="index" v-for="(_unit, index) in size_units" :class="['wps-field-unit--' + _unit, _unit == unit && 'active']" :data-setting-unit="_unit" :value="_unit">{{ _unit }}</button>
    </div>

</template>

<script>

export default {

	computed: {

		size_units() {
			
			let units = ['px'];

			if ( this.field_options.size_units && this.field_options.size_units.length ) {
				units = this.field_options.size_units;
			}

			return units;

		},

		unit() {
			return this.field_options.unit || 'px';
		}

	},

	props: {

		field_options: {
			type: Object,
			required: true,
			default() {
				return {
					unit: 'px',
					size_units: []
				}
			}
		}

	}
    
}

</script>