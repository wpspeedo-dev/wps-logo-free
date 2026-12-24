<template>
    <div class="wps-ui-tools">

        <ui-header></ui-header>

        <vue-confirm-dialog></vue-confirm-dialog>

        <wps-ui-page :title="trans_('tools')" :lead="trans_('tl-lead')">

            <div class="wps-ui-split">

                <nav class="wps-ui-sidenav" :aria-label="trans_('tools')">
                    <router-link
                        v-for="item in toolList"
                        :key="item.path"
                        :to="'/tools/' + item.path"
                        class="wps-ui-sidenav__item"
                        :class="{ 'is-on': tool == item.path }"
                        :aria-current="tool == item.path ? 'page' : null"
                        :data-path="item.path"
                    >
                        <wps-ui-icon :name="item.icon" :size="18"></wps-ui-icon>
                        <span>{{ item.label }}</span>
                    </router-link>
                </nav>

                <div class="wps-ui-split__main">

                    <div class="wps-ui-form" :data-tool="tool">

                        <!-- Demo logos -->
                        <section class="wps-ui-box wps-ui-tcard" v-if="tool == 'demo-import'">
                            <header class="wps-ui-tcard__head">
                                <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon name="image" :size="18"></wps-ui-icon></span>
                                <div class="wps-ui-tcard__heading">
                                    <h3 class="wps-ui-h3">{{ currentTool.label }}<span class="wps-ui-badge" :class="dataImported ? 'wps-ui-badge--success' : ''"><wps-ui-icon :name="dataImported ? 'check' : 'info'" :size="12"></wps-ui-icon>{{ dataImported ? trans_('tl-demo-on') : trans_('tl-demo-off') }}</span></h3>
                                    <p>{{ trans_('tl-demo-text') }}</p>
                                </div>
                            </header>
                            <div class="wps-ui-tcard__body">
                                <ul class="wps-ui-tcard__facts">
                                    <li><wps-ui-icon name="image" :size="16"></wps-ui-icon>{{ trans_('tl-demo-f1') }}</li>
                                    <li><wps-ui-icon name="list" :size="16"></wps-ui-icon>{{ trans_('tl-demo-f2') }}</li>
                                    <li><wps-ui-icon name="layout-grid" :size="16"></wps-ui-icon>{{ trans_('tl-demo-f3') }}</li>
                                </ul>
                            </div>
                            <footer class="wps-ui-tcard__foot">
                                <span class="wps-ui-tcard__hint">{{ trans_('tl-demo-hint') }}</span>
                                <wps-ui-button v-if="! dataImported" variant="primary" icon="download" data-action="demo-import" @click="importDemoData">{{ trans_('tl-demo-import') }}</wps-ui-button>
                                <wps-ui-button v-else variant="danger" icon="trash" data-action="demo-remove" @click="removeData">{{ trans_('tl-demo-remove') }}</wps-ui-button>
                            </footer>
                        </section>

                        <!-- Cache -->
                        <section class="wps-ui-box wps-ui-tcard" v-if="tool == 'purge-cache'">
                            <header class="wps-ui-tcard__head">
                                <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon name="refresh" :size="18"></wps-ui-icon></span>
                                <div class="wps-ui-tcard__heading">
                                    <h3 class="wps-ui-h3">{{ currentTool.label }}</h3>
                                    <p>{{ trans_('tl-cache-text') }}</p>
                                </div>
                            </header>
                            <div class="wps-ui-tcard__body">
                                <ul class="wps-ui-tcard__facts">
                                    <li><wps-ui-icon name="code" :size="16"></wps-ui-icon>{{ trans_('tl-cache-f1') }}</li>
                                    <li><wps-ui-icon name="check" :size="16"></wps-ui-icon>{{ trans_('tl-cache-f2') }}</li>
                                </ul>
                            </div>
                            <footer class="wps-ui-tcard__foot">
                                <span class="wps-ui-tcard__hint">{{ trans_('tl-cache-hint') }}</span>
                                <wps-ui-button variant="primary" icon="refresh" data-action="purge-cache" @click="purgeCache">{{ trans_('tl-cache-btn') }}</wps-ui-button>
                            </footer>
                        </section>

                        <!-- Export and import -->
                        <div class="wps-ui-tcard-pair" v-if="tool == 'export-import'">

                            <section class="wps-ui-box wps-ui-tcard">
                                <header class="wps-ui-tcard__head">
                                    <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon name="download" :size="18"></wps-ui-icon></span>
                                    <div class="wps-ui-tcard__heading">
                                        <h3 class="wps-ui-h3">{{ trans_('tl-export-title') }}</h3>
                                        <p>{{ trans_('tl-export-text') }}</p>
                                    </div>
                                </header>
                                <div class="wps-ui-tcard__body">
                                    <div class="wps-ui-tcard__label">
                                        <span>{{ trans_('tl-what') }}</span>
                                        <button type="button" class="wps-ui-linkbtn" @click="toggleAll( exportOptions )">{{ isExportAllSelected ? trans_('tl-clear') : trans_('tl-select-all') }}</button>
                                    </div>
                                    <div class="wps-ui-options">
                                        <label class="wps-ui-option" :class="{ 'is-on': exportOptions[ option.key ] }" v-for="option in exportChoices" :key="option.key">
                                            <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon :name="option.icon" :size="16"></wps-ui-icon></span>
                                            <span class="wps-ui-option__text"><strong>{{ option.label }}</strong><span>{{ option.text }}</span></span>
                                            <input type="checkbox" class="wps-ui-check" v-model="exportOptions[ option.key ]">
                                        </label>
                                    </div>
                                </div>
                                <footer class="wps-ui-tcard__foot">
                                    <span class="wps-ui-tcard__hint">{{ sprintf( trans_('tl-selected'), countOn( exportOptions ), exportChoices.length ) }}</span>
                                    <wps-ui-button variant="primary" icon="download" data-action="export" :disabled="exportingData || importingData || ! hasExportSelection" @click="exportData">{{ exportButtonLabel }}</wps-ui-button>
                                </footer>
                            </section>

                            <form class="wps-ui-box wps-ui-tcard" @submit.prevent="importData">
                                <header class="wps-ui-tcard__head">
                                    <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon name="upload" :size="18"></wps-ui-icon></span>
                                    <div class="wps-ui-tcard__heading">
                                        <h3 class="wps-ui-h3">{{ trans_('tl-import-title') }}</h3>
                                        <p>{{ trans_('tl-import-text') }}</p>
                                    </div>
                                </header>
                                <div class="wps-ui-tcard__body">

                                    <label class="wps-ui-drop" :class="{ 'is-over': dropOver }" v-show="! importFileSelected" @dragover.prevent="dropOver = true" @dragleave="dropOver = false" @drop.prevent="onDropFile">
                                        <input class="wps-ui-sr" type="file" ref="importFile" accept=".zip,application/zip" @change="onUploadFiles">
                                        <span class="wps-ui-drop__icon" aria-hidden="true"><wps-ui-icon name="upload" :size="20"></wps-ui-icon></span>
                                        <span class="wps-ui-drop__title"><strong>{{ trans_('tl-choose-zip') }}</strong> {{ trans_('tl-or-drop') }}</span>
                                        <span class="wps-ui-drop__hint">{{ trans_('tl-zip-hint') }}</span>
                                    </label>

                                    <div class="wps-ui-file" v-if="importFileSelected">
                                        <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon name="file" :size="16"></wps-ui-icon></span>
                                        <span class="wps-ui-file__name">{{ importFileName }}</span>
                                        <button type="button" class="wps-ui-iconbtn" :aria-label="trans_('tl-remove-file')" :data-wps-ui-tip="trans_('tl-remove-file')" data-wps-ui-tip-pos="top" @click="clearImportFile"><wps-ui-icon name="close" :size="16"></wps-ui-icon></button>
                                    </div>

                                    <div class="wps-ui-tcard__label"><span>{{ trans_('tl-policy') }}</span></div>
                                    <div class="wps-ui-options" role="radiogroup" :aria-label="trans_('tl-policy')">
                                        <label class="wps-ui-option wps-ui-option--radio" :class="{ 'is-on': importConflictPolicy == option.value }" v-for="option in importConflictPolicyOptions" :key="option.value">
                                            <input type="radio" class="wps-ui-radio" name="wps_import_policy" :value="option.value" v-model="importConflictPolicy">
                                            <span class="wps-ui-option__text"><strong>{{ option.label }}</strong><span>{{ option.text }}</span></span>
                                        </label>
                                    </div>

                                    <div class="wps-ui-tablebox wps-ui-tcard__preview" v-if="importPreview">
                                        <table class="wps-ui-table">
                                            <thead>
                                                <tr><th>{{ trans_('tl-items') }}</th><th>{{ trans_('tl-new') }}</th><th>{{ trans_('tl-existing') }}</th><th>{{ trans_('tl-total') }}</th></tr>
                                            </thead>
                                            <tbody>
                                                <tr v-for="row in previewRows" :key="row.key">
                                                    <td class="wps-ui-list__name">{{ row.label }}</td>
                                                    <td>{{ row.data.new }}</td>
                                                    <td>{{ row.data.existing }}</td>
                                                    <td>{{ row.data.total }}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>

                                </div>
                                <footer class="wps-ui-tcard__foot">
                                    <span class="wps-ui-tcard__hint">{{ importFileSelected ? trans_('tl-import-hint') : trans_('tl-import-nofile') }}</span>
                                    <wps-ui-button icon="eye" data-action="import-preview" :disabled="exportingData || importingData || ! importFileSelected" @click="previewImport">{{ trans_('tl-preview') }}</wps-ui-button>
                                    <wps-ui-button type="submit" variant="primary" icon="upload" data-action="import" :loading="importingData" :disabled="exportingData || importingData || ! importFileSelected">{{ trans_('tl-import') }}</wps-ui-button>
                                </footer>
                            </form>

                        </div>

                        <!-- Erase -->
                        <section class="wps-ui-box wps-ui-tcard wps-ui-tcard--danger" v-if="tool == 'erase-reset'">
                            <header class="wps-ui-tcard__head">
                                <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon name="warning" :size="18"></wps-ui-icon></span>
                                <div class="wps-ui-tcard__heading">
                                    <h3 class="wps-ui-h3">{{ trans_('tl-erase-warn-title') }}</h3>
                                    <p>{{ trans_('tl-erase-warn') }} <router-link to="/tools/export-import">{{ trans_('tl-erase-backup') }}</router-link></p>
                                </div>
                            </header>
                            <div class="wps-ui-tcard__body">
                                <div class="wps-ui-tcard__label">
                                    <span>{{ trans_('tl-what-erase') }}</span>
                                    <button type="button" class="wps-ui-linkbtn" @click="toggleAll( eraseOptions )">{{ eraseAll ? trans_('tl-clear') : trans_('tl-select-all') }}</button>
                                </div>
                                <div class="wps-ui-options wps-ui-options--grid">
                                    <label class="wps-ui-option" :class="{ 'is-on': eraseOptions[ option.key ] }" v-for="option in eraseChoices" :key="option.key">
                                        <span class="wps-ui-tile" aria-hidden="true"><wps-ui-icon :name="option.icon" :size="16"></wps-ui-icon></span>
                                        <span class="wps-ui-option__text"><strong>{{ option.label }}</strong><span>{{ option.text }}</span></span>
                                        <input type="checkbox" class="wps-ui-check" v-model="eraseOptions[ option.key ]">
                                    </label>
                                </div>
                            </div>
                            <footer class="wps-ui-tcard__foot">
                                <span class="wps-ui-tcard__hint">{{ sprintf( trans_('tl-selected'), countOn( eraseOptions ), eraseChoices.length ) }}</span>
                                <wps-ui-button variant="danger-fill" icon="trash" data-action="erase" :disabled="erasingData || ! hasEraseSelection" @click="eraseData">{{ eraseAll ? trans_('tl-erase-all') : trans_('tl-erase-sel') }}</wps-ui-button>
                            </footer>
                        </section>

                    </div>

                </div>

            </div>

        </wps-ui-page>

        <div class="wps-ui-busy" aria-hidden="true"><span class="wps-ui-spinner"></span></div>

    </div>
</template>

<script>

export default {
    
    data: () => ({

        tool: 'demo-import',
        dataImported: false,
        shortcodeImported: false,

        exportingData: false,
        importingData: false,
        erasingData: false,
        importFileSelected: false,
        importConflictPolicy: 'upsert',
        importPreview: null,
        importFileName: '',
        dropOver: false,

        exportOptions: {
            logos: true,
            shortcodes: true,
            settings: true
        },

        eraseOptions: {
            logos: true,
            attachments: true,
            terms: true,
            shortcodes: true,
            settings: true
        },

    }),

    computed: {

        // The tools in the list on the left, in this order.
        toolList() {
            return [
                { path: 'demo-import', icon: 'image', label: this.trans_('demo-import') },
                { path: 'purge-cache', icon: 'refresh', label: this.trans_('purge-cache') },
                { path: 'export-import', icon: 'download', label: this.trans_('export-import') },
                { path: 'erase-reset', icon: 'trash', label: this.trans_('erase-reset') },
            ];
        },

        currentTool() {
            return this.toolList.find( item => item.path === this.tool ) || this.toolList[0];
        },

        importConflictPolicyOptions() {
            return [
                { label: this.trans_('tl-upsert'), text: this.trans_('tl-upsert-text'), value: 'upsert' },
                { label: this.trans_('tl-skip'), text: this.trans_('tl-skip-text'), value: 'skip_existing' },
                { label: this.trans_('tl-duplicate'), text: this.trans_('tl-duplicate-text'), value: 'duplicate' },
            ];
        },

        exportChoices() {
            return [
                { key: 'logos', icon: 'layout-grid', label: this.trans_('tl-logos'), text: this.trans_('tl-x-logos') },
                { key: 'shortcodes', icon: 'shortcode', label: this.trans_('shortcodes'), text: this.trans_('tl-x-shortcodes') },
                { key: 'settings', icon: 'settings', label: this.trans_('settings'), text: this.trans_('tl-x-settings') },
            ];
        },

        eraseChoices() {
            return [
                { key: 'logos', icon: 'layout-grid', label: this.trans_('tl-logos'), text: this.trans_('tl-e-logos') },
                { key: 'attachments', icon: 'image', label: this.trans_('tl-attachments'), text: this.trans_('tl-e-attachments') },
                { key: 'terms', icon: 'list', label: this.trans_('tl-terms'), text: this.trans_('tl-e-terms') },
                { key: 'shortcodes', icon: 'shortcode', label: this.trans_('shortcodes'), text: this.trans_('tl-e-shortcodes') },
                { key: 'settings', icon: 'settings', label: this.trans_('settings'), text: this.trans_('tl-e-settings') },
            ];
        },

        hasEraseSelection() {
            return Object.values( this.eraseOptions ).some( Boolean );
        },

        eraseAll() {
            return Object.values( this.eraseOptions ).every( Boolean );
        },

        previewRows() {
            const p = this.importPreview || {};
            return [
                { key: 'posts', label: this.trans_('tl-logos'), data: p.posts || {} },
                { key: 'shortcodes', label: this.trans_('shortcodes'), data: p.shortcodes || {} },
                { key: 'terms', label: this.trans_('tl-terms'), data: p.terms || {} },
                { key: 'attachments', label: this.trans_('tl-attachments'), data: p.attachments || {} },
            ];
        },

        exportSelectedCount() {
            return Object.values( this.exportOptions ).filter(Boolean).length;
        },

        exportOptionCount() {
            return Object.keys( this.exportOptions ).length;
        },

        hasExportSelection() {
            return this.exportSelectedCount > 0;
        },

        isExportAllSelected() {
            return this.exportSelectedCount === this.exportOptionCount;
        },

        exportButtonLabel() {
            return this.isExportAllSelected ? this.trans_('tl-export-all') : this.trans_('tl-export-sel');
        },

    },

    mounted() {

        this.tools = this.toolList.map( item => item.path );
        this.syncActiveToolFromRoute(this.$route.params.tool);

        const status = this.getDemoDataStatus();
        this.dataImported = status.post_data;
        this.shortcodeImported = status.shortcode_data;

        // The demo notice above the page imports too (Core\Demo_Notice).
        document.addEventListener( 'wpspeedo:demo-imported', this.onDemoImported );
    },

    beforeUnmount() {
        document.removeEventListener( 'wpspeedo:demo-imported', this.onDemoImported );
    },

    watch: {
        '$route.params.tool'( newTool ) {
            this.syncActiveToolFromRoute( newTool );
        }
    },

    methods: {
        syncActiveToolFromRoute(routeTool) {
            if ( routeTool && this.tools.includes(routeTool) ) {
                this.tool = routeTool;
            } else {
                this.$router.push('/tools/' + this.tool);
            }
        },

        ajaxAction() {
            if ( this.tool == 'demo-import' ) return 'wpspeedo_logo_demo_import_handler';
            if ( this.tool == 'purge-cache' ) return 'wpspeedo_logo_assets_handler';
            if ( this.tool == 'export-import' ) return 'wpspeedo_logo_export_import_handler';
            if ( this.tool == 'erase-reset' ) return 'wpspeedo_logo_erase_reset_handler';
        },

        countOn( options ) {
            return Object.values( options ).filter( Boolean ).length;
        },

        // Tick every box, or clear them all when all are ticked.
        toggleAll( options ) {
            const on = ! Object.values( options ).every( Boolean );
            Object.keys( options ).forEach( key => { options[ key ] = on; } );
        },

        clearImportFile() {
            if ( this.$refs.importFile ) this.$refs.importFile.value = '';
            this.importFileSelected = false;
            this.importFileName = '';
            this.importPreview = null;
        },

        onDropFile( event ) {
            this.dropOver = false;
            const files = event.dataTransfer && event.dataTransfer.files;
            if ( ! files || ! files.length || ! this.$refs.importFile ) return;
            this.$refs.importFile.files = files;
            this.onUploadFiles();
        },

        onDemoImported( event ) {
            if ( event.detail.product !== 'wps-logo' ) return;
            this.dataImported = true;
            this.updateDemoDataStatus();
        },

        importDemoData() {

            this.showLoader();

            const _data = {
                action: this.ajaxAction(),
                route: 'import_demo_data'
            }

            this.ajax({ data: _data }).then( data => {
                this.dataImported = true;
                this.updateDemoDataStatus();
                this.hideLoader();
                if (data.data) this.notify({ type: 'success', message: data.data });
            }).fail( res => {
                this.hideLoader();
                this.notifyError( res );
            });

        },

        removeData() {

            this.$confirm({
                title: this.trans_('are-you-sure'),
                message: this.trans_('tl-demo-confirm'),
                button: {
                    yes: this.trans_('tl-demo-remove'),
                    no: this.trans_('cancel')
                },
                callback: confirm => {
                    
                    if ( ! confirm ) return;

                    this.showLoader();

                    const _data = {
                        action: this.ajaxAction(),
                        route: 'remove_demo_data'
                    }

                    this.ajax({ data: _data }).then( data => {
                        this.dataImported = false;
                        this.updateDemoDataStatus();
                        this.hideLoader();
                        if (data.data) this.notify({ type: 'info', message: data.data });
                    }).fail( res => {
                        this.hideLoader();
                        this.notifyError( res );
                    });

                }
            });

        },

        updateDemoDataStatus() {

            this._updateDemoDataStatus({
                post_data: this.dataImported,
                shortcode_data: this.shortcodeImported
            });

        },

        purgeCache() {

            this.showLoader();

            const _data = {
                action: this.ajaxAction(),
                route: 'purge_cache'
            }

            this.ajax({ data: _data }).then( data => {
                this.hideLoader();
                if (data.data) this.notify({ type: 'success', message: data.data });
            }).fail( res => {
                this.hideLoader();
                this.notifyError( res );
            });

        },

        onUploadFiles() {
            const files = this.$refs.importFile ? this.$refs.importFile.files : null;
            this.importFileSelected = !! ( files && files.length );
            this.importFileName = this.importFileSelected ? files[0].name : '';
            this.importPreview = null;
        },

        exportData() {

            this.showLoader();

            const _data = {
                action: this.ajaxAction(),
                route: 'export_data',
				options: this.exportOptions
            }

            this.ajax({ data: _data, xhrFields: { responseType: 'blob' } }).done( ( blob, _status, xhr ) => {
                this.hideLoader();

                let filename = 'wps-logo--export--data.zip';
                const disposition = xhr?.getResponseHeader ? xhr.getResponseHeader( 'Content-Disposition' ) : '';
                const matches = disposition ? disposition.match( /filename="?([^";]+)"?/i ) : null;

                if ( matches && matches[1] ) {
                    filename = matches[1];
                }

                this.fileDownload( blob, filename );
            }).fail( res => {
                this.hideLoader();
                this.notifyError( res );
            });

        },

        fileDownload( data, filename ) {
            var a = document.createElement('a');
            var url = window.URL.createObjectURL(data);
            a.href = url;
            a.download = filename;
            document.body.append(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        },

        importData() {

            this.importingData = true;

            // const requestedStarted = Date.now();

            const formData = new FormData();

            formData.append( 'import_file', this.$refs.importFile.files[0] );
            formData.append( 'action', this.ajaxAction() );
            formData.append( 'route', 'import_data' );
            formData.append( '_wpnonce', this.getNonce() );
            formData.append( 'conflict_policy', this.importConflictPolicy );

            const options = {
                contentType: false,
                processData: false,
                method: 'POST',
                type: 'POST',
                data: formData
            }

            this.showLoader();

            jQuery.ajax( this.getAjaxUrl(), options ).done( res => {
                
                this.hideLoader();

                // Show notification
                if ( res.data && typeof res.data === 'string' ) this.notify({ type: 'success', message: res.data });
                if ( res.data && res.data.message ) this.notify({ type: 'success', message: res.data.message });

                // Reset the file input
                this.$refs.importFile.value = '';
                this.importFileSelected = false;
                this.importFileName = '';
                this.importPreview = null;

                // Reset the importing flag
                // this.resetImporting( requestedStarted );

                this.importingData = false;

            }).fail( res => {

                this.hideLoader();
                this.notifyError( res );
                this.importingData = false;
                
            });

        },

        previewImport() {

            this.importingData = true;

            const formData = new FormData();

            formData.append( 'import_file', this.$refs.importFile.files[0] );
            formData.append( 'action', this.ajaxAction() );
            formData.append( 'route', 'import_data' );
            formData.append( '_wpnonce', this.getNonce() );
            formData.append( 'dry_run', '1' );
            formData.append( 'conflict_policy', this.importConflictPolicy );

            const options = {
                contentType: false,
                processData: false,
                method: 'POST',
                type: 'POST',
                data: formData
            }

            this.showLoader();

            jQuery.ajax( this.getAjaxUrl(), options ).done( res => {
                this.hideLoader();

                if ( res.data && res.data.preview ) {
                    this.importPreview = res.data.preview;
                }
                if ( res.data && res.data.message ) {
                    this.notify({ type: 'success', message: res.data.message });
                }

                this.importingData = false;

            }).fail( res => {
                this.hideLoader();
                this.notifyError( res );
                this.importingData = false;
            });

        },

        eraseData() {

            this.$confirm({
                title: this.trans_('are-you-sure'),
                message: this.eraseAll ? this.trans_('tl-erase-confirm-all') : this.trans_('tl-erase-confirm-sel'),
                button: {
                    yes: this.eraseAll ? this.trans_('tl-erase-all') : this.trans_('tl-erase-sel'),
                    no: this.trans_('cancel')
                },
                callback: confirm => {
                    
                    if ( ! confirm ) return;

                    this.showLoader();

                    const _data = {
                        action: this.ajaxAction(),
                        route: 'erase_reset_data',
                        options: this.eraseOptions
                    }

                    this.ajax({ data: _data }).then( data => {
                        this.hideLoader();
                        if (data.data) this.notify({ type: 'success', message: data.data });
                    }).fail( res => {
                        this.hideLoader();
                        this.notifyError( res );
                    });

                }
            });

        },

    }

}
</script>
