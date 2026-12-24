<template>
    <div class="wps-field-tabs--wrapper">
        
        <div class="wps-field-tabs d-flex justify-content-center align-items-center">
            <button class="wps-btn btn-xs" :class="{ 'active': tab.active }" v-for="tab in tabItems" :key="tab.name" @click.prevent="makeActive(tab)">{{ tab.label }}</button>
        </div>

        <div class="wps-field-tabs-content">
            <template v-for="field in activeTabFields()">
                <fields-template :field="field" :key="field.name" :condition-values="conditionValues" v-if="checkCondition(field)"></fields-template>
            </template>
        </div>
        
    </div>
</template>

<script>
export default {

	props: {

        field: {
            type: Object,
            required: true
        },

        tab_data: {
			type: Array,
            required: true
        },

        conditionValues: {
            type: Object,
            default: null,
        },

    },

    data: () => ({
        activeTab: {}
    }),

    mounted() {

        let active_item = _.find( this.tabItems, { 'active': true } );
        
        if ( active_item ) {
            this.activeTab = active_item;
        } else {
            this.makeActive( this.tabItems[0] );
        }

    },

    methods: {

        checkCondition(field) {
            return this.$parent.checkCondition( field );
        },

        makeActive( tab ) {
            _.each( this.tabItems, (_tab) => _tab.active = false );
            tab.active = true;
            this.activeTab = tab;
            this.queueSliderRefresh();
        },

        queueSliderRefresh() {
            this.$nextTick(() => {
                requestAnimationFrame(() => {
                    Events.$emit('input-range:refresh');
                });
            });
        },

        activeTabFields() {
            return _.filter( this.tab_data, (data) => data.type != 'tab' && data.inner_tab == this.activeTab.name );
        }

    },

    computed: {

        tabItems() {
            return _.filter( this.tab_data, { 'type': 'tab' } );
        }

    }

}
</script>