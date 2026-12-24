import Field from './field.vue';

/**
 * An old control as it is, inside the new frame. For the controls whose
 * inside is not redrawn yet (code editor, long text, hidden values).
 */
export default function framed( Legacy ) {
	return {
		extends: Legacy,
		components: { 'field-wrapper': Field },
		// The old control's own (scoped) styles still find its markup.
		__scopeId: Legacy.__scopeId,
	};
}
