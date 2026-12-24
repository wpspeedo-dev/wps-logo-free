<template>
    <button type="button" class="wps-ui-field__explain" :aria-label="trans_('ui-explain') + ' ' + field.label" v-if="shown" @click.prevent>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>
    </button>
</template>

<script>
import { hasTip } from '../includes/setting-tips';

/**
 * The question mark of a setting that is not printed by the field frame of
 * the core: a heading of the Settings page and the fields of the logo form.
 * includes/setting-tips.js shows the tip; it finds the setting by the
 * data-field around the mark.
 */
export default {
    props: {
        field: { type: Object, required: true },
    },

    computed: {
        shown() {
            return hasTip( this.field );
        },
    },
};
</script>
