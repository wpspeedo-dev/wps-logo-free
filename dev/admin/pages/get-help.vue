<template>
    <div class="wps-ui-get-started">

        <ui-header></ui-header>

        <wps-ui-page :title="trans_('gs-title')" :lead="trans_('gs-lead')">

            <div class="wps-ui-dash wps-gs" :class="'wps-gs--' + kind">

                <div class="wps-ui-dash__col">

                    <section class="wps-ui-box wps-gs__stage" data-card="steps" @mouseenter="hold = true" @mouseleave="hold = false" @focusin="hold = true" @focusout="hold = false">

                        <div class="wps-gs__steps">

                            <div class="wps-gs__progress">
                                <span class="wps-ui-muted wps-ui-sm" data-role="done-count">{{ sprintf( trans_('ov-done-of'), doneCount, steps.length ) }}</span>
                                <div class="wps-ui-progress" role="progressbar" aria-valuemin="0" :aria-valuemax="steps.length" :aria-valuenow="doneCount" :aria-label="trans_('gs-title')"><span :style="{ width: donePercent + '%' }"></span></div>
                            </div>

                            <div v-for="step in steps" :key="step.key" class="wps-gs__step" :class="{ 'is-on': step.key == current, 'is-done': step.done }" :data-step="step.key">

                                <button type="button" class="wps-gs__head" :aria-expanded="step.key == current ? 'true' : 'false'" :aria-controls="'wps-gs-step-' + step.key" @click="pick( step.key )">
                                    <span class="wps-gs__mark" aria-hidden="true">
                                        <wps-ui-icon v-if="step.done" name="check" :size="14" :stroke="3"></wps-ui-icon>
                                        <template v-else>{{ step.number }}</template>
                                    </span>
                                    <span class="wps-gs__name">
                                        <span class="wps-gs__title">{{ step.title }}</span>
                                        <span class="wps-gs__done" v-if="step.done">{{ trans_('ov-done') }}<template v-if="step.count">: {{ step.count }}</template></span>
                                    </span>
                                </button>

                                <div class="wps-gs__body" :id="'wps-gs-step-' + step.key" v-if="step.key == current">
                                    <p>{{ step.text }}</p>
                                    <div class="wps-gs__actions">
                                        <template v-for="action in step.actions" :key="action.key">
                                            <a v-if="action.href" class="wps-ui-btn" :class="{ 'wps-ui-btn--primary': action.primary }" :href="action.href" :target="action.blank ? '_blank' : null" :rel="action.blank ? 'noopener noreferrer' : null" :data-action="action.key">{{ action.label }}</a>
                                            <router-link v-else-if="action.to" class="wps-ui-btn" :class="{ 'wps-ui-btn--primary': action.primary }" :to="action.to" :data-action="action.key">{{ action.label }}</router-link>
                                            <button v-else type="button" class="wps-ui-btn" :class="{ 'wps-ui-btn--primary': action.primary }" :data-action="action.key" @click="action.run">{{ action.label }}</button>
                                        </template>
                                    </div>
                                    <p class="wps-gs__note" v-if="step.note">{{ step.note }}</p>
                                    <div class="wps-gs__timer" aria-hidden="true" v-if="playing" :key="'timer-' + current"><span></span></div>
                                </div>

                            </div>

                        </div>

                        <!-- The picture of the open step. It repeats the text beside it, so screen readers skip it. -->
                        <div class="wps-gs__scene" aria-hidden="true" :key="current" :data-scene="current">

                            <template v-if="current == 'items'">
                                <div class="wps-gs__scene-bar">
                                    <span>{{ trans_('gs-items') }}</span>
                                    <span class="wps-gs__pill wps-gs__pill--primary"><wps-ui-icon name="plus" :size="13" :stroke="2.4"></wps-ui-icon>{{ trans_('gs-add-item') }}</span>
                                </div>
                                <div class="wps-gs__items">
                                    <span v-for="n in 3" :key="n" class="wps-gs__item wps-gs__pop" :class="'wps-gs__item--' + n" :style="{ animationDelay: ( n * .2 - .15 ) + 's' }"><i></i><b></b><em></em></span>
                                </div>
                                <div class="wps-gs__hint wps-gs__pop" style="animation-delay: .75s" v-if="hasSample"><wps-ui-icon name="download" :size="16"></wps-ui-icon>{{ trans_('gs-sample-hint') }}</div>
                            </template>

                            <template v-else-if="current == 'shortcode'">
                                <div class="wps-gs__dialog wps-gs__pop">
                                    <strong>{{ trans_('gs-new-shortcode') }}</strong>
                                    <span class="wps-gs__field"><span class="wps-gs__type">{{ trans_('gs-sample-name') }}</span><i></i></span>
                                    <span class="wps-gs__pill wps-gs__pill--primary">{{ trans_('gs-create-short') }}</span>
                                </div>
                                <div class="wps-gs__arrow wps-gs__pop" style="animation-delay: 1.5s"><wps-ui-icon name="arrow-down" :size="18"></wps-ui-icon></div>
                                <div class="wps-gs__code wps-gs__pop" style="animation-delay: 1.7s"><code>{{ sampleCode }}</code><span><wps-ui-icon name="copy" :size="13"></wps-ui-icon>{{ trans_('copy') }}</span></div>
                            </template>

                            <template v-else-if="current == 'design'">
                                <div class="wps-gs__way wps-gs__way--ai wps-gs__pop" v-if="aiAvailable">
                                    <span class="wps-gs__way-title"><wps-ui-icon name="sparkle" :size="16"></wps-ui-icon>{{ trans_('gs-way-ai') }}</span>
                                    <span class="wps-gs__bubble wps-gs__bubble--me wps-gs__pop" style="animation-delay: .5s">{{ trans_('gs-sample-ask') }}</span>
                                    <span class="wps-gs__bubble wps-gs__pop" style="animation-delay: 1.3s">{{ trans_('gs-sample-answer') }}</span>
                                    <span class="wps-gs__pill wps-gs__pill--ai wps-gs__pop" style="animation-delay: 1.9s"><wps-ui-icon name="check" :size="13" :stroke="2.6"></wps-ui-icon>{{ trans_('gs-apply') }}</span>
                                </div>
                                <span class="wps-gs__or" v-if="aiAvailable && hasDemos">{{ trans_('gs-or') }}</span>
                                <div class="wps-gs__way wps-gs__pop" style="animation-delay: .2s" v-if="hasDemos">
                                    <span class="wps-gs__way-title"><wps-ui-icon name="layout-grid" :size="16"></wps-ui-icon>{{ trans_('gs-way-demo') }}</span>
                                    <span class="wps-gs__demos">
                                        <span class="wps-gs__demo wps-gs__demo--cards"><i></i><i></i><i></i></span>
                                        <span class="wps-gs__demo wps-gs__demo--round is-picked wps-gs__pop" style="animation-delay: 1.1s"><i></i><i></i><i></i><b><wps-ui-icon name="check" :size="11" :stroke="3.2"></wps-ui-icon></b></span>
                                        <span class="wps-gs__demo wps-gs__demo--dark"><i></i><i></i></span>
                                        <span class="wps-gs__demo wps-gs__demo--rows"><i></i><i></i><i></i></span>
                                    </span>
                                    <span class="wps-gs__way-note">{{ trans_('gs-way-demo-note') }}</span>
                                </div>
                                <div class="wps-gs__way wps-gs__pop" v-if="! aiAvailable && ! hasDemos">
                                    <span class="wps-gs__way-title"><wps-ui-icon name="settings" :size="16"></wps-ui-icon>{{ trans_('gs-way-editor') }}</span>
                                    <span class="wps-gs__demos">
                                        <span class="wps-gs__demo wps-gs__demo--cards"><i></i><i></i><i></i></span>
                                        <span class="wps-gs__demo wps-gs__demo--round is-picked wps-gs__pop" style="animation-delay: .9s"><i></i><i></i><i></i></span>
                                    </span>
                                </div>
                            </template>

                            <template v-else>
                                <div class="wps-gs__browser">
                                    <div class="wps-gs__browser-bar"><i></i><i></i><i></i><span>{{ trans_('gs-sample-url') }}</span></div>
                                    <div class="wps-gs__browser-page">
                                        <b></b><em></em><em></em>
                                        <code class="wps-gs__pop" style="animation-delay: .4s">{{ sampleCode }}</code>
                                        <div class="wps-gs__items">
                                            <span v-for="n in 3" :key="n" class="wps-gs__item wps-gs__pop" :class="'wps-gs__item--' + n" :style="{ animationDelay: ( .9 + n * .2 ) + 's' }"><i></i><b></b><em></em></span>
                                        </div>
                                    </div>
                                </div>
                            </template>

                        </div>

                    </section>

                </div>

                <div class="wps-ui-dash__col wps-ui-dash__col--side">

                    <a class="wps-ui-box wps-gs__video" data-card="video" v-if="links.video_url" :href="links.video_url" target="_blank" rel="noopener noreferrer">
                        <span class="wps-gs__video-thumb" aria-hidden="true">
                            <span class="wps-gs__items"><span v-for="n in 3" :key="n" class="wps-gs__item" :class="'wps-gs__item--' + n"><i></i><b></b><em></em></span></span>
                            <span class="wps-gs__play"><wps-ui-icon name="play" :size="52" :stroke="1.4"></wps-ui-icon></span>
                        </span>
                        <span class="wps-gs__video-text"><strong class="wps-ui-h4">{{ trans_('gs-video-title') }}</strong><span class="wps-ui-muted wps-ui-sm">{{ trans_('gs-video-note') }}</span></span>
                    </a>

                    <section class="wps-ui-box wps-ui-card" data-card="learn" v-if="learn.length">
                        <div class="wps-ui-card__head"><h2 class="wps-ui-h3">{{ trans_('gs-learn') }}</h2></div>
                        <ul class="wps-gs__links">
                            <li v-for="item in learn" :key="item.key">
                                <a :href="item.href" :target="item.blank ? '_blank' : null" :rel="item.blank ? 'noopener noreferrer' : null" :data-link="item.key">
                                    <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon :name="item.icon" :size="17"></wps-ui-icon></span>
                                    <span class="wps-gs__link-text"><strong>{{ item.title }}</strong><span class="wps-ui-muted wps-ui-sm">{{ item.note }}</span></span>
                                    <wps-ui-icon name="arrow-right" :size="15"></wps-ui-icon>
                                </a>
                            </li>
                        </ul>
                    </section>

                    <section class="wps-gs__pro" data-card="pro" v-if="hasUpgrade">
                        <div class="wps-gs__pro-head"><span class="wps-ui-badge wps-ui-badge--pro">{{ trans_('gs-pro') }}</span><h2 class="wps-ui-h3">{{ trans_('gs-pro-title') }}</h2></div>
                        <ul>
                            <li v-for="( line, index ) in proLines" :key="index"><wps-ui-icon name="check" :size="14" :stroke="2.6"></wps-ui-icon>{{ line }}</li>
                        </ul>
                        <a :href="upgradeUrl" data-action="upgrade">{{ trans_('gs-pro-link') }}<wps-ui-icon name="arrow-right" :size="15" :stroke="2.2"></wps-ui-icon></a>
                    </section>

                </div>

            </div>

        </wps-ui-page>

        <create-shortcode-modal v-if="createOpen" @close="createOpen = false"></create-shortcode-modal>

    </div>
</template>

<script>

import { mapActions, mapState } from 'pinia';
import { useShortcodeStore } from '../store';
import CreateShortcodeModal from '@core/admin/parts/create-shortcode-modal.vue';

// What differs between the WPSpeedo plugins on this page. The rest of the
// file is the same in each of them.
const PRODUCT = {
    config: () => window._wps_logo_data || {},
    // What the plugin shows: "people" (a photo and two lines) or "logos" (a mark and a line).
    kind: 'logos',
    count: 'logos',
    postType: 'wps-logos',
    code: id => `[wpspeedo-logo id=${ id }]`,
    pricing: 'wps-logo-pricing',
    // Tools > Demo Import adds sample content.
    sample: true,
    // The editor has its own Demos button: the demos need no AI assistant.
    demosNeedAi: false,
};

// The "used on pages" check answers for this many shortcodes at a time.
const USAGE_CHUNK = 100;

// How long the picture of a step stays before the next one comes.
const STEP_TIME = 6000;

export default {

    components: { CreateShortcodeModal },

    data() {
        const config = PRODUCT.config();
        const ai = config.ai || {};
        return {
            kind: PRODUCT.kind,
            links: config.overview || {},
            upgradeUrl: this.getAdminURL() + 'edit.php?post_type=' + PRODUCT.postType + '&page=' + PRODUCT.pricing,
            hasSample: PRODUCT.sample,
            // Not showUpgrade: every component has a method of that name (utils.js).
            hasUpgrade: !! config.show_upgrade,
            aiAvailable: !! ai.available,
            aiEnabled: !! ai.enabled,

            // The open step. Empty until the visitor or the first look at the steps picks one.
            picked: '',
            // The pictures play by themselves until somebody picks a step.
            touched: false,
            hold: false,
            still: false,

            createOpen: false,
            copied: false,

            // Which shortcodes are on a page: null until the check has answered.
            usage: null,
        };
    },

    async mounted() {
        this.motion = window.matchMedia ? window.matchMedia( '(prefers-reduced-motion: reduce)' ) : null;
        if ( this.motion ) {
            this.still = this.motion.matches;
            this.onMotion = event => this.still = event.matches;
            if ( this.motion.addEventListener ) this.motion.addEventListener( 'change', this.onMotion );
        }

        this.timer = setInterval( this.next, STEP_TIME );

        try {
            await this.$sync();
        } catch {
            // The steps then stay open: nothing else on the page needs the list.
        }
        this.loadUsage();
    },

    beforeUnmount() {
        this.gone = true;
        clearInterval( this.timer );
        if ( this.usageTimer ) clearTimeout( this.usageTimer );
        if ( this.motion && this.motion.removeEventListener ) this.motion.removeEventListener( 'change', this.onMotion );
    },

    computed: {

        ...mapState( useShortcodeStore, { $allShortcodes: 'list' } ),

        shortcodes() {
            return ( this.$allShortcodes || [] ).filter( Boolean );
        },

        // The shortcode the buttons work with: the one made last.
        latest() {
            return this.shortcodes.slice().sort( ( a, b ) => Number( b.id ) - Number( a.id ) )[ 0 ] || null;
        },

        items() {
            return Number( this.links[ PRODUCT.count ] ) || 0;
        },

        hasDemos() {
            return PRODUCT.demosNeedAi ? this.aiAvailable : true;
        },

        usedCount() {
            if ( ! this.usage ) return 0;
            return this.shortcodes.filter( shortcode => {
                const row = this.usage[ shortcode.id ] || this.usage[ String( shortcode.id ) ];
                return !! ( row && row.count );
            } ).length;
        },

        sampleCode() {
            return PRODUCT.code( this.latest ? this.latest.id : 1 );
        },

        steps() {
            const create = { key: 'create', label: this.trans_('gs-create'), primary: true, run: () => this.createOpen = true };
            const edit = this.latest ? { key: 'edit', label: this.trans_('gs-open-editor'), primary: true, to: '/shortcode/' + this.latest.id } : create;

            let design = 'editor';
            if ( this.aiAvailable && this.hasDemos ) design = 'both';
            else if ( this.hasDemos ) design = 'demo';

            const place = [];
            if ( this.latest ) place.push( { key: 'copy', label: this.copied ? this.trans_('copied') : this.trans_('gs-copy'), primary: true, run: this.copyCode } );
            else place.push( create );
            if ( this.links.docs_url ) place.push( { key: 'docs', label: this.trans_('gs-how-to-add'), href: this.links.docs_url, blank: true } );

            const items = [ { key: 'add', label: this.trans_('gs-add-item'), primary: true, href: this.getAdminURL() + 'post-new.php?post_type=' + PRODUCT.postType } ];
            if ( this.hasSample ) items.push( { key: 'sample', label: this.trans_('gs-import-sample'), to: '/tools/demo-import' } );

            const steps = [
                {
                    key: 'items',
                    done: this.items > 0,
                    count: this.items,
                    title: this.trans_('gs-step-items'),
                    text: this.trans_( this.hasSample ? 'gs-step-items-text' : 'gs-step-items-text-plain' ),
                    actions: items,
                },
                {
                    key: 'shortcode',
                    done: this.shortcodes.length > 0,
                    count: this.shortcodes.length,
                    title: this.trans_('ov-step-shortcode'),
                    text: this.trans_('gs-step-shortcode-text'),
                    actions: [ create ],
                },
                {
                    key: 'design',
                    // A shortcode that was saved again after it was made.
                    done: this.usedCount > 0 || this.shortcodes.some( shortcode => shortcode.updated_at && shortcode.created_at && shortcode.updated_at != shortcode.created_at ),
                    title: this.trans_('gs-step-design-' + design),
                    text: this.trans_('gs-step-design-' + design + '-text'),
                    note: this.aiAvailable && ! this.aiEnabled ? this.trans_('gs-step-design-note') : '',
                    actions: [ edit ],
                },
                {
                    key: 'place',
                    done: this.usedCount > 0,
                    title: this.trans_('gs-step-place'),
                    text: this.trans_('gs-step-place-text'),
                    actions: place,
                },
            ];

            return steps.map( ( step, index ) => Object.assign( step, { number: index + 1 } ) );
        },

        // The open step: the picked one, else the first that is not done.
        current() {
            if ( this.picked ) return this.picked;
            const open = this.steps.find( step => ! step.done );
            return ( open || this.steps[ 0 ] ).key;
        },

        playing() {
            return ! this.touched && ! this.still;
        },

        doneCount() {
            return this.steps.filter( step => step.done ).length;
        },

        donePercent() {
            return Math.round( ( this.doneCount / this.steps.length ) * 100 );
        },

        learn() {
            const links = [];
            if ( this.links.docs_url ) links.push( { key: 'docs', icon: 'book', title: this.trans_('gs-docs'), note: this.trans_('gs-docs-note'), href: this.links.docs_url, blank: true } );
            if ( this.links.demos_url ) links.push( { key: 'demos', icon: 'layout-grid', title: this.trans_('gs-demos'), note: this.trans_('gs-demos-note'), href: this.links.demos_url, blank: true } );
            if ( this.links.tutorials_url ) links.push( { key: 'tutorials', icon: 'play', title: this.trans_('gs-tutorials'), note: this.trans_('gs-tutorials-note'), href: this.links.tutorials_url, blank: true } );
            if ( this.links.support_url ) links.push( { key: 'support', icon: 'chat', title: this.trans_('gs-support'), note: this.trans_('gs-support-note'), href: this.links.support_url, blank: !! this.links.support_new_tab } );
            return links;
        },

        proLines() {
            return [ this.trans_('gs-pro-1'), this.trans_('gs-pro-2'), this.trans_('gs-pro-3') ];
        },

    },

    methods: {

        ...mapActions( useShortcodeStore, { $sync: 'sync' } ),

        pick( key ) {
            this.touched = true;
            this.picked = key;
        },

        // The next picture, while nobody has picked a step, is reading one or asked for less motion.
        next() {
            if ( ! this.playing || this.hold || this.createOpen || document.hidden ) return;
            const index = this.steps.findIndex( step => step.key == this.current );
            this.picked = this.steps[ ( index + 1 ) % this.steps.length ].key;
        },

        async copyCode() {
            const code = PRODUCT.code( this.latest.id );
            try {
                await navigator.clipboard.writeText( code );
            } catch {
                // No clipboard here (an http site): the old way.
                const box = document.createElement( 'textarea' );
                box.value = code;
                box.setAttribute( 'readonly', '' );
                box.style.position = 'fixed';
                box.style.opacity = '0';
                document.body.appendChild( box );
                box.select();
                try { document.execCommand( 'copy' ); } catch { /* Nothing more to try. */ }
                document.body.removeChild( box );
            }
            this.copied = true;
            setTimeout( () => this.copied = false, 2000 );
        },

        // Asks which shortcodes are on a page. The first answers can come
        // while the site is still being read, so it asks again until it is done.
        async loadUsage() {
            const ids = this.shortcodes.map( shortcode => shortcode.id );
            if ( ! ids.length ) return;

            const usage = {};
            let polls = 0;

            try {
                for ( let i = 0; i < ids.length; i += USAGE_CHUNK ) {
                    for ( ;; ) {
                        const body = await this.ajax( { data: { route: 'get_shortcode_usage', ids: ids.slice( i, i + USAGE_CHUNK ).join( ',' ), force: 0 } } );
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
                // The step stays open.
            }
        },

    },

};
</script>
