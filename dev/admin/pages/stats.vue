<template>
    <div class="wps-ui-stats-page">

        <ui-header></ui-header>

        <vue-confirm-dialog></vue-confirm-dialog>

        <wps-ui-page :title="trans_('stats')" :lead="trans_('st-lead')">

            <template #actions v-if="report && report.enabled">
                <wps-ui-button size="sm" icon="download" data-action="stats-export" :disabled="! logos.length" @click="exportCsv">{{ trans_('st-export') }}</wps-ui-button>
                <wps-ui-button size="sm" data-action="stats-off" @click="load( { turn: 'off' } )">{{ trans_('st-stop') }}</wps-ui-button>
            </template>

            <div class="wps-ui-box wps-ui-fm__empty" v-if="! isProActive()" data-stats="pro-only">
                <wps-ui-empty icon="lock" :title="trans_('st-pro-title')" :text="trans_('st-pro-text')">
                    <wps-ui-button variant="primary" :href="upgradeUrl" target="_blank" rel="noopener">{{ trans_('go-premium') }}</wps-ui-button>
                </wps-ui-empty>
            </div>

            <template v-if="report">

                <div class="wps-ui-box wps-ui-fm__empty" v-if="! report.enabled" data-stats="off">
                    <wps-ui-empty icon="eye" :title="trans_('st-off-title')" :text="trans_('st-off-text')">
                        <wps-ui-button variant="primary" data-action="stats-on" @click="load( { turn: 'on' } )">{{ trans_('st-start') }}</wps-ui-button>
                    </wps-ui-empty>
                </div>

                <template v-if="report.enabled || hasNumbers">

                    <div class="wps-ui-toolbar wps-ui-stats-page__bar">
                        <wps-ui-segmented v-model="days" :options="ranges" :label="trans_('st-range')"></wps-ui-segmented>
                        <wps-ui-dropdown v-if="shortcodes.length > 2" v-model="shortcode" :options="shortcodes" :label="trans_('st-shortcode')" hide-title align="start"></wps-ui-dropdown>
                        <span class="wps-ui-toolbar__space"></span>
                        <wps-ui-search v-if="logos.length > 10" v-model="search" :placeholder="trans_('ui-logo-search')"></wps-ui-search>
                    </div>

                    <div class="wps-ui-stats-page__cards">

                        <section class="wps-ui-box wps-ui-stats-page__card" v-for="card in cards" :key="card.key" :data-stat="card.key">
                            <h2 class="wps-ui-stats-page__label">{{ card.label }}</h2>
                            <p class="wps-ui-stats-page__value">{{ card.value }}<span class="wps-ui-stats-page__change" v-if="card.change">{{ card.change }}</span></p>

                            <div class="wps-ui-stats-page__chart" v-if="card.bars" aria-hidden="true" @mouseleave="over = null">
                                <span class="wps-ui-stats-page__max">{{ number( card.max ) }}</span>
                                <div class="wps-ui-stats-page__bars">
                                    <span v-for="( bar, index ) in card.bars" :key="index" class="wps-ui-stats-page__slot" :class="{ 'is-over': over === card.key + index }" @mouseenter="over = card.key + index">
                                        <i :style="{ height: ( card.max ? bar.value / card.max * 100 : 0 ) + '%' }"></i>
                                        <span class="wps-ui-stats-page__tip" :class="{ 'is-end': index > card.bars.length / 2 }" v-if="over === card.key + index"><strong>{{ number( bar.value ) }}</strong> {{ bar.label }}</span>
                                    </span>
                                </div>
                                <div class="wps-ui-stats-page__axis"><span>{{ report.days[0].label }}</span><span>{{ report.days[ report.days.length - 1 ].label }}</span></div>
                            </div>

                            <p class="wps-ui-stats-page__note" v-else>{{ trans_('st-rate-text') }}</p>
                        </section>

                    </div>

                    <div class="wps-ui-tablebox" v-if="logos.length">
                        <table class="wps-ui-table wps-ui-stats-page__table">
                            <thead>
                                <tr>
                                    <th scope="col">{{ trans_('logos') }}</th>
                                    <th v-for="column in columns" :key="column.key" scope="col" :aria-sort="sort === column.key ? 'descending' : null">
                                        <button type="button" class="wps-ui-stats-page__sort" :class="{ 'is-on': sort === column.key }" :data-sort="column.key" @click="sort = column.key">{{ column.label }}</button>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="logo in shownLogos" :key="logo.id" :data-logo="logo.id">
                                    <td>
                                        <span class="wps-ui-stats-page__logo">
                                            <span class="wps-ui-stats-page__image"><img v-if="logo.image" :src="logo.image" alt="" loading="lazy"></span>
                                            <a :href="logo.edit">{{ logo.title }}</a>
                                        </span>
                                    </td>
                                    <td>{{ number( logo.views ) }}</td>
                                    <td>{{ number( logo.clicks ) }}</td>
                                    <td>{{ rate( logo ) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div class="wps-ui-box wps-ui-fm__empty" v-else data-stats="empty">
                        <wps-ui-empty icon="eye" :title="trans_('st-empty-title')" :text="trans_('st-empty-text')"></wps-ui-empty>
                    </div>

                    <div class="wps-ui-stats-page__foot">
                        <wps-ui-button v-if="matching.length > shown" size="sm" data-action="stats-more" @click="shown += 50">{{ trans_('st-more') }}</wps-ui-button>
                        <button type="button" class="wps-ui-linkbtn" v-if="logos.length" data-action="stats-clear" @click="clear">{{ trans_('st-clear') }}</button>
                    </div>

                </template>

            </template>

        </wps-ui-page>

    </div>
</template>

<script>
/**
 * Statistics (Pro): views and clicks of the logos, by day and by logo
 * (includes/pro/logo-stats.php). Two charts of one measure each, because
 * clicks would be a flat line on the scale of the views.
 */
export default {

    data: () => ( {
        report: null,
        days: 30,
        shortcode: 0,
        sort: 'clicks',
        search: '',
        shown: 50,
        over: null,
    } ),

    computed: {

        upgradeUrl() {
            return this.getUpgradeUrl('statistics');
        },

        ranges() {
            return [ 7, 30, 90, 365 ].map( value => ( { value, label: this.sprintf( this.trans_( 'st-days' ), value ) } ) );
        },

        shortcodes() {
            return [ { value: 0, label: this.trans_( 'st-all' ) }, ...this.report.shortcodes.map( ( { id, name } ) => ( { value: id, label: `${ name } (#${ id })` } ) ) ];
        },

        columns() {
            return [
                { key: 'views', label: this.trans_( 'st-views' ) },
                { key: 'clicks', label: this.trans_( 'st-clicks' ) },
                { key: 'rate', label: this.trans_( 'st-rate' ) },
            ];
        },

        logos() {
            return this.report.logos;
        },

        hasNumbers() {
            return this.logos.length > 0;
        },

        matching() {
            const query = this.search.trim().toLowerCase();
            const value = logo => this.sort === 'rate' ? this.share( logo ) : logo[ this.sort ];
            return this.logos
                .filter( logo => ! query || logo.title.toLowerCase().includes( query ) )
                .sort( ( a, b ) => value( b ) - value( a ) || b.views - a.views );
        },

        shownLogos() {
            return this.matching.slice( 0, this.shown );
        },

        // A year has more days than the chart has room for: weeks.
        bars() {
            const step = this.report.days.length > 90 ? 7 : 1;
            const bars = [];
            for ( let end = this.report.days.length; end > 0; end -= step ) {
                const part = this.report.days.slice( Math.max( 0, end - step ), end );
                bars.unshift( {
                    label: part.length > 1 ? `${ part[0].label } – ${ part[ part.length - 1 ].label }` : part[0].label,
                    views: part.reduce( ( sum, day ) => sum + day.views, 0 ),
                    clicks: part.reduce( ( sum, day ) => sum + day.clicks, 0 ),
                } );
            }
            return bars;
        },

        totals() {
            return this.report.days.reduce( ( sum, day ) => ( { views: sum.views + day.views, clicks: sum.clicks + day.clicks } ), { views: 0, clicks: 0 } );
        },

        cards() {
            const cards = [ 'views', 'clicks' ].map( key => ( {
                key,
                label: this.trans_( 'st-' + key ),
                value: this.number( this.totals[ key ] ),
                change: this.change( this.totals[ key ], this.report.before[ key ] ),
                bars: this.bars.map( bar => ( { label: bar.label, value: bar[ key ] } ) ),
                max: Math.max( 0, ...this.bars.map( bar => bar[ key ] ) ),
            } ) );
            cards.push( { key: 'rate', label: this.trans_( 'st-rate' ), value: this.rate( this.totals ) } );
            return cards;
        },

    },

    watch: {
        days() { this.load(); },
        shortcode() { this.load(); },
    },

    created() {
        if ( this.isProActive() ) this.load();
    },

    methods: {

        load( extra = {} ) {
            this.showLoader();
            this.ajax( { data: { route: 'get_stats', days: this.days, shortcode: this.shortcode, ...extra } } ).done( res => {
                this.hideLoader();
                this.over   = null;
                this.shown  = 50;
                this.report = res.data;
            } ).fail( res => {
                this.hideLoader();
                this.notifyError( res );
            } );
        },

        clear() {
            this.$confirm( {
                title: this.trans_( 'st-clear' ),
                message: this.trans_( 'st-clear-text' ),
                button: { no: this.trans_( 'cancel' ), yes: this.trans_( 'st-clear' ) },
                callback: confirm => {
                    if ( confirm ) this.load( { clear: 1 } );
                },
            } );
        },

        number( value ) {
            return Number( value ).toLocaleString( document.documentElement.lang || undefined );
        },

        share( { views, clicks } ) {
            return views ? clicks / views : 0;
        },

        rate( item ) {
            return item.views ? ( this.share( item ) * 100 ).toLocaleString( document.documentElement.lang || undefined, { maximumFractionDigits: 1 } ) + '%' : '0%';
        },

        // Against the same number of days before.
        change( now, before ) {
            if ( ! before ) return '';
            const percent = Math.round( ( now - before ) / before * 100 );
            return this.sprintf( this.trans_( 'st-change' ), ( percent > 0 ? '+' : '' ) + percent + '%', this.report.days.length );
        },

        exportCsv() {
            // A name that starts like a formula stays text in a spreadsheet.
            const cell = value => {
                const text = String( value );
                return '"' + ( /^[=+\-@\t\r]/.test( text ) ? "'" + text : text ).replace( /"/g, '""' ) + '"';
            };
            const rows = [ [ 'ID', this.trans_( 'logos' ), ...this.columns.map( column => column.label ) ] ];
            this.matching.forEach( logo => rows.push( [ logo.id, logo.title, logo.views, logo.clicks, this.rate( logo ) ] ) );
            const blob = new Blob( [ '\ufeff' + rows.map( row => row.map( cell ).join( ',' ) ).join( '\r\n' ) ], { type: 'text/csv;charset=utf-8' } );
            const link = document.createElement( 'a' );
            link.href = URL.createObjectURL( blob );
            link.download = `wps-logo-statistics-${ this.days }.csv`;
            document.body.append( link );
            link.click();
            link.remove();
            URL.revokeObjectURL( link.href );
        },

    },

};
</script>
