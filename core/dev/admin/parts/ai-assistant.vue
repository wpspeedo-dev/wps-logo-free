<template>
    <div class="wps-ai" role="dialog" :aria-label="trans_('ai-title')" tabindex="-1" @keydown.esc="onEscape" @pointerdown="closeMenuOutside">

        <div class="wps-ai-head" :inert="!! sheet || null">
            <template v-if="libraryOpen && demosShown && status.enabled">
                <button type="button" class="wps-ui-iconbtn" :aria-label="trans_('ai-demos-close')" @click="libraryOpen = false"><wps-ui-icon name="chevron-left" :size="18"></wps-ui-icon></button>
                <h2 class="wps-ai-head__title">{{ trans_('ai-demos-title') }}</h2>
            </template>
            <h2 v-else class="wps-ai-head__title"><wps-ui-icon name="sparkle" :size="20"></wps-ui-icon>{{ trans_('ai-title') }}</h2>

            <button
                v-if="status.enabled"
                ref="menuButton"
                type="button"
                class="wps-ui-iconbtn wps-ai-head__more"
                :class="{ 'is-on': menuOpen }"
                :aria-expanded="menuOpen ? 'true' : 'false'"
                :aria-label="trans_('ai-options')"
                data-action="ai-menu"
                @click="menuOpen = ! menuOpen"
            ><wps-ui-icon name="more" :size="18"></wps-ui-icon></button>
            <button
                v-if="isShortcode"
                type="button"
                class="wps-ui-iconbtn wps-ui-editor__pin wps-ai-head__pin"
                :class="{ 'is-on': pinned }"
                :aria-pressed="pinned ? 'true' : 'false'"
                :aria-label="trans_( pinned ? 'ai-unpin' : 'ai-pin' )"
                :data-wps-ui-tip="trans_( pinned ? 'ai-unpin' : 'ai-pin' )"
                data-wps-ui-tip-pos="end"
                data-action="pin-ai"
                @click="$emit('pin')"
            ><wps-ui-icon name="pin" :size="17"></wps-ui-icon></button>
            <button type="button" class="wps-ui-iconbtn" :aria-label="trans_('close')" data-action="ai-close" @click="$emit('close')"><wps-ui-icon name="close" :size="18"></wps-ui-icon></button>
        </div>

        <!-- The options: what is used, a new chat, sharing, turning off. -->
        <div v-if="menuOpen" ref="menu" class="wps-ai-menu" data-ai="menu">
            <div v-if="usage" class="wps-ai-menu__use" :class="{ 'is-low': low }">
                <strong>{{ sprintf( trans_( oneTime ? 'ai-credits-used' : 'ai-used-week' ), usage.used, usage.limit ) }}</strong>
                <span class="wps-ai-menu__bar" aria-hidden="true"><span :style="{ width: usedPercent + '%' }"></span></span>
                <span v-if="resetsAt">{{ sprintf( trans_('ai-new-on'), resetsAt ) }}</span>
                <a v-if="buyUrl" :href="buyUrl" target="_blank" rel="noopener noreferrer">{{ trans_('ai-credits-buy') }}</a>
            </div>
            <button type="button" class="wps-ai-menu__item" :disabled="busy || ! messages.length" data-action="ai-new-chat" @click="newChat"><wps-ui-icon name="plus" :size="17"></wps-ui-icon><span>{{ trans_('ai-new-chat') }}</span></button>
            <div class="wps-ai-menu__item">
                <wps-ui-icon name="heart" :size="17"></wps-ui-icon>
                <label :for="uid + '-share'">{{ trans_('ai-share-title') }}<small>{{ trans_('ai-share-text') }}</small></label>
                <wps-ui-switch :id="uid + '-share'" :model-value="status.share_unmet !== false" :disabled="busy" @update:model-value="setShareUnmet"></wps-ui-switch>
            </div>
            <button type="button" class="wps-ai-menu__item" data-action="ai-sent" @click="openSheet( 'sent' )"><wps-ui-icon name="shield" :size="17"></wps-ui-icon><span>{{ trans_('ai-sent-title') }}</span></button>
            <button type="button" class="wps-ai-menu__item is-danger" :disabled="busy" data-action="ai-off" @click="openSheet( 'off' )"><wps-ui-icon name="power" :size="17"></wps-ui-icon><span>{{ trans_('ai-turn-off') }}</span></button>
        </div>

        <!-- Not turned on yet. Nothing is sent before this. -->
        <div v-if="! status.enabled" class="wps-ai-body wps-ai-welcome" :inert="!! sheet || null">

            <!-- Free: the code from the email. -->
            <form v-if="codeSent && status.needs_account" class="wps-ai-code" @submit.prevent="confirmCode">
                <span class="wps-ai-code__mark"><wps-ui-icon name="mail" :size="26"></wps-ui-icon></span>
                <div class="wps-ai-intro">
                    <h3>{{ trans_('ai-code-title') }}</h3>
                    <p>{{ trans_('ai-code-sent') }}<br><strong>{{ email }}</strong> <button type="button" class="wps-ai-link" :disabled="busy" @click="otherEmail">{{ trans_('ai-code-change') }}</button></p>
                </div>
                <div>
                    <!-- One real input over six boxes: paste, autofill and screen readers work as in any input. -->
                    <div class="wps-ai-code__boxes" :class="{ 'is-wrong': !! wrongCode }">
                        <span v-for="n in 6" :key="n" aria-hidden="true" :class="{ 'is-next': n - 1 === Math.min( code.length, 5 ) }">{{ ( code || wrongCode ).charAt( n - 1 ) }}</span>
                        <input
                            ref="code"
                            type="text"
                            inputmode="numeric"
                            autocomplete="one-time-code"
                            :value="code"
                            :aria-label="trans_('ai-code-label')"
                            :aria-invalid="wrongCode ? 'true' : null"
                            :readonly="busy"
                            data-ai="code"
                            @input="onCode"
                        >
                    </div>
                    <p v-if="error" class="wps-ai-code__error" role="alert"><wps-ui-icon name="info" :size="16"></wps-ui-icon>{{ error }}</p>
                </div>
                <button type="submit" class="wps-ui-btn wps-ui-btn--primary wps-ai-wide" :disabled="busy || code.length !== 6">{{ trans_( busy ? 'ai-turning-on' : 'ai-turn-on' ) }}</button>
                <p class="wps-ai-fine" role="status">
                    <template v-if="codeAgain">{{ trans_('ai-code-again-done') }}</template>
                    <template v-else>{{ around( 'ai-code-help' )[0] }}<button type="button" class="wps-ai-link" :disabled="busy" @click="sendAgain">{{ trans_('ai-code-again') }}</button>{{ around( 'ai-code-help' )[1] }}</template>
                </p>
            </form>

            <template v-else>
                <div class="wps-ai-art" aria-hidden="true">
                    <div v-for="n in ( status.needs_account ? 1 : 2 )" :key="n" class="wps-ai-art__group">
                        <span class="wps-ai-art__ask">{{ artTexts[ n - 1 ] }}</span>
                        <div v-if="isShortcode" class="wps-ai-tiles" :style="{ '--wps-ai-tiles': artColumns( n ) }"><span v-for="t in artColumns( n )" :key="t" v-html="tiles[ ( t - 1 ) % tiles.length ]"></span></div>
                        <div v-if="isShortcode" class="wps-ai-dots"><i></i><i></i><i></i></div>
                        <div v-else class="wps-ai-art__rows"><span v-for="r in ( n === 2 ? 2 : 3 )" :key="r"><i></i><b></b></span></div>
                    </div>
                </div>
                <div class="wps-ai-intro">
                    <h3>{{ say('ai-hello-title') }}</h3>
                    <p>{{ say('ai-hello-text') }}</p>
                </div>
                <p v-if="status.license_ended" class="wps-ai-banner is-warn">
                    <wps-ui-icon name="info" :size="17"></wps-ui-icon><span>{{ trans_('ai-license-ended') }}</span>
                    <a v-if="status.upgrade_url" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-license-renew') }}</a>
                </p>
                <form class="wps-ai-on" @submit.prevent="status.needs_account ? sendCode() : enable()">
                    <!-- Free: the requests are counted for a confirmed email address. -->
                    <template v-if="status.needs_account">
                        <div class="wps-ai-on__email">
                            <label :for="uid + '-email'">{{ trans_('ai-email') }}</label>
                            <input :id="uid + '-email'" v-model.trim="email" type="email" class="wps-ui-input" autocomplete="email" required :disabled="busy">
                        </div>
                        <!-- Marketing email: a separate choice, never ticked for the user, and the assistant works the same without it. -->
                        <label class="wps-ai-on__news">
                            <input v-model="marketing" type="checkbox" class="wps-ui-check" :disabled="busy" data-ai="marketing-optin">
                            <span>{{ trans_('ai-marketing') }}</span>
                        </label>
                    </template>
                    <p v-if="error" class="wps-ai-banner is-error" role="alert"><wps-ui-icon name="warning" :size="17"></wps-ui-icon><span>{{ error }}</span></p>
                    <button v-if="status.needs_account" type="submit" class="wps-ui-btn wps-ui-btn--primary wps-ai-wide" :disabled="busy || ! email">{{ trans_( busy ? 'ai-sending' : 'ai-email-code' ) }}</button>
                    <button v-else type="submit" class="wps-ui-btn wps-ui-btn--primary wps-ai-wide" :disabled="busy">{{ trans_( busy ? 'ai-turning-on' : 'ai-turn-on' ) }}</button>
                    <p class="wps-ai-fine">{{ trans_('ai-consent') }} <button type="button" class="wps-ai-link" data-action="ai-sent" @click="openSheet( 'sent' )">{{ trans_('ai-sent-link') }}</button></p>
                </form>
            </template>
        </div>

        <!-- All designs. -->
        <div v-else-if="libraryOpen && demosShown" class="wps-ai-body" :inert="!! sheet || null">
            <p v-if="libraryBusy" class="wps-ai-working" role="status"><span aria-hidden="true"><i></i><i></i><i></i></span>{{ trans_('ai-demos-loading') }}</p>
            <p v-else-if="libraryError" class="wps-ai-banner is-error" role="alert">
                <wps-ui-icon name="warning" :size="17"></wps-ui-icon><span>{{ libraryError }}</span>
                <button type="button" class="wps-ai-link" @click="openLibrary">{{ trans_('ai-try-again') }}</button>
            </p>
            <p v-else-if="library && ! library.demos.length" class="wps-ai-fine">{{ trans_('ai-demos-empty') }}</p>
            <ai-demos v-else-if="library" :demos="library.demos" :tiles="tiles" :disabled="busy || blocked" @use="useDemo"></ai-demos>
        </div>

        <template v-else>

            <div class="wps-ai-body" ref="messages" :inert="!! sheet || null">

                <p v-if="justOn && usage && status.edition !== 'pro'" class="wps-ai-banner is-good"><wps-ui-icon name="check" :size="17"></wps-ui-icon><span>{{ sprintf( trans_( oneTime ? 'ai-credits-ready' : 'ai-ready' ), oneTime ? usage.remaining : usage.limit ) }}</span></p>
                <p v-else-if="status.license_ended && ! messages.length" class="wps-ai-banner is-warn">
                    <wps-ui-icon name="info" :size="17"></wps-ui-icon><span>{{ trans_('ai-license-ended-chat') }}</span>
                    <a v-if="status.upgrade_url" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-license-renew') }}</a>
                </p>

                <template v-if="! messages.length">
                    <!-- The last change made here, also after a reload. -->
                    <div v-if="lastChange" class="wps-ai-line" data-ai="last-change">
                        <wps-ui-icon name="clock" :size="17"></wps-ui-icon>
                        <span><small>{{ trans_('ai-last-change') }}</small><strong>{{ lastChange.summary || trans_('ai-title') }}</strong></span>
                        <button type="button" class="wps-ai-link" :disabled="busy" @click="undoLast">{{ trans_('ai-undo') }}</button>
                    </div>

                    <p v-if="error" class="wps-ai-banner is-error" role="alert">
                        <wps-ui-icon name="warning" :size="17"></wps-ui-icon><span>{{ error }}</span>
                        <button type="button" class="wps-ai-link" :disabled="busy" @click="retryStatus">{{ trans_('ai-try-again') }}</button>
                    </p>

                    <div v-if="! blocked" class="wps-ai-empty">
                        <wps-ui-icon name="sparkle" :size="30" :stroke="1.5"></wps-ui-icon>
                        <h3>{{ say('ai-ask') }}</h3>
                        <div class="wps-ai-chips">
                            <button type="button" v-for="example in examples" :key="example" :disabled="busy" @click="send( example )">{{ example }}</button>
                        </div>
                        <button v-if="isShortcode && demosShown" type="button" class="wps-ai-link" :disabled="busy" @click="openLibrary">{{ trans_('ai-demos-all') }}</button>
                    </div>
                </template>

                <div v-else class="wps-ai-log" role="log">
                    <template v-for="( item, index ) in messages" :key="index">

                        <p v-if="item.role === 'user'" class="wps-ai-user">{{ item.text }}</p>

                        <p v-else-if="item.type === 'error'" class="wps-ai-banner is-error">
                            <wps-ui-icon name="warning" :size="17"></wps-ui-icon><span>{{ item.text }}</span>
                            <button v-if="item.retry && index === messages.length - 1 && ! blocked" type="button" class="wps-ai-link" :disabled="busy" data-action="ai-retry" @click="retry( item )">{{ trans_('ai-try-again') }}</button>
                        </p>

                        <template v-else>

                            <p v-if="item.text || item.summary" class="wps-ai-say">{{ item.text || item.summary }}</p>

                            <!-- Designs the assistant suggests: the user picks one. -->
                            <template v-if="item.type === 'templates' && demosShown">
                                <ai-demos :demos="item.demos" :tiles="tiles" :disabled="busy || blocked" @use="useDemo"></ai-demos>
                                <button type="button" class="wps-ai-link" :disabled="busy" @click="openLibrary">{{ trans_('ai-demos-all') }}</button>
                            </template>

                            <template v-if="item.type === 'proposal'">

                                <!-- Custom fields the design shows and this site does not have: the user decides. -->
                                <div v-if="item.fieldsCard && canAnswerFields( item )" class="wps-ai-card is-ask" :data-fields-state="item.fieldsCard.state">
                                    <template v-if="item.fieldsCard.state === 'ask'">
                                        <div class="wps-ai-card__head">
                                            <div>
                                                <strong>{{ count( 'ai-fields-missing', item.fieldsCard.missing.length ) }}</strong>
                                                <span>{{ item.fieldsCard.missing.map( field => field.label ).join( ', ' ) }}</span>
                                            </div>
                                        </div>
                                        <a v-if="! item.fieldsCard.available" class="wps-ai-option" :href="status.upgrade_url || null" target="_blank" rel="noopener noreferrer"><span>{{ trans_('ai-fields-pro') }}</span><wps-ui-icon name="lock" :size="15"></wps-ui-icon></a>
                                        <template v-else>
                                            <button type="button" class="wps-ai-option" data-fields-action="create" :disabled="busy" @click="answerFields( item, 'create' )"><span>{{ trans_('ai-fields-create') }}</span><wps-ui-icon name="chevron-right" :size="15"></wps-ui-icon></button>
                                            <button v-if="item.fieldsCard.own.length" type="button" class="wps-ai-option" data-fields-action="own" :disabled="busy" @click="item.fieldsCard.state = 'map'"><span>{{ trans_('ai-fields-own') }}</span><wps-ui-icon name="chevron-right" :size="15"></wps-ui-icon></button>
                                            <button type="button" class="wps-ai-option" data-fields-action="skip" :disabled="busy" @click="item.fieldsCard.state = 'skipped'"><span>{{ trans_('ai-fields-skip') }}</span><wps-ui-icon name="chevron-right" :size="15"></wps-ui-icon></button>
                                        </template>
                                    </template>
                                    <template v-else>
                                        <div class="wps-ai-card__head">
                                            <button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm" :aria-label="trans_('ai-fields-back')" :disabled="busy" @click="item.fieldsCard.state = 'ask'"><wps-ui-icon name="chevron-left" :size="17"></wps-ui-icon></button>
                                            <strong>{{ trans_('ai-fields-map') }}</strong>
                                        </div>
                                        <label v-for="field in item.fieldsCard.missing" :key="field.key" class="wps-ai-pick">
                                            <span>{{ field.label }}</span>
                                            <select v-model="item.fieldsCard.picks[ field.key ]" class="wps-ui-select" :disabled="busy" :data-fields-pick="field.key">
                                                <option value="">{{ trans_('ai-fields-pick-skip') }}</option>
                                                <option value="+">{{ trans_('ai-fields-pick-create') }}</option>
                                                <option v-for="own in item.fieldsCard.own" :key="own.key" :value="own.key">{{ own.label }}</option>
                                            </select>
                                        </label>
                                        <div class="wps-ai-card__foot"><button type="button" class="wps-ui-btn wps-ui-btn--primary" data-fields-action="use" :disabled="busy" @click="answerFields( item, 'map' )">{{ trans_('ai-fields-use') }}</button></div>
                                    </template>
                                </div>
                                <p v-else-if="item.fieldsCard && item.fieldsCard.state === 'done'" class="wps-ai-line" data-fields-state="done">
                                    <wps-ui-icon name="check" :size="17" class="is-good"></wps-ui-icon><span><strong>{{ trans_('ai-fields-done') }}</strong></span>
                                    <a :href="itemsUrl" target="_blank" rel="noopener noreferrer">{{ trans_('ai-fields-items') }}</a>
                                </p>

                                <!-- What changes. -->
                                <div v-if="item.state === 'preview'" class="wps-ai-card" data-ai="proposal">
                                    <div class="wps-ai-card__head">
                                        <strong>{{ cardTitle( item ) }}</strong>
                                        <button v-if="closedCard( item )" type="button" class="wps-ai-link" @click="item.expanded = true">{{ trans_('ai-show') }}</button>
                                        <button v-else-if="canChoose( item )" type="button" class="wps-ai-link" data-action="ai-choose" @click="item.choosing = ! item.choosing">{{ trans_( item.choosing ? 'ai-choose-done' : 'ai-choose' ) }}</button>
                                    </div>

                                    <ul v-if="! closedCard( item )" class="wps-ai-changes">
                                        <li v-for="change in shownChanges( item )" :key="change.key" :class="{ 'is-off': ! change.included, 'has-code': change.css }">
                                            <component :is="item.choosing && ! change.auto ? 'label' : 'div'" class="wps-ai-change">
                                                <input v-if="item.choosing && ! change.auto" type="checkbox" class="wps-ui-check" :checked="change.included" :disabled="busy" @change="toggleChange( item, change )">
                                                <wps-ui-icon v-else-if="change.action === 'add'" name="plus" :size="15" class="is-good"></wps-ui-icon>
                                                <span class="wps-ai-change__label" :class="{ 'is-new': change.action === 'add' }">{{ change.label }}<small v-if="change.caution">{{ change.caution }}</small></span>
                                                <span v-if="change.css" class="wps-ai-change__note">{{ trans_( change.css.mode === 'replace' ? 'ai-css-replace' : 'ai-css-add' ) }}</span>
                                                <span v-else-if="change.action === 'add'" class="wps-ai-change__note">{{ change.after }}</span>
                                                <span v-else class="wps-ai-change__values">
                                                    <span class="is-before"><i v-if="change.beforeColor" class="wps-ai-swatch" :style="{ background: change.beforeColor }"></i>{{ change.before }}</span>
                                                    <wps-ui-icon name="arrow-right" :size="12"></wps-ui-icon>
                                                    <span class="is-after"><i v-if="change.afterColor" class="wps-ai-swatch" :style="{ background: change.afterColor }"></i>{{ change.after }}<small v-if="change.reset"> ({{ trans_('ai-default') }})</small></span>
                                                </span>
                                            </component>
                                            <pre v-if="change.css" class="wps-ai-css" tabindex="0"><code>{{ change.css.code }}</code></pre>
                                        </li>
                                    </ul>
                                    <div v-if="! closedCard( item ) && hiddenCount( item )" class="wps-ai-card__more"><button type="button" class="wps-ai-link" @click="item.expanded = true">{{ sprintf( trans_('ai-show-more'), hiddenCount( item ) ) }}</button></div>

                                    <div class="wps-ai-card__foot">
                                        <button type="button" class="wps-ui-btn wps-ui-btn--primary" :disabled="busy || ! hasIncluded( item )" data-action="ai-save" @click="apply( item )">{{ saveLabel( item ) }}</button>
                                        <button type="button" class="wps-ui-btn" :disabled="busy" data-action="ai-discard" @click="discard( item )">{{ trans_('ai-discard') }}</button>
                                    </div>
                                </div>

                                <p v-else-if="item.state === 'applied'" class="wps-ai-line" data-ai="saved">
                                    <wps-ui-icon name="check" :size="17" :stroke="2.2" class="is-good"></wps-ui-icon><span><strong>{{ count( 'ai-saved', includedCount( item ) ) }}</strong></span>
                                    <button v-if="canUndo( item )" type="button" class="wps-ai-link" :disabled="busy" @click="undo( item )">{{ trans_('ai-undo') }}</button>
                                </p>
                                <p v-else-if="item.state === 'merged'" class="wps-ai-line"><wps-ui-icon name="plus" :size="17"></wps-ui-icon><span><strong>{{ trans_('ai-merged') }}</strong></span></p>
                                <p v-else-if="item.state === 'discarded' || item.state === 'undone'" class="wps-ai-line"><wps-ui-icon name="undo" :size="17"></wps-ui-icon><span><strong>{{ trans_('ai-reverted') }}</strong></span></p>

                                <!-- What was asked and is not among the changes: needs Pro, not possible, set already. -->
                                <ul v-if="hasRest( item )" class="wps-ai-rest">
                                    <li v-for="change in restChanges( item )" :key="change.key">
                                        <template v-if="change.status === 'pro'">
                                            <wps-ui-icon name="lock" :size="15"></wps-ui-icon><span>{{ change.label }}</span>
                                            <a v-if="status.upgrade_url" class="wps-ai-pro" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer" :aria-label="trans_('ai-status-pro')">{{ trans_('ai-demo-pro') }}</a>
                                            <span v-else class="wps-ai-pro">{{ trans_('ai-demo-pro') }}</span>
                                        </template>
                                        <template v-else>
                                            <wps-ui-icon :name="change.status === 'same' ? 'check' : 'close'" :size="15"></wps-ui-icon><span>{{ change.label }}: {{ statusLabel( change ) }}</span>
                                        </template>
                                    </li>
                                    <li v-for="( note, n ) in item.skipped" :key="'note-' + n"><wps-ui-icon name="close" :size="15"></wps-ui-icon><span>{{ note }}</span></li>
                                    <li v-if="item.leftOut"><wps-ui-icon name="close" :size="15"></wps-ui-icon><span>{{ sprintf( trans_('ai-left-out'), item.leftOut ) }}</span></li>
                                </ul>

                                <template v-for="followUp in item.followUps" :key="followUp.id">
                                    <p class="wps-ai-say">{{ followUp.text }}</p>
                                    <div v-if="followUp.requests.length && ! blocked" class="wps-ai-chips">
                                        <button type="button" v-for="request in followUp.requests" :key="request" :disabled="busy" @click="send( request )">{{ request }}</button>
                                    </div>
                                </template>

                            </template>

                            <p v-if="item.requestID && index === messages.length - 1 && ! busy" class="wps-ai-rate">
                                <span v-if="item.rating" role="status">{{ trans_('ai-feedback-thanks') }}</span>
                                <template v-else>
                                    <button type="button" :title="trans_('ai-helpful')" :aria-label="trans_('ai-helpful')" @click="rate( item, 'up' )"><i class="wps-ui-glyph wps-ui-glyph--thumbs-up"></i></button>
                                    <button type="button" :title="trans_('ai-not-helpful')" :aria-label="trans_('ai-not-helpful')" @click="rate( item, 'down' )"><i class="wps-ui-glyph wps-ui-glyph--thumbs-down"></i></button>
                                </template>
                            </p>

                        </template>
                    </template>

                    <div v-if="nextIdeas.length && ! busy && ! blocked" class="wps-ai-next">
                        <p v-if="nextSaved" class="wps-ai-fine">{{ trans_('ai-suggestions') }}</p>
                        <div class="wps-ai-chips">
                            <button type="button" v-for="idea in nextIdeas" :key="idea" @click="send( idea )">{{ idea }}</button>
                        </div>
                    </div>

                    <p v-if="asking" class="wps-ai-working" role="status"><span aria-hidden="true"><i></i><i></i><i></i></span>{{ trans_('ai-thinking') }}</p>
                </div>

            </div>

            <div class="wps-ai-foot" :inert="!! sheet || null">

                <!-- Nothing left: what happens next, in place of the message box. -->
                <div v-if="blocked" class="wps-ai-stop" :class="{ 'is-pro': status.edition === 'pro' }" role="status" data-ai="stop">
                    <wps-ui-icon name="clock" :size="20"></wps-ui-icon>
                    <p v-if="limitReached"><strong>{{ sprintf( trans_( oneTime ? 'ai-credits-gone' : 'ai-limit-title' ), usage.limit ) }}</strong><span v-if="resetsAt">{{ sprintf( trans_('ai-limit-text'), resetsAt ) }}</span><span v-else-if="buyUrl">{{ trans_( status.edition === 'pro' ? 'ai-credits-buy-pro' : 'ai-credits-buy-free' ) }}</span></p>
                    <p v-else><strong>{{ paused.title }}</strong><span v-if="paused.text">{{ paused.text }}</span></p>
                    <a v-if="status.edition !== 'pro' && status.upgrade_url" class="wps-ui-btn wps-ui-btn--flame wps-ai-wide" :href="status.upgrade_url" target="_blank" rel="noopener noreferrer">{{ trans_( limitReached ? 'ai-upgrade' : 'ai-paused-upgrade' ) }}</a>
                    <a v-if="limitReached && buyUrl" class="wps-ui-btn wps-ai-wide" :class="{ 'wps-ui-btn--primary': status.edition === 'pro' }" :href="buyUrl" target="_blank" rel="noopener noreferrer" data-action="ai-buy">{{ trans_('ai-credits-buy') }}</a>
                </div>

                <form v-else class="wps-ai-write" @submit.prevent="send()">
                    <textarea
                        ref="draft"
                        v-model="draft"
                        rows="1"
                        :maxlength="status.max_message || 1000"
                        :aria-label="trans_('ai-your-request')"
                        :placeholder="messages.length ? say('ai-ask-more') : trans_('ai-placeholder')"
                        @keydown.enter.exact="onEnter"
                    ></textarea>
                    <div>
                        <span v-if="usage" class="wps-ai-left" :class="{ 'is-low': low }">
                            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="6.5"/><circle cx="9" cy="9" r="6.5" pathLength="100" :stroke-dasharray="leftPercent + ' 100'"/></svg>
                            {{ sprintf( trans_( oneTime ? 'ai-credits-left' : ( low ? 'ai-left-week' : 'ai-left' ) ), byRequests ? usage.remaining : leftPercent + '%' ) }}
                        </span>
                        <button type="submit" :disabled="busy || ! draft.trim()" :aria-label="trans_('ai-send')"><wps-ui-icon name="arrow-up" :size="17" :stroke="2.2"></wps-ui-icon></button>
                    </div>
                </form>
            </div>

        </template>

        <!-- A sheet over the panel. -->
        <div v-if="sheet" class="wps-ai-sheet" @click.self="closeSheet">
            <div ref="sheet" class="wps-ai-sheet__box" role="dialog" aria-modal="true" tabindex="-1" :aria-labelledby="uid + '-sheet'" @keydown.tab="keepInSheet">

                <template v-if="sheet === 'sent'">
                    <div class="wps-ai-sheet__head">
                        <h3 :id="uid + '-sheet'">{{ trans_('ai-sent-title') }}</h3>
                        <button type="button" class="wps-ui-iconbtn" :aria-label="trans_('close')" @click="closeSheet"><wps-ui-icon name="close" :size="18"></wps-ui-icon></button>
                    </div>
                    <div v-for="part in sentParts" :key="part.title" class="wps-ai-facts" :class="part.look">
                        <h4>{{ part.title }}</h4>
                        <ul><li v-for="line in part.lines" :key="line"><wps-ui-icon :name="part.icon" :size="16" :stroke="2.2"></wps-ui-icon><span>{{ line }}</span></li></ul>
                    </div>
                    <p class="wps-ai-fine">
                        {{ sprintf( trans_('ai-sent-server'), serverName ) }}<br>
                        <a :href="status.terms_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-terms') }}</a>
                        <a :href="status.privacy_url" target="_blank" rel="noopener noreferrer">{{ trans_('ai-privacy') }}</a>
                    </p>
                </template>

                <template v-else>
                    <div class="wps-ai-intro">
                        <h3 :id="uid + '-sheet'">{{ trans_('ai-turn-off-title') }}</h3>
                        <p>{{ trans_('ai-turn-off-text') }}</p>
                    </div>
                    <div class="wps-ai-sheet__foot">
                        <button type="button" class="wps-ui-btn wps-ui-btn--danger-fill" :disabled="busy" data-action="ai-off-yes" @click="disable">{{ trans_('ai-turn-off') }}</button>
                        <button type="button" class="wps-ui-btn" :disabled="busy" @click="closeSheet">{{ trans_('ai-cancel') }}</button>
                    </div>
                </template>

            </div>
        </div>

    </div>
</template>

<script>

import settingsDiff from '@core/admin/includes/settings-diff';
import AiDemos from '@core/admin/parts/ai-demos.vue';
import { aiTiles } from '@plugin/admin/includes/ui-variants';

const SHORTCODE = 'shortcode';

// First requests to try, by the place the assistant is in. Each must work in
// the free edition: where the text of a plugin asks for something of Pro, the
// plugin gives another one for Free under the same key with "-free" (exampleText()).
const EXAMPLES = {
    shortcode: [ 'ai-example-carousel', 'ai-example-columns', 'ai-example-popup', 'ai-example-colors' ],
    settings: [ 'ai-example-settings-texts', 'ai-example-settings-name', 'ai-example-settings-single' ],
    fields: [ 'ai-example-fields-clinic', 'ai-example-fields-select', 'ai-example-fields-law' ],
};

// More of them in Pro.
const PRO_EXAMPLES = {
    shortcode: [ 'ai-example-css' ],
    settings: [ 'ai-example-settings-taxonomy', 'ai-example-settings-css' ],
};

// How many requests to try are shown.
const EXAMPLES_SHOWN = 4;

// How many changes a proposal shows before "Show more", and how many more
// there must be for the button to be worth it.
const ROWS = 4;
const ROWS_HIDDEN_MIN = 2;

export default {

    components: { AiDemos },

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

    // waiting: how many changes are in the preview and not saved.
    emits: [ 'close', 'pin', 'waiting' ],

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
            // The code the server refused: shown in red until the next one is typed.
            wrongCode: '',
            // A new code was just sent.
            codeAgain: false,
            // Turned on in this visit.
            justOn: false,
            menuOpen: false,
            // The sheet over the panel: 'sent' (what is sent), 'off' (turn off?) or ''.
            sheet: '',
            // A message is on its way.
            asking: false,
            // The free assistant is full for now: { title, text }.
            paused: null,
            tiles: aiTiles,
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
        document.addEventListener( 'visibilitychange', this.afterBuying );
        if ( this.status.enabled ) {
            this.loadStatus();
            this.loadLastChange();
            this.sendFirstRequest();
        }
    },

    beforeUnmount() {
        document.removeEventListener( 'visibilitychange', this.afterBuying );
        window.clearTimeout( this.againTimer );
        window.clearTimeout( this.wakeTimer );
    },

    watch: {
        waitingCount( count ) {
            this.$emit( 'waiting', count );
        },

        // The message box grows with what is written.
        draft() {
            this.$nextTick( this.fitDraft );
        },

        // At the time of the reset the message box comes back by itself.
        limitReached: 'wakeAtReset',
    },

    computed: {

        examples() {
            const more = this.status.edition === 'pro' ? ( PRO_EXAMPLES[ this.scope ] || [] ) : [];
            return ( EXAMPLES[ this.scope ] || [] ).slice( 0, EXAMPLES_SHOWN - more.length ).concat( more ).map( this.exampleText );
        },

        // The requests in the picture of the first screen.
        artTexts() {
            return ( EXAMPLES[ this.scope ] || [] ).map( this.exampleText );
        },

        serverName() {
            return this.status.server || '';
        },

        // What goes to the server and what never does.
        sentParts() {
            const kept = this.status.edition === 'pro' ? [] : [ 'ai-sent-email' ];
            const part = ( title, keys, icon, look ) => ( { title: this.trans_( title ), lines: keys.map( key => this.trans_( key ) ), icon, look } );
            return [
                part( 'ai-sent-with', [ 'ai-sent-words', 'ai-sent-settings', 'ai-sent-fields', 'ai-sent-site' ], 'check', '' ),
                part( 'ai-sent-never', [ 'ai-sent-content' ], 'close', 'is-never' ),
                part( 'ai-sent-kept', kept.concat( 'ai-sent-unmet' ), 'cloud', 'is-kept' ),
            ];
        },

        // No request can be sent now.
        blocked() {
            return this.limitReached || !! this.paused;
        },

        // Few requests or credits left.
        low() {
            return !! ( this.usage && this.usage.limit ) && ( this.byRequests ? this.usage.remaining <= Math.max( 2, this.usage.limit / 10 ) : this.leftPercent <= 10 );
        },

        waitingCount() {
            return this.previewing ? this.includedCount( this.previewing ) : 0;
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

        // Credits given once, in place of a number of requests a week.
        oneTime() {
            return !! ( this.usage && this.usage.period === 'once' );
        },

        // Where more credits are sold, when the server sells them.
        buyUrl() {
            return this.oneTime && this.usage.buy_url ? this.usage.buy_url : '';
        },

        leftPercent() {
            if ( ! this.usage || ! this.usage.limit ) return 0;
            return Math.max( 0, Math.min( 100, Math.round( ( this.usage.remaining / this.usage.limit ) * 100 ) ) );
        },

        usedPercent() {
            return this.usage && this.usage.limit ? 100 - this.leftPercent : 0;
        },

        resetsAt() {
            if ( ! this.usage || ! this.usage.resets_at ) return '';
            const date = new Date( this.usage.resets_at );
            if ( isNaN( date.getTime() ) ) return '';
            const format = { weekday: 'long', hour: 'numeric', minute: '2-digit' };
            try {
                // In the language of the admin, which can differ from the browser's.
                return date.toLocaleString( document.documentElement.lang || undefined, format );
            } catch {
                return date.toLocaleString( undefined, format );
            }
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
            return [ 'preview', 'discarded', 'undone' ].includes( last.state ) ? [] : last.suggestions;
        },

        // The ideas follow a saved change, not an answer.
        nextSaved() {
            const last = this.messages[ this.messages.length - 1 ];
            return !! last && last.state === 'applied';
        },

    },

    methods: {

        // A request to try. In Free never one that needs Pro: it would cost a request and change nothing.
        exampleText( key ) {
            return ( this.status.edition !== 'pro' && this.trans_( key + '-free' ) ) || this.trans_( key );
        },

        // A text that is different outside the shortcode editor: `<key>-<scope>`.
        say( key ) {
            return this.trans_( this.isShortcode ? key : key + '-' + this.scope );
        },

        // A text with a number: `<key>-one` for one, `<key>` for others.
        count( key, number ) {
            return number === 1 ? this.trans_( key + '-one' ) : this.sprintf( this.trans_( key ), number );
        },

        // A text around its %s, where a button stands.
        around( key ) {
            const parts = this.trans_( key ).split( '%s' );
            return [ parts[0], parts[1] || '' ];
        },

        // The second picture shows as many columns as its request asks for.
        artColumns( n ) {
            const asked = n === 2 && /[2-5]/.exec( this.artTexts[1] );
            return asked ? Number( asked[0] ) : 3;
        },

        fitDraft() {
            const box = this.$refs.draft;
            if ( ! box ) return;
            box.style.height = 'auto';
            if ( box.scrollHeight ) box.style.height = Math.min( box.scrollHeight, 132 ) + 'px';
        },

        // Escape closes what is on top: the sheet, the options, then the panel.
        onEscape() {
            if ( this.sheet ) return this.closeSheet();
            if ( this.menuOpen ) {
                this.menuOpen = false;
                if ( this.$refs.menuButton ) this.$refs.menuButton.focus();
                return;
            }
            this.$emit( 'close' );
        },

        closeMenuOutside( event ) {
            if ( ! this.menuOpen ) return;
            const inside = [ this.$refs.menu, this.$refs.menuButton ].some( el => el && el.contains( event.target ) );
            if ( ! inside ) this.menuOpen = false;
        },

        openSheet( name ) {
            this.sheetOpener = this.menuOpen ? this.$refs.menuButton : document.activeElement;
            this.menuOpen = false;
            this.sheet = name;
            this.$nextTick( () => this.$refs.sheet && this.$refs.sheet.focus() );
        },

        closeSheet() {
            this.sheet = '';
            this.$nextTick( () => this.sheetOpener && this.sheetOpener.isConnected && this.sheetOpener.focus() );
        },

        // Tab goes round in the sheet, not to what is behind it.
        keepInSheet( event ) {
            const box = this.$refs.sheet;
            const stops = Array.from( box.querySelectorAll( 'button:not([disabled]), a[href]' ) );
            const edge = event.shiftKey ? stops[0] : stops[ stops.length - 1 ];
            if ( document.activeElement !== edge && ! ( event.shiftKey && document.activeElement === box ) ) return;
            event.preventDefault();
            ( event.shiftKey ? stops[ stops.length - 1 ] : stops[0] ).focus();
        },

        // Changes that are not saved go back first.
        newChat() {
            this.menuOpen = false;
            if ( this.previewing ) this.discard( this.previewing );
            this.messages = [];
            this.justOn = false;
            this.error = '';
            this.loadLastChange();
            this.$nextTick( () => this.$refs.draft && this.$refs.draft.focus() );
        },

        // Back from the checkout in another tab: are there new credits?
        afterBuying() {
            if ( ! document.hidden && this.status.enabled && this.buyUrl && this.limitReached ) this.loadStatus( true );
        },

        wakeAtReset() {
            window.clearTimeout( this.wakeTimer );
            const at = this.limitReached && this.usage.resets_at ? new Date( this.usage.resets_at ).getTime() - Date.now() : NaN;
            if ( ! ( at > 0 ) ) return;
            this.wakeTimer = window.setTimeout( () => this.loadStatus( true ), at + 2000 );
        },

        // The free assistant is full: said in place of the message box. It is
        // asked again after an hour.
        pauseFor( data ) {
            if ( ! data || ! [ 'free_paused_today', 'free_paused' ].includes( data.code ) ) return false;
            this.paused = data.code === 'free_paused_today'
                ? { title: this.trans_('ai-paused-title'), text: this.trans_('ai-paused-text') }
                : { title: this.errorMessage( { responseJSON: { data } } ), text: '' };
            window.clearTimeout( this.wakeTimer );
            this.wakeTimer = window.setTimeout( () => { this.paused = null; }, 3600000 );
            return true;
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

        retryStatus() {
            this.error = '';
            this.busy = true;
            return this.loadStatus( true ).always( () => {
                this.busy = false;
            } );
        },

        enable() {
            if ( this.busy ) return;
            this.busy = true;
            this.error = '';
            let turnedOn = false;
            return this.ajax( { data: { route: 'ai_enable' } } ).then( ( { data } ) => {
                this.status = Object.assign( {}, this.status, data, { enabled: true } );
                if ( data.usage ) this.usage = data.usage;
                this.justOn = true;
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
                if ( turnedOn ) this.startChat();
            } );
        },

        // Free: a code goes to the address; pressing the button is the consent.
        sendCode() {
            if ( this.busy || ! this.email ) return;
            this.busy = true;
            this.error = '';
            this.codeAgain = false;
            return this.ajax( { data: { route: 'ai_account_start', email: this.email } } ).then( () => {
                this.codeSent = true;
                this.code = '';
                this.wrongCode = '';
                this.$nextTick( () => this.$refs.code && this.$refs.code.focus() );
            } ).fail( res => {
                this.error = this.errorMessage( res );
            } ).always( () => {
                this.busy = false;
            } );
        },

        sendAgain() {
            const sent = this.sendCode();
            if ( ! sent ) return;
            sent.then( () => {
                this.codeAgain = true;
                window.clearTimeout( this.againTimer );
                this.againTimer = window.setTimeout( () => { this.codeAgain = false; }, 30000 );
            } );
        },

        // Six digits, also from a paste such as "801 791". The sixth one sends the form.
        onCode( event ) {
            const code = event.target.value.replace( /\D/g, '' ).slice( 0, 6 );
            const before = this.code;
            event.target.value = code;
            this.code = code;
            if ( code ) {
                this.wrongCode = '';
                this.error = '';
            }
            if ( code.length === 6 && code !== before ) this.confirmCode();
        },

        // The code confirms the address and turns the assistant on.
        confirmCode() {
            if ( this.busy || this.code.length !== 6 ) return;
            this.busy = true;
            this.error = '';
            let turnedOn = false;
            return this.ajax( { data: { route: 'ai_account_verify', email: this.email, code: this.code, marketing: this.marketing ? 1 : 0 } } ).then( ( { data } ) => {
                this.status = Object.assign( {}, this.status, data, { enabled: true } );
                if ( data.usage ) this.usage = data.usage;
                this.codeSent = false;
                this.code = '';
                this.justOn = true;
                this.syncGlobalStatus();
                turnedOn = true;
            } ).fail( res => {
                this.error = this.errorMessage( res );
                const data = res && res.responseJSON && res.responseJSON.data;
                if ( data && data.code === 'wrong_code' ) this.wrongCode = this.code;
                this.code = '';
                this.$nextTick( () => this.$refs.code && this.$refs.code.focus() );
            } ).always( () => {
                this.busy = false;
                if ( turnedOn ) this.startChat();
            } );
        },

        otherEmail() {
            this.codeSent = false;
            this.code = '';
            this.wrongCode = '';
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
                this.paused = null;
                this.justOn = false;
                this.libraryOpen = false;
                this.syncGlobalStatus();
            } ).fail( this.notifyError ).always( () => {
                this.busy = false;
                this.sheet = '';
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

        startChat() {
            this.$nextTick( () => this.$refs.draft && this.$refs.draft.focus() );
            this.sendFirstRequest();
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
            if ( ! message || this.busy || this.blocked ) return;

            const history = this.history;

            this.messages.push( { role: 'user', text: message } );
            // What is being typed stays when a suggestion is clicked.
            if ( text == null ) this.draft = '';
            this.busy = true;
            this.asking = true;
            this.justOn = false;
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
                // Said in place of the message box.
                if ( this.pauseFor( data ) || ( data && data.code === 'limit_reached' && this.limitReached ) ) return;
                this.messages.push( { role: 'assistant', type: 'error', text: this.errorMessage( res ), retry: message } );
            } ).always( () => {
                this.busy = false;
                this.asking = false;
                this.scrollDown();
            } );
        },

        // Send the request of an error again, in place of the first try.
        retry( item ) {
            const index = this.messages.indexOf( item );
            this.messages.splice( Math.max( 0, index - 1 ), 2 );
            return this.send( item.retry );
        },

        openLibrary() {
            this.libraryOpen = true;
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

        addAnswer( data ) {
            const answer = {
                role: 'assistant',
                type: data.type,
                demos: data.demos || [],
                demosUsed: data.demos_used || [],
                followUps: data.follow_ups || [],
                fieldsCard: this.fieldsCardOf( data.fields ),
                expanded: false,
                // The user picks which changes to keep.
                choosing: false,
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
                    this.takeOver( answer, earlier );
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

        // The changes of the earlier proposal come along: one list to check and save.
        takeOver( answer, earlier ) {
            const changes = earlier.changes.filter( change => change.status === 'ok' );
            const added = [];
            answer.changes.forEach( change => {
                const first = change.status === 'ok' && changes.find( item => item.key === change.key );
                if ( ! first ) return added.push( change );
                // Changed twice: from what it was to what it is now.
                Object.assign( change, { before: first.before, beforeColor: first.beforeColor } );
                if ( first.action === 'add' && change.action === 'update' ) Object.assign( change, { action: 'add', label: first.label } );
                if ( first.css && change.css && change.css.mode !== 'replace' ) change.css = { mode: first.css.mode, code: first.css.code + '\n\n' + change.css.code };
                changes[ changes.indexOf( first ) ] = change;
            } );
            answer.changes = changes.concat( added );
            // Left out, a change goes back to the value from before any preview.
            answer.own = Object.assign( {}, answer.own, earlier.own );
            answer.demosUsed = answer.demosUsed.concat( earlier.demosUsed );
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
                    action: item.action,
                    label: item.action === 'add' ? ( item.label || item.key ) : this.sprintf( this.trans_( 'ai-field-' + item.action ), item.label || item.key ),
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
                label: field.label ? this.fieldLabel( field ) : ( item.label || item.key ),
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
            return this.includedCount( item ) > 0;
        },

        includedCount( item ) {
            return item.changes.filter( change => change.included ).length;
        },

        // The changes that can be saved, and the rest: needs Pro, not possible, set already.
        okChanges( item ) {
            return item.changes.filter( change => change.status === 'ok' );
        },

        restChanges( item ) {
            return item.changes.filter( change => change.status !== 'ok' );
        },

        hasRest( item ) {
            return item.state !== 'merged' && !! ( this.restChanges( item ).length || item.skipped.length || item.leftOut );
        },

        // A whole design changes many settings: its list opens on a click.
        closedCard( item ) {
            return !! item.demosUsed.length && ! item.expanded && ! item.choosing && this.okChanges( item ).length > ROWS;
        },

        shownChanges( item ) {
            const changes = this.okChanges( item );
            return item.expanded || item.choosing || changes.length < ROWS + ROWS_HIDDEN_MIN ? changes : changes.slice( 0, ROWS );
        },

        hiddenCount( item ) {
            return this.okChanges( item ).length - this.shownChanges( item ).length;
        },

        canChoose( item ) {
            return item.choosing || this.okChanges( item ).length > 1;
        },

        cardTitle( item ) {
            const all = this.okChanges( item );
            const included = this.includedCount( item );
            if ( included !== all.length ) return this.sprintf( this.trans_('ai-picked'), included, all.length );
            if ( all.every( change => change.action === 'add' ) ) return this.count( 'ai-new-fields', all.length );
            return all.length === 1 ? this.say('ai-preview-one') : this.sprintf( this.say('ai-preview'), all.length );
        },

        saveLabel( item ) {
            const included = this.includedCount( item );
            return included === this.okChanges( item ).length || ! included ? this.say('ai-save') : this.count( 'ai-save-some', included );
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

        scrollDown() {
            this.$nextTick( () => {
                const box = this.$refs.messages;
                if ( box ) box.scrollTop = box.scrollHeight;
            } );
        },

    },

}
</script>
