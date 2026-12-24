<template>

    <field-wrapper :label="label" :field_options="field_options">
        <div class="wps--upgrade-notice">
            <i class="wps-ui-glyph wps-ui-glyph--rocket"></i>
            <span>{{text}}</span>
        </div>
    </field-wrapper>

</template>

<script>

export default {

	props: {

        label: {
			type: String,
            default: '',
            required: false,
        },

		text: {
			type: String,
			required: true,
			default: ''
		},
        
        field_options: {
            type: Object,
            required: false,
            default() {
                return {
                    separator: '',
                    label_block: true,
                    class: '',
                    description: ''
                }
            }
        }
    }
}
</script>