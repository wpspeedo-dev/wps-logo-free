<template>
    <div class="wps-ui wps-ui-editor" :class="[ 'wps-ui-editor--' + currentDevice, desktopWidths.length && 'has-width-menu' ]">

        <header class="wps-ui-editor__bar">

            <div class="wps-ui-editor__id">
                <router-link class="wps-ui-iconbtn" to="/" :aria-label="trans_('back')" :data-wps-ui-tip="trans_('back')" data-wps-ui-tip-pos="start"><wps-ui-icon name="chevron-left" :size="20"></wps-ui-icon></router-link>
                <wps-ui-logo :size="26"></wps-ui-logo>
                <div class="wps-ui-editor__name">
                    <strong>{{ displayName }}</strong>
                    <small :class="{ 'is-dirty': notSavedYet }" aria-live="polite">{{ notSavedYet ? trans_('ui-unsaved') : trans_('ui-saved') }}</small>
                </div>
            </div>

            <div class="wps-ui-editor__center">

                <!-- How big the preview is shown: scaled to fit (with its share), or at its real size. -->
                <div class="wps-ui-seg wps-ui-editor__zoom" role="group" :aria-label="trans_('ui-zoom')" v-if="focusMode ? fitBeforeFocus < 100 : ( previewZoomed || actualSize )">
                    <button
                        type="button"
                        class="wps-ui-seg__item"
                        :class="{ 'is-on': ! actualSize }"
                        :aria-pressed="actualSize ? 'false' : 'true'"
                        :data-wps-ui-tip="trans_('ui-zoom-fit-tip')"
                        data-wps-ui-tip-wrap
                        data-action="zoom-fit"
                        @click="setActualSize( false )"
                    >{{ sprintf( trans_('ui-zoom-percent'), shownFitPercent ) }}</button>
                    <button
                        type="button"
                        class="wps-ui-seg__item"
                        :class="{ 'is-on': actualSize }"
                        :aria-pressed="actualSize ? 'true' : 'false'"
                        :data-wps-ui-tip="trans_('ui-zoom-actual-tip')"
                        data-wps-ui-tip-wrap
                        data-action="zoom-actual"
                        @click="setActualSize( true )"
                    >{{ sprintf( trans_('ui-zoom-percent'), 100 ) }}</button>
                </div>

                <button
                    type="button"
                    class="wps-ui-iconbtn wps-ui-editor__focus"
                    :class="{ 'is-active': focusMode }"
                    :aria-pressed="focusMode ? 'true' : 'false'"
                    :aria-label="trans_( focusMode ? 'ui-focus-off' : 'ui-focus-on' )"
                    :data-wps-ui-tip="trans_( focusMode ? 'ui-focus-off' : 'ui-focus-on' )"
                    data-action="focus"
                    @click="toggleFocus"
                ><wps-ui-icon :name="focusMode ? 'collapse' : 'expand'" :size="17"></wps-ui-icon></button>

                <span class="wps-ui-editor__bar-sep" aria-hidden="true"></span>

                <div class="wps-ui-seg wps-ui-seg--icons" role="group" :aria-label="trans_('ui-preview-device')">
                    <button
                        type="button"
                        v-for="device in get_devices()"
                        :key="device.name"
                        class="wps-ui-seg__item"
                        :class="{ 'is-on': currentDevice == device.name }"
                        :aria-pressed="currentDevice == device.name ? 'true' : 'false'"
                        :aria-label="device.title"
                        :data-wps-ui-tip="device.title"
                        :data-device="device.name"
                        @click="changeDevice(device.name)"
                    ><wps-ui-icon :name="deviceIcon(device.name)" :size="17"></wps-ui-icon></button>
                </div>

                <!-- How wide the previewed page is. Desktop has a choice, the other devices only say theirs. -->
                <wps-ui-menu align="start" v-if="desktopWidths.length">
                    <template #trigger="{ open }">
                        <span class="wps-ui-seg">
                            <button type="button" class="wps-ui-seg__item wps-ui-editor__bg-btn wps-ui-editor__width-btn" :class="{ 'is-open': open }" :disabled="! frameMetrics.isDesktop" aria-haspopup="menu" :aria-expanded="open ? 'true' : 'false'" data-action="preview-width" :aria-label="trans_('ui-preview-width') + ': ' + widthLabel( frameMetrics.width )" :data-wps-ui-tip="open ? null : trans_('ui-preview-width')">
                                <span>{{ widthLabel( frameMetrics.width ) }}</span>
                                <wps-ui-icon name="chevron-down" :size="13" v-if="frameMetrics.isDesktop"></wps-ui-icon>
                            </button>
                        </span>
                    </template>
                    <button
                        type="button"
                        v-for="item in desktopWidths"
                        :key="item.width"
                        class="wps-ui-menu__item wps-ui-editor__width-item"
                        :class="{ 'is-on': item.width === desktopWidth }"
                        role="menuitemradio"
                        :aria-checked="item.width === desktopWidth ? 'true' : 'false'"
                        :data-width="item.width"
                        @click="setDesktopWidth( item.width )"
                    ><strong>{{ widthLabel( item.width ) }}</strong><span>{{ item.label }}</span><wps-ui-icon name="check" :size="14"></wps-ui-icon></button>
                </wps-ui-menu>

                <span class="wps-ui-editor__bar-sep" aria-hidden="true"></span>

                <wps-ui-menu align="start">
                    <template #trigger="{ open }">
                        <span class="wps-ui-seg">
                            <button type="button" class="wps-ui-seg__item wps-ui-editor__bg-btn" :class="{ 'is-open': open }" :aria-expanded="open ? 'true' : 'false'" data-action="preview-background" :aria-label="trans_('ui-preview-bg')" :data-wps-ui-tip="open ? null : trans_('ui-preview-bg')">
                                <span class="wps-ui-editor__bg-swatch" :style="{ background: previewBackground }"></span>
                                <span class="wps-ui-editor__hide-narrow">{{ trans_('ui-preview-bg-short') }}</span>
                                <wps-ui-icon name="chevron-down" :size="13"></wps-ui-icon>
                            </button>
                        </span>
                    </template>
                    <div class="wps-ui-editor__bg-box" @click.stop>
                        <div class="wps-ui-editor__bg-head">
                            <strong>{{ trans_('ui-preview-bg') }}</strong>
                            <button type="button" class="wps-ui-editor__bg-reset" v-if="! sameColor( previewBackground, previewBackgroundDefault )" @click="setPreviewBackground( '' )"><wps-ui-icon name="reset" :size="13"></wps-ui-icon>{{ trans_('ui-reset') }}</button>
                        </div>
                        <div class="wps-ui-editor__bg-presets" role="group" :aria-label="trans_('ui-preview-bg')">
                            <button
                                type="button"
                                v-for="color in previewBackgrounds"
                                :key="color"
                                :class="{ 'is-on': sameColor( color, previewBackground ), 'is-dark': isDarkColor( color ) }"
                                :style="{ background: color }"
                                :aria-label="color"
                                :aria-pressed="sameColor( color, previewBackground ) ? 'true' : 'false'"
                                @click="setPreviewBackground( color )"
                            ><wps-ui-icon name="check" :size="14" :stroke="2.6"></wps-ui-icon></button>
                        </div>
                        <div class="wps-ui-editor__bg-custom">
                            <label class="wps-ui-editor__bg-picker" :style="{ background: previewBackground }" :data-wps-ui-tip="trans_('ui-preview-bg-pick')">
                                <input type="color" :value="hexColor( previewBackground )" :aria-label="trans_('ui-preview-bg-pick')" @input="setPreviewBackground( $event.target.value )">
                            </label>
                            <input type="text" class="wps-ui-input wps-ui-mono" spellcheck="false" :aria-label="trans_('ui-preview-bg')" :value="previewBackground" @change="setPreviewBackground( $event.target.value )">
                        </div>
                        <p class="wps-ui-editor__bg-note"><wps-ui-icon name="info" :size="14"></wps-ui-icon><span>{{ trans_('ui-preview-bg-note') }}</span></p>
                    </div>
                </wps-ui-menu>

            </div>

            <div class="wps-ui-editor__actions">

                <button type="button" class="wps-ui-btn" data-action="demos" :class="{ 'is-active': demosOpen }" @click.prevent="demosOpen = true"><wps-ui-icon name="layout-grid" :size="16"></wps-ui-icon><span class="wps-ui-editor__hide-narrow">{{ trans_('demos-button') }}</span></button>


                <button type="button" class="wps-ui-iconbtn" v-if="id" :class="{ 'is-active': historyOpen }" :aria-label="trans_('history')" :data-wps-ui-tip="trans_('history')" data-action="history" @click.prevent="historyOpen = true"><wps-ui-icon name="history" :size="19"></wps-ui-icon></button>

                <button type="button" class="wps-ui-btn wps-ui-btn--ai" :class="{ 'is-active': aiOpen }" v-if="aiAvailable" :aria-pressed="aiOpen ? 'true' : 'false'" data-action="ai" @click.prevent="toggleAI"><wps-ui-icon name="sparkle" :size="16"></wps-ui-icon><span>{{ trans_('ai-button') }}</span></button>

                <div class="wps-ui-editor__copy" v-if="id">
                    <button type="button" class="wps-ui-btn wps-copy-holder-v2" data-action="copy-shortcode" @click.prevent="copyShortcodeCode()"><wps-ui-icon :name="code_copied ? 'check' : 'copy'" :size="15"></wps-ui-icon><span class="wps-ui-editor__hide-narrow">{{ code_copied ? trans_('shortcode-copied') : trans_('copy-shortcode') }}</span></button>
                    <input type="text" class="wps-code-input-v2 wps-ui-editor__code" readonly tabindex="-1" aria-hidden="true" :value="getShortcodeCode( id )">
                </div>

                <div class="wps-ui-editor__copy" v-if="id">
                    <button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--line wps-copy-holder-v2" data-action="copy-php" :aria-label="trans_('copy-php-code')" :data-wps-ui-tip="php_code_copied ? trans_('php-code-copied') : trans_('copy-php-code')" data-wps-ui-tip-pos="start" @click.prevent="copyShortcodeCode('php')"><wps-ui-icon :name="php_code_copied ? 'check' : 'code'" :size="17"></wps-ui-icon></button>
                    <input type="text" class="wps-code-input-v2 wps-ui-editor__code" readonly tabindex="-1" aria-hidden="true" :value="getShortcodePhpCode( id )">
                </div>

                <wps-ui-save data-action="save" :saving="saving" :done="saves" @save="save">{{ trans_('save') }}</wps-ui-save>

            </div>

        </header>

        <div class="wps-ui-editor__body" :class="[ panelPinned ? 'is-panel-pinned' : [ 'is-panel-float', { 'is-panel-shown': panelShown } ], aiPinned ? 'is-ai-pinned' : [ 'is-ai-float', { 'is-ai-small': aiOpen && ! aiExpanded } ], { 'is-focus': focusMode, 'is-actual-size': actualSize && previewZoomed } ]">

            <nav class="wps-ui-editor__rail" :aria-label="trans_('settings')" @mouseenter="showPanel" @mouseleave="hidePanelSoon">
                <button
                    type="button"
                    v-for="tab in shownTabs"
                    :key="tab.key"
                    class="wps-ui-editor__tab"
                    :class="{ 'is-on': currentTab == tab.key }"
                    :aria-current="currentTab == tab.key ? 'page' : null"
                    :data-tab="tab.key"
                    @click.prevent="showTab(tab); showPanel()"
                >
                    <wps-ui-icon v-if="tabIcon(tab)" :name="tabIcon(tab)" :size="20"></wps-ui-icon>
                    <span v-else class="wps-ui-editor__tab-icon" v-html="tab.icon"></span>
                    <span>{{ tab.title }}</span>
                </button>
            </nav>

            <aside class="wps-ui-editor__panel" ref="editorPanel" @mouseenter="showPanel" @mouseleave="hidePanelSoon" @focusin="showPanel" @focusout="onPanelFocusOut">

                <div class="wps-ui-editor__panel-head">
                    <div class="wps-ui-editor__panel-title">
                        <h2>{{ currentTabTitle }}</h2>
                        <button
                            type="button"
                            class="wps-ui-iconbtn wps-ui-iconbtn--sm wps-ui-editor__pin"
                            :class="{ 'is-on': panelPinned }"
                            :aria-pressed="panelPinned ? 'true' : 'false'"
                            :aria-label="trans_( panelPinned ? 'ui-panel-unpin' : 'ui-panel-pin' )"
                            :data-wps-ui-tip="trans_( panelPinned ? 'ui-panel-unpin' : 'ui-panel-pin' )"
                            data-wps-ui-tip-pos="start"
                            data-action="pin-panel"
                            @click="togglePanelPin"
                        ><wps-ui-icon name="pin" :size="16"></wps-ui-icon></button>
                    </div>
                    <wps-ui-search v-model="searchSettings.value" :placeholder="searchSettings.placeholder" :clear-label="trans_('ui-clear')"></wps-ui-search>
                </div>

                <div class="wps-ui-editor__sections">

                    <style-presets
                        v-if="presetGroup && ! searchNeedle"
                        :key="currentTab"
                        :group="presetGroup"
                        :variant-key="presets.variant_key || ''"
                        :variants="presets.variants || {}"
                        :variant-default="presets.variant_default || ''"
                        :values="settingsValues"
                        :has-field="hasField"
                        :apply-settings="applyPresetSettings"
                        :restore-settings="restorePresetSettings"
                    ></style-presets>

                    <template v-for="section in tabSections" :key="section.name">

                        <wps-ui-section
                            v-if="checkCondition(section) && sectionMatches(section)"
                            :name="section.name"
                            :title="section.label"
                            :open="isSectionOpen(section)"
                            @toggle="toggleSection(section.name)"
                        >

                            <template v-for="field in getSectionFields(section.name)">

                                <wps-ui-fields :field="field" :key="field.name" :condition-values="settingsValues" v-if="excludeGroups(field) && checkCondition(field) && fieldMatches(field, section)"></wps-ui-fields>

                            </template>

                        </wps-ui-section>

                    </template>

                    <wps-ui-empty v-if="searchNeedle && ! hasSearchResult" icon="search" :title="trans_('ui-no-settings-found')"></wps-ui-empty>

                </div>

            </aside>

            <main class="wps-ui-editor__stage" :class="'wps-ui-editor__stage--' + currentDevice" ref="stage">

                <div class="wps-ui-editor__frame-box" :style="frameBoxStyle">
                    <div class="wps-ui-editor__frame" :style="frameStyle">
                        <iframe v-if="previewReady" id="shortcode--preview-iframe" :aria-label="trans_('preview-frame-title')" frameborder="0" @load="onPreviewLoad"></iframe>
                    </div>
                </div>

                <div class="wps-ui-editor__loading" v-if="previewLoading"><span class="wps-ui-spinner"></span></div>

            </main>

            <!-- The assistant made small: a button at the side; the mouse on it brings the assistant back. -->
            <button
                type="button"
                class="wps-ui-editor__ai-bubble"
                :class="{ 'has-changes': aiWaiting }"
                v-if="aiStarted && aiOpen && ! aiPinned"
                :aria-hidden="aiExpanded ? 'true' : null"
                :tabindex="aiExpanded ? -1 : 0"
                :aria-label="aiWaiting ? null : trans_('ai-title')"
                data-action="ai-bubble"
                @mouseenter="expandAI"
                @focus="expandAI"
                @click="expandAI"
            ><wps-ui-icon name="sparkle" :size="22"></wps-ui-icon><span v-if="aiWaiting">{{ aiWaiting === 1 ? trans_('ai-waiting-one') : sprintf( trans_('ai-waiting'), aiWaiting ) }}</span></button>

            <ai-assistant
                v-if="aiStarted"
                v-show="aiOpen"
                :pinned="aiPinned"
                @pin="toggleAIPin"
                @waiting="aiWaiting = $event"
                @mouseenter="expandAI"
                @mouseleave="shrinkAISoon"
                @focusin="expandAI"
                :shortcode-id="id"
                :first-request="aiRequest"
                :get-settings="getSettingsForSave"
                :preview-changes="previewAIChanges"
                :restore-values="restoreAIValues"
                :save-changes="saveAIChanges"
                :restore-revision="undoAISave"
                :add-fields=" null"
                @close="aiOpen = false"
            ></ai-assistant>

        </div>

        <div class="wps-ui-busy" aria-hidden="true"><span class="wps-ui-spinner"></span></div>

        <demo-picker
            v-if="demosOpen"
            :current-theme="fields.theme ? String( fields.theme.value || '' ) : ''"
            @close="demosOpen = false"
            @use="applyDemo"
        ></demo-picker>

        <!-- One for the whole editor: the question before leaving, and the one of the history panel. -->
        <vue-confirm-dialog></vue-confirm-dialog>

        <shortcode-history
            v-if="historyOpen && id"
            :shortcode-id="id"
            :refresh-key="historyRefresh"
            @close="historyOpen = false"
            @restored="onRevisionRestored"
        ></shortcode-history>

    </div>
</template>

<script>

import { mapActions, mapState } from 'pinia';
import { useShortcodeStore } from '@plugin/admin/store';
import utils from '@plugin/admin/includes/utils';
import Events from '@core/admin/includes/events';
import Cookie from 'js-cookie';
import { inflateFieldSlices, deflateFieldSlices, normalizeFieldsForEditor, COMMON_SLICE_KEY } from '@core/admin/includes/field-slices';
import ShortcodeHistory from '@core/admin/parts/shortcode-history.vue';
import AiAssistant from '@core/admin/parts/ai-assistant.vue';
import StylePresets from '@core/admin/parts/style-presets.vue';
import DemoPicker from '../pages-parts/demo-picker.vue';
import { askBeforeLeaving } from '@core/admin/includes/leaving';
import { takeAiRequest } from '@core/admin/includes/ai-request';
import uiVariants from '../includes/ui-variants';
import { tipHost } from '../includes/setting-tips';

// Line icons of the six tabs, by tab key. A tab that is not here keeps the icon PHP gives it.
const TAB_ICONS = {
    general: 'tab-general',
    elements: 'tab-elements',
    query: 'tab-query',
    style: 'tab-style',
    typo: 'tab-typo',
    advance: 'tab-advance',
};

// The preview keeps the page widths the editor always showed for a device
// (the old frames, without their borders). On desktop that was the width of
// the whole window, and it still is: the page is scaled down to the space
// beside the panel, so the desktop values are the ones on screen and what
// sits beside the content (carousel arrows) stays in view. Never narrower
// than DESKTOP_MIN_WIDTH. A plugin that gives `preview_widths` in its admin
// data shows the desktop page at one of those widths instead, or as wide as
// the room beside the panels when that is wider.
// Where the browser keeps the choice of a pinned settings panel.
const PANEL_PIN_KEY = utils.getStorageKey( 'editor_panel_pinned' );
const AI_PIN_KEY = utils.getStorageKey( 'editor_ai_pinned' );
const DESKTOP_WIDTH_KEY = utils.getStorageKey( 'editor_desktop_width' );

function readPinned( key ) {
    try {
        return window.localStorage.getItem( key ) === '1';
    } catch ( e ) {
        return false;
    }
}

function savePinned( key, pinned ) {
    try {
        window.localStorage.setItem( key, pinned ? '1' : '0' );
    } catch ( e ) {
        // Private mode: the choice lasts until the page closes.
    }
}

// The width chosen for the desktop page; the first one of the plugin until then.
function readDesktopWidth( widths ) {
    let saved = 0;
    try {
        saved = parseInt( window.localStorage.getItem( DESKTOP_WIDTH_KEY ), 10 );
    } catch ( e ) {
        // Private mode: the default.
    }
    const item = widths.find( ({ width }) => width === saved ) || widths[0];
    return item ? item.width : 0;
}

const DEVICE_WIDTHS = { tablet: 920, small_tablet: 640, mobile: 380 };
const DEVICE_MAX_HEIGHTS = { small_tablet: 760, mobile: 720 };
const DESKTOP_MIN_WIDTH = 1280;
const DEVICE_BORDER = 8;
const DEVICE_SPACE = 24;

const DEVICE_ICONS = {
    desktop: 'desktop',
    tablet: 'tablet',
    small_tablet: 'tablet-landscape',
    mobile: 'mobile',
};

export default {

    components: { ShortcodeHistory, AiAssistant, DemoPicker, StylePresets },

    provide() {
        return {
            wpsEditorField: ( name ) => this.fields[ name ],
            // What the controls of the new UI need from this page (core/dev/ui/fields/host.js).
            wpsUiHost: {
                settingsValues: () => this.settingsValues,
                currentDevice: () => this.currentDevice,
                setUnit: ( name, unit ) => this.setFieldUnit( name, unit ),
                variants: uiVariants( this ),
                explain: tipHost( ( name ) => this.fields[ name ] ),
                zones: ( context ) => this.readZones( context ),
            },
        };
    },
    
    data() {
        // Widths for the desktop page: [ { width, label } ], the default first.
        const desktopWidths = this.getAdminData( 'preview_widths' ) || [];

        return {
            desktopWidths,
            desktopWidth: readDesktopWidth( desktopWidths ),
            id: null,
            code_copied: false,
            php_code_copied: false,
            name: null,
            tabs: [],
            currentTab: '',
            currentSection: '',
            previewTempID: '',
            previewRevision: 0,
            previewReady: false,
            previewLoading: false,
            previewLoadToken: 0,
            previewSyncInFlight: false,
            previewSyncQueued: false,
            previewNeedsSync: true,
            fieldWatchStops: [],
            domEventsBound: false,
            tabDerivedCache: {
                sectionFields: {},
            },
            conditionCache: {},
            conditionCacheVersion: 0,
            historyOpen: false,
            demosOpen: false,
            historyRefresh: 0,
            // For the Save button: a save is on its way, and how many worked.
            saving: false,
            saves: 0,
            aiOpen: false,
            // Changes of the assistant in the preview that are not saved.
            aiWaiting: 0,
            // Once opened, the panel stays mounted so the chat and its preview survive closing it.
            aiStarted: false,
            // A request written on the Overview screen, for the assistant to start with.
            aiRequest: '',
            aiAvailable: !! ( ( this.getAdminData( 'ai' ) || {} ).available ),
            // Ready-made palettes on top of some tabs (the product's admin data).
            presets: this.getAdminData( 'style_presets' ) || {},
            fields: {},
            fieldSlices: {},
            searchSettings: {
                placeholder: this.trans_('search-settings'),
                value: ''
            },
            editorSettings: {
                body_color: '#f2f3f5',
            },
            previewBackgrounds: [ '#ffffff', '#f2f3f5', '#f1eee8', '#eef2ff', '#ecfdf5', '#1f2937', '#0b0d33', '#111111' ],
            PREVIEW_BG_DEFAULTS: { body_color: '#f2f3f5' },
            // The settings as last saved, to tell when the editor has unsaved changes.
            savedSnapshot: null,
            isDirty: false,
            // The user chose to leave without saving: nothing asks a second time.
            leaving: false,
            // The address the preview frame shows, see loadPreviewFrame().
            loadedPreviewURL: '',
            // Size of the area the preview sits in.
            stageSize: { width: 0, height: 0, page: 0 },
            // The settings panel: pinned beside the preview, or (the default) over
            // it, shown while the mouse is on the tabs or the panel.
            panelPinned: readPinned( PANEL_PIN_KEY ),
            // The assistant the same way: pinned beside the preview, or over it,
            // made small to a button at the side while the mouse is elsewhere.
            aiPinned: readPinned( AI_PIN_KEY ),
            aiExpanded: true,
            // Only the preview (the bar on top stays), and the preview at its
            // real size with a scroll bar instead of scaled to fit.
            focusMode: false,
            actualSize: false,
            // The size chosen before full screen, to go back to it after.
            sizeBeforeFocus: null,
            fitBeforeFocus: 100,
            aiTimer: null,
            panelShown: false,
            panelTimer: null,
        }
    },

    async mounted() {

        jQuery('body').addClass('disable-scroll');

        // A click in the preview moves the focus into its frame: the panel goes.
        window.addEventListener( 'blur', this.onWindowBlur );
        document.addEventListener( 'mousemove', this.onOutsideMove, { passive: true } );
        document.addEventListener( 'keydown', this.onEditorKey );
        window.addEventListener( 'beforeunload', this.warnUnsaved );

        this.previewTempID = this.getPreviewTempID();

        this.id = this.$route.params.id;

        if ( this.$route.query && this.$route.query.name ) {
            this.name = this.$route.query.name;
        }

        this.initEditorSettings();
        
        if ( this.id ) await this.$load( this.id );

        // A shortcode that is not there (deleted, or an old link) opens the
        // list. Building the editor without its settings threw a TypeError.
        if ( this.id && ! this.shortcode( this.id ) ) {
            this.$router.replace( '/' );
            return;
        }

        if ( this.id ) {
            this.setShortcode();
        } else {
            this.setFields( this.getFields() );
        }

        this.setTabs();

        this.setCurrentTab();

        this.setActiveSection();

        this.setupUnitSizes();

        this.setupDomEvents();

        this.generatePreview();

        this.bindActiveFieldWatchers();

        this.copyToClipboard();

        this.watchUnsavedChanges();

        this.watchStageSize();

        this.startAiRequest();

    },

    unmounted() {
        this.clearFieldWatchers();
        this.teardownDomEvents();
        if ( this.stageObserver ) this.stageObserver.disconnect();
        window.clearTimeout( this.panelTimer );
        window.clearTimeout( this.aiTimer );
        window.removeEventListener( 'blur', this.onWindowBlur );
        document.removeEventListener( 'mousemove', this.onOutsideMove );
        document.removeEventListener( 'keydown', this.onEditorKey );
        window.removeEventListener( 'beforeunload', this.warnUnsaved );
        jQuery('body').removeClass('disable-scroll');
    },

    watch: {
        // The router keeps this editor open when only the id in the address
        // changes (typed, or back and forward), so it would go on showing the
        // shortcode from before. After Create the id is already the new one.
        $route( to ) {
            const isEditor = /^\/(shortcode\/|create-shortcode)/.test( to.path );
            if ( ! isEditor || String( to.params.id || '' ) === String( this.id || '' ) ) return;
            this.changeDevice( 'desktop' );
            Events.$emit( 'Screen:Reload' );
        },
        // The first save gives the shortcode its id, which is part of the address.
        previewURL() {
            this.loadPreviewFrame();
        },
        previewBackground() {
            this.applyPreviewBackground();
        },
        // Keyboard: a panel takes the focus when it opens, so Escape closes
        // it at once, and its button gets the focus back when it closes.
        aiOpen( open ) {
            if ( open ) this.expandAI();
            this.movePanelFocus( open, '.wps-ai', 'ai' );
        },
        // Full screen shows the page at its real size, and going back
        // brings back the size that was chosen before.
        focusMode( on ) {
            if ( on ) {
                this.sizeBeforeFocus = this.actualSize;
                this.fitBeforeFocus = this.fitPercent;
                this.actualSize = true;
            } else {
                this.actualSize = !! this.sizeBeforeFocus;
                this.sizeBeforeFocus = null;
            }
        },
        demosOpen( open ) {
            this.movePanelFocus( open, '.wps-demos .wps-history--panel', 'demos' );
        },
        historyOpen( open ) {
            this.movePanelFocus( open, '.wps-history--panel', 'history' );
        },
    },

    computed: {

        ...mapState( useShortcodeStore, { shortcode: 'getShortcodeByID', currentDevice: 'currentDevice' } ),

        previewURL() {
            const base = this.getSiteURL() + "/?" + this.getPreviewParam() + "=" + this.previewTempID;
            const revParam = "&_wps_preview_rev=" + this.previewRevision;
            if ( this.id ) {
                return base + "&shortcode_id=" + encodeURIComponent(this.id) + revParam;
            }
            return base + revParam;
        },

        currentTabFieldMap() {
            const common = this.fieldSlices[COMMON_SLICE_KEY] || {};
            const current = this.fieldSlices[this.currentTab] || {};
            return Object.assign({}, common, current);
        },

        tabFields() {
            return Object.values(this.currentTabFieldMap);
        },

        // A tab without a section to show is left out.
        shownTabs() {
            return _.filter( this.tabs, tab => {
                const sections = _.filter( Object.values( this.fieldSlices[ tab.key ] || {} ), { 'type': 'section' } );
                return _.some( sections, section => this.checkCondition( section ) );
            } );
        },

        tabSections() {
            return _.filter( this.tabFields, { 'type': 'section' } );
        },

        // The editor setting that keeps the preview background.
        previewBackgroundKey() {
            return 'body_color';
        },

        previewBackground() {
            return this.editorSettings[ this.previewBackgroundKey ];
        },

        previewBackgroundDefault() {
            return this.PREVIEW_BG_DEFAULTS[ this.previewBackgroundKey ];
        },

        activeUiRenderFields() {
            return _.filter( this.tabFields, ({ type, render_type }) => {
                return ! this.isStructuralField( type ) && render_type != 'template';
            });
        },

        activeTemplateRenderFields() {
            return _.filter( this.tabFields, ({ type, render_type }) => {
                return ! this.isStructuralField( type ) && render_type == 'template';
            });
        },

        settingsValues() {
            return _.mapObject( this.fields, value => {
                return ('value' in value) ? value.value : value.default;
            });
        },

        // Width and height of the previewed page, and how much it is scaled to fit.
        frameMetrics() {
            const device = this.currentDevice;
            const isDesktop = ! ( device in DEVICE_WIDTHS );
            const around = isDesktop ? 0 : ( DEVICE_SPACE + DEVICE_BORDER ) * 2;
            const roomWidth = Math.max( 240, this.stageSize.width - around );
            const roomHeight = Math.max( 240, this.stageSize.height - around );

            let width = DEVICE_WIDTHS[ device ];
            if ( isDesktop ) {
                const breakpoints = this.getAdminData( 'breakpoints' ) || {};
                const desktopFrom = parseInt( breakpoints.swiper_lg, 10 ) || 1025;
                // Below this the page would show the tablet values.
                const least = Math.max( DESKTOP_MIN_WIDTH, desktopFrom + 80 );
                width = Math.max( roomWidth, this.desktopWidth || this.stageSize.page, least );
                // Full screen is the real size: on a smaller screen the page is as wide as that screen.
                if ( this.focusMode ) width = Math.min( width, Math.max( roomWidth, least ) );
            }

            const fit = Math.min( 1, roomWidth / width );
            const scale = this.actualSize ? 1 : fit;
            let height = roomHeight / scale;
            if ( DEVICE_MAX_HEIGHTS[ device ] ) height = Math.min( height, DEVICE_MAX_HEIGHTS[ device ] );

            return { width: Math.round( width ), height: Math.round( height ), scale, fit, isDesktop };
        },

        // The preview is shown smaller than the page really is.
        previewZoomed() {
            return this.frameMetrics.fit < 0.995;
        },

        fitPercent() {
            return Math.round( this.frameMetrics.fit * 100 );
        },

        // In full screen the page fits at 100%: the smaller size shown is the
        // one it will go back to.
        shownFitPercent() {
            return this.focusMode ? this.fitBeforeFocus : this.fitPercent;
        },

        frameStyle() {
            const { width, height, scale } = this.frameMetrics;
            return { width: width + 'px', height: height + 'px', transform: scale < 1 ? `scale(${ scale })` : 'none' };
        },

        frameBoxStyle() {
            const { width, height, scale } = this.frameMetrics;
            return { width: Math.floor( width * scale ) + 'px', height: Math.floor( height * scale ) + 'px' };
        },

        // A shortcode that was never saved has nothing saved yet.
        notSavedYet() {
            return ! this.id || this.isDirty;
        },

        displayName() {
            if ( this.name ) return this.name;
            const shortcode = this.id ? this.shortcode( this.id ) : null;
            return ( shortcode && shortcode.name ) || '';
        },

        currentTabTitle() {
            const tab = _.find( this.tabs, { key: this.currentTab } );
            return tab ? tab.title : '';
        },

        // The palettes on top of the tab on screen.
        presetGroup() {
            const name = ( this.presets.tabs || {} )[ this.currentTab ];
            const group = name && ( this.presets.groups || {} )[ name ];
            return group && group.items && group.items.length ? group : null;
        },

        searchNeedle() {
            return String( this.searchSettings.value || '' ).trim().toLowerCase();
        },

        hasSearchResult() {
            return _.some( this.tabSections, section => this.checkCondition( section ) && this.sectionMatches( section ) );
        },

    },

    methods: {

        ...mapActions( useShortcodeStore, { $load: 'load', $update: 'update', $create: 'create', changeDevice: 'changeDevice', $replace: 'replaceShortcode' } ),

        isStructuralField( type ) {
            return type == 'section';
        },

        tabIcon( tab ) {
            return TAB_ICONS[ tab.key ] || '';
        },

        deviceIcon( name ) {
            return DEVICE_ICONS[ name ] || 'desktop';
        },

        sameColor( a, b ) {
            return String( a || '' ).toLowerCase() == String( b || '' ).toLowerCase();
        },

        // Any CSS color; an empty box goes back to the default.
        setPreviewBackground( color ) {
            color = String( color || '' ).trim();
            this.editorSettings[ this.previewBackgroundKey ] = color || this.previewBackgroundDefault;
        },

        // The color as #rrggbb for the color picker (it takes nothing else).
        hexColor( color ) {
            color = String( color || '' ).trim().toLowerCase();
            if ( /^#[0-9a-f]{6}$/.test( color ) ) return color;
            const short = color.match( /^#([0-9a-f])([0-9a-f])([0-9a-f])$/ );
            return short ? '#' + short[1] + short[1] + short[2] + short[2] + short[3] + short[3] : '#ffffff';
        },

        isDarkColor( color ) {
            const hex = this.hexColor( color );
            const [ r, g, b ] = [ 1, 3, 5 ].map( i => parseInt( hex.substr( i, 2 ), 16 ) );
            return ( r * 299 + g * 587 + b * 114 ) / 1000 < 140;
        },

        // Search in the open tab: a section stays when its title or one of its controls matches.
        labelMatches( item ) {
            return !! item && String( item.label || '' ).toLowerCase().indexOf( this.searchNeedle ) !== -1;
        },

        sectionMatches( section ) {
            if ( ! this.searchNeedle ) return true;
            if ( this.labelMatches( section ) ) return true;
            return _.some( this.getSectionFields( section.name ), field => field.type != 'section' && this.labelMatches( field ) && this.checkCondition( field ) );
        },

        fieldMatches( field, section ) {
            if ( ! this.searchNeedle || this.labelMatches( section ) || this.labelMatches( field ) ) return true;
            if ( field.type == 'heading' ) return this.headingMatches( field, section );
            return false;
        },

        // A heading stays with the controls under it that match.
        headingMatches( heading, section ) {
            let under = false;
            for ( const item of this.getSectionFields( section.name ) ) {
                if ( item.name == heading.name ) {
                    under = true;
                    continue;
                }
                if ( ! under ) continue;
                if ( item.type == 'heading' ) break;
                if ( this.fieldMatches( item, section ) && this.checkCondition( item ) ) return true;
            }
            return false;
        },

        isSectionOpen( section ) {
            return this.searchNeedle ? true : section.name == this.currentSection;
        },

        watchStageSize() {
            const stage = this.$refs.stage;
            if ( ! stage ) return;
            const measure = () => {
                this.stageSize = { width: stage.clientWidth, height: stage.clientHeight, page: this.$el.clientWidth };
            };
            measure();
            if ( typeof ResizeObserver !== 'undefined' ) {
                this.stageObserver = new ResizeObserver( measure );
                this.stageObserver.observe( stage );
            }
        },

        // Unsaved changes: the settings as they would be saved, against the last save.
        settingsSnapshot() {
            return JSON.stringify( this.getSettingsForSave(), ( key, value ) => typeof value === 'number' ? String( value ) : value );
        },

        // snapshot: what was sent, when something may have changed since.
        markSaved( snapshot ) {
            this.savedSnapshot = snapshot || this.settingsSnapshot();
            this.checkUnsavedChanges();
        },

        checkUnsavedChanges() {
            this.isDirty = ! this.id || this.savedSnapshot === null || this.savedSnapshot !== this.settingsSnapshot();
        },

        // Compared now, not with isDirty: that one follows a change a moment later.
        hasChangesToLose() {
            return ! this.leaving && this.savedSnapshot !== null && this.savedSnapshot !== this.settingsSnapshot();
        },

        // Another page, a reload or closing the tab: only the browser can ask here.
        warnUnsaved( event ) {
            if ( ! this.hasChangesToLose() ) return;
            event.preventDefault();
            event.returnValue = '';
        },

        // Another screen of the app.
        askBeforeLeaving( next ) {
            const leave = () => {
                this.changeDevice( 'desktop' );
                next();
            };
            if ( ! this.hasChangesToLose() ) return leave();
            askBeforeLeaving( this, {
                message: this.trans_('ui-unsaved-settings'),
                next,
                leave: () => {
                    this.leaving = true;
                    leave();
                },
            } );
        },

        watchUnsavedChanges() {
            // For a new shortcode this is what the editor started with: leaving
            // asks only when the user changed something.
            this.markSaved();
            if ( ! this.id ) this.checkUnsavedChanges();
            this.$watch( 'fields', () => {
                this.debounced( () => this.checkUnsavedChanges(), 250, 'shortcode-unsaved-check' );
            }, { deep: true } );
        },

        // Switch the unit of a size control, and take the range (and the default) of the new unit.
        setFieldUnit( name, unit ) {

            let targetField = this.fields[ name ];
            if ( ! targetField ) return;

            this.$set( targetField, 'unit', unit );

            if ( targetField.range && typeof targetField.range === 'object' && unit in targetField.range ) {

                let range_unit = this.nonReactive( targetField.range[unit] );

                for ( let unit_field in range_unit ) {

                    if ( unit_field == 'default' ) {
                        this.$set( targetField, 'value', range_unit[unit_field] );
                    } else {
                        this.$set( targetField, unit_field, range_unit[unit_field] );
                    }

                }

            }

        },

        updateEditorSettings() {

            this.applyPreviewBackground();

            jQuery(this.previewFrame).contents().find('body').off('click').on( 'click', () => {
                Events.$emit( 'iconpicker:hide' );
            });

        },

        copyShortcodeCode( method = 'shortcode' ) {

            if ( method == 'shortcode' ) {
                this.code_copied = true;
                this.php_code_copied = false;
            } else {
                this.code_copied = false;
                this.php_code_copied = true;
            }

            this.debounced( () => {
                this.code_copied = false;
                this.php_code_copied = false;
                this.$forceUpdate();
            }, 2000);

            this.$forceUpdate();

        },

        setupDomEvents() {
            if ( this.domEventsBound ) return;
            this.domEventsBound = true;

            const _this = this;

            jQuery( function( $ ) {

                $('body').on('click.wpsShortcodeEditor', () => {
                    $('.wps-editor--edit-panel .wps-field-device.wps-field-device--open').removeClass('wps-field-device--open');
                });

                $('body').on( 'click.wpsShortcodeEditor', '.wps-field-units > button', function(event) {

                    event.stopPropagation();
                    event.stopImmediatePropagation();
        
                    _this.setFieldUnit( $(this).closest('.wps-field').data('field'), $(this).data('setting-unit') );
        
                });

            });
        },

        teardownDomEvents() {
            if ( ! this.domEventsBound ) return;
            jQuery('body').off('.wpsShortcodeEditor');
            this.domEventsBound = false;
        },

        setupUnitSizes() {

            _.forEach( this.fields, ( field ) => {

                if ( 'size_units' in field && 'range' in field ) {
                    if ( ! field.range || typeof field.range !== 'object' ) {
                        field.range = {};
                    }

                    field.size_units.forEach( _unit => {
                    
                        let _range = this.getRanges( _unit );

                        if ( ! (_unit in field.range) ) {
                            this.$set( field.range, _unit, _range );
                        } else {
                            this.$set( field.range, _unit, _.extend( _range, field.range[_unit] ) );
                        }

                    });

                }

            });

        },

        setPreviewFrame() {

            this.previewReady = true;
            
            return new Promise( (resolve, reject) => {

                if ( this.previewFrame ) resolve( this.previewFrame );
                
                let count = 0;
                
                let interval = setInterval( () => {
                    
                    this.previewFrame = document.getElementById('shortcode--preview-iframe');
                    
                    count++;
                    
                    if ( this.previewFrame ) resolve( this.previewFrame );
                    
                    if ( count > 50 ) clearInterval( interval ) && reject();

                }, 50 );

            });

        },

        get_setting_for_preview( setting ) {
            if ( setting.unit ) return { value: setting.value, unit: setting.unit };
            return setting.value;
        },

        get_settings_for_preview() {

            let settings = {};
            
            _.each( this.fields, ({ type, name, value, unit}) => {
                if ( ! this.isStructuralField( type ) ) {
                    if ( unit ) {
                        settings[name] = { value, unit }
                    } else {
                        settings[name] = value
                    }
                }
            });

            return settings;

        },

        toPreviewPayload(data) {
            try {
                return JSON.parse(JSON.stringify(data, (key, value) => {
                    if (typeof value === 'function') return undefined;
                    if (value instanceof Event) return undefined;
                    if (typeof Node !== 'undefined' && value instanceof Node) return undefined;
                    if (typeof Window !== 'undefined' && value instanceof Window) return undefined;
                    return value;
                }));
            } catch (e) {
                return {};
            }
        },

        postPreviewMessage(data) {
            if (!this.previewFrame || !this.previewFrame.contentWindow) return;
            const payload = this.toPreviewPayload(data);
            this.previewFrame.contentWindow.postMessage(payload, '*');
        },

        scheduleGeneratePreview(delay = 220) {
            this.debounced(() => {
                this.generatePreview();
            }, delay, 'shortcode-preview-template');
        },

        clearFieldWatchers() {
            this.fieldWatchStops.forEach( (stop) => {
                if ( typeof stop === 'function' ) stop();
            });
            this.fieldWatchStops = [];
        },

        queueRebindFieldWatchers() {
            this.debounced(() => {
                this.bindActiveFieldWatchers();
            }, 80, 'shortcode-watchers-rebind');
        },

        invalidateConditionCache() {
            this.conditionCacheVersion++;
            this.conditionCache = {};
        },

        rebuildTabDerivedCache() {
            const tabFields = this.tabFields || [];
            const sectionFields = {};

            tabFields.forEach((field) => {

                if ( field.section ) {
                    if ( ! sectionFields[field.section] ) sectionFields[field.section] = [];
                    sectionFields[field.section].push(field);
                }

            });

            this.tabDerivedCache = {
                sectionFields,
            };
        },

        async bindActiveFieldWatchers() {
            this.clearFieldWatchers();

            _.each( this.activeUiRenderFields, (field) => {

                const stop = this.$watch( `fields.${field.name}`, _field => {

                    this.debounced( () => {

                        let obj = {};

                        obj[ field.name ] = this.get_setting_for_preview( _field );

                        window.wpsLogoCurrentDevice = this.currentDevice;

                        this.postPreviewMessage( obj );
                        this.invalidateConditionCache();

                    }, 60, `shortcode-preview-ui-${field.name}`);

                }, { deep: true });

                this.fieldWatchStops.push(stop);

            });

            _.each( this.activeTemplateRenderFields, (field) => {

                const stop = this.$watch( `fields.${field.name}`, () => {
                    this.previewNeedsSync = true;
                    this.invalidateConditionCache();
                    this.scheduleGeneratePreview();
                }, { deep: true });

                this.fieldWatchStops.push(stop);

            });

        },

        initEditorSettings() {

            let shortcode_id = this.id || '';

            _.each( this.editorSettings, (_value, setting) => {
                let value = this.getLocalItem( this.getStorageKey( setting + shortcode_id ) );
                if ( value != undefined ) this.$set( this.editorSettings, setting, ( value || _value ) );
            });

            this.$watch( 'editorSettings', () => {

                _.each( this.editorSettings, (value, setting) => {

                    if ( value != undefined ) {
                        this.setLocalItem( this.getStorageKey( setting + ( this.id || shortcode_id ) ), value );
                    }

                });

            }, { deep: true });

        },

        getLocalItem( item ) {
            if ( typeof( Storage ) !== "undefined" ) return localStorage.getItem( item );
            return Cookie.get( item );
        },

        setLocalItem( item, data ) {
            typeof( Storage ) !== "undefined" ? localStorage.setItem( item, data ) : Cookie.set( item, data, { expires: 365 } );
        },

        setShortcode() {

            const shortcode = this.shortcode( this.id );

            if ( ! shortcode ) return this.$router.push('/');

            const stored = this.nonReactive( shortcode.settings );

            // In the order of the controls: a stored shortcode has the order of the version that saved it.
            const fields = this.getFields();

            for ( const key in stored ) {
                fields[ key ] = _.extend( {}, fields[ key ], stored[ key ] );
            }

            this.setFields( fields );

            this.watchTheme();

        },

        // A theme starts with its own Tile Style, paddings, columns and
        // elements (Theme_Presets in PHP). When the theme changes, the keys
        // any theme presets take the value of the new theme, or the default
        // of their control.
        watchTheme() {

            if ( this.stopThemeWatch ) this.stopThemeWatch();

            this.stopThemeWatch = this.$watch( 'fields.theme.value', ( theme, before ) => {

                const presets = window._wps_logo_data.theme_presets || {};

                if ( ! before || theme === before || ! presets[ theme ] ) return;

                const controls = this.getFields();
                const keys = {};

                _.each( presets, preset => _.each( preset, ( _value, key ) => { keys[ key ] = true; } ) );

                _.each( keys, ( _on, key ) => {
                    if ( ! this.fields[ key ] || ! controls[ key ] ) return;
                    const value = _.has( presets[ theme ], key ) ? presets[ theme ][ key ] : controls[ key ].default;
                    if ( value !== undefined ) this.$set( this.fields[ key ], 'value', value );
                } );

                // The new theme has other zones and starts with its own.
                if ( this.fields.zones ) this.$set( this.fields.zones, 'value', [] );

                this.fitDisplayType();

                this.previewNeedsSync = true;
                this.scheduleGeneratePreview();

            } );

            const stopTheme = this.stopThemeWatch;

            const stopType  = this.$watch( 'fields.display_type.value', ( ) => {
                this.fitTheme();
            } );

            const stopZones = this.watchZones();

            this.stopThemeWatch = () => { stopTheme(); stopType(); stopZones(); };

        },

        // The Show/Hide settings follow the zones of a tile: other settings
        // have them in their conditions, and a theme without zones reads them.
        watchZones() {

            if ( ! this.fields.zones ) return () => {};

            return this.$watch( () => JSON.stringify( this.fields.zones.value || [] ), now => {

                const theme    = this.fields.theme.value;
                const listed   = JSON.parse( now ).map( token => String( token ).split( '~' )[ 0 ] );
                const preset   = ( window._wps_logo_data.theme_presets || {} )[ theme ] || {};
                const controls = this.getFields();
                const has      = key => listed.includes( key );

                const shown = { show_name: 'name', show_category: 'category', show_description: 'description', show_button: 'button', caption_description: 'description' };

                _.each( shown, ( item, key ) => {
                    if ( ! this.fields[ key ] ) return;
                    const own = key !== 'caption_description' || theme === 'tile-01';
                    const value = listed.length && own ? has( item ) : ( _.has( preset, key ) ? preset[ key ] : controls[ key ].default );
                    this.$set( this.fields[ key ], 'value', value );
                } );

            } );

        },

        themeFamily( theme ) {
            return String( theme || '' ).replace( /-\d+$/, '' );
        },

        // Whether the chosen display type shows the chosen theme
        // (Theme_Presets::TYPE_FAMILIES in PHP).
        typeShowsTheme() {
            const families = ( window._wps_logo_data.type_families || {} )[ this.fields.display_type.value ];
            return ! families || families.includes( this.themeFamily( this.fields.theme.value ) );
        },

        // A theme the display type cannot show makes it a Grid.
        fitDisplayType() {
            if ( this.typeShowsTheme() ) return;
            this.$set( this.fields.display_type, 'value', 'grid' );
        },

        // The other way round: Carousel leaves a table.
        fitTheme() {
            if ( this.typeShowsTheme() ) return;
            const family = window._wps_logo_data.type_families[ this.fields.display_type.value ][ 0 ];
            this.$set( this.fields.theme, 'value', family + '-01' );
        },

        // Start from a demo: the theme of the demo with its own starting
        // values, then what the demo sets. Every key a demo can set starts
        // from the theme, so the colours of the shortcode as it was do not
        // mix into the demo. A key or an option this edition does not have is
        // left out. Nothing is saved here.
        applyDemo( { demo, keys } ) {

            const controls = this.getFields();
            const presets = window._wps_logo_data.theme_presets || {};
            const settings = demo.settings || {};
            const theme = settings.theme;

            if ( ! theme || ! this.fields.theme || ! this.hasOption( controls.theme, theme ) ) return;

            // The watcher of the theme would write the presets after us.
            if ( this.stopThemeWatch ) this.stopThemeWatch();

            const values = {};

            _.each( presets, preset => _.each( preset, ( _value, key ) => { values[ key ] = controls[ key ] ? controls[ key ].default : undefined; } ) );
            values.zones = [];
            _.each( keys, key => { values[ key ] = controls[ key ] ? controls[ key ].default : undefined; } );

            _.extend( values, presets[ theme ] || {}, settings );

            _.each( values, ( value, key ) => {
                if ( value === undefined || ! this.fields[ key ] || ! controls[ key ] ) return;
                if ( controls[ key ].options && ! _.isObject( value ) && ! this.hasOption( controls[ key ], value ) ) return;
                this.$set( this.fields[ key ], 'value', value );
            } );

            this.demosOpen = false;
            this.previewNeedsSync = true;
            this.scheduleGeneratePreview();
            this.watchTheme();

            this.notify( { type: 'success', message: this.sprintf( this.trans_('demos-applied'), demo.title ) } );

        },

        hasField( key ) {
            return !! this.fields[ key ];
        },

        // A palette: fill many settings at once. A setting that is not here is
        // left out. Returns what it replaced, for restorePresetSettings().
        applyPresetSettings( settings ) {

            const snapshot = {};

            const put = ( key, value ) => {
                const field = this.fields[ key ];
                if ( ! field ) return;
                if ( ! ( key in snapshot ) ) snapshot[ key ] = ( 'value' in field ) ? { value: this.nonReactive( field.value ) } : {};
                this.$set( field, 'value', value );
            };

            _.each( settings, ( value, key ) => {
                if ( Array.isArray( value ) ) {
                    // [ light, dark ]
                    put( key, value[0] );
                    return;
                }
                put( key, value );
            } );

            this.refreshAfterPreset();

            return snapshot;

        },

        restorePresetSettings( snapshot ) {

            _.each( snapshot, ( saved, key ) => {
                const field = this.fields[ key ];
                if ( ! field ) return;
                if ( 'value' in saved ) this.$set( field, 'value', saved.value );
                else delete field.value;
            } );

            this.refreshAfterPreset();

        },

        refreshAfterPreset() {
            this.invalidateConditionCache();
            this.previewNeedsSync = true;
            this.scheduleGeneratePreview();
        },

        // Whether a select has the value.
        hasOption( control, value ) {
            if ( ! control || ! _.isArray( control.options ) ) return true;
            return _.some( control.options, item => String( item.value ) === String( value ) );
        },

        setActiveSection( section = null ) {

            if ( section ) {
                this.currentSection = _.find( this.tabSections, { name: section } ).name;
            } else {
                this.currentSection = this.tabSections[0]?.name || '';
            }

            jQuery(this.$refs.editorPanel).find('.wps-ui-editor__sections').scrollTop(0);

        },

        toggleSection( section ) {

            if ( this.currentSection == section ) {
                this.currentSection = '';
            } else {
                this.setActiveSection( section );
            }
            this.invalidateConditionCache();

        },

        getSettingsForSave() {
            return this.get_field_values( this.fields );
        },

        // The zones of the cards or the details view with the settings as they are now, unsaved.
        readZones( context ) {
            return new Promise( ( resolve, reject ) => {
                this.ajax( { data: { route: 'get_zones', context, settings: this.getSettingsForSave() } } )
                    .then( ( { data } ) => resolve( data ) )
                    .fail( reject );
            } );
        },

        getSettingsValues() {
            return this.settingsValues;
        },

        async save() {
            // A second press while the first is on its way made a second shortcode.
            if ( this.saving ) return;
            this.saving = true;
            const sent = this.settingsSnapshot();
            try {
                const saved = await ( this.id ? this.update() : this.create() );
                if ( saved ) {
                    this.markSaved( sent );
                    this.saves++;
                }
            } catch {
                // The store has told the user; the changes stay unsaved.
            }
            this.saving = false;
        },

        async create( settings ) {
            settings = settings || this.getSettingsForSave();
            const data = await this.$create({ name: this.name, settings }, { retry: () => this.save() });
            if ( ! data || ! data.id ) return false;
            // The same editor stays open for the new shortcode, so it has to
            // know the id: without it the next Save made a second shortcode.
            this.id = String( data.id );
            // Saved before the move, so the move does not ask. It replaces the
            // address: Back goes to the list, not to an empty new shortcode.
            this.markSaved();
            await this.$router.replace('/shortcode/' + data.id );
            return true;
        },

        update() {
            const settings = this.getSettingsForSave();
            return this.$update({ id: this.id, settings }, { retry: () => this.save() }).then( ( saved ) => {
                this.historyRefresh++;
                return !! saved;
            });
        },

        toggleAI() {
            this.aiStarted = true;
            // In the preview-only view the button brings the assistant back.
            if ( this.focusMode ) {
                this.focusMode = false;
                this.aiOpen = true;
                return;
            }
            this.aiOpen = ! this.aiOpen;
        },

        movePanelFocus( open, panel, action ) {
            this.$nextTick( () => {
                const el = this.$el.querySelector( panel );
                const active = document.activeElement;
                if ( open ) {
                    if ( ! el || el.contains( active ) ) return;
                    // The message box where there is one, else the panel itself.
                    const first = el.querySelector( 'textarea:not([disabled])' );
                    ( first || el ).focus( { preventScroll: true } );
                    return;
                }
                // Closed from inside: the focus would be lost with the panel.
                const button = this.$el.querySelector( '[data-action="' + action + '"]' );
                if ( button && ( ! active || active === document.body || ( el && el.contains( active ) ) ) ) button.focus( { preventScroll: true } );
            } );
        },

        // A request for the assistant written on the Overview screen, for a
        // shortcode that was just named there. The assistant works on a saved
        // shortcode, so the new one is saved first, then the assistant opens
        // with the request.
        async startAiRequest() {
            const request = takeAiRequest();
            if ( ! request || ! this.aiAvailable || this.id ) return;
            try {
                await this.create();
            } catch {
                // The store has told the user; the shortcode can still be saved by hand.
                return;
            }
            if ( ! this.id ) return;
            this.aiRequest = request;
            this.aiStarted = true;
            this.aiOpen = true;
        },
        // AI assistant: show proposed values in the editor and the preview.
        // Returns the values they replace, for discard.
        previewAIChanges( items ) {
            const snapshot = {};
            items.forEach( item => {
                const field = this.fields[ item.key ];
                if ( ! field || ! item.after ) return;
                snapshot[ item.key ] = this.nonReactive( { value: field.value === undefined ? null : field.value, unit: field.unit || '' } );
                this.$set( field, 'value', this.nonReactive( item.after.value ) );
                if ( item.after.unit ) this.$set( field, 'unit', item.after.unit );
            });
            this.invalidateConditionCache();
            this.generatePreview();
            return snapshot;
        },
        restoreAIValues( snapshot ) {
            _.each( snapshot, ( saved, key ) => {
                const field = this.fields[ key ];
                if ( ! field ) return;
                this.$set( field, 'value', saved.value );
                if ( saved.unit ) this.$set( field, 'unit', saved.unit );
            });
            this.invalidateConditionCache();
            this.generatePreview();
        },
        // Save the editor as an AI revision.
        // A shortcode not saved yet is first created with the values from
        // before the change, so that the change is its own revision and can
        // be undone like any other.
        async saveAIChanges( { summary, requestID, snapshot } ) {
            const settings = this.getSettingsForSave();
            // Just created: its notice says it is saved, one is enough.
            const quiet = ! this.id;
            if ( ! this.id ) {
                try {
                    await this.create( this.settingsWithout( snapshot ) );
                } catch {
                    return false;
                }
                if ( ! this.id ) return false;
            }
            return this.$update({
                id: this.id,
                settings,
                revision_source: 'ai',
                revision_summary: summary || '',
                ai_request_id: requestID || '',
            }, { quiet }).then( saved => {
                this.historyRefresh++;
                if ( ! saved ) return false;
                this.markSaved();
                return ( saved.revision ) || { before: 0, after: 0 };
            });
        },
        // The settings with the values of a snapshot put back (for a change
        // that is shown in the editor but not saved yet).
        settingsWithout( snapshot ) {
            if ( ! snapshot || ! Object.keys( snapshot ).length ) return this.getSettingsForSave();
            const fields = this.nonReactive( this.fields );
            _.each( snapshot, ( saved, key ) => {
                if ( ! fields[ key ] ) return;
                fields[ key ].value = saved.value;
                if ( saved.unit ) fields[ key ].unit = saved.unit;
            });
            return this.get_field_values( fields );
        },
        // Undo an AI save: restore the revision before it, but only while
        // that save is still the latest one.
        undoAISave( revision ) {
            if ( ! revision || ! revision.before || ! revision.after ) return Promise.resolve( false );
            return this.ajax( { data: { route: 'get_shortcode_revisions', id: this.id } } ).then( ( { data } ) => {
                const revisions = ( data && data.revisions ) || [];
                if ( ! revisions.length || Number( revisions[0].id ) !== Number( revision.after ) ) {
                    this.notify( { type: 'error', message: this.trans_('ai-undo-changed') } );
                    return false;
                }
                this.showLoader();
                return this.ajax( { data: { route: 'restore_shortcode_revision', revision_id: revision.before } } ).then( ( { data } ) => {
                    this.hideLoader();
                    if ( data && data.message ) this.notify( { type: 'success', message: data.message } );
                    if ( data && data.data ) this.onRevisionRestored( data.data );
                    this.historyRefresh++;
                    return true;
                });
            }).fail( res => {
                this.hideLoader();
                this.notifyError( res );
                return false;
            });
        },
        // A revision was restored: load its settings into the editor.
        onRevisionRestored( shortcode ) {
            this.$replace( shortcode );
            this.setShortcode();
            this.setupUnitSizes();
            this.generatePreview();
            this.$nextTick( () => this.markSaved() );
        },
        
        getSectionFields( section_name ) {
            return this.tabDerivedCache.sectionFields[section_name] || [];

        },

        setCurrentTab( tabKey ) {

            if ( !tabKey ) tabKey = this.tabs[0].key;
            
            this.currentTab = tabKey;
            this.rebuildTabDerivedCache();
            this.invalidateConditionCache();
            this.queueRebindFieldWatchers();
            
            // Reset Active Section
            this.setActiveSection();

        },

        showPanel() {
            window.clearTimeout( this.panelTimer );
            this.panelTimer = null;
            this.panelShown = true;
        },

        // The mouse moves somewhere else on the page, or over the preview.
        onOutsideMove( event ) {
            const target = event && event.target;
            if ( ! this.aiPinned && this.aiOpen && this.aiExpanded && ! this.aiTimer && ! ( target && target.closest && target.closest( '.wps-ai, .wps-ui-editor__ai-bubble, [data-action="ai"]' ) ) ) this.shrinkAISoon();
            if ( this.panelPinned || ! this.panelShown || this.panelTimer ) return;
            if ( target && target.closest && target.closest( '.wps-ui-editor__rail, .wps-ui-editor__panel, .vs__dropdown-menu' ) ) return;
            this.hidePanelSoon();
        },

        // The preview is a page of its own: the moves of the mouse over it reach
        // only that page, so it is asked to tell them.
        onPreviewLoad( event ) {
            try {
                event.target.contentDocument.addEventListener( 'mousemove', this.onOutsideMove, { passive: true } );
            } catch ( e ) {
                // Another origin: the blur of this window still hides the panel on a click.
            }
        },

        // The mouse left the tabs or the panel: hide it a moment later, unless
        // it came back or something in the panel is still being used.
        hidePanelSoon() {
            if ( this.panelPinned ) return;
            window.clearTimeout( this.panelTimer );
            this.panelTimer = window.setTimeout( () => {
                this.panelTimer = null;
                if ( ! this.panelBusy() ) this.panelShown = false;
            }, 350 );
        },

        // Typing in a box of the panel, or a list of options is open.
        panelBusy() {
            const panel = this.$refs.editorPanel;
            const active = document.activeElement;
            if ( document.querySelector( '.vs--open' ) ) return true;
            if ( ! panel || ! active || ! panel.contains( active ) ) return false;
            if ( active.matches( 'textarea, select, [contenteditable="true"]' ) ) return true;
            return active.matches( 'input' ) && ! [ 'checkbox', 'radio', 'range', 'button' ].includes( active.type );
        },

        // The focus left the panel for a place outside the tabs: it may go.
        onPanelFocusOut( event ) {
            const next = event.relatedTarget;
            if ( next && ( this.$refs.editorPanel.contains( next ) || next.closest( '.wps-ui-editor__rail' ) ) ) return;
            if ( this.$refs.editorPanel && ! this.$refs.editorPanel.matches( ':hover' ) ) this.hidePanelSoon();
        },

        onWindowBlur() {
            if ( this.panelPinned || ! this.panelShown ) return;
            window.setTimeout( () => {
                if ( document.activeElement && document.activeElement.tagName === 'IFRAME' ) {
                    window.clearTimeout( this.panelTimer );
                    this.panelShown = false;
                }
            }, 0 );
        },

        togglePanelPin() {
            this.panelPinned = ! this.panelPinned;
            this.panelShown = this.panelPinned;
            savePinned( PANEL_PIN_KEY, this.panelPinned );
        },

        expandAI() {
            window.clearTimeout( this.aiTimer );
            this.aiTimer = null;
            this.aiExpanded = true;
        },

        // The mouse left the assistant: make it small a moment later, unless it
        // came back or a message is being typed.
        shrinkAISoon() {
            if ( this.aiPinned || ! this.aiOpen ) return;
            window.clearTimeout( this.aiTimer );
            this.aiTimer = window.setTimeout( () => {
                this.aiTimer = null;
                if ( ! this.aiBusy() ) this.aiExpanded = false;
            }, 450 );
        },

        aiBusy() {
            const active = document.activeElement;
            const box = this.$el.querySelector( '.wps-ai' );
            if ( ! box ) return false;
            // Saving covers the screen, so the mouse seems to leave: what was saved must stay in sight.
            if ( document.body.classList.contains( 'wps-loader--active' ) || box.matches( ':hover' ) ) return true;
            // Its options or a sheet are open, or something is being typed.
            if ( box.querySelector( '.wps-ai-menu, .wps-ai-sheet' ) ) return true;
            return !! ( active && box.contains( active ) && active.matches( 'textarea, input:not([type="checkbox"])' ) && active.value );
        },

        setActualSize( on ) {
            // Full screen is always the real size: the smaller size leaves it.
            if ( this.focusMode ) {
                if ( on ) return;
                this.sizeBeforeFocus = false;
                this.focusMode = false;
                return;
            }
            this.actualSize = on;
        },

        widthLabel( width ) {
            return this.sprintf( this.trans_('ui-preview-width-px'), width );
        },

        setDesktopWidth( width ) {
            this.desktopWidth = width;
            try {
                window.localStorage.setItem( DESKTOP_WIDTH_KEY, String( width ) );
            } catch ( e ) {
                // Private mode: the choice lasts until the page closes.
            }
            // A page wider than the screen has no real size in full screen: show it scaled.
            if ( this.focusMode && width > this.stageSize.width ) this.setActualSize( false );
        },

        toggleFocus() {
            this.focusMode = ! this.focusMode;
        },

        onEditorKey( event ) {
            if ( event.key !== 'Escape' || ! this.focusMode || event.defaultPrevented ) return;
            if ( document.querySelector( '.wps-ui-modal, .vs--open' ) ) return;
            this.focusMode = false;
        },

        toggleAIPin() {
            this.aiPinned = ! this.aiPinned;
            this.aiExpanded = true;
            savePinned( AI_PIN_KEY, this.aiPinned );
        },

        showTab( tab ) {
            this.setCurrentTab( tab.key );
        },

        setFields( fields ) {
            const normalized = normalizeFieldsForEditor( fields );
            this.fieldSlices = inflateFieldSlices( normalized );
            this.fields = this.getFlatFieldsFromSlices();
            this.rebuildTabDerivedCache();
            this.previewNeedsSync = true;
            this.invalidateConditionCache();
            this.queueRebindFieldWatchers();

        },

        getFlatFieldsFromSlices() {
            return deflateFieldSlices(this.fieldSlices);
        },

        setTabs() {
            let tabs = this.getTabs();
            if ( tabs ) this.tabs = tabs;
        },

        getFields() {
            return this.nonReactive( this.getShortcodeFields() );
        },

        getTabs() {
            return this.getShortcodeTabs();
        },

        checkCondition( field ) {
            const cacheKey = `${field.name || field.label || 'field'}::${this.currentDevice}::${this.conditionCacheVersion}`;
            if ( cacheKey in this.conditionCache ) return this.conditionCache[cacheKey];
            const result = this._checkCondition( field, this.settingsValues, this.currentDevice );
            this.conditionCache[cacheKey] = result;
            return result;
        },

        getPreviewTempID() {
            if ( this.previewTempID ) return this.previewTempID;
            return this.getStorageKey( Math.random().toString(36).substr(2, 9) );
        },

        generatePreview() {
            this.previewNeedsSync = true;
            this.saveTempSettings();
        },

        beginPreviewLoad() {
            this.previewLoading = true;
            this.previewLoadToken++;
            this.previewRevision++;
            return this.previewLoadToken;
        },

        isStalePreviewLoad( loadToken ) {
            return loadToken !== this.previewLoadToken;
        },

        waitForIframeLoad( timeout = 20000 ) {
            return new Promise((resolve, reject) => {
                const $frame = jQuery(this.previewFrame);
                const timeoutID = setTimeout(() => {
                    $frame.off('.wpsPreviewLoad');
                    reject(new Error('Preview iframe load timeout'));
                }, timeout);

                $frame.off('.wpsPreviewLoad');
                $frame.on('load.wpsPreviewLoad', () => {
                    clearTimeout(timeoutID);
                    $frame.off('.wpsPreviewLoad');
                    resolve();
                });
                $frame.on('error.wpsPreviewLoad', () => {
                    clearTimeout(timeoutID);
                    $frame.off('.wpsPreviewLoad');
                    reject(new Error('Preview iframe load error'));
                });
            });
        },

        applyPreviewBackground() {
            jQuery(this.previewFrame).contents().find('body').css( 'background', this.previewBackground );
        },

        runPreviewPostLoadSync() {
            let count = 1;
            let interval = setInterval( () => {
                this.updateEditorSettings();
                if ( count++ && count > 10 ) clearInterval( interval );
            }, 50 );

            window.wpsLogoCurrentDevice = this.currentDevice;
            this.postPreviewMessage( this.get_settings_for_preview() );
        },

        // The preview replaces its page. Setting the src of the frame would add
        // a step to the history of the browser with every reload, and Back would
        // turn the preview back before it leaves the editor.
        loadPreviewFrame() {
            const frame = this.previewFrame;
            if ( ! frame || ! frame.contentWindow || this.loadedPreviewURL === this.previewURL ) return;
            this.loadedPreviewURL = this.previewURL;
            frame.contentWindow.location.replace( this.previewURL );
        },

        async updatePreview() {
            const currentLoadToken = this.beginPreviewLoad();

            if ( ! this.previewFrame ) {
                await this.setPreviewFrame();
            }

            const loadTask = this.waitForIframeLoad();
            this.loadPreviewFrame();

            try {
                await loadTask;
                if ( this.isStalePreviewLoad( currentLoadToken ) ) return;
                this.runPreviewPostLoadSync();
            } catch (e) {
                if ( this.isStalePreviewLoad( currentLoadToken ) ) return;
            } finally {
                if ( ! this.isStalePreviewLoad( currentLoadToken ) ) {
                    this.previewLoading = false;
                }
            }

        },

        async saveTempSettings() {
            if ( ! this.previewNeedsSync && !this.previewSyncInFlight ) {
                return;
            }

            if ( this.previewSyncInFlight ) {
                this.previewSyncQueued = true;
                return;
            }
            this.previewSyncInFlight = true;
            const settings = this.getSettingsForSave();

            const _data = {
                route: 'temp_save_settings',
                temp_key: this.getPreviewTempID(),
                settings
            }

            return this.ajax( { data: _data } ).then( () => {
                this.previewNeedsSync = false;
                this.updatePreview();
            }).fail( (res) => {
                this.previewLoading = false;
                this.notifyError( res );
            }).always( () => {
                this.previewSyncInFlight = false;
                if ( this.previewSyncQueued ) {
                    this.previewSyncQueued = false;
                    this.scheduleGeneratePreview(80);
                }
            });

        },

    },

    beforeRouteLeave(to, from, next) {
        this.askBeforeLeaving( next );
    },

    // The address of another shortcode: the router keeps this editor (see $route above).
    beforeRouteUpdate(to, from, next) {
        if ( String( to.params.id || '' ) === String( this.id || '' ) ) return next();
        this.askBeforeLeaving( next );
    },

}
</script>