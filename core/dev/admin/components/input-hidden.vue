<template>
    <input :id="name" type="hidden" :value="value">
</template>

<script>

export default {

	props: {

        name: {
			type: String,
            default: '',
            required: false,
        },

		value: {
			type: String,
			required: true,
			default: ''
		}

    }
}
</script>