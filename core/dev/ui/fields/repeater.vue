<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div class="wps-ui-repeater">

			<div class="wps-ui-repeater__rows" v-if="valueLikeFields && valueLikeFields.length">
				<div
					v-for="( singleItem, index ) in valueLikeFields"
					:key="value[ index ] && value[ index ]._wpsRowKey ? value[ index ]._wpsRowKey : index"
					class="wps-ui-repeater__row"
				>

					<template v-for="( field, key ) in singleItem">
						<div class="wps-ui-repeater__cell" :class="'wps-ui-repeater__cell--' + field.type" :key="key + '_' + index" :data-cell="key" v-if="checkFieldCondition( field ) && rowAllows( field, value[ index ] )">

							<input-text v-if="field.type == 'text'"
								:label="field.label"
								:name="key + '_' + index"
								:placeholder="field.placeholder"
								:field_options="getFieldOptions( field )"
								:value="value[ index ][ key ]"
								@input="updateElementField( value[ index ], key, $event )">
							</input-text>

							<input-select v-if="field.type == 'select'"
								:label="field.label"
								:name="key + '_' + index"
								:placeholder="field.placeholder"
								:options="field.options"
								:field_options="getFieldOptions( field )"
								:value="value[ index ][ key ]"
								@input="updateElementField( value[ index ], key, $event )"
								@update:modelValue="updateElementField( value[ index ], key, $event )">
							</input-select>

							<field-heading v-if="field.type == 'heading'"
								:label="field.label"
								:icon="field.icon">
							</field-heading>

							<input-hidden v-if="field.type == 'hidden'"
								:name="field.name"
								:value="value[ index ][ key ]">
							</input-hidden>

							<input-choose v-if="field.type == 'choose'"
								:label="field.label"
								:name="field.name"
								:options="field.options"
								:field_options="getFieldOptions( field )"
								:value="value[ index ][ key ]"
								@input="updateElementField( value[ index ], key, $event )"
								@update:modelValue="updateElementField( value[ index ], key, $event )">
							</input-choose>

							<input-slider v-if="field.type == 'slider'"
								:label="field.label"
								:name="key + '_' + index"
								:field_options="getFieldOptions( field )"
								:value="value[ index ][ key ]"
								@input="updateElementField( value[ index ], key, $event )">
							</input-slider>

							<input-increment v-if="field.type == 'number'"
								:label="field.label"
								:name="key + '_' + index"
								:placeholder="field.placeholder"
								:field_options="getFieldOptions( field )"
								:value="value[ index ][ key ]"
								@input="updateElementField( value[ index ], key, $event )">
							</input-increment>

							<input-icon v-if="field.type == 'icon'"
								:label="field.label"
								:name="key + '_' + index"
								:placeholder="field.placeholder"
								:field_options="getFieldOptions( field )"
								:value="value[ index ][ key ]"
								@input="updateElementField( value[ index ], key, $event )">
							</input-icon>

						</div>
					</template>

					<button type="button" class="wps-ui-iconbtn wps-ui-repeater__remove" :aria-label="removeText" :data-wps-ui-tip="removeText" data-wps-ui-tip-pos="top" @click.prevent="removeItem( index )">
						<wps-ui-icon name="trash" :size="16"></wps-ui-icon>
					</button>

				</div>
			</div>

			<wps-ui-button icon="plus" class="wps-ui-repeater__add" @click.prevent="addNewItem">{{ addText }}</wps-ui-button>

		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/repeater.vue';
import LegacyHidden from '../../admin/components/input-hidden.vue';
import IconControl from './icon.vue';
import { uiText } from './host';

import Heading from './heading.vue';
import Text from './text.vue';
import NumberInput from './number.vue';
import Select from './select';
import Slider from './slider.vue';
import Choose from './choose.vue';

/**
 * Rows of a few controls each, with a button to add a row and one to take
 * a row away. The rows and what is saved are those of the old control; the
 * controls inside are the new ones.
 */
export default {
	extends: Legacy,

	components: {
		'field-heading': Heading,
		'input-text': Text,
		'input-hidden': LegacyHidden,
		'input-select': Select,
		'input-choose': Choose,
		'input-slider': Slider,
		'input-increment': NumberInput,
		'input-icon': IconControl,
	},

	methods: {
		// A control can show only for some values of the other controls in its
		// own row: row_condition: { type: [ 'class', 'attribute' ] }.
		rowAllows( field, row ) {
			const rules = field && field.row_condition;
			if ( ! rules || ! row ) return true;
			return Object.keys( rules ).every( key => {
				const allowed = Array.isArray( rules[ key ] ) ? rules[ key ] : [ rules[ key ] ];
				return allowed.includes( row[ key ] );
			} );
		},

		// A new row starts with the default of each control, not empty.
		addNewItem() {
			const item = { _wpsRowKey: this.newRepeaterRowKey() };
			_.forEach( this.getRepeaterFields, field => {
				if ( typeof field.value !== 'undefined' ) item[ field.name ] = field.value;
				else item[ field.name ] = typeof field.default !== 'undefined' ? field.default : '';
			} );
			this.value.push( item );
		},
	},

	computed: {
		addText() {
			return uiText( this, 'ui-add-new', 'Add New' );
		},

		removeText() {
			return uiText( this, 'ui-remove', 'Remove' );
		},
	},
};
</script>
