<template>
    <field-wrapper :label="label" :name="name" :field_options="field_options">
        <div
            class="wps-breakpoint-bar"
            :class="{ 'wps-breakpoint-bar--is-dragging': dragIndex !== null }"
            @mouseleave="onTrackLeave"
        >
            <!-- Inner track: no horizontal padding so handle % matches segment flex widths -->
            <div class="wps-breakpoint-bar__track" ref="track">
                <div class="wps-breakpoint-bar__segments" aria-hidden="true">
                    <div class="wps-breakpoint-bar__seg" :style="segStyle(0)">
                        <div class="wps-breakpoint-bar__seg-inner">
                            <span class="wps-breakpoint-bar__seg-title">{{ trans_('mobile') }}</span>
                            <span class="wps-breakpoint-bar__seg-range">0 – {{ m }}</span>
                        </div>
                    </div>
                    <div class="wps-breakpoint-bar__seg" :style="segStyle(1)">
                        <div class="wps-breakpoint-bar__seg-inner">
                            <span class="wps-breakpoint-bar__seg-title">{{ trans_('small-tablet') }}</span>
                            <span class="wps-breakpoint-bar__seg-range">{{ m + 1 }} – {{ st }}</span>
                        </div>
                    </div>
                    <div class="wps-breakpoint-bar__seg" :style="segStyle(2)">
                        <div class="wps-breakpoint-bar__seg-inner">
                            <span class="wps-breakpoint-bar__seg-title">{{ trans_('tablet') }}</span>
                            <span class="wps-breakpoint-bar__seg-range">{{ st + 1 }} – {{ t }}</span>
                        </div>
                    </div>
                    <div class="wps-breakpoint-bar__seg" :style="segStyle(3)">
                        <div class="wps-breakpoint-bar__seg-inner">
                            <span class="wps-breakpoint-bar__seg-title">{{ trans_('desktop') }}</span>
                            <span class="wps-breakpoint-bar__seg-range">{{ t + 1 }} – {{ trans_('responsive-breakpoint-max') }}</span>
                        </div>
                    </div>
                </div>
                <div class="wps-breakpoint-bar__handles">
                    <button
                        v-for="idx in [0, 1, 2]"
                        :key="idx"
                        type="button"
                        class="wps-breakpoint-bar__handle"
                        :class="{ 'is-dragging': dragIndex === idx }"
                        :style="{ left: handleLeftPct(idx) + '%' }"
                        :aria-label="handleAria(idx)"
                        tabindex="0"
                        @mousedown.prevent="startDrag(idx, $event)"
                        @touchstart.prevent="startDragTouch(idx, $event)"
                        @keydown="onHandleKeydown(idx, $event)"
                    ></button>
                </div>
            </div>
            <div class="wps-breakpoint-bar__inputs" role="group">
                <label class="wps-breakpoint-bar__inp">
                    <span class="wps-breakpoint-bar__inp-label">{{ trans_('mobile') }} (px)</span>
                    <input
                        type="number"
                        class="wps-field-input wps-breakpoint-bar__inp-el"
                        :value="displayInp(0)"
                        min="100"
                        max="998"
                        step="1"
                        @input="onInpInput(0, $event)"
                        @change="onInpCommit(0, $event)"
                        @blur="onInpBlur(0, $event)"
                    />
                </label>
                <label class="wps-breakpoint-bar__inp">
                    <span class="wps-breakpoint-bar__inp-label">{{ trans_('small-tablet') }} (px)</span>
                    <input
                        type="number"
                        class="wps-field-input wps-breakpoint-bar__inp-el"
                        :value="displayInp(1)"
                        min="100"
                        max="1998"
                        step="1"
                        @input="onInpInput(1, $event)"
                        @change="onInpCommit(1, $event)"
                        @blur="onInpBlur(1, $event)"
                    />
                </label>
                <label class="wps-breakpoint-bar__inp">
                    <span class="wps-breakpoint-bar__inp-label">{{ trans_('tablet') }} (px)</span>
                    <input
                        type="number"
                        class="wps-field-input wps-breakpoint-bar__inp-el"
                        :value="displayInp(2)"
                        min="100"
                        max="3998"
                        step="1"
                        @input="onInpInput(2, $event)"
                        @change="onInpCommit(2, $event)"
                        @blur="onInpBlur(2, $event)"
                    />
                </label>
            </div>
        </div>
    </field-wrapper>
</template>

<script>

/** Bar scale: segment flex + handle % + drag mapping use this width (px). */
const VISUAL_MAX = 1700;
const MIN_M = 100;
const MIN_GAP = 2;
const SNAP_COARSE = 5;
const SNAP_FINE = 1;

export default {

    inject: {
        settingsVm: {
            from: 'settingsVm',
            default: null,
        },
    },

    props: {
        name: { type: String, default: '' },
        label: { type: String, default: '' },
        field_options: {
            type: Object,
            default: () => ( {} ),
        },
    },

    data() {
        return {
            dragIndex: null,
            /** Local string while typing; null = show saved value from fields */
            inpLocal: [ null, null, null ],
        };
    },

    computed: {
        keys() {
            const lf = this.field_options.linked_fields;
            return Array.isArray( lf ) && lf.length === 3 ? lf : [
                'breakpoint_mobile_max',
                'breakpoint_small_tablet_max',
                'breakpoint_tablet_max',
            ];
        },
        m() {
            return this.numField( this.keys[0], 480 );
        },
        st() {
            return this.numField( this.keys[1], 767 );
        },
        t() {
            return this.numField( this.keys[2], 1024 );
        },
    },

    mounted() {
        this.normalizeWrite();
    },

    beforeUnmount() {
        this.clearDragListeners();
    },

    methods: {

        segStyle( i ) {
            const cap = ( v ) => Math.min( v, VISUAL_MAX );
            const m0 = cap( this.m );
            const st0 = cap( this.st );
            const t0 = cap( this.t );
            const w = [
                m0,
                Math.max( 0, st0 - m0 ),
                Math.max( 0, t0 - st0 ),
                Math.max( 1, VISUAL_MAX - t0 ),
            ];
            return { flex: String( Math.max( 1, w[i] ) ) };
        },

        handleLeftPct( idx ) {
            const v = idx === 0 ? this.m : ( idx === 1 ? this.st : this.t );
            const c = Math.min( v, VISUAL_MAX );
            return Math.min( 100, Math.max( 0, ( c / VISUAL_MAX ) * 100 ) );
        },

        handleAria( idx ) {
            const labels = [ this.trans_( 'mobile' ), this.trans_( 'small-tablet' ), this.trans_( 'tablet' ) ];
            return labels[idx] || '';
        },

        numField( key, fallback ) {
            const vm = this.settingsVm;
            if ( ! vm || ! vm.fields || ! vm.fields[key] ) return fallback;
            const v = Number( vm.fields[key].value );
            return Number.isFinite( v ) ? v : fallback;
        },

        setField( key, val ) {
            const vm = this.settingsVm;
            if ( ! vm || ! vm.fields || ! vm.fields[key] ) return;
            vm.fields[key].value = val;
        },

        normalizeWrite() {
            let m = this.numField( this.keys[0], 480 );
            let st = this.numField( this.keys[1], 767 );
            let t = this.numField( this.keys[2], 1024 );

            m = Math.round( Math.max( MIN_M, Math.min( 998, m ) ) );
            if ( st < m + MIN_GAP ) st = m + MIN_GAP;
            st = Math.round( Math.max( m + MIN_GAP, Math.min( 1998, st ) ) );
            if ( t < st + MIN_GAP ) t = st + MIN_GAP;
            t = Math.round( Math.max( st + MIN_GAP, Math.min( 3998, t ) ) );

            this.setField( this.keys[0], m );
            this.setField( this.keys[1], st );
            this.setField( this.keys[2], t );
        },

        pxFromEvent( e, track ) {
            const rect = track.getBoundingClientRect();
            const x = ( e.clientX !== undefined ? e.clientX : ( e.touches && e.touches[0] ? e.touches[0].clientX : 0 ) ) - rect.left;
            const ratio = Math.min( 1, Math.max( 0, x / rect.width ) );
            return Math.round( ratio * VISUAL_MAX );
        },

        snapPx( px, fine ) {
            const step = fine ? SNAP_FINE : SNAP_COARSE;
            return Math.round( px / step ) * step;
        },

        applyDrag( px, ev ) {
            const fine = !!( ev && ev.shiftKey );
            px = this.snapPx( px, fine );
            let m = this.m;
            let st = this.st;
            let t = this.t;

            if ( this.dragIndex === 0 ) {
                m = Math.round( Math.max( MIN_M, Math.min( st - MIN_GAP, px ) ) );
            } else if ( this.dragIndex === 1 ) {
                st = Math.round( Math.max( m + MIN_GAP, Math.min( t - MIN_GAP, px ) ) );
            } else if ( this.dragIndex === 2 ) {
                t = Math.round( Math.max( st + MIN_GAP, Math.min( VISUAL_MAX - 20, px ) ) );
            }

            this.setField( this.keys[0], m );
            this.setField( this.keys[1], st );
            this.setField( this.keys[2], t );
        },

        displayInp( i ) {
            const d = this.inpLocal[i];
            if ( d !== null ) return d;
            const fb = i === 0 ? 480 : ( i === 1 ? 767 : 1024 );
            return String( this.numField( this.keys[i], fb ) );
        },

        onInpInput( i, e ) {
            const next = this.inpLocal.slice();
            next[i] = e.target.value;
            this.inpLocal = next;
        },

        commitInp( i, str ) {
            const tstr = str === undefined || str === null ? '' : String( str ).trim();
            const next = this.inpLocal.slice();
            next[i] = null;
            this.inpLocal = next;
            const raw = parseInt( tstr, 10 );
            if ( tstr === '' || ! Number.isFinite( raw ) ) {
                this.normalizeWrite();
                return;
            }
            this.setField( this.keys[i], raw );
            this.normalizeWrite();
        },

        onInpCommit( i, e ) {
            this.commitInp( i, e.target.value );
        },

        onInpBlur( i, e ) {
            if ( this.inpLocal[i] !== null ) {
                this.commitInp( i, e.target.value );
            }
        },

        clearInpLocal() {
            this.inpLocal = [ null, null, null ];
        },

        onHandleKeydown( idx, e ) {
            if ( e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' ) return;
            const step = e.shiftKey ? 10 : 1;
            const dir = e.key === 'ArrowRight' ? 1 : -1;
            const delta = dir * step;
            let m = this.m;
            let st = this.st;
            let t = this.t;

            if ( idx === 0 ) {
                m = Math.round( Math.max( MIN_M, Math.min( st - MIN_GAP, m + delta ) ) );
            } else if ( idx === 1 ) {
                st = Math.round( Math.max( m + MIN_GAP, Math.min( t - MIN_GAP, st + delta ) ) );
            } else {
                t = Math.round( Math.max( st + MIN_GAP, Math.min( 3998, t + delta ) ) );
            }

            this.setField( this.keys[0], m );
            this.setField( this.keys[1], st );
            this.setField( this.keys[2], t );
            this.normalizeWrite();
            this.clearInpLocal();
            e.preventDefault();
        },

        setBodyDragCursor( on ) {
            if ( typeof document === 'undefined' ) return;
            document.body.style.cursor = on ? 'grabbing' : '';
            document.body.style.userSelect = on ? 'none' : '';
        },

        startDrag( idx, e ) {
            this.dragIndex = idx;
            this.setBodyDragCursor( true );
            const track = this.$refs.track;
            const move = ( ev ) => {
                if ( this.dragIndex === null || ! track ) return;
                this.applyDrag( this.pxFromEvent( ev, track ), ev );
            };
            const up = () => {
                this.dragIndex = null;
                this.setBodyDragCursor( false );
                this.normalizeWrite();
                this.clearInpLocal();
                window.removeEventListener( 'mousemove', move );
                window.removeEventListener( 'mouseup', up );
            };
            window.addEventListener( 'mousemove', move );
            window.addEventListener( 'mouseup', up );
            move( e );
        },

        startDragTouch( idx, e ) {
            this.dragIndex = idx;
            this.setBodyDragCursor( true );
            const track = this.$refs.track;
            const move = ( ev ) => {
                if ( this.dragIndex === null || ! track ) return;
                const te = ev.touches && ev.touches[0];
                if ( ! te ) return;
                this.applyDrag( this.pxFromEvent( te, track ), null );
            };
            const end = () => {
                this.dragIndex = null;
                this.setBodyDragCursor( false );
                this.normalizeWrite();
                this.clearInpLocal();
                window.removeEventListener( 'touchmove', move );
                window.removeEventListener( 'touchend', end );
                window.removeEventListener( 'touchcancel', end );
            };
            window.addEventListener( 'touchmove', move, { passive: false } );
            window.addEventListener( 'touchend', end );
            window.addEventListener( 'touchcancel', end );
            move( e );
        },

        clearDragListeners() {
            this.dragIndex = null;
            this.setBodyDragCursor( false );
        },

        onTrackLeave() {
            /* drag continues via window listeners */
        },

    },

};
</script>

<style scoped>
/* Typography / spacing aligned with .wps-settings-area + .wps-editor--theme-dark fields */

.wps-breakpoint-bar {
    width: 100%;
    max-width: 100%;
    user-select: none;
    box-sizing: border-box;
}

.wps-breakpoint-bar--is-dragging {
    cursor: grabbing;
}

.wps-breakpoint-bar__track {
    position: relative;
    width: 100%;
}

.wps-breakpoint-bar__segments {
    display: flex;
    width: 100%;
    min-height: 44px;
    border-radius: 2px;
    overflow: hidden;
    border: 1px solid rgba(62, 76, 102, 0.14);
    background: #fff;
}

.wps-breakpoint-bar__seg {
    min-width: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: stretch;
    background: rgb(173 179 194 / 8%);
    border-right: 1px solid rgba(62, 76, 102, 0.1);
    font-size: 12px;
    line-height: 1.4;
    transition: background 0.15s ease;
}

.wps-breakpoint-bar__seg:hover {
    background: rgb(173 179 194 / 16%);
}

.wps-breakpoint-bar__seg:last-child {
    border-right: 0;
}

.wps-breakpoint-bar__seg-inner {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-width: 0;
    padding: 10px 8px;
    text-align: center;
    box-sizing: border-box;
    gap: 5px;
}

.wps-breakpoint-bar__seg-title {
    display: block;
    width: 100%;
    max-width: 100%;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.35;
    color: rgba(0, 0, 0, 0.75);
    text-align: center;
}

.wps-breakpoint-bar__seg-range {
    display: block;
    width: 100%;
    max-width: 100%;
    font-size: 11px;
    font-style: italic;
    font-weight: 400;
    line-height: 1.35;
    font-variant-numeric: tabular-nums;
    color: rgba(0, 0, 0, 0.58);
    text-align: center;
}

.wps-breakpoint-bar__handles {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    pointer-events: none;
}

.wps-breakpoint-bar__handle {
    pointer-events: auto;
    position: absolute;
    top: 0;
    bottom: 0;
    width: 22px;
    margin-left: -11px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: grab;
    z-index: 2;
    touch-action: none;
}

.wps-breakpoint-bar__handle:active,
.wps-breakpoint-bar--is-dragging .wps-breakpoint-bar__handle {
    cursor: grabbing;
}

.wps-breakpoint-bar__handle::after {
    content: '';
    display: block;
    position: absolute;
    left: 50%;
    top: 4px;
    bottom: 4px;
    width: 3px;
    transform: translateX(-50%);
    border-radius: 2px;
    background: rgba(120, 180, 255, 0.95);
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35);
}

.wps-breakpoint-bar__handle:hover::after,
.wps-breakpoint-bar__handle:focus-visible::after,
.wps-breakpoint-bar__handle.is-dragging::after {
    background: rgba(160, 200, 255, 1);
    width: 4px;
}

.wps-breakpoint-bar__handle:focus-visible {
    outline: none;
}

.wps-breakpoint-bar__inputs {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 18px 28px;
    margin-top: 12px;
}

.wps-breakpoint-bar__inp {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;
}

.wps-breakpoint-bar__inp-label {
    font-size: 12px;
    font-weight: 500;
    line-height: 1.3;
    color: rgba(0, 0, 0, 0.75);
    white-space: nowrap;
}

/* Width only; height / padding / bg / focus come from global .wps-field-input */
.wps-field-type--breakpoint_bar .wps-breakpoint-bar__inp-el {
    width: 100%;
    min-width: 70px;
    max-width: 80px;
    height: 36px;
    font-variant-numeric: tabular-nums;
}
</style>
