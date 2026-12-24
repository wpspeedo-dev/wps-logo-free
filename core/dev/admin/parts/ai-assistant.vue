<template>
    <div class="wps-ai" role="dialog" :aria-label="trans_('ai-title')" tabindex="-1" @keydown.esc="$emit('close')">

        <div class="wps-ai--header d-flex align-items-center justify-content-between">
            <h2><wps-ui-icon name="sparkle" :size="18"></wps-ui-icon> {{ trans_('ai-title') }}</h2>
            <div class="wps-ai--head-actions">
                <button
                    v-if="isShortcode"
                    type="button"
                    class="wps-ui-iconbtn wps-ui-iconbtn--sm wps-ui-editor__pin wps-ai--pin"
                    :class="{ 'is-on': pinned }"
                    :aria-pressed="pinned ? 'true' : 'false'"
                    :aria-label="trans_( pinned ? 'ai-unpin' : 'ai-pin' )"
                    :data-wps-ui-tip="trans_( pinned ? 'ai-unpin' : 'ai-pin' )"
                    data-wps-ui-tip-pos="end"
                    data-action="pin-ai"
                    @click="$emit('pin')"
                ><wps-ui-icon name="pin" :size="16"></wps-ui-icon></button>
                <button type="button" class="wps-ui-iconbtn wps-ai--close" :aria-label="trans_('close')" @click="$emit('close')"><wps-ui-icon name="close" :size="18"></wps-ui-icon></button>
            </div>
        </div>

        <!-- Consent: nothing is sent before this. -->
        <div v-if="! status.enabled" class="wps-ai--body wps-ai--consent">
            <h3>{{ say('ai-consent-title') }}</h3>
            <p>{{ say('ai-consent-intro') }}</p>
            <ul class="wps-ai--examples-list">
                <li v-for="example in examples" :key="example">{{ example }}</li>
            </ul>
            <p class="wps-ai--note">{{ sprintf( trans_('ai-consent-data'), status.server || '' ) }}</p>
            <p class="wps-ai--note">{{ trans_('ai-consent-not-sent') }}</p>
            <p class="wps-ai--note">{{ trans_('ai-consent-unmet') }}</p>
            <p class="wps-ai--links">
                <a :href="status.terms_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-terms') }}</a>
                ·
                <a :href="status.privacy_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-privacy') }}</a>
            </p>
            <p v-if="status.license_ended" class="wps-ai--note wps-ai--license-ended">
                {{ trans_('ai-license-ended') }}
                <a v-if="status.upgrade_url" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-license-renew') }}</a>
            </p>
            <!-- Free: the requests are counted for a confirmed email address. -->
            <form v-if="status.needs_account && ! codeSent" class="wps-ai--account" @submit.prevent="sendCode">
                <label class="wps-ai--account-label" :for="uid + '-email'">{{ trans_('ai-account-email') }}</label>
                <input :id="uid + '-email'" v-model.trim="email" type="email" class="wps-ui-input wps-ai--account-input" autocomplete="email" required :disabled="busy">
                <p class="wps-ai--note">{{ trans_('ai-account-note') }}</p>
                <!-- Marketing email: a separate choice, never ticked for the user, and the assistant works the same without it. -->
                <label class="wps-ai--account-optin">
                    <input v-model="marketing" type="checkbox" class="wps-ui-check" :disabled="busy" data-ai="marketing-optin">
                    <span>{{ trans_('ai-account-marketing') }}</span>
                </label>
                <p v-if="error" class="wps-ai--error" role="alert">{{ error }}</p>
                <button type="submit" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy || ! email">{{ busy ? trans_('ai-account-sending') : trans_('ai-account-send') }}</button>
            </form>
            <form v-else-if="status.needs_account" class="wps-ai--account" @submit.prevent="confirmCode">
                <p class="wps-ai--note">{{ sprintf( trans_('ai-account-sent'), email ) }}</p>
                <label class="wps-ai--account-label" :for="uid + '-code'">{{ trans_('ai-account-code') }}</label>
                <input :id="uid + '-code'" ref="code" v-model.trim="code" type="text" class="wps-ui-input wps-ai--account-input wps-ai--account-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required :disabled="busy">
                <p v-if="error" class="wps-ai--error" role="alert">{{ error }}</p>
                <button type="submit" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy || code.replace( /\D/g, '' ).length !== 6">{{ busy ? trans_('ai-connecting') : trans_('ai-account-confirm') }}</button>
                <p class="wps-ai--account-links">
                    <button type="button" class="wps-ai--linkbtn" :disabled="busy" @click="sendCode">{{ trans_('ai-account-again') }}</button>
                    ·
                    <button type="button" class="wps-ai--linkbtn" :disabled="busy" @click="otherEmail">{{ trans_('ai-account-other') }}</button>
                </p>
            </form>
            <template v-else>
                <p v-if="error" class="wps-ai--error">{{ error }}</p>
                <button type="button" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy" @click="enable">{{ busy ? trans_('ai-connecting') : trans_('ai-enable') }}</button>
            </template>
        </div>

        <template v-else>

            <div class="wps-ai--body wps-ai--messages" ref="messages">

                <!-- Demo library: start from a ready-made design. -->
                <div v-if="libraryOpen && demosShown" class="wps-ai--library">
                    <div class="d-flex align-items-center justify-content-between">
                        <h3>{{ trans_('ai-demos-title') }}</h3>
                        <button type="button" class="wps-ai--link" @click="libraryOpen = false">{{ trans_('ai-demos-close') }}</button>
                    </div>
                    <p class="wps-ai--note">{{ trans_('ai-demos-intro') }}</p>
                    <p v-if="libraryBusy" class="wps-ai--note">{{ trans_('ai-demos-loading') }}</p>
                    <p v-else-if="libraryError" class="wps-ai--error">{{ libraryError }}</p>
                    <p v-else-if="library && ! library.demos.length" class="wps-ai--note">{{ trans_('ai-demos-empty') }}</p>
                    <div v-else-if="library" class="wps-ai--demos">
                        <div v-for="demo in library.demos" :key="demo.id" class="wps-ai--demo">
                            <strong>{{ demo.title }}</strong> <span v-if="demo.pro" class="wps-ai--pro">{{ trans_('ai-demo-pro') }}</span>
                            <p v-if="demo.description">{{ demo.description }}</p>
                            <p v-if="demo.tags.length" class="wps-ai--tags">{{ demo.tags.join( ', ' ) }}</p>
                            <div class="wps-ai--actions d-flex align-items-center">
                                <button type="button" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy || limitReached" @click="useDemo( demo )">{{ trans_('ai-demo-use') }}</button>
                                <a v-if="demo.url" :href="demo.url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-demo-preview') }}</a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- The last change made here, also after a reload. -->
                <div v-if="lastChange && ! messages.length" class="wps-ai--last" data-ai="last-change">
                    <span>{{ sprintf( trans_('ai-last-change'), lastChange.summary || trans_('ai-title') ) }}</span>
                    <button type="button" class="wps-ai--link" :disabled="busy" @click="undoLast">{{ trans_('ai-undo') }}</button>
                </div>

                <div v-if="! messages.length && ! libraryOpen" class="wps-ai--empty">
                    <div class="wps-ai--hello">
                        <span class="wps-ai--hello-mark"><wps-ui-icon name="sparkle" :size="22"></wps-ui-icon></span>
                        <p>{{ say('ai-empty') }}</p>
                    </div>
                    <div class="wps-ai--chips">
                        <button type="button" v-for="example in examples" :key="example" class="wps-ai--chip" :disabled="busy || limitReached" @click="send( example )"><span>{{ example }}</span><wps-ui-icon name="arrow-right" :size="14"></wps-ui-icon></button>
                    </div>
                    <!-- What goes to the server from here, also for who agreed in the shortcode editor. -->
                    <p v-if="! isShortcode" class="wps-ai--note">{{ say('ai-sends') }}</p>
                    <!-- A new shortcode: nothing to wait for, Apply saves it. -->
                    <p v-if="isShortcode && ! shortcodeId" class="wps-ai--note" data-ai="not-saved">{{ trans_('ai-not-saved') }}</p>
                    <button v-if="isShortcode && demosShown" type="button" class="wps-ai--start-demo" :disabled="busy" @click="openLibrary">
                        <span class="wps-ai--start-demo-mark"><wps-ui-icon name="layout-grid" :size="18"></wps-ui-icon></span>
                        <span><strong>{{ trans_('ai-demos-button') }}</strong><small>{{ trans_('ai-demos-hint') }}</small></span>
                        <wps-ui-icon name="chevron-right" :size="16"></wps-ui-icon>
                    </button>
                </div>

                <div v-for="(item, index) in messages" :key="index" :class="['wps-ai--message', 'wps-ai--message-' + item.role]">

                    <p v-if="item.role === 'user'" class="wps-ai--bubble">{{ item.text }}</p>

                    <div v-else :class="['wps-ai--bubble', item.type === 'error' ? 'wps-ai--bubble-error' : '']">

                        <p v-if="item.text">{{ item.text }}</p>

                        <!-- Demos the assistant suggests: the user picks one. -->
                        <div v-if="item.type === 'templates' && demosShown" class="wps-ai--demos">
                            <div v-for="demo in item.demos" :key="demo.id" class="wps-ai--demo">
                                <strong>{{ demo.title }}</strong> <span v-if="demo.pro" class="wps-ai--pro">{{ trans_('ai-demo-pro') }}</span>
                                <p v-if="demo.why || demo.description">{{ demo.why || demo.description }}</p>
                                <div class="wps-ai--actions d-flex align-items-center">
                                    <button type="button" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy || limitReached" @click="useDemo( demo )">{{ trans_('ai-demo-use') }}</button>
                                    <a v-if="demo.url" :href="demo.url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-demo-preview') }}</a>
                                </div>
                            </div>
                        </div>

                        <div v-if="item.type === 'proposal'" class="wps-ai--proposal">

                            <p v-if="item.summary" class="wps-ai--summary">{{ item.summary }}</p>

                            <p v-if="item.demosUsed.length" class="wps-ai--note">
                                <wps-ui-icon name="layout-grid" :size="13"></wps-ui-icon>
                                {{ sprintf( trans_('ai-demo-from'), item.demosUsed.map( demo => demo.title + ( demo.parts.length ? ' (' + demo.parts.map( part => partLabel( part ) ).join( ', ' ) + ')' : '' ) ).join( ' + ' ) ) }}
                            </p>

                            <p v-if="item.demosUsed.length" class="wps-ai--note">{{ trans_('ai-demo-own-data') }}</p>

                            <div v-for="followUp in item.followUps" :key="followUp.id" class="wps-ai--skipped">
                                <p>{{ followUp.text }}</p>
                                <div v-if="followUp.requests.length" class="wps-ai--chips">
                                    <button type="button" v-for="request in followUp.requests" :key="request" class="wps-ai--chip" :disabled="busy || limitReached" @click="send( request )">{{ request }}</button>
                                </div>
                            </div>

                            <!-- Custom fields the demo shows and this site does not have: the user decides. -->
                            <div v-if="item.fieldsCard" class="wps-ai--skipped wps-ai--fields" :data-fields-state="item.fieldsCard.state">

                                <p>{{ sprintf( trans_('ai-fields-missing'), item.fieldsCard.missing.map( field => field.label ).join( ', ' ) ) }}</p>

                                <p v-if="! item.fieldsCard.available">
                                    {{ trans_('ai-fields-pro') }}
                                    <a v-if="status.upgrade_url" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-status-pro') }}</a>
                                </p>

                                <template v-else-if="! canAnswerFields( item )">
                                    <p v-if="item.fieldsCard.state === 'done'">{{ trans_('ai-fields-done') }} <a :href="itemsUrl" target="_blank" rel="noopener noreferrer">{{ trans_('ai-fields-items') }}</a></p>
                                    <p v-else-if="item.fieldsCard.state === 'skipped'">{{ trans_('ai-fields-skipped') }}</p>
                                </template>

                                <template v-else-if="item.fieldsCard.state === 'ask'">
                                    <p>{{ trans_('ai-fields-ask') }}</p>
                                    <div class="wps-ai--chips">
                                        <button type="button" class="wps-ai--chip" data-fields-action="create" :disabled="busy" @click="answerFields( item, 'create' )">{{ trans_('ai-fields-create') }}</button>
                                        <button type="button" class="wps-ai--chip" data-fields-action="own" :disabled="busy" @click="item.fieldsCard.state = 'map'">{{ trans_('ai-fields-own') }}</button>
                                        <button type="button" class="wps-ai--chip" data-fields-action="skip" :disabled="busy" @click="item.fieldsCard.state = 'skipped'">{{ trans_('ai-fields-skip') }}</button>
                                    </div>
                                </template>

                                <template v-else-if="item.fieldsCard.state === 'map'">
                                    <p>{{ trans_('ai-fields-map') }}</p>
                                    <label v-for="field in item.fieldsCard.missing" :key="field.key" class="wps-ai--field-pick">
                                        <span>{{ field.label }}</span>
                                        <select v-model="item.fieldsCard.picks[ field.key ]" :disabled="busy" :data-fields-pick="field.key">
                                            <option value="">{{ trans_('ai-fields-pick-skip') }}</option>
                                            <option value="+">{{ trans_('ai-fields-pick-create') }}</option>
                                            <option v-for="own in item.fieldsCard.own" :key="own.key" :value="own.key">{{ own.label }}</option>
                                        </select>
                                    </label>
                                    <div class="wps-ai--actions d-flex align-items-center">
                                        <button type="button" class="wps-ui-btn wps-ui-btn--primary" data-fields-action="use" :disabled="busy" @click="answerFields( item, 'map' )">{{ trans_('ai-fields-use') }}</button>
                                        <button type="button" class="wps-ui-btn" :disabled="busy" @click="item.fieldsCard.state = 'ask'">{{ trans_('ai-fields-back') }}</button>
                                    </div>
                                </template>

                            </div>

                            <button v-if="item.changes.length > 8" type="button" class="wps-ai--link" @click="item.expanded = ! item.expanded">
                                {{ item.expanded ? trans_('ai-hide-changes') : sprintf( trans_('ai-show-changes'), item.changes.length ) }}
                            </button>

                            <ul class="wps-ai--changes" v-if="item.changes.length <= 8 || item.expanded">
                                <li v-for="change in item.changes" :key="change.key" :class="['wps-ai--change', 'wps-ai--change-' + change.status, change.included ? '' : 'wps-ai--change-off']">
                                    <label v-if="item.state === 'preview' && change.status === 'ok' && ! change.auto" class="wps-ai--change-label wps-ai--change-pick">
                                        <input type="checkbox" :checked="change.included" :disabled="busy" :aria-label="trans_('ai-include-change')" @change="toggleChange( item, change )" />
                                        {{ change.label }}
                                    </label>
                                    <span v-else class="wps-ai--change-label">{{ change.label }}</span>
                                    <template v-if="change.css && change.status === 'ok'">
                                        <span class="wps-ai--change-note wps-ai--change-info">{{ trans_( change.css.mode === 'replace' ? 'ai-css-replace' : 'ai-css-add' ) }}</span>
                                        <pre class="wps-ai--code"><code>{{ change.css.code }}</code></pre>
                                    </template>
                                    <span class="wps-ai--change-values" v-else-if="change.status === 'ok' || change.status === 'same'">
                                        <span class="wps-ai--before"><span v-if="change.beforeColor" class="wps-history--swatch" :style="{ background: change.beforeColor }"></span>{{ change.before }}</span>
                                        <wps-ui-icon name="arrow-right" :size="13"></wps-ui-icon>
                                        <span class="wps-ai--after"><span v-if="change.afterColor" class="wps-history--swatch" :style="{ background: change.afterColor }"></span>{{ change.after }}</span>
                                    </span>
                                    <span v-if="change.reset && change.status === 'ok'" class="wps-ai--change-note">{{ trans_('ai-default') }}</span>
                                    <span v-if="change.caution && change.status === 'ok'" class="wps-ai--change-note">{{ change.caution }}</span>
                                    <span v-if="change.status !== 'ok'" class="wps-ai--change-note">
                                        <a v-if="change.status === 'pro' && status.upgrade_url" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-status-pro') }}</a>
                                        <template v-else>{{ statusLabel( change ) }}</template>
                                    </span>
                                </li>
                            </ul>

                            <div v-if="item.skipped && item.skipped.length" class="wps-ai--skipped">
                                <strong>{{ trans_('ai-skipped') }}</strong>
                                <ul><li v-for="( note, n ) in item.skipped" :key="n">{{ note }}</li></ul>
                            </div>
                            <p v-if="item.leftOut" class="wps-ai--note">{{ sprintf( trans_('ai-left-out'), item.leftOut ) }}</p>

                            <p v-if="item.state === 'preview'" class="wps-ai--note">{{ say('ai-previewing') }}</p>

                            <div class="wps-ai--actions d-flex align-items-center" v-if="item.state === 'preview'">
                                <button type="button" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy || ! hasIncluded( item )" @click="apply( item )">{{ trans_('ai-apply') }}</button>
                                <button type="button" class="wps-ui-btn" :disabled="busy" @click="discard( item )">{{ trans_('ai-discard') }}</button>
                            </div>

                            <p v-if="item.state === 'preview' && ! hasIncluded( item )" class="wps-ai--note">{{ trans_('ai-none-selected') }}</p>

                            <p v-if="item.state === 'applied'" class="wps-ai--state">
                                <wps-ui-icon name="check" :size="15" :stroke="2.4"></wps-ui-icon> {{ say('ai-applied') }}
                                <button v-if="canUndo( item )" type="button" class="wps-ai--link" :disabled="busy" @click="undo( item )">{{ trans_('ai-undo') }}</button>
                            </p>
                            <p v-else-if="item.state === 'merged'" class="wps-ai--state">{{ trans_('ai-merged') }}</p>
                            <p v-else-if="item.state === 'discarded'" class="wps-ai--state">{{ trans_('ai-discarded') }}</p>
                            <p v-else-if="item.state === 'undone'" class="wps-ai--state">{{ trans_('ai-undone') }}</p>
                            <p v-else-if="item.state === 'nothing'" class="wps-ai--state">{{ trans_('ai-nothing-to-apply') }}</p>

                        </div>

                        <p v-if="item.requestID && item.type !== 'error'" class="wps-ai--feedback">
                            <template v-if="item.rating">{{ trans_('ai-feedback-thanks') }}</template>
                            <template v-else>
                                <button type="button" class="wps-ai--thumb" :title="trans_('ai-helpful')" :aria-label="trans_('ai-helpful')" @click="rate( item, 'up' )"><i class="wps-ui-glyph wps-ui-glyph--thumbs-up"></i></button>
                                <button type="button" class="wps-ai--thumb" :title="trans_('ai-not-helpful')" :aria-label="trans_('ai-not-helpful')" @click="rate( item, 'down' )"><i class="wps-ui-glyph wps-ui-glyph--thumbs-down"></i></button>
                            </template>
                        </p>

                    </div>
                </div>

                <div v-if="nextIdeas.length && ! busy && ! limitReached" class="wps-ai--next">
                    <p class="wps-ai--note">{{ trans_('ai-suggestions') }}</p>
                    <div class="wps-ai--chips">
                        <button type="button" v-for="idea in nextIdeas" :key="idea" class="wps-ai--chip" @click="send( idea )">{{ idea }}</button>
                    </div>
                </div>

                <div v-if="busy" class="wps-ai--message wps-ai--message-assistant">
                    <p class="wps-ai--bubble wps-ai--typing">{{ trans_('ai-thinking') }}</p>
                </div>

            </div>

            <div class="wps-ai--footer">

                <p v-if="limitReached" class="wps-ai--limit">
                    {{ byRequests ? sprintf( trans_('ai-requests-reached'), usage.limit, resetsAt ) : sprintf( trans_('ai-limit-reached'), resetsAt ) }}
                    <a v-if="status.edition !== 'pro' && status.upgrade_url" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-upgrade') }}</a>
                </p>

                <p v-if="status.license_ended" class="wps-ai--note wps-ai--license-ended">
                    {{ trans_('ai-license-ended-short') }}
                    <a v-if="status.upgrade_url" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-license-renew') }}</a>
                </p>

                <form class="wps-ai--form d-flex" @submit.prevent="send()">
                    <textarea
                        v-model="draft"
                        rows="2"
                        :maxlength="status.max_message || 1000"
                        :placeholder="trans_('ai-placeholder')"
                        :disabled="busy || limitReached"
                        @keydown.enter.exact="onEnter"
                    ></textarea>
                    <button type="submit" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy || limitReached || ! draft.trim()" :aria-label="trans_('ai-send')"><wps-ui-icon name="arrow-right" :size="17" :stroke="2.2"></wps-ui-icon></button>
                </form>

                <!-- The week's use, as a share of what the plan allows. -->
                <div class="wps-ai-quota" :class="'is-' + usageLevel" v-if="usage" :title="usageTitle">
                    <div class="wps-ai-quota__row">
                        <strong>{{ trans_('ai-weekly') }}</strong>
                        <span class="wps-ai-quota__reset" v-if="resetsShort">{{ sprintf( trans_('ai-resets'), resetsShort ) }}</span>
                        <span class="wps-ai-quota__pct">{{ sprintf( trans_('ai-used-percent'), usedPercent ) }}</span>
                    </div>
                    <div class="wps-ai-quota__bar" role="progressbar" :aria-label="trans_('ai-weekly')" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="usedPercent"><span :style="{ width: usedPercent + '%' }"></span></div>
                </div>

                <div class="wps-ai-foot">
                    <!-- Why sharing helps the user: what the assistant could not do gets built. -->
                    <label class="wps-ai-share">
                        <input type="checkbox" class="wps-ui-check" :checked="status.share_unmet !== false" :disabled="busy" @change="setShareUnmet( $event.target.checked )" />
                        <span>{{ trans_('ai-share-title') }}</span>
                        <span class="wps-ai-share__help" tabindex="0" role="note" :aria-label="trans_('ai-share-text')" :data-wps-ui-tip="trans_('ai-share-text')" data-wps-ui-tip-pos="top" data-wps-ui-tip-wrap @click.prevent><wps-ui-icon name="help" :size="15"></wps-ui-icon></span>
                    </label>
                    <button type="button" class="wps-ui-btn wps-ui-btn--ghost wps-ui-btn--sm wps-ai-foot__off" :disabled="busy" @click="disable"><wps-ui-icon name="power" :size="14"></wps-ui-icon>{{ trans_('ai-turn-off') }}</button>
                </div>
            </div>

        </template>

    </div>
</template>

<script>

import settingsDiff from '@core/admin/includes/settings-diff';

const SHORTCODE = 'shortcode';

// First requests to try, by the place the assistant is in.
const EXAMPLES = {
    shortcode: [ 'ai-example-carousel', 'ai-example-columns', 'ai-example-popup', 'ai-example-colors', 'ai-example-demos' ],
    settings: [ 'ai-example-settings-texts', 'ai-example-settings-name', 'ai-example-settings-single' ],
    fields: [ 'ai-example-fields-clinic', 'ai-example-fields-select', 'ai-example-fields-law' ],
};

// More of them in Pro.
const PRO_EXAMPLES = {
    shortcode: [ 'ai-example-css' ],
    settings: [ 'ai-example-settings-taxonomy', 'ai-example-settings-css' ],
};

export default {

    mixins: [ settingsDiff ],

    props: {
        // Kept beside the preview (true), or over it and made small when the mouse leaves.
        pinned: { type: Boolean, default: false },
        // Where the assistant is: the shortcode editor, or a scope of AI_Places (PHP).
        scope: {
            type: String,
            default: SHORTCODE,
        },
        shortcodeId: {
            type: [ String, Number ],
            default: 0,
        },
        // Current editor values: { key: { value, unit? } }.
        getSettings: {
            type: Function,
            required: true,
        },
        // Put values in the editor and the preview; returns what they were.
        previewChanges: {
            type: Function,
            required: true,
        },
        // Put earlier values back.
        restoreValues: {
            type: Function,
            required: true,
        },
        // Save the editor; resolves when saved.
        saveChanges: {
            type: Function,
            required: true,
        },
        // Undo a save by restoring the revision before it.
        restoreRevision: {
            type: Function,
            required: true,
        },
        // Controls the editor did not have when it loaded (the Show setting of a field just made).
        addFields: {
            type: Function,
            default: null,
        },
        // A request to start with (written on the Overview screen). It is sent
        // once the assistant is on; before that it waits in the text box.
        firstRequest: {
            type: String,
            default: '',
        },
    },

    emits: [ 'close', 'pin' ],

    data() {
        const config = this.getAdminData( 'ai' ) || {};
        return {
            status: Object.assign( {}, config ),
            usage: null,
            messages: [],
            draft: this.firstRequest || '',
            sendFirst: !! this.firstRequest,
            busy: false,
            error: '',
            // Free: the email address and the code that confirms it.
            email: config.account_email || '',
            // Free: the separate marketing box, unticked until the user ticks it.
            marketing: false,
            code: '',
            codeSent: false,
            uid: 'wps-ai-' + Math.random().toString( 36 ).slice( 2, 8 ),
            fields: ( this.scope === SHORTCODE ? this.getShortcodeFields() : ( this.scope === 'settings' ? this.getSettingFields() : {} ) ) || {},
            // The last change of an earlier visit that can still be undone.
            lastChange: null,
            // Demo library: { demos, parts } once loaded.
            library: null,
            libraryOpen: false,
            libraryBusy: false,
            libraryError: '',
        };
    },

    mounted() {
        if ( this.status.enabled ) {
            this.loadStatus();
            this.loadLastChange();
            this.sendFirstRequest();
        }
    },

    computed: {

        examples() {
            const more = this.status.edition === 'pro' ? ( PRO_EXAMPLES[ this.scope ] || [] ) : [];
            return ( EXAMPLES[ this.scope ] || [] ).concat( more )
                .filter( key => this.demosShown || key !== 'ai-example-demos' )
                .map( key => this.trans_( key ) );
        },

        // The demo library, hidden by the product for now (status.demos false).
        demosShown() {
            return this.status.demos !== false;
        },

        isShortcode() {
            return this.scope === SHORTCODE;
        },

        limitReached() {
            if ( ! this.usage ) return false;
            // A limit of 0 (the assistant is off for this plan) is reached too.
            if ( this.byRequests ) return this.usage.remaining <= 0;
            return !! ( this.usage.limit && this.usage.remaining <= 0 );
        },

        // The server counts AI requests (an older one counted credits).
        byRequests() {
            return !! ( this.usage && this.usage.unit === 'requests' );
        },

        leftPercent() {
            if ( ! this.usage || ! this.usage.limit ) return 0;
            return Math.max( 0, Math.min( 100, Math.round( ( this.usage.remaining / this.usage.limit ) * 100 ) ) );
        },

        usedPercent() {
            return this.usage && this.usage.limit ? 100 - this.leftPercent : 0;
        },

        // Blue while less than half is used, amber from half, red from 80%.
        usageLevel() {
            if ( this.usedPercent >= 80 ) return 'high';
            if ( this.usedPercent >= 50 ) return 'mid';
            return 'low';
        },

        // "Thu 4:00 AM": the short name of the day, in the language of the browser.
        resetsShort() {
            if ( ! this.usage || ! this.usage.resets_at ) return '';
            const date = new Date( this.usage.resets_at );
            if ( isNaN( date.getTime() ) ) return '';
            return date.toLocaleString( undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' } );
        },

        resetsAt() {
            if ( ! this.usage || ! this.usage.resets_at ) return '';
            const date = new Date( this.usage.resets_at );
            if ( isNaN( date.getTime() ) ) return '';
            return date.toLocaleString( undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' } );
        },

        usageTitle() {
            if ( ! this.usage ) return '';
            return this.sprintf( this.trans_( this.byRequests ? 'ai-requests-detail' : 'ai-credits-detail' ), this.usage.used, this.usage.limit );
        },

        // History sent with a message: earlier turns as text.
        history() {
            return this.messages.filter( item => item.type !== 'error' ).slice( -8 ).map( item => ( {
                role: item.role,
                content: item.role === 'user' ? item.text : [ item.text, item.summary ].filter( Boolean ).join( ' ' ),
            } ) );
        },

        previewing() {
            return this.messages.find( item => item.state === 'preview' );
        },

        itemsUrl() {
            return this.getItemsUrl();
        },

        // Next requests the assistant suggested with its latest answer.
        nextIdeas() {
            const last = this.messages[ this.messages.length - 1 ];
            if ( ! last || last.role !== 'assistant' || ! last.suggestions ) return [];
            return last.state === 'discarded' || last.state === 'undone' ? [] : last.suggestions;
        },

    },

    methods: {

        // A text that is different outside the shortcode editor: `<key>-<scope>`.
        say( key ) {
            return this.trans_( this.isShortcode ? key : key + '-' + this.scope );
        },

        loadLastChange() {
            if ( this.isShortcode ) return;
            return this.ajax( { data: { route: 'ai_last_change', scope: this.scope } } ).then( ( { data } ) => {
                this.lastChange = data.change || null;
            } );
        },

        undoLast() {
            this.busy = true;
            return Promise.resolve( this.restoreRevision( this.lastChange ) ).then( next => {
                if ( next !== false ) this.lastChange = next && next.id ? next : null;
            } ).finally( () => {
                this.busy = false;
            } );
        },

        loadStatus( refresh = false ) {
            return this.ajax( { data: { route: 'ai_status', refresh: refresh ? 1 : 0 } } ).then( ( { data } ) => {
                this.status = Object.assign( {}, this.status, data );
                if ( data.usage ) this.usage = data.usage;
                if ( data.error && data.error.code === 'account_required' ) {
                    this.status = Object.assign( {}, this.status, { enabled: false, needs_account: true } );
                    this.syncGlobalStatus();
                }
                if ( data.error && data.error.message ) this.error = data.error.message;
            } ).fail( res => {
                this.error = this.errorMessage( res );
            } );
        },

        enable() {
            this.busy = true;
            this.error = '';
            let turnedOn = false;
            return this.ajax( { data: { route: 'ai_enable' } } ).then( ( { data } ) => {
                this.status = Object.assign( {}, this.status, data, { enabled: true } );
                if ( data.usage ) this.usage = data.usage;
                this.syncGlobalStatus();
                turnedOn = true;
            } ).fail( res => {
                if ( this.accountNeeded( res ) ) return;
                this.error = this.errorMessage( res );
                const data = res && res.responseJSON && res.responseJSON.data;
                // Consent is kept; registration is tried again on the first message.
                if ( data && data.status ) this.status = Object.assign( {}, this.status, data.status );
                this.syncGlobalStatus();
            } ).always( () => {
                this.busy = false;
                if ( turnedOn ) this.sendFirstRequest();
            } );
        },

        // Free: a code goes to the address; pressing the button is the consent.
        sendCode() {
            if ( this.busy || ! this.email ) return;
            this.busy = true;
            this.error = '';
            return this.ajax( { data: { route: 'ai_account_start', email: this.email } } ).then( () => {
                this.codeSent = true;
                this.code = '';
                this.$nextTick( () => this.$refs.code && this.$refs.code.focus() );
            } ).fail( res => {
                this.error = this.errorMessage( res );
            } ).always( () => {
                this.busy = false;
            } );
        },

        // The code confirms the address and turns the assistant on.
        confirmCode() {
            if ( this.busy ) return;
            this.busy = true;
            this.error = '';
            let turnedOn = false;
            return this.ajax( { data: { route: 'ai_account_verify', email: this.email, code: this.code, marketing: this.marketing ? 1 : 0 } } ).then( ( { data } ) => {
                this.status = Object.assign( {}, this.status, data, { enabled: true } );
                if ( data.usage ) this.usage = data.usage;
                this.codeSent = false;
                this.code = '';
                this.syncGlobalStatus();
                turnedOn = true;
            } ).fail( res => {
                this.error = this.errorMessage( res );
                const data = res && res.responseJSON && res.responseJSON.data;
                if ( data && data.code === 'code_expired' ) this.codeSent = false;
            } ).always( () => {
                this.busy = false;
                if ( turnedOn ) this.sendFirstRequest();
            } );
        },

        otherEmail() {
            this.codeSent = false;
            this.code = '';
            this.error = '';
        },

        // The server asks for a confirmed email address (again): back to the start.
        accountNeeded( res ) {
            const data = res && res.responseJSON && res.responseJSON.data;
            if ( ! data || data.code !== 'account_required' ) return false;
            this.status = Object.assign( {}, this.status, { enabled: false, needs_account: true } );
            this.error = this.errorMessage( res );
            this.codeSent = false;
            this.syncGlobalStatus();
            return true;
        },

        disable() {
            this.busy = true;
            if ( this.previewing ) this.discard( this.previewing );
            return this.ajax( { data: { route: 'ai_disable' } } ).then( ( { data } ) => {
                this.status = Object.assign( {}, this.status, data, { enabled: false } );
                this.usage = null;
                this.messages = [];
                this.syncGlobalStatus();
            } ).fail( this.notifyError ).always( () => {
                this.busy = false;
            } );
        },

        setShareUnmet( share ) {
            const before = this.status.share_unmet;
            this.status = Object.assign( {}, this.status, { share_unmet: share } );
            return this.ajax( { data: { route: 'ai_share_unmet', share: share ? 1 : 0 } } ).then( ( { data } ) => {
                this.status = Object.assign( {}, this.status, { share_unmet: data.share_unmet } );
            } ).fail( ( error ) => {
                this.status = Object.assign( {}, this.status, { share_unmet: before } );
                this.notifyError( error );
            } );
        },

        // The request the panel was opened with goes out once, and only when
        // the assistant is on.
        sendFirstRequest() {
            if ( ! this.sendFirst ) return;
            this.sendFirst = false;
            if ( this.draft.trim() ) this.send();
        },

        syncGlobalStatus() {
            const ai = this.getAdminData( 'ai' );
            if ( ai ) ai.enabled = !! this.status.enabled;
        },

        send( text ) {
            const message = String( text == null ? this.draft : text ).trim();
            if ( ! message || this.busy || this.limitReached ) return;

            const history = this.history;

            this.messages.push( { role: 'user', text: message } );
            this.draft = '';
            this.busy = true;
            this.error = '';
            this.scrollDown();

            return this.ajax( {
                data: {
                    route: 'ai_chat',
                    id: this.shortcodeId,
                    scope: this.scope,
                    message,
                    history: JSON.stringify( history ),
                    settings: JSON.stringify( this.getSettings() ),
                },
            } ).then( ( { data } ) => {
                if ( data.usage ) this.usage = data.usage;
                this.addAnswer( data );
            } ).fail( res => {
                const data = res && res.responseJSON && res.responseJSON.data;
                if ( data && data.usage ) this.usage = data.usage;
                // Keep what was typed: it goes out once the email address is confirmed.
                if ( this.accountNeeded( res ) ) {
                    this.messages.pop();
                    this.draft = message;
                    this.sendFirst = true;
                    return;
                }
                this.messages.push( { role: 'assistant', type: 'error', text: this.errorMessage( res ) } );
            } ).always( () => {
                this.busy = false;
                this.scrollDown();
            } );
        },

        openLibrary() {
            this.libraryOpen = true;
            this.scrollUp();
            if ( this.library || this.libraryBusy ) return;
            this.libraryBusy = true;
            this.libraryError = '';
            return this.ajax( { data: { route: 'ai_library' } } ).then( ( { data } ) => {
                this.library = { demos: data.demos || [], parts: data.parts || [] };
            } ).fail( res => {
                this.libraryError = this.errorMessage( res );
            } ).always( () => {
                this.libraryBusy = false;
            } );
        },

        // Applying a demo is its copy code, the same as pasting it.
        useDemo( demo ) {
            this.libraryOpen = false;
            return this.send( demo.code );
        },

        partLabel( id ) {
            const part = this.library && this.library.parts.find( item => item.id === id );
            return part && part.label ? part.label : id;
        },

        addAnswer( data ) {
            const answer = {
                role: 'assistant',
                type: data.type,
                demos: data.demos || [],
                demosUsed: data.demos_used || [],
                followUps: data.follow_ups || [],
                fieldsCard: this.fieldsCardOf( data.fields ),
                expanded: false,
                text: data.message || '',
                summary: data.summary || '',
                requestID: data.request_id || '',
                items: data.items || [],
                skipped: data.skipped || [],
                suggestions: data.suggestions || [],
                rating: '',
                // Values from just before this proposal was previewed.
                own: {},
                leftOut: data.left_out || 0,
                changes: [],
                state: '',
                snapshot: null,
                // Summary saved with the revision; grows when proposals are combined.
                saveSummary: data.summary || data.message || '',
                revision: null,
            };

            if ( answer.type === 'proposal' ) {
                answer.changes = answer.items.map( item => this.describe( item ) );

                // A follow-up builds on a proposal still in preview ("also make
                // the names red"): both are previewed, applied or discarded together.
                const earlier = this.previewing;

                const applicable = answer.items.filter( item => item.status === 'ok' );
                const snapshot = applicable.length ? this.previewChanges( applicable ) : {};
                answer.own = snapshot;

                if ( earlier ) {
                    // The earlier snapshot holds the values from before any preview.
                    answer.snapshot = Object.assign( {}, snapshot, earlier.snapshot );
                    answer.saveSummary = [ earlier.saveSummary, answer.saveSummary ].filter( Boolean ).join( '; ' );
                    earlier.state = 'merged';
                    answer.state = 'preview';
                } else if ( applicable.length ) {
                    answer.snapshot = snapshot;
                    answer.state = 'preview';
                } else {
                    answer.state = 'nothing';
                }
            }

            this.messages.push( answer );
        },

        // The question about fields a demo shows: what is missing, the site's own fields to pick from.
        fieldsCardOf( card ) {
            if ( ! card || ! Array.isArray( card.missing ) || ! card.missing.length ) return null;
            const picks = {};
            card.missing.forEach( field => { picks[ field.key ] = ''; } );
            return {
                available: !! card.available,
                missing: card.missing,
                own: Array.isArray( card.own ) ? card.own : [],
                state: 'ask',
                picks,
            };
        },

        // The question stays open while the proposal can still change the editor.
        canAnswerFields( item ) {
            const state = item.fieldsCard.state;
            if ( state !== 'ask' && state !== 'map' ) return false;
            return this.messages.indexOf( item ) !== -1 && ( item.state === 'preview' || item.state === 'nothing' || item.state === 'applied' );
        },

        // Make the missing fields ('create'), or use the user's picks ('map'), then show them on the cards.
        answerFields( item, mode ) {
            const card = item.fieldsCard;
            const map = {};
            let fields = card.missing;

            if ( mode === 'map' ) {
                fields = card.missing.filter( field => card.picks[ field.key ] );
                fields.forEach( field => {
                    if ( card.picks[ field.key ] !== '+' ) map[ field.key ] = card.picks[ field.key ];
                } );
                if ( ! fields.length ) {
                    card.state = 'skipped';
                    return;
                }
            }

            this.busy = true;

            return this.ajax( {
                data: {
                    route: 'ai_demo_fields',
                    fields: JSON.stringify( fields ),
                    map: JSON.stringify( map ),
                    settings: JSON.stringify( this.getSettings() ),
                },
            } ).then( ( { data } ) => {
                const controls = data.controls || {};
                if ( this.addFields ) this.addFields( controls );
                Object.keys( controls ).forEach( name => {
                    if ( ! this.fields[ name ] ) this.fields[ name ] = controls[ name ];
                } );

                const known = item.items.map( change => change.key );
                const items = ( data.items || [] ).filter( change => ! known.includes( change.key ) );
                const snapshot = items.length ? this.previewChanges( items ) : {};

                items.forEach( change => {
                    item.items.push( change );
                    item.changes.push( this.describe( change ) );
                } );
                item.own = Object.assign( {}, snapshot, item.own );
                item.snapshot = Object.assign( {}, snapshot, item.snapshot || {} );
                // Something to apply now, also after an earlier Apply.
                if ( items.length && item.state !== 'preview' ) item.state = 'preview';

                card.state = 'done';
            } ).fail( res => {
                this.messages.push( { role: 'assistant', type: 'error', text: this.errorMessage( res ) } );
            } ).always( () => {
                this.busy = false;
                this.scrollDown();
            } );
        },

        describe( item ) {
            const field = this.fields[ item.key ] || { name: item.key, label: item.label, type: item.type || '' };
            // A custom field: the texts come ready from the server side.
            if ( item.action ) {
                return {
                    key: item.key,
                    item,
                    included: item.status === 'ok',
                    status: item.status,
                    reason: item.reason || '',
                    caution: item.caution || '',
                    label: this.sprintf( this.trans_( 'ai-field-' + item.action ), item.label || item.key ),
                    before: item.before || this.trans_('history-not-set'),
                    after: item.after || '',
                };
            }
            return {
                css: item.css || null,
                caution: item.caution || '',
                key: item.key,
                item,
                included: item.status === 'ok',
                status: item.status,
                reason: item.reason || '',
                auto: !! item.auto,
                reset: !! item.reset,
                label: ( field.label ? this.fieldLabel( field ) : ( item.label || item.key ) ) + ( item.auto ? ' *' : '' ),
                before: this.formatValue( field, item.before ),
                after: item.after ? this.formatValue( field, item.after ) : '',
                beforeColor: this.colorOf( field, item.before ),
                afterColor: item.after ? this.colorOf( field, item.after ) : '',
            };
        },

        statusLabel( change ) {
            if ( change.status === 'same' ) return this.trans_('ai-status-same');
            if ( change.status === 'invalid' ) return change.reason || this.trans_('ai-status-invalid');
            return this.trans_('ai-status-unknown');
        },

        hasIncluded( item ) {
            return item.changes.some( change => change.included );
        },

        // Leave one change out of the proposal, or take it back in.
        toggleChange( item, change ) {
            change.included = ! change.included;
            if ( change.included ) {
                this.previewChanges( [ change.item ] );
            } else if ( item.own[ change.key ] ) {
                this.restoreValues( { [ change.key ]: item.own[ change.key ] } );
            }
        },

        rate( item, rating ) {
            item.rating = rating;
            this.ajax( { data: { route: 'ai_feedback', request_id: item.requestID, rating } } ).fail( () => {
                item.rating = '';
            } );
        },

        apply( item ) {
            this.busy = true;
            return Promise.resolve( this.saveChanges( { summary: item.saveSummary, requestID: item.requestID, snapshot: item.snapshot } ) ).then( saved => {
                if ( ! saved ) return;
                item.revision = saved;
                item.state = 'applied';
            } ).catch( () => {} ).finally( () => {
                this.busy = false;
            } );
        },

        discard( item ) {
            if ( item.snapshot ) this.restoreValues( item.snapshot );
            item.state = 'discarded';
        },

        // Outside the shortcode editor changes are undone newest first.
        canUndo( item ) {
            if ( ! item.revision || ! ( item.revision.after || item.revision.id ) ) return false;
            return this.isShortcode || item === this.messages.filter( message => message.state === 'applied' ).pop();
        },

        undo( item ) {
            this.busy = true;
            return Promise.resolve( this.restoreRevision( item.revision ) ).then( done => {
                if ( done !== false ) item.state = 'undone';
            } ).catch( () => {} ).finally( () => {
                this.busy = false;
            } );
        },

        // Enter sends, Shift+Enter adds a line. Not while an input method
        // (e.g. a Bangla or Japanese keyboard) is still composing a word.
        onEnter( event ) {
            if ( event.isComposing || event.keyCode === 229 ) return;
            event.preventDefault();
            this.send();
        },

        errorMessage( res ) {
            const data = res && res.responseJSON && res.responseJSON.data;
            if ( data && typeof data === 'object' && data.message ) return this.plain( data.message );
            if ( typeof data === 'string' ) return this.plain( data );
            return this.trans_('ai-error');
        },

        scrollUp() {
            this.$nextTick( () => {
                const box = this.$refs.messages;
                if ( box ) box.scrollTop = 0;
            } );
        },

        scrollDown() {
            this.$nextTick( () => {
                const box = this.$refs.messages;
                if ( box ) box.scrollTop = box.scrollHeight;
            } );
        },

    },

}
</script>
