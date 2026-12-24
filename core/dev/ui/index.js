/**
 * The WPSpeedo admin UI: shared look and parts for every product.
 * Rules and tokens: core/DESIGN.md.
 *
 *   import WpsUi from '@core/ui';
 *   app.use( WpsUi );
 *
 * Registers the wps-ui-* components. Every screen that uses them puts the
 * class "wps-ui" on its root element; the styles live in core/dev/ui/scss.
 * Every `title` inside `.wps-ui` shows as the design system's tooltip
 * (tooltip.js).
 */
import Icon from './components/icon.vue';
import Button from './components/button.vue';
import Switch from './components/switch.vue';
import Segmented from './components/segmented.vue';
import Lock from './components/lock.vue';
import Search from './components/search.vue';
import Menu from './components/menu.vue';
import Dropdown from './components/dropdown.vue';
import Modal from './components/modal.vue';
import Empty from './components/empty.vue';
import IconPicker from './components/icon-picker.vue';
import Glyph from './components/glyph.vue';

import Field from './fields/field.vue';
import Unit from './fields/unit.vue';
import Fields from './fields/fields.vue';
import FieldTabs from './fields/tabs.vue';
import FieldGroup from './fields/popover.vue';
import FieldPills from './fields/pills.vue';
import FieldSegmented from './fields/segmented.vue';
import FieldGallery from './fields/gallery.vue';

import Logo from './shell/logo.vue';
import Header from './shell/header.vue';
import Page from './shell/page.vue';
import Section from './shell/section.vue';

import { installTooltips } from './tooltip';

export const components = {
	'wps-ui-icon': Icon,
	'wps-ui-button': Button,
	'wps-ui-switch': Switch,
	'wps-ui-segmented': Segmented,
	'wps-ui-lock': Lock,
	'wps-ui-search': Search,
	'wps-ui-menu': Menu,
	'wps-ui-dropdown': Dropdown,
	'wps-ui-modal': Modal,
	'wps-ui-empty': Empty,
	'wps-ui-icon-picker': IconPicker,
	'wps-ui-glyph': Glyph,

	'wps-ui-field': Field,
	'wps-ui-unit': Unit,
	'wps-ui-fields': Fields,
	'wps-ui-field-tabs': FieldTabs,
	'wps-ui-field-group': FieldGroup,
	'wps-ui-field-pills': FieldPills,
	'wps-ui-field-segmented': FieldSegmented,
	'wps-ui-field-gallery': FieldGallery,

	'wps-ui-logo': Logo,
	'wps-ui-header': Header,
	'wps-ui-page': Page,
	'wps-ui-section': Section,
};

export default {
	install( app ) {
		Object.keys( components ).forEach( name => app.component( name, components[ name ] ) );
		installTooltips();
	},
};
