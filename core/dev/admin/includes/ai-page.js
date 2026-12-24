/**
 * The AI assistant on a page of the app other than the shortcode editor.
 *
 * The page uses this mixin, shows <ai-assistant> with `aiProps`, and has:
 * - aiScope: the id of the scope in PHP (AI_Places);
 * - getAIState(): what the assistant works on;
 * - previewAIChanges( items ): puts values on the page, gives what they replace;
 * - restoreAIValues( snapshot ): puts them back;
 * - aiPayload(): what is sent to save;
 * - onAIData( data ): loads what is saved now;
 * - aiDirty(): whether the page has changes that are not saved.
 */

import AiAssistant from '@core/admin/parts/ai-assistant.vue';
import utils from '@plugin/admin/includes/utils';

export default {

	components: { AiAssistant },

	data() {
		return {
			// Stays mounted once opened, so closing keeps the conversation.
			aiStarted: false,
			aiOpen: false,
		};
	},

	computed: {

		aiAvailable() {
			const ai = utils.getAdminData( 'ai' ) || {};
			return !! ( ai.available && ( ai.scopes || [] ).includes( this.aiScope ) );
		},

		aiProps() {
			return {
				scope: this.aiScope,
				getSettings: this.getAIState,
				previewChanges: this.previewAIChanges,
				restoreValues: this.restoreAIValues,
				saveChanges: this.saveAIChanges,
				restoreRevision: this.undoAIChange,
			};
		},

	},

	methods: {

		toggleAI() {
			this.aiStarted = true;
			this.aiOpen = ! this.aiOpen;
			this.$nextTick( () => {
				const panel = this.$el.querySelector( '.wps-ai' );
				if ( this.aiOpen && panel ) ( panel.querySelector( 'textarea:not([disabled])' ) || panel ).focus( { preventScroll: true } );
			} );
		},

		closeAI() {
			this.aiOpen = false;
			const button = this.$el.querySelector( '[data-action="ai"]' );
			if ( button ) button.focus( { preventScroll: true } );
		},

		// Resolves with what undo needs, or false when it was not saved.
		saveAIChanges( { summary } ) {
			const payload = this.aiPayload();
			if ( ! payload ) return Promise.resolve( false );
			return this.callAI( { route: 'ai_apply', scope: this.aiScope, payload: JSON.stringify( payload ), summary: summary || '' } );
		},

		undoAIChange( change ) {
			if ( ! change || ! change.id ) return Promise.resolve( false );
			// Undo loads the page again: other edits would be lost with it.
			if ( this.aiDirty() ) {
				this.notify( { type: 'warning', message: this.trans_('ai-undo-unsaved') } );
				return Promise.resolve( false );
			}
			return this.callAI( { route: 'ai_undo', change: change.id } );
		},

		callAI( data ) {
			this.showLoader();
			return new Promise( resolve => {
				this.ajax( { type: 'POST', data } ).then( res => {
					this.hideLoader();
					this.onAIData( res.data.data );
					resolve( res.data.change || {} );
				} ).fail( res => {
					this.hideLoader();
					const error = res && res.responseJSON && res.responseJSON.data;
					this.notify( { type: 'error', message: ( error && error.message ) || this.trans_('ai-error') } );
					resolve( false );
				} );
			} );
		},

	},

};
