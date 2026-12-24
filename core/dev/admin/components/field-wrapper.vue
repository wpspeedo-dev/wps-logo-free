<template>
    
    <div :class="fieldClasses" :data-field="name">
        
        <div class="wps-field-core d-flex flex-wrap align-items-center" :class="[
            label ? 'wps-field--has-label' : '',
            field_options.responsive ? 'wps-field--has-devices' : '',
            field_options.divider ? `wps-field--divider-${field_options.divider}` : ''
        ]">

            <span class="wps-label-group wps-field-group--label d-flex flex-wrap align-items-center" v-if="label || field_options.responsive">

                <label class="wps-field-label" :for="name" v-if="label">{{label}}</label>

                <span class="wps-field-device" v-if="field_options.responsive">
                    <span class="wps-field-device--list">
                        <span v-for="device in get_devices()"
                            :key="device.name"
                            v-tooltip="{ content: device.title, container: '.wps-editor--panels, .wps-settings-wrapper', placement: 'right' }"
                            :class="['wps-panel-device--'+device.name, currentDevice == device.name && 'active']"
                            @click="changeDevice( $event, device.name )"
                        ><i :class="device.icon"></i></span>
                    </span>
                </span>

                <unit-template v-if="field_options.size_units" :field_options="field_options"></unit-template>

            </span>

            <span class="wps-field-group wps-field-group--content d-flex">
                <slot></slot>
            </span>
            
        </div>

        <div class="wps-field-extra" v-if="field_options.description">
            <div v-html="field_options.description"></div>
        </div>

    </div>

</template>

<script>

import { mapActions, mapState } from 'pinia'
import { useShortcodeStore } from '@plugin/admin/store'

export default {

	props: {

        name: {
			type: String,
            default: '',
            required: false,
        },

        label: {
			type: String,
            default: '',
            required: false,
        },
        
        field_options: {
            type: Object,
            required: false,
            default() {
                return {
                    separator: '',
                    label_block: false,
                    class: '',
                    description: ''
                }
            }
        }

    },
    
    computed: {

        ...mapState( useShortcodeStore, [ 'currentDevice' ] ),

        fieldClasses() {

            let classes = ['wps-field', `wps-field-type--${this.field_options.type}`];

            if ( this.field_options.class ) classes.push( this.field_options.class );
            if ( this.field_options.label_block ) classes.push( 'wps-field-block' );
            if ( this.field_options.separator ) classes.push( 'wps-field-separator--' + this.field_options.separator );

            return classes.join(' ');

        }

    },
	
	methods: {

        ...mapActions( useShortcodeStore, { $changeDevice: 'changeDevice' } ),
        
        changeDevice( event, device ) {

            event.stopPropagation();
            
            let $wrapper = jQuery(event.target).closest('.wps-field-device');
            let $current = $wrapper.find(`.wps-field-device--list > .wps-field-device--${device}`);
            let $active = $wrapper.find('.wps-field-device--list > .active');
            
            if ( $wrapper.hasClass('wps-field-device--open') ) {
                if ( ! $current.is($active) ) this.$changeDevice( device );
                $wrapper.removeClass('wps-field-device--open');
            } else {
                $wrapper.addClass('wps-field-device--open');
            }

        },

	}

}
</script>