<template>
    <div class="wps-ai-help" data-ai="help">
        <template v-if="state === 'manual'">
            <strong>{{ text.no_copy }}</strong>
            <p>{{ text.no_copy_text }}</p>
            <textarea ref="manual" class="wps-ui-input" rows="6" readonly :value="topic" :aria-label="text.no_copy" @focus="$event.target.select()"></textarea>
            <a class="wps-ui-btn wps-ui-btn--primary" :href="info.url" target="_blank" rel="noopener">{{ text.open }}<wps-ui-icon name="external" :size="15"></wps-ui-icon></a>
        </template>
        <template v-else>
            <strong role="status">{{ state === 'copied' ? text.copied : text.title }}</strong>
            <p>{{ state === 'copied' ? text.copied_text : text.text }}</p>
            <a v-if="info.kind === 'docs' || state === 'copied'" class="wps-ui-btn" :class="{ 'wps-ui-btn--primary': state !== 'copied' }" :href="info.url" target="_blank" rel="noopener">{{ state === 'copied' ? text.again : text.go }}<wps-ui-icon name="external" :size="15"></wps-ui-icon></a>
            <button v-else type="button" class="wps-ui-btn wps-ui-btn--primary" :disabled="state === 'busy'" data-action="ai-help" @click="go">{{ state === 'busy' ? text.opening : text.go }}<wps-ui-icon name="external" :size="15"></wps-ui-icon></button>
        </template>
    </div>
</template>

<script>
/**
 * The card under an answer the assistant could not give: the support form
 * (Pro), the forum with the question copied, or the docs. See Core\Help.
 */
import { help, contactUs, forumText, copyText } from '@core/admin/includes/help';

export default {

    props: {
        // What goes along: { ask, said, where }.
        about: { type: Object, required: true },
    },

    data() {
        // state: '', 'busy' (the form is on its way), 'copied', 'manual' (copy by hand).
        return { state: '' };
    },

    computed: {
        info: () => help(),

        text() {
            return this.info.text;
        },

        topic() {
            return forumText( this.about );
        },
    },

    methods: {
        async go() {
            if ( this.info.kind === 'us' ) {
                this.state = 'busy';
                await contactUs( this.about );
                this.state = '';
                return;
            }
            if ( ! await copyText( this.topic ) ) {
                this.state = 'manual';
                this.$nextTick( () => {
                    if ( ! this.$refs.manual ) return;
                    this.$refs.manual.focus( { preventScroll: true } );
                    // The card got taller: its button has to stay in sight.
                    this.$el.scrollIntoView( { block: 'nearest' } );
                } );
                return;
            }
            window.open( this.info.url, '_blank', 'noopener' );
            this.state = 'copied';
        },
    },

}
</script>
