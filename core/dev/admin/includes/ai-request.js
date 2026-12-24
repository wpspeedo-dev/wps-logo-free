/**
 * A request for the AI assistant that was written outside the editor (on the
 * Overview screen). It is kept in memory only and handed over once: the
 * editor that opens next takes it.
 */

let pending = '';

export function setAiRequest( text ) {
	pending = String( text || '' ).trim();
}

export function takeAiRequest() {
	const text = pending;
	pending = '';
	return text;
}
