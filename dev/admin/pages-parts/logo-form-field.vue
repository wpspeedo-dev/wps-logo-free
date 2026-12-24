<template>
    <div :class="fieldClasses" :data-field="name">

        <div class="wps-field-core d-flex flex-wrap align-items-center" :class="label ? 'wps-field--has-label' : ''">

            <span class="wps-label-group wps-field-group--label d-flex flex-wrap align-items-center" v-if="label">
                <label class="wps-field-label" :for="name">{{ label }}</label>
                <setting-tip :field="tipField"></setting-tip>
            </span>

            <span class="wps-field-group wps-field-group--content d-flex">
                <slot></slot>
            </span>

        </div>

        <!-- The help text the site owner wrote for a field of Logo > Fields. -->
        <div class="wps-field-extra" v-if="field_options.description">
            <div v-html="field_options.description"></div>
        </div>

    </div>
</template>

<script>
import FieldWrapper from '@core/admin/components/field-wrapper.vue';
import SettingTip from './setting-tip.vue';

/**
 * The frame of a field in the logo form: the one of the core, with the
 * question mark of the setting next to its label.
 */
export default {
    extends: FieldWrapper,

    components: { SettingTip },

    computed: {
        tipField() {
            return ( this.getShortcodeFields() || {} )[ this.name ] || {};
        },
    },
};
</script>
