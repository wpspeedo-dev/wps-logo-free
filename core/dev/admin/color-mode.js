/**
 * Which value the color inputs edit: 'light' or 'dark'. Shared by every
 * color input of an editor, so one switch flips them all, and watched by the
 * editor to show the preview in the same mode.
 */
import { reactive } from 'vue';

const colorMode = reactive( { mode: 'light' } );

export function setColorMode( mode ) {
	colorMode.mode = mode === 'dark' ? 'dark' : 'light';
}

export default colorMode;
