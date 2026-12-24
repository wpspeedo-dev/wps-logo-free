import { createPinia } from 'pinia';

export { useShortcodeStore } from './shortcode';
export { useSettingsStore } from './settings';

// One Pinia instance shared by every Vue app on the page (the admin app, and
// the meta box apps on the logo edit screen).
export const pinia = createPinia();
