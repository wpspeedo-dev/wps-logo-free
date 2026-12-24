<template>

    <field-wrapper :label="field.label" :name="field.name" :field_options="field_options">
        
        <div class="wps--popover-actions d-flex align-items-center justify-content-center" :class="{'wps--popover-has-data': field.value == 'yes'}">
            <button class="wps-btn wps-btn--back" @click.prevent="resetPopover"><i class="wps-ui-glyph wps-ui-glyph--arrow-counter-clockwise"></i></button>
            <button class="wps-btn wps-btn--toggle" @click.stop="togglePopover"><i class="wps-ui-glyph wps-ui-glyph--pencil-simple"></i></button>
        </div>

        <div class="wps--popover-fields" :class="{'wps--popover-opened': popover_open}">
            <template v-for="_field in groupItems">
                <fields-template :field="_field" :key="_field.name" :condition-values="conditionValues" v-if="checkCondition(_field)"></fields-template>
            </template>
        </div>

    </field-wrapper>

</template>

<script>

export default {

	props: {

        field: {
            type: Object,
            required: true
        },

        group_data: {
			type: Array,
            required: true
        },

        conditionValues: {
            type: Object,
            default: null,
        },

    },

    data: () => ({
        popover_open: false
    }),

    mounted() {

        const _this = this;

        jQuery('body').on( 'click', function(event) {
            if ( ! jQuery(event.target).closest('.wps--popover-fields').length ) {
                _this.popover_open = false;
            }
        });

    },

    // destroyed() {
    //     jQuery('body').off('click');
    // },

    methods: {

        checkCondition( field ) {
            return this._checkCondition( field, this.$parent.getSettingsValues(), this.$parent.currentDevice );
        },

        togglePopover() {
            this.popover_open = ! this.popover_open;
            this.field.value = 'yes';
        },

        resetPopover() {
            this.popover_open = false;
            this.field.value = '';
            this.resetGroupItems();
            Events.$emit('input-range:refresh');
        },

        resetGroupItems() {
            this.groupItems.forEach((_field) => {
                if (!_field || _field.type === 'tab' || _field.type === 'section') return;

                if ('default' in _field) {
                    _field.value = this.nonReactive(_field.default);
                } else if (_field.type === 'repeater') {
                    _field.value = [];
                } else {
                    _field.value = '';
                }

                if (_field.size_units && _field.size_units.length) {
                    _field.unit = _field.size_units[0];
                }
            });
        }

    },

    computed: {

        groupItems() {
            return this.group_data;
        },

        field_options() {
            return this.getFieldOptions(this.field);
        }

    }

}
</script>