<template>
    <div class="wps-ui-settings wps-ui-has-savebar">

        <vue-confirm-dialog></vue-confirm-dialog>

        <ui-header></ui-header>

        <wps-ui-page :title="trans_('settings')" :lead="trans_('ui-settings-lead')">

            <template #actions v-if="aiAvailable">
                <button type="button" class="wps-ui-btn wps-ui-btn--ai" :class="{ 'is-active': aiOpen }" :aria-pressed="aiOpen ? 'true' : 'false'" data-action="ai" @click="toggleAI"><wps-ui-icon name="sparkle" :size="16"></wps-ui-icon><span>{{ trans_('ai-title') }}</span></button>
            </template>

            <div class="wps-ui-split">

                <nav class="wps-ui-sidenav" :aria-label="trans_('settings')">
                    <template v-for="section in sections" :key="section.name">
                        <router-link
                            :to="'/settings/' + section.path"
                            class="wps-ui-sidenav__item"
                            :class="{ 'is-on': tool == section.path }"
                            :aria-current="tool == section.path ? 'page' : null"
                            :data-path="section.path"
                        >
                            <wps-ui-icon :name="sectionIcon( section )" :size="18"></wps-ui-icon>
                            <span>{{ section.menu_label }}</span>
                        </router-link>

                        <!-- The boxes of the open section, under its name; a click goes to one. -->
                        <div class="wps-ui-sidenav__sub" v-if="tool == section.path && sectionIndex( section ).length" :aria-label="trans_('ui-on-this-page')" role="group">
                            <button
                                type="button"
                                v-for="item in sectionIndex( section )"
                                :key="item.name"
                                class="wps-ui-sidenav__subitem"
                                :class="{ 'is-on': ( indexAt || sectionIndex( section )[0].name ) == item.name }"
                                :aria-current="( indexAt || sectionIndex( section )[0].name ) == item.name ? 'location' : null"
                                @click="goToBox( item.name )"
                            >{{ item.label }}</button>
                        </div>
                    </template>
                </nav>

                <div class="wps-ui-split__main wps-settings-wrapper">

                    <template v-for="section in sections" :key="section.name">

                        <div v-show="tool == section.path" class="wps-ui-form" :data-section="section.name">

                            <div class="wps-ui-form__intro">
                                <span class="wps-ui-form__icon" aria-hidden="true"><wps-ui-icon :name="sectionIcon( section )" :size="20"></wps-ui-icon></span>
                                <div>
                                    <h2 class="wps-ui-h2 wps-ui-form__title">{{ section.label }}</h2>
                                </div>
                            </div>

                            <!-- Translation: find a text by its name or by what it says now. -->
                            <div class="wps-ui-form__search" v-if="searchable( section ) && textFieldsShown( section )">
                                <wps-ui-search v-model="textSearch" :placeholder="trans_('settings-search-texts')" :clear-label="trans_('clear-search')"></wps-ui-search>
                                <span class="wps-ui-form__search-count" v-if="searchQuery" aria-live="polite">{{ sprintf( searchCount( section ) == 1 ? trans_('settings-search-one') : trans_('settings-search-many'), searchCount( section ) ) }}</span>
                            </div>

                            <div class="wps-ui-box" v-if="searchable( section ) && searchQuery && ! searchCount( section )">
                                <wps-ui-empty icon="search" :title="trans_('settings-search-none')" :text="trans_('settings-search-none-text')">
                                    <wps-ui-button @click="textSearch = ''">{{ trans_('clear-search') }}</wps-ui-button>
                                </wps-ui-empty>
                            </div>

                            <template v-for="( group, groupIndex ) in sectionGroups( section.name )" :key="section.name + groupIndex">

                                <div class="wps-ui-box wps-ui-form__box" :class="{ 'wps-ui-form__box--wide': ! group.heading }" :data-box="group.heading ? group.heading.name : null" v-if="groupShown( group ) && groupHit( section, group )">

                                    <div class="wps-ui-box__head wps-ui-form__head" v-if="group.heading && checkCondition( group.heading )" :data-field="group.heading.name">
                                        <div class="wps-ui-form__headline">
                                            <h3 class="wps-ui-h3">{{ group.heading.label }}</h3>
                                            <setting-tip :field="group.heading"></setting-tip>
                                            <span v-if="group.heading.badge" class="wps-ui-badge wps-ui-form__badge" :class="'wps-ui-form__badge--' + group.heading.badge_style" :data-wps-ui-tip="group.heading.badge_tip || null" data-wps-ui-tip-pos="start"><wps-ui-icon :name="group.heading.badge_style == 'admin' ? 'user' : 'globe'" :size="11"></wps-ui-icon>{{ group.heading.badge }}</span>
                                        </div>
                                    </div>

                                    <div class="wps-ui-form__rows" v-if="rowsShown( group )">


                                        <template v-for="field in group.fields">

                                            <!-- A heading inside a box: a row with a label and a list, nothing to set. -->
                                            <div class="wps-ui-fields" :key="field.name + '-static'" v-if="field.inline && checkCondition(field) && fieldHit( section, group, field )">
                                                <div class="wps-ui-field wps-ui-field--static" :data-field="field.name">
                                                    <div class="wps-ui-field__main">
                                                        <div class="wps-ui-field__head"><span class="wps-ui-field__label">{{ field.label }}</span><setting-tip :field="field"></setting-tip></div>
                                                        <div class="wps-ui-field__control"><div class="wps-ui-chips"><span class="wps-ui-chip" v-for="item in ( field.items || [] )" :key="item">{{ item }}</span></div></div>
                                                    </div>
                                                </div>
                                            </div>

                                            <wps-ui-fields :field="field" :key="field.name" :condition-values="settingsForSave" v-if="! field.inline && excludeTabs(field) && excludeGroups(field) && checkCondition(field) && !isBreakpointStorageField(field.name) && fieldHit( section, group, field )"></wps-ui-fields>

                                            <wps-ui-field-tabs :field="field" :key="field.name" v-if="field.type == 'tabs' && checkCondition(field)" :tab_data="getTabContents(field, section.name)" :condition-values="settingsForSave"></wps-ui-field-tabs>

                                            <wps-ui-field-group :field="field" :key="field.name" v-if="! field.tabs_wrapper && field.type == 'popover_toggle' && checkCondition(field)" :group_data="getGroupContents(field, section.name)" :condition-values="settingsForSave"></wps-ui-field-group>

                                        </template>


                                    </div>

                                </div>

                            </template>

                        </div>

                    </template>

                </div>

            </div>

        </wps-ui-page>

        <div class="wps-ui-savebar">
            <div class="wps-ui-savebar__inner">
                <span class="wps-ui-savebar__state" :class="{ 'is-dirty': isDirty }" aria-live="polite">{{ isDirty ? trans_('ui-unsaved-settings') : '' }}</span>
                <wps-ui-button variant="primary" data-action="save-settings" @click="saveSettings">{{ trans_('save-settings') }}</wps-ui-button>
            </div>
        </div>

        <ai-assistant v-if="aiStarted" v-show="aiOpen" class="wps-ai--page" v-bind="aiProps" @close="closeAI"></ai-assistant>

        <setting-explain v-if="explaining" :name="explaining.name" :label="explaining.label" :values="settingsForSave" @close="explaining = null"></setting-explain>

        <div class="wps-ui-busy" aria-hidden="true"><span class="wps-ui-spinner"></span></div>

    </div>
</template>

<script>

import { mapActions, mapState } from 'pinia';
import { useSettingsStore, useShortcodeStore } from '../store';
import { hasTip } from '../includes/setting-tips';
import SettingTip from '../pages-parts/setting-tip.vue';
import SettingExplain, { EXPLAINED } from '../pages-parts/setting-explain.vue';
import aiPage from '@core/admin/includes/ai-page';

// The icon of each section in the list on the left, by its path.
const SECTION_ICONS = {
    'general': 'tools',
    'translations': 'globe',
    'advance': 'tab-advance',
    'single-page': 'file',
    'archive': 'layout-grid',
    'dark-mode': 'moon',
    'custom-scripts': 'code',
};

// Dropdowns with three choices that the new look shows side by side. The
// options and the saved values are the ones of the dropdown.
const SEGMENTED = [
    'color_scheme_mode',
];

export default {

    mixins: [ aiPage ],

    components: { SettingExplain, SettingTip },

    provide() {
        const variants = {};
        SEGMENTED.forEach( name => { variants[ name ] = { component: 'wps-ui-field-segmented' }; } );

        return {
            settingsVm: this,
            wpsEditorField: ( name ) => this.fields[ name ],
            // What the controls of the new UI need from this page (core/dev/ui/fields/host.js).
            wpsUiHost: {
                checkCondition: ( field ) => this.checkCondition( field ),
                settingsValues: () => this.settingsForSave,
                currentDevice: () => this.currentDevice,
                upgradeUrl: this.showUpgrade() ? this.getAdminURL() + 'edit.php?post_type=wps-logos&page=wps-logo-pricing' : '',
                lockedPrefix: this.trans_('ui-pro-prefix'),
                variants,
                zones: ( context ) => this.readZones( context ),
                // The question mark of a setting: a tip (includes/setting-tips.js), and for
                // dark mode a click opens moving pictures (pages-parts/setting-explain.vue).
                explain: {
                    has: ( name ) => !! EXPLAINED[ name ] || hasTip( this.fields[ name ] ),
                    open: ( name, label ) => { if ( EXPLAINED[ name ] ) this.explaining = { name, label }; },
                },
            },
        };
    },

    data: () => ({
        aiScope: 'settings',
        // Proposed values of settings that are not on this page (the taxonomies).
        aiOthers: {},
        explaining: null,
        indexAt: '',
        textSearch: '',
        fields: {},
        tool: 'general',
        savedSnapshot: null,
        breakpointStorageFieldNames: [
            'breakpoint_mobile_max',
            'breakpoint_small_tablet_max',
            'breakpoint_tablet_max',
        ],
    }),

    computed: {

        ...mapState( useSettingsStore, [ 'getSettings' ] ),
        ...mapState( useShortcodeStore, [ 'currentDevice' ] ),

        sections() {
            let fields = _.filter( this.fields, _field => {
                return _field.type == 'section';
            });
            return _.indexBy( fields, 'name' );
        },

        sectionFields() {
            let fields = _.filter( this.fields, _field => {
                return _field.type != 'section';
            });
            return _.indexBy( fields, 'name' );
        },

        searchQuery() {
            return this.textSearch.trim().toLowerCase();
        },

        settingsForSave() {
            const out = {};
            _.forEach(this.fields, (field, key) => {
                if (field.type === 'section') return;

                if ('value' in field) {
                    out[key] = field.value;
                } else if ('default' in field) {
                    out[key] = this.nonReactive ? this.nonReactive(field.default) : field.default;
                } else {
                    out[key] = field.type === 'repeater' ? [] : '';
                }
            });
            return out;
        },

        // Shown beside the Save button; nothing is stored about it.
        isDirty() {
            return this.savedSnapshot !== null && this.savedSnapshot !== JSON.stringify( this.settingsForSave );
        },

    },

    mounted() {
        window.addEventListener( 'scroll', this.followIndex, { passive: true } );
        window.addEventListener( 'beforeunload', this.warnUnsaved );
        this.followIndex();

        this.syncActiveTabFromRoute(this.$route.params.tab);

        this.init();

    },

    unmounted() {
        window.removeEventListener( 'scroll', this.followIndex );
        window.removeEventListener( 'beforeunload', this.warnUnsaved );
    },

    watch: {
        '$route.params.tab'(newTab) {
            this.syncActiveTabFromRoute(newTab);
            this.keepKnownTab();
            this.$nextTick( this.followIndex );
        }
    },

    methods: {

        ...mapActions( useSettingsStore, { $sync: 'sync', $update: 'update', $load: 'load' } ),
        ...mapActions( useShortcodeStore, [ 'changeDevice' ] ),

        // The zones of the logo page with the settings as they are now, unsaved.
        readZones( context ) {
            return new Promise( ( resolve, reject ) => {
                this.ajax( { data: { route: 'get_zones', context, settings: this.settingsForSave } } )
                    .then( ( { data } ) => resolve( data ) )
                    .fail( reject );
            } );
        },

        // AI assistant (includes/ai-page.js).
        getAIState() {
            return Object.assign( {}, this.settingsForSave, this.aiOthers );
        },

        previewAIChanges( items ) {
            const snapshot = {};
            let section = '';
            items.forEach( item => {
                const field = this.fields[ item.key ];
                if ( ! item.after ) return;
                if ( ! field ) {
                    snapshot[ item.key ] = { other: true, had: item.key in this.aiOthers, value: this.aiOthers[ item.key ] };
                    this.aiOthers[ item.key ] = this.nonReactive( item.after.value );
                    return;
                }
                snapshot[ item.key ] = this.nonReactive( { value: field.value === undefined ? null : field.value } );
                field.value = this.nonReactive( item.after.value );
                section = section || field.section;
            } );
            // Show the first change: the section it is in opens.
            const first = this.sections[ section ];
            if ( first && first.path !== this.tool ) this.$router.replace( '/settings/' + first.path );
            this.queueSliderRefresh();
            return snapshot;
        },

        restoreAIValues( snapshot ) {
            _.each( snapshot, ( saved, key ) => {
                if ( saved.other ) {
                    if ( saved.had ) this.aiOthers[ key ] = saved.value;
                    else delete this.aiOthers[ key ];
                } else if ( this.fields[ key ] ) {
                    this.fields[ key ].value = saved.value;
                }
            } );
            this.queueSliderRefresh();
        },

        aiPayload() {
            return { settings: this.settingsForSave, others: this.aiOthers };
        },

        aiDirty() {
            return this.isDirty || Object.keys( this.aiOthers ).length > 0;
        },

        onAIData( settings ) {
            this.aiOthers = {};
            this.$load( settings );
            this.setFields();
            this.$nextTick( () => requestAnimationFrame( () => requestAnimationFrame( () => this.markSaved() ) ) );
        },

        async init() {
            await this.$sync();
            this.setFields();
            this.keepKnownTab();
            this.queueSliderRefresh();
            // Once the controls have settled, what is on the screen is what is saved.
            this.$nextTick( () => requestAnimationFrame( () => requestAnimationFrame( () => this.markSaved() ) ) );
        },

        markSaved() {
            this.savedSnapshot = JSON.stringify( this.settingsForSave );
        },

        // A tab that is not there (an old link, or Dark Mode in Free) opens
        // General, as /settings does, instead of an empty page.
        keepKnownTab() {
            const known = _.pluck( _.values( this.sections ), 'path' );
            if ( known.length && this.tool && ! known.includes( this.tool ) ) this.$router.replace( '/settings/general' );
        },

        sectionIcon( section ) {
            return SECTION_ICONS[ section.path ] || 'settings';
        },

        // The controls of a section in the boxes the page shows: a heading
        // control starts a box and is its title.
        sectionGroups( section_name ) {
            const groups = [];
            let group = null;
            this.getSectionFields( section_name ).forEach( field => {
                if ( field.type == 'heading' && ! field.inline ) {
                    group = { heading: field, fields: [] };
                    groups.push( group );
                    return;
                }
                if ( ! group ) {
                    group = { heading: null, fields: [] };
                    groups.push( group );
                }
                group.fields.push( field );
            } );
            return groups;
        },

        groupShown( group ) {
            if ( group.heading && this.checkCondition( group.heading ) ) return true;
            return this.rowsShown( group );
        },

        // The boxes of a section with two or more headings, listed under its name on the left.
        sectionIndex( section ) {
            const items = this.sectionGroups( section.name )
                .filter( group => group.heading && this.groupShown( group ) && this.checkCondition( group.heading ) && this.groupHit( section, group ) )
                .map( group => ( { name: group.heading.name, label: group.heading.label } ) );

            return items.length > 1 ? items : [];
        },

        goToBox( name ) {
            const box = this.$el.querySelector( '[data-box="' + name + '"]' );
            if ( ! box ) return;

            const still = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
            box.scrollIntoView( { block: 'start', behavior: still ? 'auto' : 'smooth' } );
            this.indexAt = name;

            const first = box.querySelector( 'input, textarea, select' );
            if ( first ) first.focus( { preventScroll: true } );
        },

        // The box at the top of the window is the one marked in the list.
        followIndex() {
            if ( this.indexFrame ) return;
            this.indexFrame = window.requestAnimationFrame( () => {
                this.indexFrame = null;
                const boxes = this.$el.querySelectorAll( '.wps-ui-form [data-box]' );
                let at = '';
                boxes.forEach( box => {
                    if ( box.offsetParent && box.getBoundingClientRect().top < 140 ) at = box.dataset.box;
                } );
                if ( ! at && boxes.length ) at = boxes[ 0 ].dataset.box;
                this.indexAt = at;
            } );
        },

        // Reloading, closing the tab or opening another admin page asks first (the browser's own dialog).
        warnUnsaved( event ) {
            if ( ! this.isDirty ) return;
            event.preventDefault();
            event.returnValue = '';
        },

        // Only the Translation section has a search: it is a long list of texts.
        searchable( section ) {
            return section.path === 'translations';
        },

        // The text boxes hide while Enable Multilingual is on; the search goes with them.
        textFieldsShown( section ) {
            return this.sectionGroups( section.name ).some( group => group.heading && this.groupShown( group ) );
        },

        // Does a control match the search, by its name, its text now or its default.
        fieldMatches( field ) {
            const query = this.searchQuery;
            const value = this.settingsForSave[ field.name ];
            return [ field.label, field.placeholder, field.default, typeof value === 'string' ? value : '' ]
                .some( text => typeof text === 'string' && text.toLowerCase().includes( query ) );
        },

        // A box whose title matches keeps all its controls.
        headingMatches( group ) {
            return !! ( group.heading && String( group.heading.label || '' ).toLowerCase().includes( this.searchQuery ) );
        },

        fieldHit( section, group, field ) {
            if ( ! this.searchQuery || ! this.searchable( section ) ) return true;
            return this.headingMatches( group ) || this.fieldMatches( field );
        },

        groupHit( section, group ) {
            if ( ! this.searchQuery || ! this.searchable( section ) ) return true;
            if ( ! group.heading ) return false;
            return this.headingMatches( group ) || group.fields.some( field => this.fieldShown( field ) && this.fieldMatches( field ) );
        },

        searchCount( section ) {
            let count = 0;
            this.sectionGroups( section.name ).forEach( group => {
                if ( ! group.heading || ! this.groupShown( group ) ) return;
                group.fields.forEach( field => {
                    if ( this.fieldShown( field ) && this.fieldHit( section, group, field ) ) count++;
                } );
            } );
            return count;
        },

        rowsShown( group ) {
            return group.fields.some( field => this.fieldShown( field ) );
        },

        // Is the control on the screen now, alone or inside its tabs.
        fieldShown( field ) {
            if ( field.type == 'tab' || this.isBreakpointStorageField( field.name ) ) return false;
            if ( field.tabs_wrapper ) return false;
            return this.checkCondition( field );
        },

        syncActiveTabFromRoute(tab) {
            if (tab) {
                this.tool = tab;
                this.queueSliderRefresh();
            } else {
                this.$router.push('/settings/general');
            }
        },

        queueSliderRefresh() {
            this.$nextTick(() => {
                requestAnimationFrame(() => {
                    Events.$emit('input-range:refresh');
                    requestAnimationFrame(() => {
                        Events.$emit('input-range:refresh');
                    });
                });
            });
        },

        async saveSettings() {
            const sent = JSON.stringify( this.settingsForSave );
            try {
                const saved = await this.$update( this.settingsForSave );
                if ( saved ) this.savedSnapshot = sent;
            } catch {
                // The store has told the user; the changes stay unsaved.
            }
        },
        
        getSectionFields( section_name ) {
            return _.filter( this.fields, {'section': section_name} );
        },

        setFields() {

            let _fields = this.getFields();
            
            let _settings_fields = this.getSettings();

            _.forEach( _fields, ( field, field_key ) => {

                if ( field.type !== 'section' ) {

                    if ( field_key in _settings_fields ) {

                        let nonReacData = _settings_fields[field_key];

                        if ( field.type == 'repeater' ) {
                            if ( ! _.isEmpty(nonReacData) && _.isArray(nonReacData) && nonReacData.every( _itm => _.isEmpty(_itm) ) ) {
                                _fields[field_key]['value'] = [];
                            } else {
                                _fields[field_key]['value'] = nonReacData;
                            }
                        } else if ( field.type === 'custom_image_size' ) {
                            _fields[field_key]['value'] = this.normalizeCustomImageSizeValue(
                                nonReacData,
                                _fields[field_key]['default']
                            );
                        } else {
                            _fields[field_key]['value'] = nonReacData;
                        }

                    } else {

                        if ( 'default' in _fields[field_key] ) {
                            _fields[field_key]['value'] = _fields[field_key]['default'];
                        } else if ( field.type === 'custom_image_size' ) {
                            _fields[field_key]['value'] = this.normalizeCustomImageSizeValue( null );
                        } else {
                            _fields[field_key]['value'] = field.type == 'repeater' ? [] : '';
                        }

                    }

                }

            });

            this.fields = _fields;
            this.queueSliderRefresh();

        },

        getFields() {
            return this.getSettingFields();
        },

        getTabContents( field, section_name ) {
            return _.filter( this.fields, { 'section': section_name, 'tabs_wrapper': field.name } );
        },

        getGroupContents( field, section_name ) {
            return _.filter( this.fields, { 'section': section_name, 'innerGroup': field.groupPrefix } );
        },

        checkCondition( field ) {
            return this._checkCondition( field, this.settingsForSave, this.currentDevice );
        },

        isBreakpointStorageField( name ) {
            return this.breakpointStorageFieldNames.includes( name );
        },

        normalizeCustomImageSizeValue( raw, fallback ) {
            const base = Object.assign(
                { width: '', height: '', crop: false },
                ( fallback && typeof fallback === 'object' && ! Array.isArray( fallback ) ) ? fallback : {}
            );

            if ( ! raw || typeof raw !== 'object' || Array.isArray( raw ) ) {
                return base;
            }

            return Object.assign( {}, base, raw, {
                crop: raw.crop === true || raw.crop === 'true' || raw.crop === 1 || raw.crop === '1',
            } );
        },

    },

    // Leaving Settings for another screen of the app asks first while changes are unsaved.
    // Moving between the sections of Settings keeps them, so it does not ask.
    beforeRouteLeave(to, from, next) {
        const leave = () => {
            this.changeDevice( 'desktop' );
            next();
        };
        if ( ! this.isDirty ) return leave();
        this.$confirm( {
            title: this.trans_('unsaved-title'),
            message: this.trans_('settings-unsaved'),
            button: { no: this.trans_('cancel'), yes: this.trans_('unsaved-leave') },
            callback: confirm => confirm ? leave() : next( false ),
        } );
    },

}
</script>