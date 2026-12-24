<template>
    <section class="wps-ui-box wps-ui-review" role="region" :aria-label="trans_('rv-title')" v-if="state.open && state.config">
        <span class="wps-ui-review__icon"><wps-ui-icon name="star" :size="22"></wps-ui-icon></span>
        <div class="wps-ui-review__body">
            <h2 class="wps-ui-h3">{{ trans_('rv-title') }}</h2>
            <p class="wps-ui-muted">{{ message }}</p>
            <div class="wps-ui-review__actions">
                <wps-ui-button variant="primary" icon="star" :href="state.config.rate_url" target="_blank" rel="noopener noreferrer" data-action="review-rate" @click="answer('disable')">{{ trans_('rv-rate') }}</wps-ui-button>
                <wps-ui-button v-if="state.config.page_url" icon="external" :href="state.config.page_url" target="_blank" rel="noopener noreferrer" data-action="review-view">{{ trans_('rv-view') }}</wps-ui-button>
                <span class="wps-ui-review__sep" aria-hidden="true"></span>
                <wps-ui-button variant="ghost" icon="history" data-action="review-later" @click="answer('dismiss')">{{ trans_('rv-later') }}</wps-ui-button>
                <wps-ui-button variant="ghost" icon="check" data-action="review-done" @click="answer('disable')">{{ trans_('rv-done') }}</wps-ui-button>
            </div>
            <a class="wps-ui-review__support wps-ui-sm" v-if="supportUrl" :href="supportUrl" target="_blank" rel="noopener noreferrer"><wps-ui-icon name="help" :size="14"></wps-ui-icon>{{ trans_('rv-support') }}</a>
        </div>
        <button type="button" class="wps-ui-review__close" :aria-label="trans_('rv-close')" data-action="review-close" @click="answer('dismiss')"><wps-ui-icon name="close" :size="16"></wps-ui-icon></button>
    </section>
</template>

<script>
import { reviewPrompt, answerReview } from '../includes/review-prompt';

/**
 * The review request on the Overview, at a moment of success: the site's
 * logo page is live (Review_Moment). Its buttons answer the same request as
 * the Dashboard notice (Rating_Notice), so a site is asked once, not twice.
 * Everyone gets the support link beside the review button.
 */
export default {

    data() {
        const config = window._wps_logo_data || {};
        return {
            state: reviewPrompt,
            supportUrl: ( config.overview && config.overview.support_url ) || '',
        };
    },

    computed: {
        message() {
            const config = this.state.config || {};
            const text   = this.trans_('rv-text');
            if ( ! config.page_title ) return text;
            return this.sprintf( this.trans_('rv-live'), config.page_title, config.live_since ) + ' ' + text;
        },
    },

    methods: {
        answer( type ) {
            answerReview( type );
        },
    },

};
</script>
