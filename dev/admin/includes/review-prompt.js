import { reactive } from 'vue';
import Utils from './utils';

/**
 * The review request of the app (Rating_Notice::client_config()). One state
 * for the whole app: once it is answered on one screen it is gone from all.
 *
 * `config` is null when the site must not be asked now.
 * `open` is true while the request is on screen.
 */
export const reviewPrompt = reactive( {
	config: ( window._wps_logo_data && window._wps_logo_data.review_prompt ) || null,
	open: false,
} );

/**
 * Show the request, if the site can be asked now: the server sends a
 * config only at a good moment (Review_Moment).
 *
 * @return {boolean} Whether it is shown.
 */
export function askForReview() {
	if ( ! reviewPrompt.config ) return false;
	reviewPrompt.open = true;
	return true;
}

/**
 * Answer the request, as the buttons of the admin notice do: "dismiss" asks
 * again later, "rate" once more later (Rating_Notice::note_opened()),
 * "disable" never again.
 *
 * @param {'dismiss'|'rate'|'disable'} actionType
 */
export function answerReview( actionType ) {
	const config = reviewPrompt.config;
	reviewPrompt.open = false;
	reviewPrompt.config = null;
	if ( ! config ) return;
	Utils.ajax( {
		data: {
			action: config.action,
			_wpnonce: config.nonce,
			action_type: actionType,
			notification_type: 'notice',
			notice_id: config.notice_id,
			trigger_time: config.trigger_time,
		},
	}, false );
}
