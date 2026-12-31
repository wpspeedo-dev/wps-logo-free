import { defineStore } from 'pinia';
import Utils from '@plugin/admin/includes/utils';
import { notifySaveError } from '@core/admin/includes/help';

const DEVICES = [ 'desktop', 'tablet', 'small_tablet', 'mobile' ];

export const useShortcodeStore = defineStore( 'shortcode', {

    state: () => ( {
        // The list has only the display type in `settings`; load() brings the rest.
        all: [],
        listed: false,
        panelDevice: 'desktop',
    } ),

    getters: {

        // Every shortcode, once the list is here: before that, "all" can hold just the one open in the editor.
        list: ( state ) => state.listed ? state.all : [],

        filtered: ( state ) => ( search ) => {
            const term = String( search || '' ).trim();
            const list = state.listed ? state.all : [];
            if ( ! term ) return list;

            const rgxp = new RegExp( term.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ), 'i' );

            // "12" or "#12" also finds shortcode 12.
            const idTerm = term.replace( /^#/, '' );
            const byId = /^\d+$/.test( idTerm ) ? idTerm : '';

            return list.filter( shortcode => {
                if ( ! shortcode ) return false;
                if ( byId && String( shortcode.id ) === byId ) return true;
                if ( rgxp.test( String( shortcode.name || '' ) ) ) return true;
                const type = shortcode.settings && shortcode.settings.display_type ? shortcode.settings.display_type.value : '';
                // "vertical carousel" finds vertical-carousel too.
                return rgxp.test( String( type || '' ) ) || rgxp.test( String( type || '' ).replace( /-/g, ' ' ) );
            } );
        },

        getShortcodeByID: ( state ) => ( id ) => state.all.find( shortcode => shortcode.id == id ),

        currentDevice: ( state ) => state.panelDevice,

    },

    actions: {

        // Add a shortcode returned by create/clone, unless it is already listed.
        addShortcode( shortcode ) {
            if ( ! this.getShortcodeByID( shortcode.id ) ) this.all.unshift( shortcode );
        },

        sync() {

            if ( this.listed && this.all.length ) return this.all;

            Utils.showLoader();

            return Utils.ajax( { data: { route: 'get_shortcodes' } } ).then( ( { data } ) => {
                Utils.hideLoader();
                if ( data && data.length ) this.all = data;
                this.listed = true;
            } ).fail( res => {
                Utils.hideLoader();
                Utils.notifyError( res );
            } );

        },

        // One shortcode with all its settings, for the editor.
        load( shortcodeID ) {

            Utils.showLoader();

            return Utils.ajax( { data: { route: 'get_shortcode', id: shortcodeID } } ).then( ( { data } ) => {
                Utils.hideLoader();
                if ( ! data || ! data.id ) {
                    this.all = this.all.filter( shortcode => shortcode.id != shortcodeID );
                    return;
                }
                const existing = this.getShortcodeByID( data.id );
                if ( existing ) {
                    Object.assign( existing, data );
                } else {
                    this.all.unshift( data );
                }
            } ).fail( res => {
                Utils.hideLoader();
                Utils.notifyError( res );
            } );

        },

        // quiet: no success notice (another one was just shown for the same save).
        update( shortcode, { quiet = false, retry } = {} ) {

            Utils.showLoader();

            return Utils.ajax( { data: { route: 'update_shortcode', ...shortcode } } ).then( ( { data } ) => {

                Utils.hideLoader();

                const saved = data.data;
                if ( saved && saved.id && saved.name && saved.settings ) {
                    const existing = this.getShortcodeByID( saved.id );
                    if ( existing ) {
                        existing.name = saved.name;
                        existing.settings = saved.settings;
                        if ( saved.updated_at ) existing.updated_at = saved.updated_at;
                    }
                    if ( data.message && ! quiet ) Utils.notify( { type: 'success', message: data.message } );
                    return data.revision ? Object.assign( {}, saved, { revision: data.revision } ) : saved;
                }

            } ).fail( res => {
                Utils.hideLoader();
                notifySaveError( res, { retry, where: 'Editor, shortcode ' + shortcode.id } );
            } );

        },

        create( { name, settings }, { retry } = {} ) {

            return Utils.ajax( { data: { route: 'create_shortcode', name, settings } } ).then( ( { data } ) => {

                const created = data.data;
                if ( created && created.id && created.name && created.settings ) {
                    this.addShortcode( created );
                    if ( data.message ) Utils.notify( { type: 'complete', message: data.message } );
                    return created;
                }

            } ).fail( res => notifySaveError( res, { retry, where: 'Editor, new shortcode' } ) );

        },

        clone( shortcodeID ) {

            return Utils.ajax( { data: { route: 'clone_shortcode', clone_id: shortcodeID } } ).then( ( { data } ) => {

                const cloned = data.data;
                if ( cloned && cloned.id && cloned.name && cloned.settings ) {
                    this.addShortcode( cloned );
                    if ( data.message ) Utils.notify( { type: 'success', message: data.message } );
                    return cloned;
                }

            } ).fail( Utils.notifyError );

        },

        remove( shortcodeID ) {

            return Utils.ajax( { data: { route: 'delete_shortcode', id: shortcodeID } } ).then( ( { data } ) => {

                if ( data.data && data.data.id ) {
                    const index = this.all.findIndex( shortcode => shortcode.id == data.data.id );
                    if ( index > -1 ) this.all.splice( index, 1 );
                    if ( data.message ) Utils.notify( { type: 'complete', message: data.message } );
                    return data.data;
                }

            } ).fail( Utils.notifyError );

        },

        // Delete several shortcodes at once. Resolves with the deleted IDs.
        removeMany( shortcodeIDs ) {

            Utils.showLoader();

            return Utils.ajax( { data: { route: 'bulk_delete_shortcodes', ids: shortcodeIDs.join( ',' ) } } ).then( ( { data } ) => {

                Utils.hideLoader();

                const ids = data && data.data && Array.isArray( data.data.ids ) ? data.data.ids.map( String ) : [];
                this.all = this.all.filter( shortcode => ! ids.includes( String( shortcode.id ) ) );
                if ( data.message ) Utils.notify( { type: 'complete', message: data.message } );
                return ids;

            } ).fail( res => {
                Utils.hideLoader();
                Utils.notifyError( res );
            } );

        },

        // Put a shortcode returned by the server in place of the listed one.
        replaceShortcode( shortcode ) {
            if ( ! shortcode || ! shortcode.id ) return;
            const existing = this.getShortcodeByID( shortcode.id );
            if ( existing ) {
                existing.name = shortcode.name;
                existing.settings = shortcode.settings;
            } else {
                this.all.unshift( shortcode );
            }
        },

        changeDevice( device ) {
            if ( DEVICES.includes( device ) ) this.panelDevice = device;
        },

    },

} );
