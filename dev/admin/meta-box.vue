<template>
    <div class="wps-meta-box--area wps-mb">

        <nav class="wps-mb__nav" :aria-label="trans_('mb-sections')">
            <a v-for="item in navItems" :key="item.id" :href="'#' + item.id" :class="['wps-mb__nav-item', activeNav === item.id && 'is-on']" :aria-current="activeNav === item.id ? 'true' : null" @click.prevent="goTo( item.id )">
                <span>{{ item.label }}</span>
                <span class="wps-mb__nav-count" v-if="item.count">{{ item.count }}</span>
            </a>
        </nav>

        <div class="wps-mb__body">
            <template v-for="section in sections" :key="section.name">

                <section :id="'wps-mb-' + section.name" :class="sectionClasses( section )" v-if="checkCondition(section)">

                    <header class="wps-mb-card__head">
                        <div class="wps-mb-card__heading">
                            <h2 class="wps-section--title">{{section.label}}</h2>
                            <p class="wps-mb-card__desc" v-if="section.description">{{ section.description }}</p>
                        </div>
                        <div class="wps-mb-card__tool" v-if="headerField( section )">
                            <fields-template :field="headerField( section )" :condition-values="conditionFieldValues"></fields-template>
                        </div>
                    </header>

                    <div class="wps-section--fields wps-mb-grid">
                        <template v-for="field in getSectionFields(section.name)" :key="field.name">
                            <fields-template :field="field" :condition-values="conditionFieldValues" v-if="! isHeaderField( section, field ) && excludeTabs(field) && excludeGroups(field) && checkCondition(field)"></fields-template>
                        </template>
                    </div>

                </section>

            </template>

            <input type="hidden" name="_wps_logo_meta_data" v-model="getJSON">
        </div>

    </div>
</template>

<script>

import { mapState } from 'pinia';
import { useShortcodeStore } from './store';

export default {

    provide() {
        return {
            wpsEditorField: ( name ) => this.fields[ name ],
        };
    },

    props: {
        
        meta_data: {
			type: String,
            default: '',
            required: false,
        }

    },
    
    data() {
        return {
            fields: {},
            activeNav: '',
            // Sections printed by PHP after this box (the logo for dark backgrounds).
            extraNav: [],
        }
    },

    computed: {

        sections() {

            let fields = _.filter( this.fields, _field => {
                return _field.type == 'section';
            });

            return _.indexBy( fields, 'name' );

        },

        sectionFields() {

            let fields = _.filter( this.fields, _field => {
                return _field.type != 'section';
            });

            return _.indexBy( fields, 'name' );

        },

        getJSON() {
            return JSON.stringify( this.getSettingsForSave() );
        },

        conditionFieldValues() {
            return this.getSettingsForSave();
        },

        // The menu on the left: every section, with how much of it is filled.
        navItems() {
            const items = [];
            _.forEach( this.sections, section => {
                if ( ! this.checkCondition( section ) ) return;
                items.push( { id: 'wps-mb-' + section.name, label: section.nav_label || section.label, count: this.sectionCount( section ) } );
            });
            this.extraNav.forEach( item => {
                items.push( { id: item.id, label: item.label, count: item.toggle ? this.trans_( item.open ? 'mb-on' : 'mb-off' ) : '' } );
            });
            return items;
        },

        ...mapState( useShortcodeStore, [ 'currentDevice' ] ),

    },

    mounted() {

        this.setFields();

        this.$nextTick( () => {
            this.readExtraSections();
            this.activeNav = this.navItems.length ? this.navItems[0].id : '';
            window.addEventListener( 'scroll', this.onScroll, { passive: true } );
            document.addEventListener( 'wps-mb-section-toggle', this.readExtraSections );
        });

    },

    beforeUnmount() {
        window.removeEventListener( 'scroll', this.onScroll );
        document.removeEventListener( 'wps-mb-section-toggle', this.readExtraSections );
    },

    methods: {

        sectionClasses( section ) {
            const classes = [ 'wps-section', 'wps-section--' + section.name, 'wps-mb-card' ];
            return classes;
        },

        // A switch named by the section shows in its header .
        headerField( section ) {
            const field = section.header_control ? this.fields[ section.header_control ] : null;
            return field && field.type === 'switcher' ? field : null;
        },

        isHeaderField( section, field ) {
            const header = this.headerField( section );
            return !! header && header.name === field.name;
        },

        fieldValue( name ) {
            const field = this.fields[ name ];
            if ( ! field ) return '';
            return 'value' in field ? field.value : field.default;
        },

        isFilled( value ) {
            if ( value === null || value === undefined || value === false ) return false;
            if ( typeof value === 'object' ) return ! _.isEmpty( value );
            return String( value ).trim() !== '';
        },

        // "4/5" for fields, the number of rows for a list, On/Off for a section with a switch.
        sectionCount( section ) {
            const header = this.headerField( section );
            if ( header ) {
                return this.trans_( this.fieldValue( header.name ) ? 'mb-on' : 'mb-off' );
            }
            const fields = this.getSectionFields( section.name ).filter( field => ! this.isHeaderField( section, field ) && this.checkCondition( field ) && ! field.dark_of );
            const repeater = fields.find( field => field.type === 'repeater' );
            if ( repeater ) {
                const rows = this.fieldValue( repeater.name );
                return Array.isArray( rows ) && rows.length ? String( rows.length ) : '';
            }
            const counted = fields.filter( field => [ 'text', 'number', 'select', 'textarea' ].includes( field.type ) );
            if ( ! counted.length ) return '';
            const filled = counted.filter( field => this.isFilled( this.fieldValue( field.name ) ) ).length;
            return filled + '/' + counted.length;
        },

        readExtraSections() {
            const box = this.$el && this.$el.closest ? this.$el.closest( '.inside' ) : null;
            if ( ! box ) return;
            this.extraNav = Array.from( box.querySelectorAll( '.wps-mb-extra' ) ).map( section => ( {
                id: section.id,
                label: ( section.querySelector( '.wps-section--title' ) || {} ).textContent || '',
                toggle: section.hasAttribute( 'data-toggle' ),
                open: ! section.classList.contains( 'is-closed' ),
            } ) );
        },

        goTo( id ) {
            const target = document.getElementById( id );
            if ( ! target ) return;
            this.activeNav = id;
            this.scrollLock = Date.now();
            const top = target.getBoundingClientRect().top + window.scrollY - 52;
            window.scrollTo( { top, behavior: 'smooth' } );
        },

        // The menu follows the section at the top of the screen.
        onScroll() {
            if ( this.scrollLock && Date.now() - this.scrollLock < 800 ) return;
            let current = '';
            this.navItems.forEach( item => {
                const el = document.getElementById( item.id );
                if ( el && el.getBoundingClientRect().top - 120 <= 0 ) current = item.id;
            });
            this.activeNav = current || ( this.navItems[0] && this.navItems[0].id ) || '';
        },

        getSettingsForSave() {

            let fields = {};

            _.forEach( this.fields, ( field, fieldKey ) => {
                if ( field.type !== 'section' ) {
                    fields[fieldKey] = '';
                    if ( 'value' in field ) {
                        fields[fieldKey] = field.value;
                    } else if ( 'default' in field ) {
                        fields[fieldKey] = this.nonReactive(field.default);
                    }
                }
            });
            
            return fields;

        },
        
        getSectionFields( section_name ) {
            return _.filter( this.fields, {'section': section_name} );
        },

        setFields() {

            let _fields = this.getFields();

            let _prop_fields = {};
            const raw = typeof this.meta_data === 'string' ? this.meta_data.trim() : '';

            if ( raw !== '' ) {
                try {
                    _prop_fields = JSON.parse( raw );
                } catch ( e ) {
                    _prop_fields = {};
                }
            }

            if ( ! _prop_fields || typeof _prop_fields !== 'object' || Array.isArray( _prop_fields ) ) {
                _prop_fields = {};
            }

            _.forEach( _fields, ( field, field_key ) => {

                if ( field.type !== 'section' ) {

                    if ( field_key in _prop_fields ) {

                        let nonReacData = _prop_fields[field_key];

                        if ( field.type == 'repeater' ) {
                            const normalizedRepeater = this.normalizeRepeaterValue( nonReacData );
                            if ( ! _.isEmpty(normalizedRepeater) && _.isArray(normalizedRepeater) && normalizedRepeater.every( _itm => _.isEmpty(_itm) ) ) {
                                _fields[field_key]['value'] = [];
                            } else {
                                _fields[field_key]['value'] = normalizedRepeater;
                            }
                        } else {
                            _fields[field_key]['value'] = nonReacData;
                        }

                    } else {

                        if ( 'default' in _fields[field_key] ) {
                            _fields[field_key]['value'] = _fields[field_key]['default'];
                        } else {
                            _fields[field_key]['value'] = field.type == 'repeater' ? [] : '';
                        }

                    }

                }

            });

            this.fields = _fields;

        },

        getFields() {
            return this.getShortcodeFields();
        },

        inferIconLibrary( iconClass ) {
            if ( typeof iconClass !== 'string' ) return '';
            const icon = iconClass.trim();
            if ( icon.startsWith( 'fab ' ) ) return 'brands';
            if ( icon.startsWith( 'far ' ) ) return 'regular';
            if ( icon.startsWith( 'fas ' ) ) return 'solid';
            return '';
        },

        normalizeRepeaterItem( item ) {
            if ( ! item || typeof item !== 'object' || Array.isArray( item ) ) {
                return {};
            }

            const normalized = {};

            Object.keys( item ).forEach( ( key ) => {
                let value = item[key];

                if ( key === '_wpsRowKey' ) {
                    normalized[key] = value;
                    return;
                }

                if ( value && typeof value === 'object' && ! Array.isArray( value ) ) {
                    if ( Object.prototype.hasOwnProperty.call( value, 'value' ) && ! Object.prototype.hasOwnProperty.call( value, 'icon' ) && ! Object.prototype.hasOwnProperty.call( value, 'library' ) ) {
                        value = value.value;
                    }
                }

                if ( key.indexOf( 'icon' ) > -1 && typeof value === 'string' && value.trim() !== '' ) {
                    value = {
                        icon: value,
                        library: this.inferIconLibrary( value ),
                    };
                }

                normalized[key] = value;
            } );

            return normalized;
        },

        normalizeRepeaterValue( value ) {
            if ( ! Array.isArray( value ) ) {
                return [];
            }

            return value.map( ( item ) => this.normalizeRepeaterItem( item ) );
        },

        checkCondition( field ) {
            return this._checkCondition( field, this.getSettingsForSave(), this.currentDevice );
        }

    }

}
</script>