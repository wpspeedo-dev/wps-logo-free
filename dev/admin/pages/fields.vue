<template>
    <div class="wps-ui-fields-page wps-ui-has-savebar">

        <ui-header></ui-header>

        <vue-confirm-dialog></vue-confirm-dialog>

        <wps-ui-page :title="trans_('fields-title')" :lead="trans_('fields-intro')">

            <template #actions v-if="aiAvailable && available && loaded">
                <button type="button" class="wps-ui-btn wps-ui-btn--ai" :class="{ 'is-active': aiOpen }" :aria-pressed="aiOpen ? 'true' : 'false'" data-action="ai" @click="toggleAI"><wps-ui-icon name="sparkle" :size="16"></wps-ui-icon><span>{{ trans_('ai-title') }}</span></button>
            </template>

            <div class="wps-ui-fm-layout">

            <div class="wps-ui-fm">

                <!-- Custom fields are a Pro feature: without Pro the page only tells so. -->
                <div class="wps-ui-box wps-ui-fm__empty" v-if="loaded && ! available" data-fields="pro-only">
                    <wps-ui-empty icon="lock" :title="trans_('fields-pro-title')" :text="trans_('fields-pro-text')">
                        <wps-ui-button v-if="upgradeUrl" variant="primary" :href="upgradeUrl">{{ trans_('fields-pro-button') }}</wps-ui-button>
                    </wps-ui-empty>
                </div>

                <template v-if="available">

                <div class="wps-ui-fm__tools">
                    <input class="wps-ui-sr" type="file" ref="importFile" accept=".json,application/json" tabindex="-1" aria-hidden="true" @change="onImportFile">
                    <wps-ui-button size="sm" icon="upload" data-action="import-fields" @click="pickImportFile">{{ trans_('fields-import') }}</wps-ui-button>
                    <wps-ui-button size="sm" icon="download" data-action="export-fields" :disabled="! savedCount" @click="exportFields">{{ trans_('fields-export') }}</wps-ui-button>
                </div>

                <div class="wps-ui-box wps-ui-fm__empty" v-if="loaded && ! activeFields.length">
                    <wps-ui-empty icon="fields" :title="trans_('fields-empty')" :text="trans_('fields-empty-text')">
                        <wps-ui-button variant="primary" icon="plus" data-action="add-field" @click="add">{{ trans_('add-field') }}</wps-ui-button>
                    </wps-ui-empty>
                </div>

                <div class="wps-ui-fm__list" v-if="activeFields.length">

                    <section
                        v-for="(field, index) in activeFields"
                        :key="field._uid"
                        class="wps-ui-box wps-ui-fcard"
                        :class="{ 'is-open': field._open }"
                        :data-field="field.key || 'new'"
                        @focusin="previewUid = field._uid"
                    >

                        <header class="wps-ui-fcard__head">
                            <span class="wps-ui-tile wps-ui-fcard__tile" aria-hidden="true"><wps-ui-glyph :value="field.icon || typeIcon( field.type )"></wps-ui-glyph></span>

                            <button type="button" class="wps-ui-fcard__title" :aria-expanded="field._open ? 'true' : 'false'" @click="toggle( field )">
                                <strong>{{ field.label || trans_('field-new') }}</strong>
                                <span class="wps-ui-fcard__meta">
                                    <code class="wps-ui-fcard__key" v-if="field.key">{{ field.key }}</code>
                                    <span class="wps-ui-badge">{{ types[ field.type ] }}</span>
                                </span>
                            </button>

                            <div class="wps-ui-fcard__actions">
                                <button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm" :aria-label="trans_('move-up')" :data-wps-ui-tip="trans_('move-up')" :disabled="index === 0" data-action="move-up" @click="move( field, -1 )"><wps-ui-icon name="arrow-up" :size="16"></wps-ui-icon></button>
                                <button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm" :aria-label="trans_('move-down')" :data-wps-ui-tip="trans_('move-down')" :disabled="index === activeFields.length - 1" data-action="move-down" @click="move( field, 1 )"><wps-ui-icon name="arrow-down" :size="16"></wps-ui-icon></button>
                                <button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm wps-ui-fcard__remove" :aria-label="trans_('field-remove')" :data-wps-ui-tip="trans_('field-remove')" data-wps-ui-tip-pos="end" data-action="remove-field" @click="archive( field )"><wps-ui-icon name="trash" :size="16"></wps-ui-icon></button>
                                <span class="wps-ui-fcard__sep" aria-hidden="true"></span>
                                <button type="button" class="wps-ui-iconbtn wps-ui-iconbtn--sm wps-ui-fcard__toggle" :aria-label="field.label || trans_('field-new')" :aria-expanded="field._open ? 'true' : 'false'" @click="toggle( field )"><wps-ui-icon name="chevron-down" :size="18"></wps-ui-icon></button>
                            </div>
                        </header>

                        <div class="wps-ui-fcard__body" v-show="field._open">

                            <label class="wps-ui-fcard__control">
                                <span class="wps-ui-fcard__label">{{ trans_('field-label') }}</span>
                                <input type="text" class="wps-ui-input" v-model.trim="field.label" maxlength="100">
                            </label>

                            <div class="wps-ui-fcard__control">
                                <span class="wps-ui-fcard__label">{{ trans_('field-type') }}</span>
                                <wps-ui-dropdown block v-model="field.type" :options="typeOptions" :label="trans_('field-type')" data-name="field-type"></wps-ui-dropdown>
                            </div>

                            <label class="wps-ui-fcard__control wps-ui-fcard__control--wide" v-if="field.type === 'select'">
                                <span class="wps-ui-fcard__label">{{ trans_('field-options') }}</span>
                                <textarea class="wps-ui-textarea" rows="4" v-model="field.options_text"></textarea>
                                <small class="wps-ui-fcard__help">{{ trans_('field-options-help') }}</small>
                            </label>

                            <p class="wps-ui-fcard__keyline"><span>{{ trans_('field-meta-key') }}</span><code v-if="field.key">{{ metaKey( field ) }}</code><small>{{ trans_('field-key-help') }}</small></p>

                            <!-- How to read the value in PHP, once the field has its key. -->
                            <div class="wps-ui-fcard__php" v-if="field.key">
                                <span>{{ trans_('php-code') }}</span>
                                <div class="wps-ui-copy" :class="{ 'is-copied': copied === field._uid }">
                                    <input type="text" readonly class="wps-code-input-v2" :value="phpCode( field )" :aria-label="trans_('php-code')" @focus="$event.target.select()">
                                    <button type="button" class="wps-copy-holder-v2" v-text="copied === field._uid ? trans_('copied') : trans_('copy')" @click.prevent="markCopied( field )"></button>
                                </div>
                            </div>

                            <h3 class="wps-ui-fcard__group">{{ trans_('field-group-site') }}</h3>

                            <!-- Icon, then the texts around the value: one row. -->
                            <div class="wps-ui-fcard__trio" :class="{ 'is-single': field.type === 'editor' }">

                                <div class="wps-ui-fcard__control">
                                    <span class="wps-ui-fcard__label">{{ trans_('field-icon') }}</span>
                                    <wps-ui-icon-picker compact v-model="field.icon" format="class" :placeholder="typeIcon( field.type )"></wps-ui-icon-picker>
                                </div>

                                <label class="wps-ui-fcard__control" v-if="field.type !== 'editor'">
                                    <span class="wps-ui-fcard__label">{{ trans_('field-prefix') }}</span>
                                    <input type="text" class="wps-ui-input" v-model="field.prefix">
                                    <small class="wps-ui-fcard__help">{{ trans_('field-prefix-help') }}</small>
                                </label>

                                <label class="wps-ui-fcard__control" v-if="field.type !== 'editor'">
                                    <span class="wps-ui-fcard__label">{{ trans_('field-suffix') }}</span>
                                    <input type="text" class="wps-ui-input" v-model="field.suffix">
                                    <small class="wps-ui-fcard__help">{{ trans_('field-suffix-help') }}</small>
                                </label>

                            </div>

                            <label class="wps-ui-fcard__control wps-ui-fcard__control--wide" v-if="field.type === 'url'">
                                <span class="wps-ui-fcard__label">{{ trans_('field-link-text') }}</span>
                                <input type="text" class="wps-ui-input" v-model="field.link_text">
                            </label>

                            <h3 class="wps-ui-fcard__group">{{ trans_('field-group-edit') }}</h3>

                            <!-- The date input of the browser shows no placeholder. -->
                            <label class="wps-ui-fcard__control" v-if="field.type !== 'date'">
                                <span class="wps-ui-fcard__label">{{ trans_('field-placeholder') }}</span>
                                <input type="text" class="wps-ui-input" v-model="field.placeholder">
                            </label>

                            <label class="wps-ui-fcard__control" :class="{ 'wps-ui-fcard__control--wide': field.type === 'date' }">
                                <span class="wps-ui-fcard__label">{{ trans_('field-help') }}</span>
                                <input type="text" class="wps-ui-input" v-model="field.help">
                            </label>

                            <!-- On narrow screens the preview sits here, not beside the list. -->
                            <div class="wps-ui-fcard__preview">
                                <h3 class="wps-ui-fcard__group">{{ trans_('field-preview') }}</h3>
                                <field-preview :field="field" :type-icon="typeIcon( field.type )" :sample-date="sampleDate"></field-preview>
                            </div>

                        </div>

                    </section>

                    <button type="button" class="wps-ui-fm__add" data-action="add-field-row" @click="add"><wps-ui-icon name="plus" :size="16"></wps-ui-icon>{{ trans_('add-field') }}</button>

                </div>

                <section class="wps-ui-box wps-ui-fm__archived" v-if="archivedFields.length">
                    <header class="wps-ui-fm__archived-head">
                        <h2 class="wps-ui-h3">{{ trans_('fields-archived') }}</h2>
                        <p>{{ trans_('fields-archived-help') }}</p>
                    </header>
                    <ul>
                        <li v-for="field in archivedFields" :key="field._uid">
                            <span class="wps-ui-tile wps-ui-fcard__tile" aria-hidden="true"><wps-ui-glyph :value="field.icon || typeIcon( field.type )"></wps-ui-glyph></span>
                            <span class="wps-ui-fm__archived-name">
                                <strong>{{ field.label }}</strong>
                                <code class="wps-ui-fcard__key">{{ field.key }}</code>
                                <span class="wps-ui-badge">{{ types[ field.type ] }}</span>
                            </span>
                            <span class="wps-ui-fm__archived-actions">
                                <wps-ui-button size="sm" icon="undo" data-action="restore-field" @click="restore( field )">{{ trans_('field-restore') }}</wps-ui-button>
                                <wps-ui-button size="sm" variant="danger" icon="trash" data-action="delete-field" @click="destroy( field )">{{ trans_('field-delete') }}</wps-ui-button>
                            </span>
                        </li>
                    </ul>
                </section>

                </template>

            </div>

            <!-- Beside the list: the preview of the field being edited, or how fields work when none is open. -->
            <aside class="wps-ui-fm-aside">
                <div class="wps-ui-box wps-ui-fm-aside__box wps-ui-fm-aside__preview" v-if="previewField">
                    <h2 class="wps-ui-fm-aside__title">{{ trans_('field-preview') }}</h2>
                    <field-preview :field="previewField" :type-icon="typeIcon( previewField.type )" :sample-date="sampleDate"></field-preview>
                </div>
                <div class="wps-ui-box wps-ui-fm-aside__box" v-else>
                    <h2 class="wps-ui-fm-aside__title">{{ trans_('fields-how-title') }}</h2>
                    <ol class="wps-ui-fm-aside__steps">
                        <li>
                            <span class="wps-ui-fm-aside__num">1</span>
                            <div><strong>{{ trans_('fields-how-1') }}</strong><p>{{ trans_('fields-how-1-text') }}</p></div>
                        </li>
                        <li>
                            <span class="wps-ui-fm-aside__num">2</span>
                            <div><strong>{{ trans_('fields-how-2') }}</strong><p>{{ trans_('fields-how-2-text') }}</p><a :href="getAdminURL() + 'post-new.php?post_type=wps-logos'">{{ trans_('fields-how-2-link') }}</a></div>
                        </li>
                        <li>
                            <span class="wps-ui-fm-aside__num">3</span>
                            <div><strong>{{ trans_('fields-how-3') }}</strong><p>{{ trans_('fields-how-3-text') }}</p><router-link to="/">{{ trans_('shortcodes') }}</router-link></div>
                        </li>
                    </ol>
                </div>
            </aside>

            </div>

        </wps-ui-page>

        <ai-assistant v-if="aiStarted" v-show="aiOpen" class="wps-ai--page" v-bind="aiProps" @close="closeAI"></ai-assistant>

        <!-- What an import file would do, before anything changes. -->
        <wps-ui-modal v-if="importReport" :title="trans_('fields-import-title')" :close-label="trans_('cancel')" @close="importReport = null">
            <p class="wps-ui-fm-import__lead">{{ trans_('fields-import-lead') }}</p>
            <ul class="wps-ui-fm-import">
                <li v-for="row in importReport" :key="row.id" :data-result="row.result">
                    <span class="wps-ui-tile wps-ui-fcard__tile" aria-hidden="true"><i :class="row.icon || typeIcon( row.type )"></i></span>
                    <strong>{{ row.label }}</strong>
                    <span class="wps-ui-badge" :class="{ 'wps-ui-badge--success': row.result === 'created' || row.result === 'restored', 'wps-ui-badge--warn': row.result === 'skipped' }">{{ importResultLabel( row ) }}</span>
                </li>
            </ul>
            <template #foot>
                <wps-ui-button @click="importReport = null">{{ trans_('cancel') }}</wps-ui-button>
                <wps-ui-button variant="primary" data-action="confirm-import-fields" :disabled="! importChanges" @click="confirmImport">{{ trans_('fields-import-confirm') }}</wps-ui-button>
            </template>
        </wps-ui-modal>

        <div class="wps-ui-savebar" v-if="available">
            <div class="wps-ui-savebar__inner">
                <span class="wps-ui-savebar__state" :class="{ 'is-dirty': dirty }" aria-live="polite">{{ dirty ? trans_('fields-unsaved') : '' }}</span>
                <wps-ui-button variant="primary" :disabled="saving" data-action="save-fields" @click="save">{{ trans_('save-fields') }}</wps-ui-button>
            </div>
        </div>

        <div class="wps-ui-busy" aria-hidden="true"><span class="wps-ui-spinner"></span></div>

    </div>
</template>

<script>

import FieldPreview from '../pages-parts/field-preview.vue';
import aiPage from '@core/admin/includes/ai-page';

const TYPE_ICONS = {
    text: 'wps:info',
    editor: 'wps:text-align-left',
    number: 'wps:hash',
    email: 'wps:envelope',
    phone: 'wps:phone',
    url: 'wps:link',
    date: 'wps:calendar-dots',
    select: 'wps:list',
};

let uid = 0;

export default {

    mixins: [ aiPage ],

    components: { 'field-preview': FieldPreview },

    data: () => ({
        aiScope: 'fields',
        previewUid: 0,
        sampleDate: '',
        loaded: false,
        saving: false,
        fields: [],
        types: {},
        metaPrefix: '_wps_logo_',
        copied: null,
        available: true,
        savedSnapshot: '',
        // An import file waiting for a yes: its fields, and what would happen to each.
        importFields: null,
        importReport: null,
    }),

    computed: {

        // The types for the Type dropdown, with their icons.
        typeOptions() {
            return Object.keys( this.types ).map( ( type ) => ( {
                value: type,
                label: this.types[ type ],
                iconClass: TYPE_ICONS[ type ] || TYPE_ICONS.text,
            } ) );
        },

        upgradeUrl() {
            return this.showUpgrade() ? this.getAdminURL() + 'edit.php?post_type=wps-logos&page=wps-logo-pricing' : '';
        },

        // Saved fields in use: what an export holds.
        savedCount() {
            return JSON.parse( this.savedSnapshot || '[]' ).filter( field => field.status !== 'archived' ).length;
        },

        // Whether the import file adds or restores anything.
        importChanges() {
            return ( this.importReport || [] ).some( row => row.result === 'created' || row.result === 'restored' );
        },

        // The open field that was touched last.
        previewField() {
            const open = this.activeFields.filter( field => field._open );
            return open.find( field => field._uid === this.previewUid ) || open[ open.length - 1 ] || null;
        },

        activeFields() {
            return this.fields.filter( field => field.status !== 'archived' );
        },

        archivedFields() {
            return this.fields.filter( field => field.status === 'archived' );
        },

        payload() {
            return this.fields.map( field => ({
                key: field.key,
                label: field.label,
                type: field.type,
                icon: field.icon,
                placeholder: field.placeholder,
                help: field.help,
                prefix: field.prefix,
                suffix: field.suffix,
                link_text: field.link_text,
                options: ( field.options_text || '' ).split( /\r?\n/ ).map( option => option.trim() ).filter( Boolean ),
                status: field.status,
            }) );
        },

        dirty() {
            return this.loaded && JSON.stringify( this.payload ) !== this.savedSnapshot;
        },

    },

    mounted() {
        this.load();
        this.copyToClipboard();
        window.addEventListener( 'beforeunload', this.warnUnsaved );
    },

    beforeUnmount() {
        window.removeEventListener( 'beforeunload', this.warnUnsaved );
    },

    methods: {

        load() {
            this.showLoader();
            this.ajax({ data: { route: 'get_fields' } }).then( res => {
                this.hideLoader();
                this.apply( res.data );
            }).fail( res => {
                this.hideLoader();
                this.notifyError( res );
            });
        },

        apply( data ) {
            this.types = data.types || {};
            this.available = data.available !== false;
            this.metaPrefix = data.meta_prefix || '_wps_logo_';
            this.sampleDate = data.sample_date || '';
            this.fields = ( data.fields || [] ).map( field => this.toEditable( field ) );
            this.savedSnapshot = JSON.stringify( this.payload );
            this.loaded = true;
        },

        // AI assistant (includes/ai-page.js).
        getAIState() {
            return { fields: this.payload.map( ( field, index ) => Object.assign( { uid: this.fields[ index ]._uid }, field ) ) };
        },

        previewAIChanges( items ) {
            const snapshot = {};
            items.forEach( item => {
                if ( ! item.field ) return;
                const at = this.fields.findIndex( field => item.uid && field._uid === item.uid );
                const next = this.toEditable( item.field );

                if ( at === -1 ) {
                    // A new field gets its key when it is saved, like one added by hand.
                    next.key = '';
                    if ( item.uid ) next._uid = item.uid;
                    item.uid = next._uid;
                    this.fields.push( next );
                    snapshot[ item.key ] = { uid: item.uid, field: null };
                    return;
                }

                const now = this.fields[ at ];
                snapshot[ item.key ] = { uid: item.uid, field: this.nonReactive( now ) };
                this.fields.splice( at, 1, Object.assign( next, { key: now.key, _uid: now._uid, _open: now._open } ) );
            } );
            return snapshot;
        },

        restoreAIValues( snapshot ) {
            Object.values( snapshot ).forEach( saved => {
                const at = this.fields.findIndex( field => field._uid === saved.uid );
                if ( at === -1 ) return;
                if ( saved.field ) this.fields.splice( at, 1, saved.field );
                else this.fields.splice( at, 1 );
            } );
        },

        aiPayload() {
            if ( this.labelsMissing() ) return null;
            return { fields: this.payload };
        },

        aiDirty() {
            return this.dirty;
        },

        onAIData( data ) {
            this.apply( data );
        },

        labelsMissing() {
            if ( ! this.activeFields.some( field => ! field.label ) ) return false;
            this.notify({ type: 'warning', message: this.trans_('field-label-required') });
            return true;
        },

        toEditable( field ) {
            return Object.assign( {
                key: '', label: '', type: 'text', icon: '', placeholder: '', help: '',
                prefix: '', suffix: '', link_text: '', status: 'active',
            }, field, {
                _uid: ++uid,
                _open: false,
                options_text: ( field.options || [] ).join( '\n' ),
            } );
        },

        typeIcon( type ) {
            return TYPE_ICONS[ type ] || TYPE_ICONS.text;
        },

        metaKey( field ) {
            return ( this.metaPrefix || '_wps_logo_' ) + field.key;
        },

        phpCode( field ) {
            return `get_post_meta( get_the_ID(), '${ this.metaKey( field ) }', true )`;
        },

        markCopied( field ) {
            this.copied = field._uid;
            clearTimeout( this._copiedTimer );
            this._copiedTimer = setTimeout( () => { this.copied = null; }, 2000 );
        },

        toggle( field ) {
            field._open = ! field._open;
            if ( field._open ) this.previewUid = field._uid;
        },

        add() {
            const field = this.toEditable( {} );
            field._open = true;
            this.previewUid = field._uid;
            this.fields.push( field );
        },

        move( field, step ) {
            const active = this.activeFields;
            const target = active[ active.indexOf( field ) + step ];
            if ( ! target ) return;
            const from = this.fields.indexOf( field );
            const to = this.fields.indexOf( target );
            this.fields.splice( from, 1 );
            this.fields.splice( to, 0, field );
        },

        archive( field ) {
            // A field never saved has no values: drop it.
            if ( ! field.key ) {
                this.fields.splice( this.fields.indexOf( field ), 1 );
                return;
            }
            this.$confirm({
                title: field.label,
                message: this.trans_('field-remove-confirm'),
                button: { no: this.trans_('cancel'), yes: this.trans_('field-remove') },
                callback: confirm => {
                    if ( confirm ) field.status = 'archived';
                }
            });
        },

        restore( field ) {
            field.status = 'active';
        },

        // Gone for good: the definition and every saved value. Other unsaved changes stay.
        destroy( field ) {
            this.$confirm({
                title: field.label,
                message: this.trans_('field-delete-confirm'),
                button: { no: this.trans_('cancel'), yes: this.trans_('field-delete') },
                callback: confirm => {
                    if ( ! confirm ) return;
                    this.showLoader();
                    this.ajax({ data: { route: 'delete_field', key: field.key } }).then( res => {
                        this.hideLoader();
                        this.fields.splice( this.fields.indexOf( field ), 1 );
                        const saved = JSON.parse( this.savedSnapshot || '[]' ).filter( item => item.key !== field.key );
                        this.savedSnapshot = JSON.stringify( saved );
                        this.notify({ type: 'success', message: res.data.message });
                    }).fail( res => {
                        this.hideLoader();
                        this.notifyError( res );
                    });
                }
            });
        },

        save() {

            if ( this.labelsMissing() ) return;

            this.saving = true;
            this.showLoader();

            this.ajax({ data: { route: 'save_fields', fields: JSON.stringify( this.payload ) } }).then( res => {
                this.saving = false;
                this.hideLoader();
                this.apply( res.data );
                this.notify({ type: 'success', message: res.data.message });
            }).fail( res => {
                this.saving = false;
                this.hideLoader();
                this.notifyError( res );
            });
        },

        exportFields() {
            this.showLoader();
            this.ajax({ data: { route: 'export_fields' } }).then( res => {
                this.hideLoader();
                const blob = new Blob( [ JSON.stringify( res.data, null, 2 ) + '\n' ], { type: 'application/json' } );
                const link = document.createElement( 'a' );
                link.href = URL.createObjectURL( blob );
                link.download = 'wps-logo-fields.json';
                document.body.appendChild( link );
                link.click();
                link.remove();
                setTimeout( () => URL.revokeObjectURL( link.href ), 1000 );
            }).fail( res => {
                this.hideLoader();
                this.notifyError( res );
            });
        },

        // An import reloads the list, so unsaved edits are saved first.
        pickImportFile() {
            if ( this.dirty ) {
                this.notify({ type: 'warning', message: this.trans_('fields-import-save-first') });
                return;
            }
            this.$refs.importFile.click();
        },

        onImportFile( event ) {
            const file = event.target.files && event.target.files[ 0 ];
            event.target.value = '';
            if ( ! file ) return;
            const reader = new FileReader();
            reader.onload = () => {
                let data = null;
                try { data = JSON.parse( String( reader.result ) ); } catch ( error ) { data = null; }
                const fields = data && Array.isArray( data.fields ) ? data.fields : ( Array.isArray( data ) ? data : null );
                if ( ! fields || ! fields.length ) {
                    this.notify({ type: 'warning', message: this.trans_('fields-import-bad-file') });
                    return;
                }
                this.importFields = fields;
                this.sendImport( true );
            };
            reader.readAsText( file );
        },

        // dryRun: only ask what would happen, and show it.
        sendImport( dryRun ) {
            this.showLoader();
            this.ajax({ data: { route: 'import_fields', fields: JSON.stringify( this.importFields ), dry_run: dryRun ? 1 : 0 } }).then( res => {
                this.hideLoader();
                if ( dryRun ) {
                    this.importReport = res.data.report || [];
                    return;
                }
                this.importReport = null;
                this.importFields = null;
                this.apply( res.data );
                this.notify({ type: 'success', message: res.data.message });
            }).fail( res => {
                this.hideLoader();
                this.importReport = null;
                this.notifyError( res );
            });
        },

        confirmImport() {
            this.sendImport( false );
        },

        importResultLabel( row ) {
            if ( row.result === 'created' ) return this.trans_('fields-import-created');
            if ( row.result === 'restored' ) return this.trans_('fields-import-restored');
            if ( row.result === 'matched' ) return this.trans_('fields-import-matched');
            return this.trans_('fields-import-skipped');
        },

        warnUnsaved( event ) {
            if ( ! this.dirty ) return;
            event.preventDefault();
            event.returnValue = '';
        },

    },

    beforeRouteLeave( to, from, next ) {
        if ( ! this.dirty ) return next();
        this.$confirm( {
            title: this.trans_('unsaved-title'),
            message: this.trans_('fields-unsaved'),
            button: { no: this.trans_('cancel'), yes: this.trans_('unsaved-leave') },
            callback: confirm => next( confirm ? undefined : false ),
        } );
    },

}
</script>
