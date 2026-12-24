import { toast, dismissToasts } from '@core/ui/toast';
import utils from '@plugin/admin/includes/utils';

/**
 * A message in the corner of the admin app (core/dev/ui/toast.js).
 *
 * type: success | error | warning | info; 'complete' (something was removed
 * or copied) looks like success. Without a type it is an error, without a
 * message "Something went wrong!". clearAll closes the ones before it.
 */
export default function ( options = {} ) {

	if ( options.clearAll ) dismissToasts();

	const type = options.type || 'error';

	return toast( {
		type: type === 'complete' ? 'success' : type,
		message: ( typeof options.message === 'string' && options.message ) || utils.trans_('something-wrong'),
		delay: options.delay,
		closeLabel: utils.trans_('close'),
		onClose: options.callback,
	} );

}
