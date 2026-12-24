<template>
    <div class="wps-history" @keydown.esc="$emit('close')">

        <vue-confirm-dialog></vue-confirm-dialog>

        <div class="wps-history--backdrop" @click="$emit('close')"></div>

        <div class="wps-history--panel" role="dialog" aria-modal="true" :aria-label="trans_('history-title')" tabindex="-1">

            <div class="wps-history--header d-flex align-items-center justify-content-between">
                <h2>{{ trans_('history-title') }}</h2>
                <button type="button" class="wps-ui-iconbtn wps-history--close" :aria-label="trans_('close')" @click="$emit('close')"><wps-ui-icon name="close" :size="18"></wps-ui-icon></button>
            </div>

            <div class="wps-history--body d-flex">

                <div class="wps-history--list">

                    <p v-if="loading && ! revisions.length" class="wps-history--note">{{ trans_('history-loading') }}</p>
                    <p v-else-if="! revisions.length" class="wps-history--note">{{ trans_('history-empty') }}</p>

                    <ul v-else>
                        <li v-for="(revision, index) in revisions" :key="revision.id">
                            <button
                                type="button"
                                :class="['wps-history--item', selectedID == revision.id ? 'wps-history--item-active' : '']"
                                @click="select(revision.id)"
                            >
                                <span class="wps-history--item-top d-flex align-items-center justify-content-between">
                                    <span :class="['wps-history--badge', 'wps-history--badge-' + revision.source]">{{ sourceLabel(revision.source) }}</span>
                                    <span v-if="index === 0" class="wps-history--current">{{ trans_('history-current') }}</span>
                                </span>
                                <span class="wps-history--item-when" :title="revision.date">{{ revision.ago }}</span>
                                <span class="wps-history--item-meta">{{ itemMeta(revision) }}</span>
                            </button>
                        </li>
                    </ul>

                    <p v-if="revisions.length" class="wps-history--note wps-history--limit">{{ sprintf( trans_('history-limit'), limit ) }}</p>

                </div>

                <div class="wps-history--details flex-fill">

                    <template v-if="detail">

                        <div class="wps-history--details-head d-flex align-items-start justify-content-between">
                            <div>
                                <h3>{{ sourceLabel(detail.revision.source) }} <span>· {{ detail.revision.date }}</span></h3>
                                <p class="wps-history--note">{{ detailNote }}</p>
                            </div>
                            <button
                                type="button"
                                class="wps-ui-btn wps-ui-btn--primary wps-history--restore"
                                :disabled="isCurrent || restoring"
                                @click="confirmRestore"
                            >{{ isCurrent ? trans_('history-is-current') : trans_('history-restore') }}</button>
                        </div>

                        <p v-if="! detail.previous" class="wps-history--note">{{ trans_('history-first') }}</p>
                        <p v-else-if="! changes.length" class="wps-history--note">{{ trans_('history-no-visible-changes') }}</p>

                        <table v-else class="wps-history--changes">
                            <thead>
                                <tr>
                                    <th>{{ trans_('history-setting') }}</th>
                                    <th>{{ trans_('history-before') }}</th>
                                    <th>{{ trans_('history-after') }}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <template v-for="group in changeGroups" :key="group.section">
                                    <tr class="wps-history--group" v-if="group.label">
                                        <td colspan="3">{{ group.label }}</td>
                                    </tr>
                                    <tr v-for="change in group.changes" :key="change.name">
                                        <td class="wps-history--label">{{ change.label }}</td>
                                        <td><span v-if="change.beforeColor" class="wps-history--swatch" :style="{ background: change.beforeColor }"></span>{{ change.before }}</td>
                                        <td><span v-if="change.afterColor" class="wps-history--swatch" :style="{ background: change.afterColor }"></span>{{ change.after }}</td>
                                    </tr>
                                </template>
                            </tbody>
                        </table>

                    </template>

                    <p v-else-if="detailLoading" class="wps-history--note">{{ trans_('history-loading') }}</p>
                    <p v-else-if="revisions.length" class="wps-history--note">{{ trans_('history-pick') }}</p>

                </div>

            </div>

        </div>

    </div>
</template>

<script>

import settingsDiff from '@core/admin/includes/settings-diff';

const SOURCE_STRINGS = {
    baseline: 'history-source-baseline',
    create: 'history-source-create',
    manual: 'history-source-manual',
    clone: 'history-source-clone',
    import: 'history-source-import',
    restore: 'history-source-restore',
    migration: 'history-source-migration',
    ai: 'history-source-ai',
};

export default {

    mixins: [ settingsDiff ],

    props: {
        shortcodeId: {
            type: [ String, Number ],
            required: true,
        },
        // Changes after every save of the editor, so the list reloads.
        refreshKey: {
            type: Number,
            default: 0,
        },
    },

    emits: [ 'close', 'restored' ],

    data() {
        return {
            revisions: [],
            limit: 0,
            loading: false,
            selectedID: null,
            detail: null,
            detailLoading: false,
            restoring: false,
            fields: this.getShortcodeFields() || {},
        };
    },

    mounted() {
        this.load();
    },

    watch: {
        refreshKey() {
            this.load();
        },
    },

    computed: {

        isCurrent() {
            return !! ( this.detail && this.revisions.length && this.revisions[0].id == this.detail.revision.id );
        },

        detailNote() {
            if ( ! this.detail ) return '';
            const revision = this.detail.revision;
            const parts = [];
            if ( revision.user ) parts.push( this.sprintf( this.trans_('history-by'), revision.user ) );
            if ( ( revision.source === 'migration' || revision.source === 'ai' ) && revision.summary ) parts.push( revision.summary );
            if ( revision.source === 'restore' ) parts.push( this.restoredNote( revision ) );
            return parts.join( ' · ' );
        },

        changes() {
            if ( ! this.detail || ! this.detail.previous ) return [];

            const before = this.detail.previous_settings || {};
            const after = this.detail.settings || {};
            const names = Array.from( new Set( Object.keys( before ).concat( Object.keys( after ) ) ) );
            const changes = [];

            names.forEach( name => {
                const field = this.fields[ name ];
                if ( ! field || field.type === 'section' ) return;

                if ( this.signature( before[ name ] ) === this.signature( after[ name ] ) ) return;

                changes.push( {
                    name,
                    section: field.section || '',
                    label: this.fieldLabel( field ),
                    before: this.formatValue( field, before[ name ] ),
                    after: this.formatValue( field, after[ name ] ),
                    beforeColor: this.colorOf( field, before[ name ] ),
                    afterColor: this.colorOf( field, after[ name ] ),
                } );
            } );

            return changes;
        },

        changeGroups() {
            const groups = [];
            this.changes.forEach( change => {
                let group = groups.find( item => item.section === change.section );
                if ( ! group ) {
                    const section = this.fields[ change.section ];
                    group = { section: change.section, label: section ? this.plain( section.label ) : '', changes: [] };
                    groups.push( group );
                }
                group.changes.push( change );
            } );
            return groups;
        },

    },

    methods: {

        load() {
            this.loading = true;

            return this.ajax( { data: { route: 'get_shortcode_revisions', id: this.shortcodeId } } ).then( ( { data } ) => {
                this.revisions = ( data && data.revisions ) || [];
                this.limit = ( data && data.limit ) || 0;

                const stillListed = this.revisions.some( revision => revision.id == this.selectedID );
                if ( this.revisions.length && ( ! stillListed || this.revisions[0].id != this.selectedID ) ) {
                    this.select( this.revisions[0].id );
                }
            } ).fail( this.notifyError ).always( () => {
                this.loading = false;
            } );
        },

        select( revisionID ) {
            this.selectedID = revisionID;
            this.detailLoading = true;

            return this.ajax( { data: { route: 'get_shortcode_revision', revision_id: revisionID } } ).then( ( { data } ) => {
                if ( this.selectedID != revisionID ) return;
                this.detail = data;
            } ).fail( this.notifyError ).always( () => {
                this.detailLoading = false;
            } );
        },

        confirmRestore() {
            if ( ! this.detail || this.isCurrent ) return;

            const revision = this.detail.revision;

            this.$confirm( {
                title: this.trans_('are-you-sure'),
                // The dialog renders its message as HTML.
                message: this.escapeHTML( this.sprintf( this.trans_('history-restore-confirm'), revision.date ) ),
                button: {
                    no: this.trans_('cancel'),
                    yes: this.trans_('history-restore'),
                },
                callback: confirm => {
                    if ( confirm ) this.restore( revision.id );
                },
            } );
        },

        restore( revisionID ) {
            this.restoring = true;
            this.showLoader();

            return this.ajax( { data: { route: 'restore_shortcode_revision', revision_id: revisionID } } ).then( ( { data } ) => {
                this.hideLoader();
                if ( data && data.message ) this.notify( { type: 'success', message: data.message } );
                if ( data && data.data ) this.$emit( 'restored', data.data );
                return this.load();
            } ).fail( res => {
                this.hideLoader();
                this.notifyError( res );
            } ).always( () => {
                this.restoring = false;
            } );
        },

        sourceLabel( source ) {
            return this.trans_( SOURCE_STRINGS[ source ] || 'history-source-manual' );
        },

        itemMeta( revision ) {
            if ( revision.source === 'restore' ) return this.restoredNote( revision );
            if ( ( revision.source === 'migration' || revision.source === 'ai' ) && revision.summary ) return revision.summary;
            if ( revision.change_count ) return this.sprintf( this.trans_('history-changes'), revision.change_count );
            return revision.user || '';
        },

        restoredNote( revision ) {
            const from = this.revisions.find( item => item.id == revision.restored_from );
            return from ? this.sprintf( this.trans_('history-restored-from'), from.date ) : this.trans_('history-restored-older');
        },

    },

}
</script>
