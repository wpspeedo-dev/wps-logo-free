<template>
	<wps-ui-field :label="label" :name="name" :field_options="nonReactive( field_options )">
		<div class="wps-ui-slider">

			<div ref="wrap" :class="[ 'wps-ui-slider__wrap', flowDirection, disabledClass ]" v-show="show" :style="wrapStyles" @click="wrapClick">
				<div ref="elem" class="wps-ui-slider__rail" :style="[ elemStyles ]">

					<template v-if="isMobile">
						<template v-if="isRange">
							<div ref="dot0" :class="[ tooltipStatus, 'wps-ui-slider__dot' ]" :style="[ sliderStyles[0], dotStyles ]" @touchstart="moveStart( 0 )"></div>
							<div ref="dot1" :class="[ tooltipStatus, 'wps-ui-slider__dot' ]" :style="[ sliderStyles[1], dotStyles ]" @touchstart="moveStart( 1 )"></div>
						</template>
						<template v-else>
							<div ref="dot" :class="[ tooltipStatus, 'wps-ui-slider__dot' ]" :style="[ sliderStyles, dotStyles ]" @touchstart="moveStart"></div>
						</template>
					</template>

					<template v-else>
						<template v-if="isRange">
							<div ref="dot0" :class="[ tooltipStatus, 'wps-ui-slider__dot' ]" :style="[ sliderStyles[0], dotStyles ]" @mousedown="moveStart( 0 )"></div>
							<div ref="dot1" :class="[ tooltipStatus, 'wps-ui-slider__dot' ]" :style="[ sliderStyles[1], dotStyles ]" @mousedown="moveStart( 1 )"></div>
						</template>
						<template v-else>
							<div ref="dot" :class="[ tooltipStatus, 'wps-ui-slider__dot' ]" :style="[ sliderStyles, dotStyles ]" @mousedown="moveStart"></div>
						</template>
					</template>

					<div ref="process" class="wps-ui-slider__process" :style="processStyle"></div>

				</div>
			</div>

			<span class="wps-ui-slider__box" :class="{ 'wps-ui-slider__box--unit': hasUnit }">
				<input class="wps-ui-slider__value" inputmode="decimal" autocomplete="off" :id="name" :value="value" @input="setHolderVal" @change="commitHolderVal" @keydown.up.down="changeValue( $event )" @wheel="onScroll">
				<wps-ui-unit v-if="hasUnit" :name="name" :field_options="field_options" show-fixed></wps-ui-unit>
			</span>

		</div>
	</wps-ui-field>
</template>

<script>
import Legacy from '../../admin/components/input-slider.vue';

export default {
	extends: Legacy,

	props: {
		// A thinner rail than the old slider.
		height: { type: [ Number, String ], default: 4 },
	},

	computed: {
		hasUnit() {
			const units = this.field_options && this.field_options.size_units;
			return !! ( units && units.length );
		},
	},
};
</script>
