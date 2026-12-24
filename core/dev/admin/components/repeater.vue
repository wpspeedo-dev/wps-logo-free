<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
        <div class="wps-field--repeater">

            <div class="wps-field--repeater-items" v-if="valueLikeFields">

                <span :id="name + '-move-help'" class="screen-reader-text">{{ repeaterText( 'ui-move-help', 'Use the up and down arrow keys to move this row.' ) }}</span>
                <span class="screen-reader-text" role="status" aria-live="polite">{{ moveStatus }}</span>

                <div class="list-group" ref="list">
                    <div
                        v-for="(singleItem, index) in valueLikeFields"
                        :key="value[index] && value[index]._wpsRowKey ? value[index]._wpsRowKey : index"
                        :class="['list-group-item d-flex align-items-center wps--repeater-single', `wps--repeater-single__${index}`]"
                    >

                            <div class="wps--repeater-drag-icon"
                                role="button"
                                tabindex="0"
                                :aria-label="moveLabel( index )"
                                :aria-describedby="name + '-move-help'"
                                @keydown.up.prevent="moveRow( index, -1 )"
                                @keydown.down.prevent="moveRow( index, 1 )">
                                <i aria-hidden="true" class="wps-ui-glyph wps-ui-glyph--arrows-out-cardinal"></i>
                            </div>

                            <template v-for="(field, key) in singleItem">
                            <div :class="['wps--repeater-single__field', `repeater-single__field-${key}`]" :key="key + '_' + index" v-if="checkFieldCondition(field)">

                                <input-text v-if="field.type == 'text'"
                                    :label="field.label"
                                    :name="key + '_' + index"
                                    :placeholder="field.placeholder"
                                    :field_options="getFieldOptions(field)"
                                    :value="value[index][key]"
                                    @input="updateElementField( value[index], key, $event )">
                                </input-text>

                                <input-select v-if="field.type == 'select'"
                                    :label="field.label"
                                    :name="key + '_' + index"
                                    :placeholder="field.placeholder"
                                    :options="field.options"
                                    :field_options="getFieldOptions(field)"
                                    :value="value[index][key]"
                                    @input="updateElementField( value[index], key, $event )"
                                    @update:modelValue="updateElementField( value[index], key, $event )">
                                </input-select>

                                <field-heading v-if="field.type == 'heading'"
                                    :label="field.label"
                                    :icon="field.icon">
                                </field-heading>

                                <input-hidden v-if="field.type == 'hidden'"
                                    :name="field.name"
                                    :value="value[index][key]">
                                </input-hidden>

                                <input-choose v-if="field.type == 'choose'"
                                    :label="field.label"
                                    :name="field.name"
                                    :options="field.options"
                                    :field_options="getFieldOptions(field)"
                                    :value="value[index][key]"
                                    @input="updateElementField( value[index], key, $event )"
                                    @update:modelValue="updateElementField( value[index], key, $event )">
                                </input-choose>

                                <input-slider v-if="field.type == 'slider'"
                                    :label="field.label"
                                    :name="key + '_' + index"
                                    :field_options="getFieldOptions(field)"
                                    :value="value[index][key]"
                                    @input="updateElementField( value[index], key, $event )">
                                </input-slider>

                                <input-increment v-if="field.type == 'number'"
                                    :label="field.label"
                                    :name="key + '_' + index"
                                    :placeholder="field.placeholder"
                                    :field_options="getFieldOptions(field)"
                                    :value="value[index][key]"
                                    @input="updateElementField( value[index], key, $event )">
                                </input-increment>

                                <input-icon v-if="field.type == 'icon'"
                                    compact
                                    :label="field.label"
                                    :name="key + '_' + index"
                                    :placeholder="field.placeholder"
                                    :field_options="getFieldOptions(field)"
                                    :value="value[index][key]"
                                    @input="updateElementField( value[index], key, $event )">
                                </input-icon>

                            </div>
                            </template>

                            <div class="wps--repeater-single__actions">
                                <button type="button" class="wps-repeater-remove" :aria-label="removeLabel" v-tooltip="{ content: removeLabel, placement: 'top' }" @click.prevent="removeItem(index)">
                                    <wps-ui-icon class="wps-repeater-remove__trash" name="trash" :size="16"></wps-ui-icon>
                                    <wps-ui-icon class="wps-repeater-remove__x" name="close" :size="12" :stroke="2.2"></wps-ui-icon>
                                </button>
                            </div>

                        </div>
                </div>

            </div>

            <div class="wps-repeater-undo" role="status" aria-live="polite">
                <template v-if="removed">
                    <span class="wps-repeater-undo__text">{{ removedLabel }}</span>
                    <button type="button" class="wps-repeater-undo__btn" ref="undo" @click.prevent="undoRemove">{{ undoLabel }}</button>
                </template>
            </div>

            <button class="wps-btn" ref="add" @click.prevent="addNewItem"><i class="wps-ui-glyph wps-ui-glyph--plus"></i> <span>Add New</span></button>

        </div>
    </field-wrapper>

</template>

<script>
import Sortable from 'sortablejs';
import Icon from '../../ui/components/icon.vue';

// How long a removed row can be brought back.
const UNDO_MS = 8000;

export default {

    components: {
        'wps-ui-icon': Icon,
    },

    data: () => ({
        drag: false,
        removed: null, // { row, index }: the last removed row, while it can be undone.
        moveStatus: '',
    }),

    mounted() {
        this.ensureRepeaterRowKeys();
        this.addDefaultItem();
        this.initSorting();
    },

    beforeUnmount() {
        if ( this.sortable ) this.sortable.destroy();
        clearTimeout( this.undoTimer );
    },

	props: {
        
		name: {
			type: String,
			required: false
		},

        label: {
			type: String,
            default: '',
            required: false,
        },

		value: {
			type: Array,
			required: true,
			default() {
                return [];
            }
		},
        
        fields: {
            type: Array,
            required: true,
            default() {
                return []
            }
        },

        field_options: {
            type: Object,
            required: false,
            default() {
                return {
                    prevent_empty: true,
                    separator: '',
                    label_block: true,
                    class: '',
                    description: ''
                }
            }
        },

        /**
         * Flat map of control names to current values (same shape as _checkCondition expects).
         * When set by the parent editor, repeater sub-field conditions stay in sync and the
         * repeater re-renders when sibling fields change.
         */
        conditionValues: {
            type: Object,
            default: null,
        },

    },

    computed: {

        dragOptions() {
            return {
                animation: 200,
                group: "description",
                disabled: false,
                ghostClass: "ghost"
            };
        },

        sortedFields: {

            get() {
                return this.value;
            },

            set( value ) {
                this.value.splice( 0, this.value.length );
                value.forEach( _val => {
                    this.value.push( _val );
                });
            }

        },

        valueLikeFields() {

            return this.sortedFields.map( singleVal => this.rowFieldMap( singleVal ) );

        },
        
        getRepeaterFields() {
            return this.fields.filter( _field => _field.name !== '_id' && _field.name !== '_wpsRowKey' );
        },

        removeLabel() {
            return this.repeaterText( 'ui-remove', 'Remove' );
        },

        removedLabel() {
            return this.repeaterText( 'ui-row-removed', 'Row removed.' );
        },

        undoLabel() {
            return this.repeaterText( 'ui-undo', 'Undo' );
        }

    },

	methods: {

        moveLabel( index, key = 'ui-move-row', fallback = 'Move row %1$d of %2$d' ) {
            return this.repeaterText( key, fallback )
                .replace( '%1$d', index + 1 )
                .replace( '%2$d', this.value ? this.value.length : 0 );
        },

        /**
         * Keyboard reorder (WCAG 2.1.1, 2.5.7): the drag handle moves its row
         * with the arrow keys, keeps focus and says where the row is now.
         */
        moveRow( index, step ) {
            const to = index + step;
            if ( ! Array.isArray( this.value ) || to < 0 || to >= this.value.length ) return;
            const moved = this.value.splice( index, 1 )[0];
            this.value.splice( to, 0, moved );
            this.moveStatus = this.moveLabel( to, 'ui-row-moved', 'Row moved to position %1$d of %2$d' );
            this.$nextTick( () => {
                const handles = this.$refs.list ? this.$refs.list.querySelectorAll( '.wps--repeater-drag-icon' ) : [];
                if ( handles[ to ] ) handles[ to ].focus();
            } );
        },

        /**
         * Rows move by their drag handle. Sortable moves the element; it is put
         * back at once and the row moves in the value instead, so Vue keeps
         * drawing the list (rows are keyed by _wpsRowKey).
         */
        initSorting() {
            if ( ! this.$refs.list ) return;
            this.sortable = Sortable.create( this.$refs.list, {
                handle: '.wps--repeater-drag-icon',
                animation: 150,
                ghostClass: 'ghost',
                onStart: () => { this.drag = true; },
                onEnd: ( event ) => {
                    this.drag = false;
                    const { oldIndex, newIndex, item, from } = event;
                    if ( oldIndex === newIndex ) return;
                    from.removeChild( item );
                    from.insertBefore( item, from.children[ oldIndex ] || null );
                    const moved = this.value.splice( oldIndex, 1 )[0];
                    this.value.splice( newIndex, 0, moved );
                },
            } );
        },

        newRepeaterRowKey() {
            return 'wps-rk-' + Date.now().toString( 36 ) + '-' + Math.random().toString( 36 ).slice( 2, 10 );
        },

        ensureRepeaterRowKeys() {
            if ( ! Array.isArray( this.value ) ) {
                return;
            }
            this.value.forEach( ( row ) => {
                if ( row && typeof row === 'object' && ! row._wpsRowKey ) {
                    this.$set( row, '_wpsRowKey', this.newRepeaterRowKey() );
                }
            } );
        },

        getField( field_key ) {
            return this.getRepeaterFields.find( _field => _field.name == field_key );
        },

        rowFieldMap( singleVal ) {

            let fields = {};

            if ( ! singleVal || typeof singleVal !== 'object' ) {
                return fields;
            }

            _.forEach( this.getRepeaterFields, _field => {

                let field = this.nonReactive( this.getField( _field.name ) );

                if ( _field.name in singleVal ) field.value = singleVal[_field.name];

                fields[_field.name] = field;

            } );

            return fields;

        },

        getFieldOptions( field_data ) {

            let options = {}
            let excluded = ['value', 'name', 'label', 'placeholder', 'options', 'fields'];

            for ( let _field in field_data ) {
                if ( _.includes(excluded, _field) ) continue;
                options[_field] = field_data[_field];
            }

            return options;

        },

        getConditionValues() {
            if ( this.conditionValues && typeof this.conditionValues === 'object' && ! Array.isArray( this.conditionValues ) ) {
                return this.conditionValues;
            }

            const fields = this.getShortcodeFields ? this.getShortcodeFields() : {};
            const values = {};

            _.forEach( fields, ( field, fieldKey ) => {
                if ( ! field || field.type === 'section' ) {
                    return;
                }
                if ( Object.prototype.hasOwnProperty.call( field, 'value' ) ) {
                    values[fieldKey] = field.value;
                } else if ( Object.prototype.hasOwnProperty.call( field, 'default' ) ) {
                    values[fieldKey] = this.nonReactive( field.default );
                } else {
                    values[fieldKey] = '';
                }
            } );

            return values;
        },

        checkFieldCondition( field ) {
            if ( ! field ) return false;
            return this._checkCondition( field, this.getConditionValues(), 'desktop' );
        },

        updateElementField( element, key, value ) {
            if ( ! element || typeof element !== 'object' ) return;
            if ( value && typeof value === 'object' && value.target && typeof value.target.value !== 'undefined' ) {
                this.$set( element, key, value.target.value );
                return;
            }
            this.$set( element, key, value );
        },

        addNewItem() {

            let newItem = {
                _wpsRowKey: this.newRepeaterRowKey(),
            };

            _.forEach( this.getRepeaterFields, field => {
                newItem[field.name] = typeof field.value !== 'undefined' ? field.value : '';

            });

            this.value.push( newItem );

        },

        addDefaultItem() {

            // if ( ! this.valueLikeFields || ! this.valueLikeFields.length ) {
            //     this.addNewItem();
            // }

        },

        repeaterText( key, fallback ) {
            const text = typeof this.trans_ === 'function' ? this.trans_( key ) : '';
            return text || fallback;
        },

        rowHasData( row ) {
            if ( ! row || typeof row !== 'object' ) return false;
            return Object.keys( row ).some( key => {
                if ( key === '_id' || key === '_wpsRowKey' ) return false;
                const val = row[ key ];
                if ( val && typeof val === 'object' ) return Object.values( val ).some( v => v !== '' && v !== null && typeof v !== 'undefined' );
                return val !== '' && val !== null && typeof val !== 'undefined';
            } );
        },

        /**
         * A row with something in it can be brought back for a few seconds
         * (Undo below the rows), so there is no confirm dialog.
         */
        removeItem( index ) {

            const row = this.value.splice( index, 1 )[0];

            clearTimeout( this.undoTimer );
            this.removed = this.rowHasData( row ) ? { row, index } : null;
            if ( this.removed ) {
                this.undoTimer = setTimeout( () => { this.removed = null; }, UNDO_MS );
            }

            // Keep the keyboard where it was: the next row's Remove, else Undo or Add New.
            this.$nextTick( () => {
                const list = this.$refs.list;
                const buttons = list ? list.querySelectorAll( '.wps-repeater-remove' ) : [];
                const next = buttons[ Math.min( index, buttons.length - 1 ) ];
                const target = next || this.$refs.undo || this.$refs.add;
                if ( target ) target.focus();
            } );

        },

        undoRemove() {

            if ( ! this.removed ) return;
            const { row, index } = this.removed;
            clearTimeout( this.undoTimer );
            this.removed = null;
            this.value.splice( Math.min( index, this.value.length ), 0, row );

            this.$nextTick( () => {
                const list = this.$refs.list;
                const buttons = list ? list.querySelectorAll( '.wps-repeater-remove' ) : [];
                if ( buttons[ index ] ) buttons[ index ].focus();
            } );

        }

	},

    watch: {

        value: {
            handler() {
                this.ensureRepeaterRowKeys();
            },
            deep: true,
        },

        valueLikeFields() {
            
            this.addDefaultItem();

        }

    }

}
</script>