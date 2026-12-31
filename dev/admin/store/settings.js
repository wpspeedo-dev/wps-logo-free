import { defineStore } from 'pinia';
import Utils from '../includes/utils';
import { notifySaveError } from '@core/admin/includes/help';

export const useSettingsStore = defineStore( 'settings', {

    state: () => ( {
        settings: {},
    } ),

    getters: {
        getSettings: ( state ) => () => state.settings,
    },

    actions: {

        sync() {

            if ( this.settings && Object.keys( this.settings ).length ) return this.settings;

            Utils.showLoader();

            return Utils.ajax( { data: { route: 'get_settings' } } ).then( ( { data } ) => {
                Utils.hideLoader();
                if ( data && Object.keys( data ).length ) this.settings = data;
            } ).fail( res => {
                Utils.hideLoader();
                Utils.notifyError( res );
            } );

        },

        // Settings that were saved another way (the AI assistant).
        load( settings ) {
            if ( settings && Object.keys( settings ).length ) this.settings = settings;
        },

        // retry: saves again, for the button in the error.
        update( settings, { retry } = {} ) {

            Utils.showLoader();

            return Utils.ajax( { data: { route: 'save_settings', settings } } ).then( ( { data } ) => {

                Utils.hideLoader();

                if ( data.data && Object.keys( data.data ).length ) {
                    this.settings = data.data;
                    if ( data.message ) Utils.notify( { type: 'success', message: data.message } );
                    return data.data;
                }

            } ).fail( res => {
                Utils.hideLoader();
                notifySaveError( res, { retry, what: 'settings', where: 'Settings' } );
            } );

        },

    },

} );
