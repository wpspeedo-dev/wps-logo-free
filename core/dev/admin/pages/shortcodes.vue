<template>
    <div class="wps-ui-list wps-ui-list--shortcodes">

        <ui-header></ui-header>

        <vue-confirm-dialog></vue-confirm-dialog>

        <wps-ui-page :title="trans_('shortcodes')" :lead="trans_('ui-shortcodes-lead')">

            <template #actions>
                <wps-ui-button variant="primary" icon="plus" @click="createShortcodeModalInit">{{ trans_('create-shortcode') }}</wps-ui-button>
            </template>

            <div class="wps-ui-toolbar" v-if="hasAnyShortcode">
                <wps-ui-search v-model="search" :placeholder="trans_('search-shortcode-hint')" :clear-label="trans_('clear-search')"></wps-ui-search>
                <span class="wps-ui-toolbar__space"></span>
                <wps-ui-dropdown data-name="shortcodes-sort-options" icon="sort-desc" v-model="sortBy" :options="sortOptions" :label="trans_('ui-sort-by')"></wps-ui-dropdown>
                <wps-ui-dropdown data-name="shortcodes-pagi-options" icon="list" v-model="perPage" :options="perPageOptions" :label="trans_('ui-per-page')" hide-title></wps-ui-dropdown>
            </div>

            <div class="wps-ui-note wps-ui-note--danger wps-ui-list__note" v-if="usageError">
                <span>{{ trans_('usage-failed') }}</span>
                <button type="button" class="wps-ui-linkbtn" @click="retryUsage">{{ trans_('usage-retry') }}</button>
            </div>
            <div class="wps-ui-note wps-ui-list__note" v-else-if="showUsageNote">
                <span>{{ trans_('usage-partial') }}</span>
                <button v-if="usageGaveUp" type="button" class="wps-ui-linkbtn" @click="retryUsage">{{ trans_('usage-retry') }}</button>
            </div>

            <div class="wps-ui-bulk" v-if="selectedIds.length" role="region" :aria-label="trans_('bulk-actions')">
                <strong>{{ sprintf( trans_('selected-count'), selectedIds.length ) }}</strong>
                <button type="button" class="wps-ui-linkbtn" v-if="canSelectAllResults" @click="selectAllResults">{{ sprintf( trans_('select-all-results'), shortcodes.length ) }}</button>
                <span class="wps-ui-bulk__space"></span>
                <wps-ui-button @click="clearSelection">{{ trans_('clear-selection') }}</wps-ui-button>
                <wps-ui-button variant="danger-fill" icon="trash" @click="bulkDelete">{{ trans_('delete-selected') }}</wps-ui-button>
            </div>

            <div class="wps-ui-tablebox" v-if="hasAnyShortcode">
                <table class="wps-ui-table wps-ui-table--shortcodes">
                    <thead>
                        <tr>
                            <th class="wps-ui-col-check">
                                <input type="checkbox" class="wps-ui-check" ref="checkAll"
                                    :checked="pageAllSelected"
                                    :disabled="! paginatedShortcodes.length"
                                    :aria-label="trans_('select-all-page')"
                                    @change="togglePage( $event.target.checked )">
                            </th>
                            <th>{{ trans_('type') }}</th>
                            <th>{{ trans_('name') }}</th>
                            <th>{{ trans_('used-on') }}</th>
                            <th>{{ trans_('shortcode') }}</th>
                            <th>{{ trans_('php-code') }}</th>
                            <th class="wps-ui-col-menu"><span class="screen-reader-text">{{ trans_('actions') }}</span></th>
                        </tr>
                    </thead>

                    <tbody>

                        <template v-if="paginatedShortcodes.length">

                            <tr v-for="( shortcode, rowIndex ) in paginatedShortcodes" :key="shortcode.id" :class="{ 'is-new': shortcode.cloned, 'is-selected': isSelected( shortcode ), 'is-link': true }" @click="openRow( shortcode, $event )">
                                <td class="wps-ui-col-check">
                                    <input type="checkbox" class="wps-ui-check"
                                        :checked="isSelected( shortcode )"
                                        :aria-label="sprintf( trans_('select-shortcode'), shortcode.name )"
                                        @click="toggleRow( shortcode, rowIndex, $event )">
                                </td>
                                <td>
                                    <span class="wps-ui-list__type">
                                        <span class="wps-ui-tile"><wps-ui-icon :name="typeIcon( shortcode )" :size="16"></wps-ui-icon></span>
                                        <span>{{ typeLabel( shortcode ) }}</span>
                                    </span>
                                </td>
                                <td>
                                    <router-link class="wps-ui-list__name" :to='"/shortcode/"+shortcode.id'>{{shortcode.name}}</router-link>
                                    <span class="wps-ui-list__id">#{{ shortcode.id }}</span>
                                </td>
                                <td>
                                    <div v-if="usageCell(shortcode) === 'loading'" class="wps-ui-list__muted">{{ trans_('checking-pages') }}</div>
                                    <div v-else-if="usageCell(shortcode) === 'error'" class="wps-ui-list__muted wps-ui-list__muted--danger">{{ trans_('usage-failed') }}</div>
                                    <div v-else-if="usageCell(shortcode) === 'empty'" class="wps-ui-list__muted">{{ trans_('not-used') }}</div>
                                    <shortcode-usage-cell v-else :row="usageRow(shortcode)"></shortcode-usage-cell>
                                </td>
                                <td>
                                    <div class="wps-ui-copy" :class="{ 'is-copied': shortcode.copied }">
                                        <input type="text" readonly class="wps-code-input-v2" :value="getShortcodeCode( shortcode.id )" :aria-label="trans_('shortcode')" @focus="$event.target.select()">
                                        <button type="button" class="wps-copy-holder-v2" v-text="shortcode.copied ? trans_('copied') : trans_('copy')" @click.prevent="copyShortcodeCode(shortcode)"></button>
                                    </div>
                                </td>
                                <td>
                                    <div class="wps-ui-copy" :class="{ 'is-copied': shortcode.php_copied }">
                                        <input type="text" readonly class="wps-code-input-v2" :value="getShortcodePhpCode( shortcode.id )" :aria-label="trans_('php-code')" @focus="$event.target.select()">
                                        <button type="button" class="wps-copy-holder-v2" v-text="shortcode.php_copied ? trans_('copied') : trans_('copy')" @click.prevent="copyShortcodeCode(shortcode, 'php')"></button>
                                    </div>
                                </td>
                                <td class="wps-ui-col-menu">
                                    <wps-ui-menu fixed>
                                        <template #trigger="{ open }">
                                            <button type="button" class="wps-ui-iconbtn" :class="{ 'is-active': open }" aria-haspopup="menu" :aria-expanded="open ? 'true' : 'false'" :aria-label="sprintf( trans_('actions-for'), shortcode.name )"><wps-ui-icon name="more" :size="18"></wps-ui-icon></button>
                                        </template>
                                        <button type="button" class="wps-ui-menu__item" role="menuitem" @click="renameShortcodeModalInit(shortcode)"><wps-ui-icon name="edit" :size="15"></wps-ui-icon>{{ trans_('rename') }}</button>
                                        <router-link class="wps-ui-menu__item" role="menuitem" :to='"/shortcode/"+shortcode.id'><wps-ui-icon name="tab-advance" :size="15"></wps-ui-icon>{{ trans_('edit') }}</router-link>
                                        <button type="button" class="wps-ui-menu__item" role="menuitem" @click="cloneShortcode(shortcode)"><wps-ui-icon name="copy" :size="15"></wps-ui-icon>{{ trans_('clone') }}</button>
                                        <button type="button" class="wps-ui-menu__item wps-ui-menu__item--danger" role="menuitem" @click="deleteShortcode(shortcode)"><wps-ui-icon name="trash" :size="15"></wps-ui-icon>{{ trans_('delete') }}</button>
                                    </wps-ui-menu>
                                </td>
                            </tr>

                        </template>

                        <template v-else>

                            <tr class="wps-ui-table__empty">
                                <td colspan="7">
                                    <wps-ui-empty icon="search" :title="sprintf( trans_('no-shortcode-match'), search )">
                                        <wps-ui-button @click="search = ''">{{ trans_('clear-search') }}</wps-ui-button>
                                    </wps-ui-empty>
                                </td>
                            </tr>

                        </template>

                    </tbody>
                </table>
            </div>

            <div class="wps-ui-box" v-else-if="loaded">
                <wps-ui-empty icon="layout-grid" :title="trans_('no-shortcode-yet')" :text="trans_('no-shortcode-yet-desc')">
                    <wps-ui-button variant="primary" icon="plus" @click="createShortcodeModalInit">{{ trans_('create-first-shortcode') }}</wps-ui-button>
                </wps-ui-empty>
            </div>

            <div class="wps-ui-list__foot" v-if="shortcodes.length > 0">
                <div class="wps-ui-list__muted">{{ sprintf( trans_('showing-range'), rangeStart, rangeEnd, shortcodes.length ) }}</div>

                <div class="wps-ui-pager" v-if="totalPages > 1">
                    <button type="button" @click="goToPage(currentPage - 1)" :disabled="currentPage === 1" :aria-label="trans_('previous-page')"><wps-ui-icon name="chevron-left" :size="16"></wps-ui-icon></button>
                    <template v-for="item in pageItems" :key="item">
                        <span v-if="typeof item === 'string'" class="wps-ui-pager__gap" aria-hidden="true">&hellip;</span>
                        <button
                            v-else
                            type="button"
                            @click="goToPage(item)"
                            :class="{ 'is-on': item === currentPage }"
                            :aria-current="item === currentPage ? 'page' : null"
                        >{{ item }}</button>
                    </template>
                    <button type="button" @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages" :aria-label="trans_('next-page')"><wps-ui-icon name="chevron-right" :size="16"></wps-ui-icon></button>
                    <label class="wps-ui-pager__jump" v-if="totalPages > 7">
                        <span>{{ trans_('go-to-page') }}</span>
                        <input
                            type="number"
                            min="1"
                            :max="totalPages"
                            :value="currentPage"
                            @keydown.enter.prevent="jumpToPage($event)"
                            @change="jumpToPage($event)"
                        >
                    </label>
                </div>
            </div>

        </wps-ui-page>

        <create-shortcode-modal v-if="createShortcodeModal" @close="createShortcodeModal = false"></create-shortcode-modal>

        <wps-ui-modal v-if="renameShortcodeModal" size="sm" :title="trans_('rename-shortcode')" :close-label="trans_('close')" @close="renameShortcodeModal = false">
            <input ref="renameName" class="wps-ui-input" type="text" data-wps-ui-autofocus :placeholder="trans_('shortcode-name')" :aria-label="trans_('shortcode-name')" v-model="shortcodeName" @keydown.enter.prevent="renameShortcode">
            <div class="wps-ui-list__error" v-if="shortcodeError" role="alert">{{ shortcodeError }}</div>
            <template #foot>
                <wps-ui-button @click="renameShortcodeModal = false">{{ trans_('cancel') }}</wps-ui-button>
                <wps-ui-button variant="primary" @click="renameShortcode">{{ trans_('rename-shortcode') }}</wps-ui-button>
            </template>
        </wps-ui-modal>

        <div class="wps-ui-busy" aria-hidden="true"><span class="wps-ui-spinner"></span></div>

    </div>
</template>

<script>

import { mapActions, mapState } from 'pinia';
import { useShortcodeStore } from '@plugin/admin/store';
import utils from '@plugin/admin/includes/utils';
import ShortcodeUsageCell from '@core/admin/parts/shortcode-usage-cell.vue';
import CreateShortcodeModal from '@core/admin/parts/create-shortcode-modal.vue';
import { displayTypeIcon, displayTypeLabel } from '@plugin/admin/includes/ui-variants';

const PREFS_KEY = utils.getStorageKey( 'shortcodes_list' );

function readPrefs() {
    try {
        const prefs = JSON.parse( window.localStorage.getItem( PREFS_KEY ) || '{}' );
        return prefs && typeof prefs === 'object' ? prefs : {};
    } catch {
        return {};
    }
}

function escapeHtml( text ) {
    return String( text == null ? '' : text ).replace( /[&<>"']/g, ch => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } )[ ch ] );
}

function timeOf( value ) {
    const time = value ? Date.parse( String( value ).replace( ' ', 'T' ) ) : NaN;
    return isNaN( time ) ? 0 : time;
}

export default {

    components: { ShortcodeUsageCell, CreateShortcodeModal },

    data() {
        const prefs = readPrefs();
        const perPageValues = [ 20, 50, 100 ];
        const sortValues = [ 'newest', 'oldest', 'updated', 'name-asc', 'name-desc' ];

        return {
            search: '',
            currentPage: 1,
            perPage: perPageValues.includes( prefs.perPage ) ? prefs.perPage : 20,
            perPageOptions: perPageValues.map( value => ( { value, label: this.sprintf( this.trans_('per-page-items'), value ) } ) ),

            sortBy: sortValues.includes( prefs.sortBy ) ? prefs.sortBy : 'newest',
            sortOptions: [
                { value: 'newest', label: this.trans_('sort-newest') },
                { value: 'oldest', label: this.trans_('sort-oldest') },
                { value: 'updated', label: this.trans_('sort-updated') },
                { value: 'name-asc', label: this.trans_('sort-name-asc') },
                { value: 'name-desc', label: this.trans_('sort-name-desc') },
            ],

            selectedIds: [],
            lastClickedIndex: null,
            loaded: false,

            createShortcodeModal: false,
            renameShortcodeModal: false,

            shortcodeName: '',
            shortcodeError: '',

            usage: {},
            usageDone: false,
            usagePartial: false,
            usageError: false,
            usageGaveUp: false,
            usagePolls: 0,

        }
    },

    async mounted() {

        this.copyToClipboard();

        try {
            await this.$sync();
        } finally {
            this.loaded = true;
        }

    },

    computed: {

        ...mapState( useShortcodeStore, { $shortcodes: 'filtered', $allShortcodes: 'list' } ),

        hasAnyShortcode() {
            return !! ( this.$allShortcodes && this.$allShortcodes.length );
        },

        shortcodes() {
            const list = this.$shortcodes( this.search ).map( shortcode => {
                shortcode.cloned = false;
                shortcode.copied = false;
                shortcode.php_copied = false;
                return shortcode;
            });

            const byName = ( a, b ) => String( a.name || '' ).localeCompare( String( b.name || '' ), undefined, { numeric: true, sensitivity: 'base' } );
            const byId = ( a, b ) => Number( a.id ) - Number( b.id );

            switch ( this.sortBy ) {
                case 'oldest':
                    return list.sort( ( a, b ) => ( timeOf( a.created_at ) - timeOf( b.created_at ) ) || byId( a, b ) );
                case 'updated':
                    return list.sort( ( a, b ) => ( timeOf( b.updated_at ) - timeOf( a.updated_at ) ) || byId( b, a ) );
                case 'name-asc':
                    return list.sort( byName );
                case 'name-desc':
                    return list.sort( ( a, b ) => byName( b, a ) );
                default:
                    return list.sort( ( a, b ) => ( timeOf( b.created_at ) - timeOf( a.created_at ) ) || byId( b, a ) );
            }
        },

        paginatedShortcodes() {
            const start = (this.currentPage - 1) * this.perPage;
            return this.shortcodes.slice(start, start + this.perPage);
        },

        totalPages() {
            return Math.max( 1, Math.ceil(this.shortcodes.length / this.perPage) );
        },

        // The page numbers to show: the first, the last and two on each side
        // of the current one, with a gap where pages are left out, so 25 pages
        // read 1 … 4 5 6 7 8 … 25 and not 25 buttons in a row.
        pageItems() {
            const total = this.totalPages;
            if ( total <= 7 ) return Array.from( { length: total }, ( v, i ) => i + 1 );

            let from = Math.max( 2, this.currentPage - 2 );
            let to = Math.min( total - 1, this.currentPage + 2 );
            if ( this.currentPage <= 4 ) to = 5;
            if ( this.currentPage >= total - 3 ) from = total - 4;

            const items = [ 1 ];
            if ( from > 2 ) items.push( 'gap-start' );
            for ( let page = from; page <= to; page++ ) items.push( page );
            if ( to < total - 1 ) items.push( 'gap-end' );
            items.push( total );
            return items;
        },

        rangeStart() {
            return this.shortcodes.length ? ( this.currentPage - 1 ) * this.perPage + 1 : 0;
        },

        rangeEnd() {
            return Math.min( this.currentPage * this.perPage, this.shortcodes.length );
        },

        pageSelectedCount() {
            return this.paginatedShortcodes.filter( shortcode => this.isSelected( shortcode ) ).length;
        },

        pageAllSelected() {
            return this.paginatedShortcodes.length > 0 && this.pageSelectedCount === this.paginatedShortcodes.length;
        },

        canSelectAllResults() {
            return this.pageAllSelected && this.shortcodes.length > this.selectedIds.length;
        },

        usageKey() {
            if ( ! this.paginatedShortcodes.length ) return '';
            return this.paginatedShortcodes.map( shortcode => shortcode.id ).join( ',' );
        },

        showUsageNote() {
            return ( this.usagePartial && this.usageDone ) || this.usageGaveUp;
        },

    },

    watch: {
        usageKey: {
            immediate: true,
            handler() {
                this.scheduleUsage();
            },
        },

        search() {
            this.currentPage = 1;
            this.lastClickedIndex = null;
        },

        sortBy() {
            this.currentPage = 1;
            this.lastClickedIndex = null;
            this.savePrefs();
        },

        perPage() {
            this.currentPage = 1;
            this.lastClickedIndex = null;
            this.savePrefs();
        },

        totalPages( pages ) {
            if ( this.currentPage > pages ) this.currentPage = pages;
        },

        // Forget selected shortcodes that no longer exist.
        $allShortcodes() {
            const ids = ( this.$allShortcodes || [] ).map( shortcode => String( shortcode.id ) );
            this.selectedIds = this.selectedIds.filter( id => ids.includes( id ) );
        },

        pageSelectedCount: {
            flush: 'post',
            handler() {
                this.syncCheckAll();
            },
        },

        paginatedShortcodes: {
            flush: 'post',
            handler() {
                this.syncCheckAll();
            },
        },
    },

    beforeUnmount() {
        this._usageToken = ( this._usageToken || 0 ) + 1;
        if ( this._usageTimer ) clearTimeout( this._usageTimer );
        if ( this._usageDebounce ) clearTimeout( this._usageDebounce );
    },

    methods: {

        ...mapActions( useShortcodeStore, { $sync: 'sync', $update: 'update', $remove: 'remove', $removeMany: 'removeMany', $clone: 'clone' } ),

        typeLabel( shortcode ) {
            return displayTypeLabel( this, shortcode );
        },

        typeIcon( shortcode ) {
            return displayTypeIcon( shortcode );
        },

        savePrefs() {
            try {
                window.localStorage.setItem( PREFS_KEY, JSON.stringify( { perPage: this.perPage, sortBy: this.sortBy } ) );
            } catch {
                // Storage can be full or blocked; the choice then lasts for this visit only.
            }
        },

        jumpToPage( event ) {
            const page = parseInt( event.target.value, 10 );
            if ( page ) this.goToPage( Math.min( this.totalPages, Math.max( 1, page ) ) );
            event.target.value = this.currentPage;
        },

        goToPage(page) {
            if (page >= 1 && page <= this.totalPages) {
                this.currentPage = page;
                this.lastClickedIndex = null;
            }
        },

        // Selection.

        isSelected( shortcode ) {
            return this.selectedIds.includes( String( shortcode.id ) );
        },

        setSelected( shortcode, selected ) {
            const id = String( shortcode.id );
            const has = this.selectedIds.includes( id );
            if ( selected && ! has ) this.selectedIds.push( id );
            if ( ! selected && has ) this.selectedIds = this.selectedIds.filter( item => item !== id );
        },

        // Shift+click selects or clears every row between the last click and this one.
        // A click anywhere on a row opens its editor. Everything in the row that does
        // something of its own keeps doing only that: the checkbox and its cell, the
        // links of Used on, the code fields and their Copy buttons, the menu.
        openRow( shortcode, event ) {

            if ( event.defaultPrevented || event.button !== 0 ) return;
            if ( event.target.closest( 'a, button, input, select, textarea, label, [role="menu"], [role="dialog"], .wps-usage, .wps-ui-copy, .wps-ui-col-check, .wps-ui-col-menu' ) ) return;

            // Dragging over text to select it is not a click on the row.
            const selection = window.getSelection ? String( window.getSelection() ) : '';
            if ( selection ) return;

            const to = '/shortcode/' + shortcode.id;

            // Ctrl, Cmd or Shift: a new tab, as on the name itself.
            if ( event.metaKey || event.ctrlKey || event.shiftKey ) {
                window.open( this.$router.resolve( to ).href, '_blank', 'noopener' );
                return;
            }

            this.$router.push( to );
        },

        toggleRow( shortcode, index, event ) {
            const selected = event.target.checked;
            if ( event.shiftKey && this.lastClickedIndex !== null && this.lastClickedIndex !== index ) {
                const from = Math.min( this.lastClickedIndex, index );
                const to = Math.max( this.lastClickedIndex, index );
                this.paginatedShortcodes.slice( from, to + 1 ).forEach( item => this.setSelected( item, selected ) );
            } else {
                this.setSelected( shortcode, selected );
            }
            this.lastClickedIndex = index;
        },

        togglePage( selected ) {
            this.paginatedShortcodes.forEach( shortcode => this.setSelected( shortcode, selected ) );
        },

        selectAllResults() {
            this.shortcodes.forEach( shortcode => this.setSelected( shortcode, true ) );
        },

        clearSelection() {
            this.selectedIds = [];
            this.lastClickedIndex = null;
        },

        syncCheckAll() {
            const box = this.$refs.checkAll;
            if ( ! box ) return;
            box.indeterminate = this.pageSelectedCount > 0 && ! this.pageAllSelected;
        },

        usedCount( shortcode ) {
            const row = this.usageRow( shortcode );
            return row && row.count ? Number( row.count ) : 0;
        },

        bulkDelete() {
            const ids = this.selectedIds.slice();
            if ( ! ids.length ) return;

            const selected = ( this.$allShortcodes || [] ).filter( shortcode => ids.includes( String( shortcode.id ) ) );
            const inUse = selected.filter( shortcode => this.usedCount( shortcode ) > 0 );

            let message = '<p>' + escapeHtml( this.sprintf( this.trans_('bulk-delete-confirm'), ids.length ) ) + '</p>';
            if ( inUse.length ) {
                message += '<p class="vcd-warning">' + escapeHtml( this.sprintf( this.trans_('bulk-delete-in-use'), inUse.length ) ) + '</p>';
            }
            message += '<p class="vcd-muted">' + escapeHtml( this.trans_('delete-cannot-undo') ) + '</p>';

            this.$confirm({
                title: this.trans_('are-you-sure'),
                message,
                button: {
                    no: this.trans_('cancel'),
                    yes: this.sprintf( this.trans_('delete-n'), ids.length ),
                },
                callback: async confirm => {
                    if ( ! confirm ) return;
                    const deleted = await this.$removeMany( ids );
                    if ( Array.isArray( deleted ) ) {
                        this.selectedIds = this.selectedIds.filter( id => ! deleted.includes( id ) );
                        this.lastClickedIndex = null;
                    }
                }
            });
        },

        createShortcodeModalInit() {
            this.createShortcodeModal = true;
        },

        renameShortcodeModalInit( shortcode ) {

            this.renamingShortcodeID = shortcode.id;
            this.shortcodeName = shortcode.name;
            this.shortcodeError = '';
            this.renameShortcodeModal = true;
            this.$nextTick( () => this.$refs.renameName && this.$refs.renameName.select() );

        },

        async renameShortcode() {

            if ( ! this.shortcodeName.trim() ) return this.shortcodeError = this.trans_('add-shortcode-name');

            const shortcode = await this.$update({
                id: this.renamingShortcodeID,
                name: this.shortcodeName
            })

            if ( shortcode && shortcode.id ) {
                this.renamingShortcodeID = null;
                this.renameShortcodeModal = false;
                this.shortcodeName = '';
                this.shortcodeError = '';
            }

        },

        async cloneShortcode( shortcode ) {
            let _shortcode = await this.$clone( shortcode.id );
            if ( ! _shortcode ) return;
            // Mark the row of the list (not the copy the store handed back),
            // after the list has been drawn with it, so the mark is seen.
            await this.$nextTick();
            const row = ( this.$allShortcodes || [] ).find( item => String( item.id ) === String( _shortcode.id ) ) || _shortcode;
            row.cloned = true;
            this.$forceUpdate();
        },

        deleteShortcode( shortcode ) {

            const used = this.usedCount( shortcode );
            let message = '<p>' + escapeHtml( this.sprintf( this.trans_('want-to-delete-shortcode'), shortcode.name ) ) + '</p>';
            if ( used ) {
                message += '<p class="vcd-warning">' + escapeHtml( this.sprintf( this.trans_('delete-in-use'), used ) ) + '</p>';
            }

            this.$confirm({
                title: this.trans_('are-you-sure'),
                message,
                button: {
                    no: this.trans_('cancel'),
                    yes: this.trans_('delete')
                },
                callback: confirm => {
                    if ( !confirm ) return;
                    this.$remove( shortcode.id );
                }
            });

        },

        copyShortcodeCode( currentShortcode, method = 'shortcode' ) {

            this.shortcodes.filter( shortcode => shortcode.id != currentShortcode.id ).forEach( shortcode => {
                shortcode.copied = false;
                shortcode.php_copied = false;
            });

            if ( method == 'shortcode' ) {
                currentShortcode.copied = true;
                currentShortcode.php_copied = false;
            } else {
                currentShortcode.copied = false;
                currentShortcode.php_copied = true;
            }

            this.debounced( () => {
                currentShortcode.copied = false;
                currentShortcode.php_copied = false;
                this.$forceUpdate();
            }, 2000);

            this.$forceUpdate();

        },

        scheduleUsage() {
            if ( this._usageTimer ) {
                clearTimeout( this._usageTimer );
                this._usageTimer = null;
            }
            if ( this._usageDebounce ) clearTimeout( this._usageDebounce );
            this._usageToken = ( this._usageToken || 0 ) + 1;
            const token = this._usageToken;
            this._usageDebounce = setTimeout( () => {
                if ( token !== this._usageToken ) return;
                this.usagePolls = 0;
                this.usageGaveUp = false;
                this.loadUsage();
            }, 200 );
        },

        retryUsage() {
            if ( this._usageTimer ) {
                clearTimeout( this._usageTimer );
                this._usageTimer = null;
            }
            this._usageToken = ( this._usageToken || 0 ) + 1;
            this._usageForce = true;
            this.usageError = false;
            this.usageGaveUp = false;
            this.usageDone = false;
            this.usagePolls = 0;
            this.loadUsage();
        },

        async loadUsage() {
            const ids = this.usageKey;
            if ( ! ids ) return;

            const token = this._usageToken;
            const requested = ids.split( ',' ).filter( Boolean );
            const missing = requested.some( id => ! Object.prototype.hasOwnProperty.call( this.usage, id ) );

            if ( this.usageDone && ! missing && ! this.usageError ) return;

            try {
                const force = this._usageForce ? 1 : 0;
                this._usageForce = false;
                const body = await this.ajax({
                    data: {
                        route: 'get_shortcode_usage',
                        ids: ids,
                        force: force,
                    },
                });

                if ( token !== this._usageToken ) return;

                const data = body && body.data ? body.data : {};
                if ( data.usage ) {
                    this.usage = Object.assign( {}, this.usage, data.usage );
                }
                this.usageDone = !! data.done;
                this.usagePartial = !! data.partial;
                this.usageError = !! data.error;

                if ( this.usageError || this.usageDone ) return;

                if ( this.usagePolls >= 80 ) {
                    this.usageGaveUp = true;
                    this.usagePartial = true;
                    return;
                }

                this.usagePolls += 1;
                const wait = data.pending ? 1500 : 400;
                this._usageTimer = setTimeout( () => this.loadUsage(), wait );
            } catch ( e ) {
                if ( token !== this._usageToken ) return;
                this.usageError = true;
            }
        },

        usageRow( shortcode ) {
            if ( ! shortcode ) return null;
            return this.usage[ shortcode.id ] || this.usage[ String( shortcode.id ) ] || null;
        },

        usageCell( shortcode ) {
            if ( this.usageError && ! this.usageRow( shortcode ) ) return 'error';
            const row = this.usageRow( shortcode );
            if ( ! this.usageDone && ! this.usageGaveUp ) return 'loading';
            if ( this.usageGaveUp && ! this.usageDone && ( ! row || ! row.count ) ) return 'loading';
            if ( ! row || ! row.count ) return 'empty';
            return 'list';
        },

    }

}
</script>
