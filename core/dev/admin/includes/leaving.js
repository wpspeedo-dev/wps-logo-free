/**
 * The question before a screen with unsaved changes is left. There is only ever
 * one, and it is asked by whoever the user turned to:
 *
 * - The Back (or Forward) button of the browser: the browser asks, with the same
 *   words as for a reload or a closed tab.
 * - A button or a link of the app: our own dialog.
 *
 * The browser asks only when the whole page goes, and a step between two screens
 * of the app does not do that. So the step is taken back, the page is loaded again
 * (now the browser asks), and when the user leaves, the new page takes the step
 * before the app starts. After Cancel nothing has moved.
 *
 * A screen needs a `beforeunload` that asks while it has changes, a
 * <vue-confirm-dialog>, and in beforeRouteLeave():
 *
 *   if ( ! this.dirty ) return next();
 *   askBeforeLeaving( this, { message, next } );
 */

const STORE = 'wpspeedo-leave-step';

// The step of the history the open screen stands on.
let here = null;
// The step the browser is taking right now, e.g. -1 for Back; 0 when it takes none.
let browserStep = 0;
// The browser is about to ask, or asks.
let browserAsks = false;
// The step to take after the reload the browser asks about.
let armedStep = 0;
let leavingStep = 0;
// Who waits for the answer of our own dialog, or null while it is closed.
let waiting = null;

const position = () => window.history.state ? window.history.state.position : null;
const wait = ( time ) => new Promise( ( resolve ) => setTimeout( resolve, time ) );

/** Call it before the router is made, so that it hears a step before the router does. */
export function watchSteps() {
	window.addEventListener( 'popstate', () => {
		const to = position();
		browserStep = Number.isFinite( to ) && Number.isFinite( here ) ? to - here : 0;
		// The router asks the screen in the same task.
		setTimeout( () => { browserStep = 0; } );
	}, true );

	// Only the reload made here takes a step; any other way out forgets it.
	window.addEventListener( 'beforeunload', () => {
		leavingStep = armedStep;
		armedStep = 0;
	}, true );

	window.addEventListener( 'pagehide', () => {
		if ( ! leavingStep ) return;
		try {
			window.sessionStorage.setItem( STORE, JSON.stringify( { step: leavingStep, from: window.location.href } ) );
		} catch {
			// Without storage the page opens again on the same screen.
		}
	} );
}

/** The router tells where the user is. */
export function followRouter( router ) {
	router.afterEach( ( to, from, failure ) => {
		if ( ! failure ) here = position();
	} );
}

/** Take the step the user confirmed on the page before this one, then start the app. */
export function takeStep( start ) {
	let left = null;
	try {
		left = JSON.parse( window.sessionStorage.getItem( STORE ) );
		window.sessionStorage.removeItem( STORE );
	} catch {
		// No storage: nothing to take.
	}

	if ( ! left || ! left.step || left.from !== window.location.href ) return start();

	let started = false;
	const once = () => {
		if ( started ) return;
		started = true;
		window.removeEventListener( 'popstate', once );
		start();
	};
	window.addEventListener( 'popstate', once );
	setTimeout( once, 1000 );
	window.history.go( left.step );
}

/** Let the browser ask: the address is the one of the screen again, then the page is loaded again. */
async function letBrowserAsk( step ) {
	browserAsks = true;
	for ( let tries = 0; tries < 20; tries++ ) {
		await wait( 25 );
		if ( position() === here ) break;
	}
	if ( position() !== here ) {
		window.history.go( here - position() );
		await wait( 100 );
	}
	armedStep = step;
	window.location.reload();
	// The page stands still while the browser asks; this runs after Cancel.
	setTimeout( () => { browserAsks = false; }, 100 );
}

/**
 * Ask, and answer the router.
 *
 * @param {Object}   screen          The screen (a component), for its texts and dialog.
 * @param {Object}   options
 * @param {string}   options.message What is lost.
 * @param {Function} options.next    next() of the router.
 * @param {Function} options.leave   Runs when the user leaves, in place of next().
 */
export function askBeforeLeaving( screen, { message, next, leave = () => next() } ) {

	// Our dialog is open already: whatever comes now waits for the same answer.
	if ( waiting ) return waiting.push( { next, leave } );

	if ( browserAsks ) return next( false );

	// A browser asks only on a page the user has touched.
	const canAsk = ! window.navigator.userActivation || window.navigator.userActivation.hasBeenActive;

	if ( browserStep && canAsk ) {
		letBrowserAsk( browserStep );
		return next( false );
	}

	waiting = [ { next, leave } ];
	screen.$confirm( {
		title: screen.trans_( 'unsaved-title' ),
		message,
		button: { no: screen.trans_( 'cancel' ), yes: screen.trans_( 'unsaved-leave' ) },
		callback: ( confirm ) => {
			const all = waiting || [];
			waiting = null;
			all.forEach( ( one ) => confirm ? one.leave() : one.next( false ) );
		},
	} );
}
