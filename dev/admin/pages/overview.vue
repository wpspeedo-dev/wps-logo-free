<template>
    <div class="wps-ui-overview">

        <ui-header></ui-header>

        <wps-ui-page :title="trans_('ov-title')" :lead="trans_('ov-lead')">

            <template #actions>
                <wps-ui-button variant="primary" icon="plus" data-action="create" @click="openCreate()">{{ trans_('create-shortcode') }}</wps-ui-button>
            </template>

            <review-prompt></review-prompt>

            <div class="wps-ui-dash">

                <div class="wps-ui-dash__col">

                    <section class="wps-ui-box wps-ui-card" data-card="start">
                        <div class="wps-ui-card__head">
                            <h2 class="wps-ui-h3 wps-ui-grow">{{ trans_('ov-start') }}</h2>
                            <span class="wps-ui-muted wps-ui-sm" data-role="done-count">{{ sprintf( trans_('ov-done-of'), doneCount, steps.length ) }}</span>
                        </div>
                        <div class="wps-ui-progress" role="progressbar" aria-valuemin="0" :aria-valuemax="steps.length" :aria-valuenow="doneCount" :aria-label="trans_('ov-start')"><span :style="{ width: donePercent + '%' }"></span></div>
                        <ul class="wps-ui-steps">
                            <li v-for="step in steps" :key="step.key" class="wps-ui-step" :class="{ 'is-done': step.done }" :data-step="step.key">
                                <span class="wps-ui-step__mark" aria-hidden="true"><wps-ui-icon v-if="step.done" name="check" :size="13" :stroke="3"></wps-ui-icon></span>
                                <span class="wps-ui-step__text">
                                    <span class="wps-ui-step__title">{{ step.title }}<span class="wps-ui-sr" v-if="step.done"> ({{ trans_('ov-done') }})</span></span>
                                    <span class="wps-ui-muted wps-ui-sm" data-role="note">{{ step.note }}</span>
                                </span>
                                <a v-if="step.href" class="wps-ui-step__link" :href="step.href">{{ step.link }}</a>
                                <router-link v-else-if="step.to" class="wps-ui-step__link" :to="step.to">{{ step.link }}</router-link>
                                <button v-else type="button" class="wps-ui-linkbtn wps-ui-step__link" @click="step.action">{{ step.link }}</button>
                            </li>
                        </ul>
                    </section>

                    <section class="wps-ui-box wps-ui-card" data-card="recent">
                        <div class="wps-ui-card__head">
                            <h2 class="wps-ui-h3 wps-ui-grow">{{ trans_('ov-recent') }}</h2>
                            <router-link to="/" v-if="shortcodes.length">{{ trans_('ov-all-shortcodes') }}</router-link>
                        </div>
                        <ul class="wps-ui-rows" v-if="recent.length">
                            <li v-for="shortcode in recent" :key="shortcode.id" class="wps-ui-rows__item" :data-id="shortcode.id">
                                <span class="wps-ui-tile"><wps-ui-icon :name="typeIcon( shortcode )" :size="16"></wps-ui-icon></span>
                                <router-link class="wps-ui-rows__name" :id="'wps-ui-recent-' + shortcode.id" :to="'/shortcode/' + shortcode.id" :title="shortcode.name">{{ shortcode.name }}</router-link>
                                <span class="wps-ui-rows__note">{{ rowNote( shortcode ) }}</span>
                                <wps-ui-button class="wps-ui-rows__action" size="sm" :href="'#/shortcode/' + shortcode.id" :aria-describedby="'wps-ui-recent-' + shortcode.id">{{ trans_('edit') }}</wps-ui-button>
                            </li>
                        </ul>
                        <wps-ui-empty v-else-if="loaded" icon="layout-grid" :title="trans_('no-shortcode-yet')" :text="trans_('no-shortcode-yet-desc')">
                            <wps-ui-button variant="primary" icon="plus" @click="openCreate()">{{ trans_('create-first-shortcode') }}</wps-ui-button>
                        </wps-ui-empty>
                    </section>

                </div>

                <div class="wps-ui-dash__col wps-ui-dash__col--side">

                    <section class="wps-ui-box wps-ui-card wps-ui-card--ai" data-card="ai" v-if="aiAvailable">
                        <span class="wps-ui-card__kicker"><wps-ui-icon name="sparkle" :size="18"></wps-ui-icon>{{ trans_('ai-title') }}</span>
                        <h2 class="wps-ui-h3 wps-ui-card__lead">{{ trans_('ov-ai-title') }}</h2>
                        <form @submit.prevent="buildWithAi">
                            <textarea ref="aiText" class="wps-ui-textarea" rows="3" v-model="aiText" :maxlength="aiMax" :placeholder="trans_('ai-example-columns')" :aria-label="trans_('ov-ai-title')" @keydown.enter.exact="onAiEnter"></textarea>
                            <div class="wps-ui-row">
                                <span class="wps-ui-muted wps-ui-sm wps-ui-grow">{{ trans_('ov-ai-note') }}</span>
                                <wps-ui-button variant="primary" type="submit" data-action="ai-build" :disabled="! aiText.trim()">{{ trans_('ov-ai-build') }}</wps-ui-button>
                            </div>
                        </form>
                    </section>

                    <div class="wps-ui-stats">
                        <a v-for="stat in stats" :key="stat.key" class="wps-ui-stat" :href="stat.href" :data-stat="stat.key">
                            <span class="wps-ui-stat__label">{{ stat.label }}</span>
                            <span class="wps-ui-stat__value">{{ stat.value }}</span>
                        </a>
                    </div>

                    <section class="wps-ui-box wps-ui-card" data-card="new">
                        <div class="wps-ui-card__head">
                            <h2 class="wps-ui-h3 wps-ui-grow">{{ trans_('ov-whats-new') }}</h2>
                            <a :href="links.changelog_url" target="_blank" rel="noopener noreferrer" v-if="links.changelog_url">{{ trans_('ov-changelog') }} &nearr;</a>
                        </div>
                        <ul class="wps-ui-lines wps-ui-lines--tiles">
                            <li v-for="item in news" :key="item.key" :class="{ 'is-ai': item.ai }"><span class="wps-ui-tile"><wps-ui-icon :name="item.icon" :size="15"></wps-ui-icon></span>{{ item.text }}</li>
                        </ul>
                    </section>

                    <section class="wps-ui-box wps-ui-card" data-card="help">
                        <div class="wps-ui-card__head">
                            <h2 class="wps-ui-h3">{{ trans_('ov-help-title') }}</h2>
                        </div>
                        <ul class="wps-ui-lines">
                            <li v-if="links.docs_url"><a :href="links.docs_url" target="_blank" rel="noopener noreferrer"><wps-ui-icon name="book" :size="15"></wps-ui-icon>{{ trans_('ov-docs') }}</a></li>
                            <li><router-link to="/get-help"><wps-ui-icon name="play" :size="15"></wps-ui-icon>{{ trans_('ov-video') }}</router-link></li>
                            <li v-if="links.support_url"><a :href="links.support_url" :target="links.support_new_tab ? '_blank' : null" :rel="links.support_new_tab ? 'noopener noreferrer' : null"><wps-ui-icon name="chat" :size="15"></wps-ui-icon>{{ trans_('ov-support') }}</a></li>
                            <li v-if="links.review_url"><a :href="links.review_url" target="_blank" rel="noopener noreferrer" data-action="rate"><wps-ui-icon name="star" :size="15"></wps-ui-icon>{{ trans_('ov-rate') }}</a></li>
                        </ul>
                    </section>

                </div>

            </div>

        </wps-ui-page>

        <create-shortcode-modal v-if="createOpen" :ai-request="createRequest" @close="createOpen = false"></create-shortcode-modal>

        <div class="wps-ui-busy" aria-hidden="true"><span class="wps-ui-spinner"></span></div>

    </div>
</template>

<script>

import { mapActions, mapState } from 'pinia';
import { useShortcodeStore } from '../store';
import CreateShortcodeModal from '@core/admin/parts/create-shortcode-modal.vue';
import ReviewPrompt from '../pages-parts/review-prompt.vue';
import { askForReview, reviewPrompt } from '../includes/review-prompt';
import { displayTypeIcon, displayTypeLabel } from '../includes/ui-variants';

// The "used on pages" check answers for this many shortcodes at a time.
const USAGE_CHUNK = 100;

// A stored time ("2026-12-15 10:30:00", the clock of the site) as a number.
function timeOf( value ) {
    const time = value ? Date.parse( String( value ).replace( ' ', 'T' ) ) : NaN;
    return isNaN( time ) ? 0 : time;
}

export default {

    components: { CreateShortcodeModal, ReviewPrompt },

    data() {
        const config = window._wps_logo_data || {};
        const ai = config.ai || {};
        return {
            loaded: false,
            // Numbers and links the page was printed with.
            overview: config.overview || {},
            openedAt: Date.now(),

            aiAvailable: !! ai.available,
            aiEnabled: !! ai.enabled,
            aiMax: ai.max_message || 1000,
            aiText: '',

            createOpen: false,
            createRequest: '',

            // Which shortcodes are on a page: null until the check has answered.
            usage: null,
            usageFailed: false,
        };
    },

    async mounted() {
        // The review request, when the site can be asked (Rating_Notice).
        askForReview();
        try {
            await this.$sync();
        } finally {
            this.loaded = true;
        }
        this.loadUsage();
    },

    beforeUnmount() {
        this.gone = true;
        if ( this.usageTimer ) clearTimeout( this.usageTimer );
        // Unanswered here: the editor asks again after a save, not on arrival.
        reviewPrompt.open = false;
    },

    computed: {

        ...mapState( useShortcodeStore, { $allShortcodes: 'list' } ),

        shortcodes() {
            return ( this.$allShortcodes || [] ).filter( Boolean );
        },

        // The four changed last.
        recent() {
            return this.shortcodes.slice().sort( ( a, b ) => ( timeOf( b.updated_at ) - timeOf( a.updated_at ) ) || ( Number( b.id ) - Number( a.id ) ) ).slice( 0, 4 );
        },

        links() {
            return this.overview;
        },

        logos() {
            return Number( this.overview.logos ) || 0;
        },

        usedCount() {
            if ( ! this.usage ) return 0;
            return this.shortcodes.filter( shortcode => {
                const row = this.usage[ shortcode.id ] || this.usage[ String( shortcode.id ) ];
                return !! ( row && row.count );
            } ).length;
        },

        placeNote() {
            if ( this.usageFailed ) return this.trans_('usage-failed');
            // No number yet while the pages are being read.
            const count = this.usage || ! this.shortcodes.length ? this.usedCount : '…';
            return this.sprintf( this.trans_('ov-placed-count'), count );
        },

        steps() {
            const steps = [
                {
                    key: 'logos',
                    done: this.logos > 0,
                    title: this.trans_('ov-step-logos'),
                    note: this.sprintf( this.trans_('ov-logos-count'), this.logos ),
                    link: this.trans_('logos'),
                    href: this.adminPage(),
                },
                {
                    key: 'shortcode',
                    done: this.shortcodes.length > 0,
                    title: this.trans_('ov-step-shortcode'),
                    note: this.sprintf( this.trans_('ov-shortcodes-count'), this.shortcodes.length ),
                    link: this.trans_('shortcodes'),
                    to: '/',
                },
                {
                    key: 'place',
                    done: this.usedCount > 0,
                    title: this.trans_('ov-step-place'),
                    note: this.placeNote,
                    link: this.trans_('ui-help'),
                    to: '/get-help',
                },
            ];

            if ( this.aiAvailable ) {
                steps.push( {
                    key: 'ai',
                    done: this.aiEnabled,
                    title: this.trans_('ov-step-ai'),
                    note: this.trans_('ov-step-ai-note'),
                    link: this.trans_('ai-title'),
                    action: this.focusAi,
                } );
            }

            return steps;
        },

        doneCount() {
            return this.steps.filter( step => step.done ).length;
        },

        donePercent() {
            return Math.round( ( this.doneCount / this.steps.length ) * 100 );
        },

        stats() {
            const stats = [
                { key: 'logos', label: this.trans_('logos'), value: this.logos, href: this.adminPage() },
            ];

            const groups = this.overview.groups;
            if ( groups && groups.url ) {
                stats.push( { key: 'groups', label: groups.label, value: Number( groups.count ) || 0, href: groups.url } );
            }

            stats.push( { key: 'shortcodes', label: this.trans_('shortcodes'), value: this.shortcodes.length, href: '#/' } );

            return stats;
        },

        // What the latest release added. Written by hand: see docs/release.md.
        news() {
            return [
                { key: 'types', icon: 'layout-carousel', text: this.trans_('ov-new-types') },
                { key: 'themes', icon: 'layout-grid', text: this.trans_('ov-new-themes') },
                { key: 'pro', icon: 'sparkle', text: this.trans_('ov-new-pro') },
            ];
        },

    },

    methods: {

        ...mapActions( useShortcodeStore, { $sync: 'sync' } ),

        adminPage( query = '' ) {
            return this.getAdminURL() + 'edit.php?post_type=wps-logos' + ( query ? '&' + query : '' );
        },

        typeIcon( shortcode ) {
            return displayTypeIcon( shortcode );
        },

        // "Grid · 2 minutes ago".
        rowNote( shortcode ) {
            return [ displayTypeLabel( this, shortcode ), this.timeAgo( shortcode.updated_at ) ].filter( Boolean ).join( ' · ' );
        },

        // How long ago a stored time was, in the language of the admin. The
        // stored times and "now" are both on the clock of the site, so the
        // time zone of the browser does not matter.
        timeAgo( value ) {
            const then = timeOf( value );
            const now = timeOf( this.overview.now );
            if ( ! then || ! now || typeof Intl === 'undefined' || ! Intl.RelativeTimeFormat ) return '';

            const seconds = Math.max( 0, Math.round( ( now + ( Date.now() - this.openedAt ) - then ) / 1000 ) );
            const locale = this.locale();

            try {
                if ( seconds >= 7 * 86400 ) {
                    const date = new Date( then );
                    const sameYear = date.getFullYear() === new Date( now ).getFullYear();
                    return new Intl.DateTimeFormat( locale, sameYear ? { month: 'short', day: 'numeric' } : { year: 'numeric', month: 'short', day: 'numeric' } ).format( date );
                }

                const relative = new Intl.RelativeTimeFormat( locale, { numeric: 'auto' } );
                if ( seconds < 60 ) return relative.format( 0, 'second' );
                if ( seconds < 3600 ) return relative.format( - Math.floor( seconds / 60 ), 'minute' );
                if ( seconds < 86400 ) return relative.format( - Math.floor( seconds / 3600 ), 'hour' );
                return relative.format( - Math.floor( seconds / 86400 ), 'day' );
            } catch {
                // A language tag the browser does not know: no time, the type alone.
                return '';
            }
        },

        locale() {
            const lang = document.documentElement.lang;
            return lang ? lang : undefined;
        },

        openCreate( request = '' ) {
            this.createRequest = request;
            this.createOpen = true;
        },

        focusAi() {
            const box = this.$refs.aiText;
            if ( ! box ) return;
            box.focus();
            if ( box.scrollIntoView ) box.scrollIntoView( { block: 'center' } );
        },

        // Enter sends, as in the assistant itself; an Enter that only ends
        // typing in an input method does not.
        onAiEnter( event ) {
            if ( event.isComposing || event.keyCode === 229 ) return;
            event.preventDefault();
            this.buildWithAi();
        },

        // The shortcode gets its name first; the editor then saves it and
        // opens the assistant with the text.
        buildWithAi() {
            const request = this.aiText.trim();
            if ( ! request ) return this.focusAi();
            this.openCreate( request );
        },

        // Asks which shortcodes are on a page. The first answers can come
        // while the site is still being read, so it asks again until it is done.
        async loadUsage() {
            const ids = this.shortcodes.map( shortcode => shortcode.id );
            if ( ! ids.length ) return;

            const chunks = [];
            for ( let i = 0; i < ids.length; i += USAGE_CHUNK ) chunks.push( ids.slice( i, i + USAGE_CHUNK ) );

            const usage = {};
            let polls = 0;

            try {
                for ( let i = 0; i < chunks.length; i++ ) {
                    for ( ;; ) {
                        const body = await this.ajax( { data: { route: 'get_shortcode_usage', ids: chunks[ i ].join( ',' ), force: 0 } } );
                        if ( this.gone ) return;

                        const data = body && body.data ? body.data : {};
                        if ( data.error ) throw new Error( 'usage' );
                        if ( data.done ) {
                            Object.assign( usage, data.usage || {} );
                            break;
                        }

                        // Give up on a very large site: the step then stays open.
                        if ( ++polls > 80 ) throw new Error( 'usage' );
                        await new Promise( resolve => this.usageTimer = setTimeout( resolve, data.pending ? 1500 : 400 ) );
                        if ( this.gone ) return;
                    }
                }
                this.usage = usage;
            } catch {
                if ( ! this.gone ) this.usageFailed = true;
            }
        },

    },

};
</script>
