/**
 * The icon library: one dialog for the whole page, whatever opens it.
 *
 *   openIconLibrary( value, icon => { ... } )
 *
 * value is the current icon ({ icon, library } or a class); the callback gets
 * the icon picked, as { icon, library }.
 */
import { createApp, h, reactive } from 'vue';
import utils from '@plugin/admin/includes/utils';
import Modal from '../components/modal.vue';
import Icon from '../components/icon.vue';
import Button from '../components/button.vue';
import Search from '../components/search.vue';
import Library from './library.vue';

let state = null;

function mount() {

	if ( state ) return state;

	state = reactive( { open: false, value: null, onPick: null, round: 0 } );

	const el = document.createElement( 'div' );
	el.className = 'wps-ui-iconlib-host';
	document.body.appendChild( el );

	const app = createApp( {
		render() {
			if ( ! state.open ) return null;
			return h( Library, {
				key: state.round,
				value: state.value,
				onClose: () => { state.open = false; },
				onInsert: icon => {
					state.open = false;
					if ( typeof state.onPick === 'function' ) state.onPick( icon );
				},
			} );
		},
	} );

	app.component( 'wps-ui-modal', Modal );
	app.component( 'wps-ui-icon', Icon );
	app.component( 'wps-ui-button', Button );
	app.component( 'wps-ui-search', Search );
	app.mixin( { methods: utils } );
	app.mount( el );

	return state;

}

export function openIconLibrary( value, onPick ) {
	const host = mount();
	host.value = value || null;
	host.onPick = onPick;
	host.round++;
	host.open = true;
}
