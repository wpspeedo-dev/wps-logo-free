import { h } from 'vue';
import Legacy from '../../admin/components/input-select/components/Select.vue';
import Field from './field.vue';
import Icon from '../components/icon.vue';

// The remove button of a chosen value: the design system's close icon. The old
// one was a filled 10px drawing, cut and blurred at the size of the chip.
const Deselect = {
	name: 'WpsUiDeselect',
	render: () => h( Icon, { name: 'close', size: 12, stroke: 2.4 } ),
};

/**
 * The dropdown keeps its markup and behavior; only its frame is new.
 * Its look is in scss/_fields.scss.
 */
export default {
	extends: Legacy,
	components: { 'field-wrapper': Field },

	props: {
		// The old dropdown takes its direction from the text it shows. In a
		// right-to-left admin this one follows the screen, like every other
		// control: its arrow and its text change sides together.
		dir: {
			type: String,
			default: () => ( document.documentElement.dir === 'rtl' ? 'rtl' : 'auto' ),
		},

		// Parts of the old dropdown drawn with the design system's icons.
		components: {
			type: Object,
			default: () => ( { Deselect } ),
		},
	},
};
