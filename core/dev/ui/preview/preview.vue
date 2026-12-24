<template>
	<div class="wps-ui-preview">

		<wps-ui-header product="Product" home-to="/ui-preview" :items="nav">
			<span class="wps-ui-badge wps-ui-badge--pro">Pro</span>
			<button type="button" class="wps-ui-iconbtn" aria-label="Help"><wps-ui-icon name="help" :size="20"></wps-ui-icon></button>
		</wps-ui-header>

		<wps-ui-page title="Components" lead="Every part of the admin UI, on one page. Development builds only.">

			<template #actions>
				<wps-ui-button icon="plus" variant="primary">Primary action</wps-ui-button>
			</template>

			<div class="wps-ui-preview__grid">

				<div class="wps-ui-box">
					<div class="wps-ui-box__head"><h2 class="wps-ui-h3">Buttons</h2></div>
					<div class="wps-ui-box__body wps-ui-preview__wrap">
						<wps-ui-button>Default</wps-ui-button>
						<wps-ui-button variant="primary">Primary</wps-ui-button>
						<wps-ui-button variant="ai" icon="sparkle">AI</wps-ui-button>
						<wps-ui-button variant="flame">Upgrade</wps-ui-button>
						<wps-ui-button variant="ghost">Ghost</wps-ui-button>
						<wps-ui-button variant="danger" icon="trash">Delete</wps-ui-button>
						<wps-ui-button variant="danger-fill">Delete all</wps-ui-button>
						<wps-ui-button size="sm">Small</wps-ui-button>
						<wps-ui-button disabled>Disabled</wps-ui-button>
						<wps-ui-button loading>Saving</wps-ui-button>
						<button type="button" class="wps-ui-iconbtn" aria-label="History" data-wps-ui-tip="History"><wps-ui-icon name="history" :size="18"></wps-ui-icon></button>
					</div>
				</div>

				<div class="wps-ui-box">
					<div class="wps-ui-box__head"><h2 class="wps-ui-h3">Toasts</h2></div>
					<div class="wps-ui-box__body wps-ui-preview__wrap">
						<wps-ui-button @click="toast( { type: 'success', message: 'Entry saved.' } )">Success</wps-ui-button>
						<wps-ui-button @click="toast( { type: 'error', message: 'Something went wrong!' } )">Error</wps-ui-button>
						<wps-ui-button @click="toast( { type: 'warning', message: 'Save your changes first, then import the file. Other edits would be lost with it.' } )">Warning</wps-ui-button>
						<wps-ui-button @click="toast( { type: 'info', message: 'Sorting by hand is a Pro feature.', action: { text: 'Upgrade to Pro', url: '#' } } )">Info with a link</wps-ui-button>
					</div>
				</div>

				<div class="wps-ui-box">
					<div class="wps-ui-box__head"><h2 class="wps-ui-h3">Inputs</h2></div>
					<div class="wps-ui-box__body wps-ui-col wps-ui-preview__stack">
						<input class="wps-ui-input" type="text" placeholder="Text input">
						<wps-ui-search v-model="search" placeholder="Search"></wps-ui-search>
						<textarea class="wps-ui-textarea" placeholder="Long text"></textarea>
						<div class="wps-ui-row">
							<wps-ui-switch v-model="on"></wps-ui-switch>
							<input type="checkbox" class="wps-ui-check" checked>
							<input type="checkbox" class="wps-ui-check">
							<wps-ui-segmented v-model="mode" :options="modes"></wps-ui-segmented>
						</div>
						<wps-ui-segmented v-model="device" :options="devices" icons-only></wps-ui-segmented>
					</div>
				</div>

				<div class="wps-ui-box">
					<div class="wps-ui-box__head"><h2 class="wps-ui-h3">Badges and notes</h2></div>
					<div class="wps-ui-box__body wps-ui-col wps-ui-preview__stack">
						<div class="wps-ui-preview__wrap">
							<span class="wps-ui-badge">Free</span>
							<span class="wps-ui-badge wps-ui-badge--pro">Pro</span>
							<span class="wps-ui-badge wps-ui-badge--new">New</span>
							<span class="wps-ui-badge wps-ui-badge--success">Active</span>
							<span class="wps-ui-badge wps-ui-badge--danger">Outdated</span>
							<wps-ui-lock></wps-ui-lock>
							<span class="wps-ui-chip">Chip</span>
							<span class="wps-ui-kbd">Esc</span>
						</div>
						<div class="wps-ui-note">A note in the tint color, for a plain hint.</div>
						<div class="wps-ui-note wps-ui-note--pro">An orange note, for the paid edition and AI.</div>
						<div class="wps-ui-note wps-ui-note--danger">A red note, for what cannot be undone.</div>
						<wps-ui-menu align="start">
							<template #trigger><wps-ui-button icon="more">Menu</wps-ui-button></template>
							<button type="button" class="wps-ui-menu__item"><wps-ui-icon name="edit"></wps-ui-icon>Rename</button>
							<button type="button" class="wps-ui-menu__item"><wps-ui-icon name="copy"></wps-ui-icon>Clone</button>
							<div class="wps-ui-menu__sep"></div>
							<button type="button" class="wps-ui-menu__item wps-ui-menu__item--danger"><wps-ui-icon name="trash"></wps-ui-icon>Delete</button>
						</wps-ui-menu>
						<wps-ui-button @click="modal = true">Open a window</wps-ui-button>
						<div class="wps-ui-tabs" role="tablist" aria-label="Tabs">
							<button type="button" class="wps-ui-tabs__item" v-for="item in tabs" :key="item" role="tab" :class="{ 'is-on': tab === item }" :aria-selected="tab === item ? 'true' : 'false'" @click="tab = item">{{ item }}</button>
						</div>
					</div>
				</div>

				<div class="wps-ui-box">
					<div class="wps-ui-box__head"><h2 class="wps-ui-h3">Controls</h2></div>
					<div class="wps-ui-box__body wps-ui-preview__narrow">
						<template v-for="field in fields" :key="field.name">
							<wps-ui-fields :field="field" :condition-values="{}"></wps-ui-fields>
						</template>
					</div>
				</div>

				<div class="wps-ui-box">
					<div class="wps-ui-box__head"><h2 class="wps-ui-h3">Table</h2></div>
					<table class="wps-ui-table">
						<thead><tr><th><input type="checkbox" class="wps-ui-check"></th><th>Name</th><th>Type</th><th></th></tr></thead>
						<tbody>
							<tr><td><input type="checkbox" class="wps-ui-check"></td><td><strong>Home page</strong></td><td>Grid</td><td><wps-ui-button size="sm">Edit</wps-ui-button></td></tr>
							<tr class="is-selected"><td><input type="checkbox" class="wps-ui-check" checked></td><td><strong>About page</strong></td><td>Carousel</td><td><wps-ui-button size="sm">Edit</wps-ui-button></td></tr>
						</tbody>
					</table>
					<wps-ui-empty icon="search" title="Nothing found" text="What a list shows when it has nothing to show."></wps-ui-empty>
				</div>

				<div class="wps-ui-preview__full">
					<h2 class="wps-ui-h3 wps-ui-preview__title">A list screen</h2>
					<div class="wps-ui-toolbar">
						<wps-ui-search v-model="listSearch" placeholder="Search"></wps-ui-search>
						<span class="wps-ui-toolbar__space"></span>
						<select class="wps-ui-select" aria-label="Sort by"><option>Newest first</option><option>Name (A to Z)</option></select>
					</div>
					<div class="wps-ui-bulk">
						<strong>Selected: 1</strong>
						<button type="button" class="wps-ui-linkbtn">Select all 14</button>
						<span class="wps-ui-bulk__space"></span>
						<wps-ui-button>Clear selection</wps-ui-button>
						<wps-ui-button variant="danger-fill" icon="trash">Delete selected</wps-ui-button>
					</div>
					<div class="wps-ui-tablebox">
						<table class="wps-ui-table">
							<thead><tr><th class="wps-ui-col-check"><input type="checkbox" class="wps-ui-check"></th><th>Type</th><th>Name</th><th>Code</th><th class="wps-ui-col-menu"></th></tr></thead>
							<tbody>
								<tr v-for="row in 2" :key="row" :class="{ 'is-selected': row === 2 }">
									<td class="wps-ui-col-check"><input type="checkbox" class="wps-ui-check" :checked="row === 2"></td>
									<td><span class="wps-ui-list__type"><span class="wps-ui-tile"><wps-ui-icon name="layout-grid" :size="16"></wps-ui-icon></span><span>Grid</span></span></td>
									<td><a href="#/ui-preview" class="wps-ui-list__name">Home page</a><span class="wps-ui-list__id">#{{ row }}</span></td>
									<td><div class="wps-ui-copy"><input type="text" readonly :value="'[code id=' + row + ']'" aria-label="Code"><button type="button">Copy</button></div></td>
									<td class="wps-ui-col-menu">
										<wps-ui-menu fixed>
											<template #trigger><button type="button" class="wps-ui-iconbtn" aria-label="Actions"><wps-ui-icon name="more" :size="18"></wps-ui-icon></button></template>
											<button type="button" class="wps-ui-menu__item"><wps-ui-icon name="edit" :size="15"></wps-ui-icon>Rename</button>
											<button type="button" class="wps-ui-menu__item wps-ui-menu__item--danger"><wps-ui-icon name="trash" :size="15"></wps-ui-icon>Delete</button>
										</wps-ui-menu>
									</td>
								</tr>
							</tbody>
						</table>
					</div>
					<div class="wps-ui-list__foot">
						<div class="wps-ui-list__muted">Showing 1 to 2 of 14</div>
						<div class="wps-ui-pager">
							<button type="button" disabled aria-label="Previous page"><wps-ui-icon name="chevron-left" :size="16"></wps-ui-icon></button>
							<button type="button" class="is-on" aria-current="page">1</button>
							<button type="button">2</button>
							<button type="button" aria-label="Next page"><wps-ui-icon name="chevron-right" :size="16"></wps-ui-icon></button>
						</div>
					</div>
				</div>

				<div class="wps-ui-preview__full">
					<h2 class="wps-ui-h3 wps-ui-preview__title">A settings screen</h2>
					<div class="wps-ui-split">
						<nav class="wps-ui-sidenav" aria-label="Sections">
							<a href="#/ui-preview" class="wps-ui-sidenav__item is-on" aria-current="page"><wps-ui-icon name="tools" :size="18"></wps-ui-icon><span>General</span></a>
							<a href="#/ui-preview" class="wps-ui-sidenav__item"><wps-ui-icon name="globe" :size="18"></wps-ui-icon><span>Texts</span></a>
							<a href="#/ui-preview" class="wps-ui-sidenav__item"><wps-ui-icon name="code" :size="18"></wps-ui-icon><span>Scripts</span></a>
						</nav>
						<div class="wps-ui-split__main">
							<div class="wps-ui-form">
								<h2 class="wps-ui-h2 wps-ui-form__title">General</h2>
								<div class="wps-ui-box wps-ui-form__box">
									<div class="wps-ui-box__head wps-ui-form__head">
										<h3 class="wps-ui-h3">Pages</h3>
										<p class="wps-ui-form__lead">A box for each heading, a row for each control: the label and its help on one side, the control on the other.</p>
									</div>
									<div class="wps-ui-form__rows">
										<template v-for="field in formFields" :key="field.name">
											<wps-ui-fields :field="field" :condition-values="{}"></wps-ui-fields>
										</template>
									</div>
								</div>
							</div>
						</div>
					</div>
					<div class="wps-ui-savebar wps-ui-preview__static">
						<div class="wps-ui-savebar__inner">
							<span class="wps-ui-savebar__state is-dirty">You have unsaved changes</span>
							<wps-ui-button variant="primary">Save</wps-ui-button>
						</div>
					</div>
				</div>

				<div class="wps-ui-preview__full">
					<h2 class="wps-ui-h3 wps-ui-preview__title">A start screen</h2>
					<div class="wps-ui-dash">
						<div class="wps-ui-dash__col">
							<section class="wps-ui-box wps-ui-card">
								<div class="wps-ui-card__head">
									<h3 class="wps-ui-h3 wps-ui-grow">Getting started</h3>
									<span class="wps-ui-muted wps-ui-sm">1 of 2 done</span>
								</div>
								<div class="wps-ui-progress" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Getting started"><span style="width:50%"></span></div>
								<ul class="wps-ui-steps">
									<li class="wps-ui-step is-done">
										<span class="wps-ui-step__mark" aria-hidden="true"><wps-ui-icon name="check" :size="13" :stroke="3"></wps-ui-icon></span>
										<span class="wps-ui-step__text">
											<span class="wps-ui-step__title">Add your entries<span class="wps-ui-sr"> (Done)</span></span>
											<span class="wps-ui-muted wps-ui-sm">Entries added: 12</span>
										</span>
										<a class="wps-ui-step__link" href="#/ui-preview">Entries</a>
									</li>
									<li class="wps-ui-step">
										<span class="wps-ui-step__mark" aria-hidden="true"></span>
										<span class="wps-ui-step__text">
											<span class="wps-ui-step__title">Place it on a page</span>
											<span class="wps-ui-muted wps-ui-sm">A short note under the step.</span>
										</span>
										<button type="button" class="wps-ui-linkbtn wps-ui-step__link">Show me</button>
									</li>
								</ul>
							</section>
							<section class="wps-ui-box wps-ui-card">
								<div class="wps-ui-card__head">
									<h3 class="wps-ui-h3 wps-ui-grow">Recent items</h3>
									<a href="#/ui-preview">All items</a>
								</div>
								<ul class="wps-ui-rows">
									<li class="wps-ui-rows__item" v-for="row in 2" :key="row">
										<span class="wps-ui-tile"><wps-ui-icon name="layout-grid" :size="16"></wps-ui-icon></span>
										<a class="wps-ui-rows__name" href="#/ui-preview" :id="'wps-ui-preview-row-' + row">Home page {{ row }}</a>
										<span class="wps-ui-rows__note">Grid · 2 hours ago</span>
										<wps-ui-button size="sm" href="#/ui-preview" :aria-describedby="'wps-ui-preview-row-' + row">Edit</wps-ui-button>
									</li>
								</ul>
							</section>
						</div>
						<div class="wps-ui-dash__col wps-ui-dash__col--side">
							<section class="wps-ui-box wps-ui-card wps-ui-card--ai">
								<span class="wps-ui-card__kicker"><wps-ui-icon name="sparkle" :size="18"></wps-ui-icon>AI Assistant</span>
								<h3 class="wps-ui-h3 wps-ui-card__lead">Describe the page. AI builds it.</h3>
								<form @submit.prevent>
									<textarea class="wps-ui-textarea" rows="3" placeholder="4 columns, round photos" aria-label="Describe the page"></textarea>
									<div class="wps-ui-row">
										<span class="wps-ui-muted wps-ui-sm wps-ui-grow">A note beside the button.</span>
										<wps-ui-button variant="primary" type="submit">Build it</wps-ui-button>
									</div>
								</form>
							</section>
							<div class="wps-ui-stats">
								<a class="wps-ui-stat" href="#/ui-preview"><span class="wps-ui-stat__label">Entries</span><span class="wps-ui-stat__value">12</span></a>
								<a class="wps-ui-stat" href="#/ui-preview"><span class="wps-ui-stat__label">Groups</span><span class="wps-ui-stat__value">4</span></a>
								<a class="wps-ui-stat" href="#/ui-preview"><span class="wps-ui-stat__label">Layouts</span><span class="wps-ui-stat__value">10</span></a>
							</div>
							<section class="wps-ui-box wps-ui-card">
								<div class="wps-ui-card__head">
									<h3 class="wps-ui-card__tag wps-ui-grow"><span class="wps-ui-badge wps-ui-badge--new">What's new</span></h3>
									<a href="#/ui-preview">Changelog</a>
								</div>
								<ul class="wps-ui-lines">
									<li><wps-ui-icon name="layout-tree" :size="15"></wps-ui-icon>A new layout</li>
									<li class="is-ai"><wps-ui-icon name="sparkle" :size="15"></wps-ui-icon>A line about the assistant</li>
									<li><a href="#/ui-preview"><wps-ui-icon name="book" :size="15"></wps-ui-icon>A line that is a link</a></li>
								</ul>
							</section>
						</div>
					</div>
				</div>

				<div class="wps-ui-box">
					<div class="wps-ui-box__head"><h2 class="wps-ui-h3">Icons</h2></div>
					<div class="wps-ui-box__body wps-ui-preview__icons">
						<span v-for="name in iconNames" :key="name" :title="name"><wps-ui-icon :name="name" :size="20"></wps-ui-icon><small>{{ name }}</small></span>
					</div>
				</div>

			</div>

		</wps-ui-page>

		<wps-ui-modal v-if="modal" title="A window" @close="modal = false">
			<p>Windows keep to one job and close with Escape, the cross, or a click outside.</p>
			<template #foot>
				<wps-ui-button @click="modal = false">Cancel</wps-ui-button>
				<wps-ui-button variant="primary" @click="modal = false">Done</wps-ui-button>
			</template>
		</wps-ui-modal>

	</div>
</template>

<script>
import { toast } from '../toast';
import icons from '../icons';

/**
 * Every part of the UI on one page, to look at while working on it.
 * Reached at #/ui-preview in development builds; not in a release.
 */
export default {
	provide() {
		return {
			wpsEditorField: name => this.fields.concat( this.formFields ).find( field => field.name == name ),
			wpsUiHost: {
				checkCondition: () => true,
				settingsValues: () => ( {} ),
				currentDevice: () => 'desktop',
				setUnit: ( name, unit ) => {
					const field = this.fields.find( _field => _field.name == name );
					if ( field ) field.unit = unit;
				},
				variants: {
					layout: { component: 'wps-ui-field-pills', icons: { grid: 'layout-grid', carousel: 'layout-carousel', ticker: 'layout-ticker' } },
					order: { component: 'wps-ui-field-segmented', icons: { ASC: 'sort-asc', DESC: 'sort-desc' } },
					form_format: { component: 'wps-ui-field-segmented' },
				},
			},
		};
	},

	methods: { toast },

	data: () => ( {
		listSearch: '',
		search: '',
		on: true,
		modal: false,
		mode: 'light',
		device: 'desktop',
		tab: 'First',
		tabs: [ 'First', 'Second', 'Third' ],
		modes: [ { value: 'light', label: 'Light', icon: 'sun' }, { value: 'dark', label: 'Dark', icon: 'moon' } ],
		devices: [ { value: 'desktop', label: 'Desktop', icon: 'desktop' }, { value: 'tablet', label: 'Tablet', icon: 'tablet' }, { value: 'mobile', label: 'Mobile', icon: 'mobile' } ],
		nav: [ { label: 'Overview', to: '/overview' }, { label: 'Components', to: '/ui-preview', active: true } ],
		iconNames: Object.keys( icons ),
		fields: [
			{ name: 'layout', type: 'select', label: 'Layout', value: 'grid', options: [ { label: 'Grid', value: 'grid' }, { label: 'Carousel', value: 'carousel' }, { label: 'Ticker', value: 'ticker', disabled: true } ] },
			{ name: 'action', type: 'select', label: 'Action', value: 'none', description: 'Help text sits under the control.', options: [ { label: 'None', value: 'none' }, { label: 'Open a page', value: 'page' }, { label: 'Open a window', value: 'modal' } ] },
			{ name: 'tags', type: 'select', label: 'Include', value: [ 'a' ], multiple: true, options: [ { label: 'First', value: 'a' }, { label: 'Second', value: 'b' }, { label: 'Third', value: 'c' } ] },
			{ name: 'order', type: 'select', label: 'Order', value: 'ASC', options: [ { label: 'ASC', value: 'ASC' }, { label: 'DESC', value: 'DESC' } ] },
			{ name: 'link', type: 'switcher', label: 'Whole card is a link', value: true },
			{ name: 'locked', type: 'upgrade_notice', label: 'Autoplay', text: 'Upgrade to Pro', value: '' },
			{ name: 'heading', type: 'heading', label: 'Sizes', value: '' },
			{ name: 'width', type: 'slider', label: 'Width', value: 1200, unit: 'px', size_units: [ 'px', '%', 'vw' ], range: { px: { min: 0, max: 2000, step: 1 }, '%': { min: 0, max: 100, step: 1 }, vw: { min: 0, max: 100, step: 1 } }, min: 0, max: 2000, step: 1, responsive: { max: 'desktop' } },
			{ name: 'speed', type: 'slider', label: 'Speed', value: 800, min: 0, max: 2000, step: 10 },
			{ name: 'columns', type: 'number', label: 'Columns', value: 3, min: 1, max: 6, step: 1, has_controls: true, responsive: { max: 'desktop' } },
			{ name: 'padding', type: 'dimensions', label: 'Padding', value: { top: 10, right: 10, bottom: 10, left: 10, linked: true }, unit: 'px', size_units: [ 'px', 'em' ], tooltips: { top: 'Top', right: 'Right', bottom: 'Bottom', left: 'Left', link: 'Link together' }, placeholder: '' },
			{ name: 'name_color', type: 'color', label: 'Name color', value: '#1F2FD6', back_enabled: true, dark_key: 'name_color_dark' },
			{ name: 'name_color_dark', type: 'color', label: 'Name color', value: '', dark_of: 'name_color' },
			{ name: 'text_color', type: 'color', label: 'Text color', value: '', back_enabled: true },
			{ name: 'show', type: 'choose', label: 'Photo', value: '', toggle: true, options: { 'true': { title: 'Show', icon: 'wps-ui-glyph wps-ui-glyph--eye' }, 'false': { title: 'Hide', icon: 'wps-ui-glyph wps-ui-glyph--eye-slash' } } },
			{ name: 'align', type: 'choose', label: 'Align', value: 'left', toggle: false, options: { left: { title: 'Left', icon: 'wps-ui-glyph wps-ui-glyph--text-align-left' }, center: { title: 'Center', icon: 'wps-ui-glyph wps-ui-glyph--text-align-center' }, right: { title: 'Right', icon: 'wps-ui-glyph wps-ui-glyph--text-align-right' } } },
			{ name: 'css_class', type: 'text', label: 'CSS class', value: '', placeholder: 'my-class' },
			{ name: 'size', type: 'custom_image_size', label: 'Custom size', value: { width: 400, height: 300, crop: true }, tooltips: { width: 'Width', height: 'Height', crop: 'Crop', apply: 'Apply' } },
		],
		formFields: [
			{ name: 'form_name', type: 'text', label: 'Name', value: 'Entry', description: 'Help text sits under the label.' },
			{ name: 'form_archive', type: 'switcher', label: 'Archive page', value: true },
			{ name: 'form_format', type: 'select', label: 'Link format', value: 'link', options: [ { label: 'Link', value: 'link' }, { label: 'Plain text', value: 'text' }, { label: 'Button', value: 'button', disabled: true } ] },
			{ name: 'form_locked', type: 'upgrade_notice', label: 'Schema', text: 'Upgrade to Pro', value: '' },
			{ name: 'form_rules', type: 'repeater', label: 'Rules', label_block: true, description: 'Rows of controls, with a button to add a row.', value: [ { kind: 'class', name: 'night-mode' } ], fields: [
				{ name: 'kind', type: 'select', label: 'Type', value: 'class', options: [ { label: 'Class', value: 'class' }, { label: 'Attribute', value: 'attribute' } ] },
				{ name: 'name', type: 'text', label: 'Name', value: '', placeholder: 'e.g. night-mode' },
			] },
			{ name: 'form_css', type: 'code', label: 'CSS', label_block: true, value: '.card { color: red; }', mode: 'css', lineNumbers: true },
		],
	} ),
};
</script>

<style lang="scss">
.wps-ui {
	.wps-ui-preview__grid {
		display: grid;
		grid-template-columns: repeat( auto-fill, minmax( 380px, 1fr ) );
		gap: 20px;
		align-items: start;
	}

	.wps-ui-preview__wrap {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}

	.wps-ui-col.wps-ui-preview__stack {
		gap: 12px;
	}

	.wps-ui-preview__narrow {
		max-width: 320px;
	}

	// A whole screen, across the columns.
	.wps-ui-preview__full {
		grid-column: 1 / -1;
	}

	.wps-ui-h3.wps-ui-preview__title {
		margin-bottom: 12px;
	}

	// The bar of a real screen sticks to the foot of the window.
	.wps-ui-savebar.wps-ui-preview__static {
		position: static;
	}

	.wps-ui-preview__icons {
		display: grid;
		grid-template-columns: repeat( auto-fill, minmax( 84px, 1fr ) );
		gap: 12px 6px;

		span {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 5px;
		}

		small {
			font-size: 10.5px;
			color: var(--wps-ui-muted);
			text-align: center;
		}
	}
}
</style>
