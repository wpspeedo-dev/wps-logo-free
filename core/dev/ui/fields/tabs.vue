<template>
	<div class="wps-ui-innertabs">

		<div class="wps-ui-seg wps-ui-seg--block" role="tablist">
			<button type="button" class="wps-ui-seg__item" role="tab" :class="{ 'is-on': tab.active }" :aria-selected="tab.active ? 'true' : 'false'" v-for="tab in tabItems" :key="tab.name" @click.prevent="makeActive( tab )">{{ tab.label }}</button>
		</div>

		<div class="wps-ui-innertabs__content">
			<template v-for="_field in activeTabFields()">
				<wps-ui-field-group :field="_field" :key="_field.name" :group_data="groupFields( _field )" :condition-values="conditionValues" v-if="_field.type == 'popover_toggle' && checkCondition( _field )"></wps-ui-field-group>
				<wps-ui-fields :field="_field" :key="_field.name" :condition-values="conditionValues" v-else-if="! _field.innerGroup && checkCondition( _field )"></wps-ui-fields>
			</template>
		</div>

	</div>
</template>

<script>
import Legacy from '../../admin/components/field-tabs.vue';
import { hostMixin } from './host';

/**
 * A few controls under small tabs (Normal / Hover). A tab can hold groups
 * (popover.vue) too.
 */
export default {
	extends: Legacy,
	mixins: [ hostMixin ],

	methods: {
		checkCondition( field ) {
			return this.uiCheckCondition( field );
		},

		// The controls of a group (a popover) inside the open tab. The page
		// marks them with the prefix of their group.
		groupFields( group ) {
			return this.activeTabFields().filter( field => field.innerGroup && field.innerGroup === group.groupPrefix );
		},
	},
};
</script>
