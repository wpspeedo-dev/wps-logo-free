/**
 * The way to help when the assistant or a save did not work (Core\Help):
 * the support form with Pro, the WordPress.org forum or the docs without.
 */
import { toast, dismissToasts } from '@core/ui/toast';
import utils from '@plugin/admin/includes/utils';

export const help = () => ( utils.getAdminData( 'ai' ) || {} ).help || { kind: '' };

/**
 * Pro: open the support form, filled in. Resolves when it is open.
 *
 * The tab is opened by the click itself: one opened after the answer of the
 * server would be a popup, which browsers block.
 */
export function contactUs( { ask = '', said = '', where = '' } = {} ) {
	const { url, text } = help();
	const tab = window.open( '', '_blank' );
	if ( tab ) {
		tab.opener = null;
		tab.document.title = text.opening;
		tab.document.body.textContent = text.opening;
	}
	const go = address => {
		if ( tab && ! tab.closed ) {
			tab.location.replace( address );
		} else if ( ! tab ) {
			toast( { type: 'info', message: text.opened, delay: 0, closeLabel: utils.trans_('close'), action: { text: text.link, url: address } } );
		}
	};
	return new Promise( resolve => {
		utils.ajax( { data: { route: 'support_open', ask, said, where } } )
			.then( ( { data } ) => go( ( data && data.url ) || url ) )
			.fail( () => go( url ) )
			.always( resolve );
	} );
}

/**
 * Free: the text for a topic in the forum.
 */
export function forumText( { ask = '', said = '' } = {} ) {
	const { runs_on: runsOn, text } = help();
	return [ ask, said && utils.sprintf( text.said, said ), runsOn ].filter( Boolean ).join( '\n\n' );
}

/**
 * Copy a text. Resolves with whether the browser did it.
 */
export function copyText( value ) {
	if ( ! navigator.clipboard || ! navigator.clipboard.writeText ) return Promise.resolve( false );
	return navigator.clipboard.writeText( value ).then( () => true, () => false );
}

/**
 * Something could not be saved: what happened, once more, and the way to help.
 *
 * @param {Object}   res       Failed answer of jQuery.
 * @param {Object}   options
 * @param {Function} options.retry Saves again.
 * @param {string}   options.what  '' for a shortcode, 'settings' for the Settings page.
 * @param {string}   options.where Where in the plugin.
 */
export function notifySaveError( res, { retry, what = '', where = '' } = {} ) {
	const { kind, url, text } = help();
	if ( ! kind ) return utils.notifyError( res );

	const data = res && res.responseJSON && res.responseJSON.data;
	const reason = typeof data === 'string' ? data : ( data && data.message ) || '';
	const title = text[ what ? 'not_saved_' + what : 'not_saved' ];
	const said = [ title + '.', reason, res && res.status ? `HTTP ${ res.status }` : '' ].filter( Boolean ).join( ' ' );

	dismissToasts();

	const actions = [];
	if ( retry ) actions.push( { text: text.try_again, primary: true, run: retry } );
	actions.push( kind === 'us'
		? { text: text.link, keep: true, run: () => contactUs( { said, where } ) }
		: { text: text.link, url }
	);

	return toast( {
		type: 'error',
		title,
		message: reason || text.not_saved_text,
		note: text.note,
		actions,
		closeLabel: utils.trans_('close'),
	} );
}
