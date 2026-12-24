<template>
	<svg class="wps-ui-logo" :width="size" :height="size" viewBox="3.75 7.75 52.5 52.5" aria-hidden="true" focusable="false">
		<path d="M48.32 27.33A19.5 19.5 0 1 1 36.67 15.68" fill="none" stroke="#1F2FD6" stroke-width="9.5"/>
		<path d="M33.36 37.36L53.26 13.42A1.9 1.9 0 0 0 50.58 10.74L26.64 30.64A4.75 4.75 0 0 0 33.36 37.36Z" fill="#FF6A2B"/>
	</svg>
</template>

<script>
/**
 * The WPSpeedo mark (the Redline icon).
 */
export default {
	props: {
		size: { type: [ Number, String ], default: 28 },
	},
};
</script>
