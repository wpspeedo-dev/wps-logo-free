<template>

    <div class="wps--field-heading--wrapper">
        <div :class="['wps--field-heading', icon && 'wps--field-heading--with-icon']">
            <i :class="icon" v-if="icon"></i>
            <span>{{label}}</span>
        </div>
        <div class="wps--field-heading--description" v-if="headingDescription">
            <p>{{headingDescription}}</p>
        </div>
    </div>

</template>

<script>

export default {

	props: {

        label: {
			type: String,
            default: '',
            required: false,
        },

        description: {
			type: String,
            default: '',
            required: false,
        },

        icon: {
			type: String,
            default: 'wps-ui-glyph wps-ui-glyph--caret-double-right',
            required: false,
        },

        // Control args other than label/name/options arrive here, so a
        // heading's `description` from PHP is read from this object.
        field_options: {
            type: Object,
            default: () => ({}),
            required: false,
        }

    },

    computed: {
        headingDescription() {
            return this.description || ( this.field_options && this.field_options.description ) || '';
        }
    }
}
</script>