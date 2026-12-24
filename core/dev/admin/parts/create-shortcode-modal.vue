<template>
    <wps-ui-modal size="sm" :title="trans_('create-new-shortcode')" :close-label="trans_('close')" @close="$emit('close')">
        <input ref="name" class="wps-ui-input" type="text" data-wps-ui-autofocus :placeholder="trans_('shortcode-name')" :aria-label="trans_('shortcode-name')" v-model="name" @keydown.enter.prevent="create" />
        <div class="wps-ui-list__error" v-if="error" role="alert">{{ error }}</div>
        <template #foot>
            <wps-ui-button @click="$emit('close')">{{ trans_('cancel') }}</wps-ui-button>
            <wps-ui-button variant="primary" icon="plus" @click="create">{{ trans_('create-shortcode') }}</wps-ui-button>
        </template>
    </wps-ui-modal>
</template>

<script>
/**
 * Asks for the name of a new shortcode and opens the editor for it. The
 * shortcode is saved by the editor, as before.
 *
 * With aiRequest the editor also gets a request for the AI assistant: it
 * saves the new shortcode at once and opens the assistant with that text.
 */
import { setAiRequest } from '@core/admin/includes/ai-request';

export default {

    emits: [ 'close' ],

    props: {
        aiRequest: { type: String, default: '' },
    },

    data() {
        return {
            name: '',
            error: '',
        };
    },

    methods: {

        create() {

            const name = this.name.trim();

            if ( ! name ) return this.error = this.trans_('add-shortcode-name');

            this.error = '';

            setAiRequest( this.aiRequest );

            this.$router.push({
                path: '/create-shortcode',
                query: { name }
            });

        },

    },

};
</script>
