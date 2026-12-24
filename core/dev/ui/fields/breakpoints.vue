<template>
	<wps-ui-field :label="label" :name="name" :field_options="field_options">
		<div class="wps-ui-bp" :class="{ 'is-dragging': dragIndex !== null }">

			<div class="wps-ui-bp__top">
				<span class="wps-ui-bp__scale">0px</span>
				<button type="button" class="wps-ui-bp__reset" :disabled="isDefault" @click="resetDefaults">
					<wps-ui-icon name="reset" :size="14"></wps-ui-icon>{{ text( 'bp-reset', 'Reset to default' ) }}
				</button>
			</div>

			<!-- The screen widths as a rail: each size as wide as its share, a handle on each border. -->
			<div class="wps-ui-bp__track" ref="track">
				<span v-for="( band, i ) in bands" :key="band.key" class="wps-ui-bp__band" :class="'wps-ui-bp--' + i" :style="segStyle( i )"></span>

				<button
					v-for="idx in [ 0, 1, 2 ]"
					:key="'h' + idx"
					type="button"
					class="wps-ui-bp__handle"
					:class="{ 'is-dragging': dragIndex === idx }"
					:style="{ left: handleLeftPct( idx ) + '%' }"
					:aria-label="handleAria( idx )"
					:aria-valuenow="value( idx )"
					role="slider"
					@mousedown.prevent="startDrag( idx, $event )"
					@touchstart.prevent="startDragTouch( idx, $event )"
					@keydown="onHandleKeydown( idx, $event )"
				><span class="wps-ui-bp__value">{{ value( idx ) }}</span></button>
			</div>

			<!-- One card per size: its name, its widths and where it ends. -->
			<div class="wps-ui-bp__cards">
				<div v-for="( band, i ) in bands" :key="'c' + band.key" class="wps-ui-bp__card" :class="'wps-ui-bp--' + i">
					<span class="wps-ui-bp__name"><wps-ui-icon :name="band.icon" :size="16"></wps-ui-icon>{{ band.label }}</span>
					<span class="wps-ui-bp__range">{{ band.range }} px</span>

					<label class="wps-ui-bp__field" v-if="i < 3">
						<span>{{ text( 'bp-up-to', 'Up to' ) }}</span>
						<input
							type="number"
							class="wps-ui-input"
							:aria-label="band.label"
							:value="displayInp( i )"
							min="100"
							step="1"
							@input="onInpInput( i, $event )"
							@change="onInpCommit( i, $event )"
							@blur="onInpBlur( i, $event )"
						>
						<span>px</span>
					</label>
					<span class="wps-ui-bp__field wps-ui-bp__field--end" v-else>{{ text( 'bp-and-wider', 'And wider' ) }}</span>
				</div>
			</div>

		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-breakpoint-bar.vue';

const DEFAULTS = [ 480, 767, 1024 ];

/**
 * The screen widths where Small Tablet, Tablet and Desktop begin. The values,
 * the dragging and the limits are the old control's; only the look is new.
 */
export default {
	extends: Legacy,

	computed: {
		bands() {
			return [
				{ key: 'mobile', icon: 'mobile', label: this.trans_( 'mobile' ), range: '0 – ' + this.m },
				{ key: 'small_tablet', icon: 'tablet-landscape', label: this.trans_( 'small-tablet' ), range: ( this.m + 1 ) + ' – ' + this.st },
				{ key: 'tablet', icon: 'tablet', label: this.trans_( 'tablet' ), range: ( this.st + 1 ) + ' – ' + this.t },
				{ key: 'desktop', icon: 'desktop', label: this.trans_( 'desktop' ), range: ( this.t + 1 ) + '+' },
			];
		},

		isDefault() {
			return this.m === DEFAULTS[0] && this.st === DEFAULTS[1] && this.t === DEFAULTS[2];
		},
	},

	methods: {
		value( idx ) {
			return [ this.m, this.st, this.t ][ idx ];
		},

		text( key, fallback ) {
			const out = this.trans_( key );
			return out && out !== key ? out : fallback;
		},

		resetDefaults() {
			DEFAULTS.forEach( ( v, i ) => this.setField( this.keys[ i ], v ) );
			this.clearInpLocal();
		},
	},
};
</script>
