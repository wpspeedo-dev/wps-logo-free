<template>
    <div :class="['image-picker', picker_type && 'image-picker--type-' + picker_type]">
        <div class="image-picker-frame" @click.prevent="openFrame">
            <img :src="value.url" alt="" v-if="value && value.url">
        </div>
        <div class="image-picker-actions">
	        <a href="#" class="btn btn-xs btn-default btn-add-media" @click.prevent="openFrame" v-if="!value || !value.url">Add</a>
	        <a href="#" class="btn btn-xs btn-default btn-add-media" @click.prevent="openFrame" v-if="value && value.url">Change</a>
            <a href="#" class="btn btn-xs btn-default btn-delete-media" @click.prevent="removeMedia" v-if="value && value.url">Delete</a>
        </div>
    </div>
</template>

<script>

export default {

	created() {
		this.frame = undefined;
    },
    
	props: {
        
        value: {
			type: Object,
			required: true,
        },
        
		picker_type: {
			type: String,
			required: false,
			default: 'gdfgdfg'
        }
        
    },
    
	methods: {

        emptyMediaData() {

            return {
                id: null,
                url: null,
                width: null,
                height: null
            }

        },

        removeMedia() {

            this.$emit( 'input', this.emptyMediaData() );

        },

		openFrame() {

			if ( this.frame ) {
				this.frame.open();
				return;
			}

			this.frame = wp.media.frames.file_frame = wp.media({
				title: 'Select Images',
				button: {
					text: 'Use',
				},
				multiple: false,
				library: { type : 'image' }, // Set to true to allow multiple files to be selected
			});

			this.frame.on('open',function() {

                let selection = this.frame.state().get('selection');

                let file = this.value;
                
                if ( !file || !file.id ) return;

                let attachment = wp.media.attachment(file.id);
                attachment.fetch();

                attachment.set({
                    'mediaLink': file.link,
                    'mediaTitle': file.title
                });

                selection.add( attachment ? [ attachment ] : [] );

			}.bind(this));

			this.frame.on( 'select', function() {

                var attachment = this.frame.state().get('selection').toJSON();

                if ( attachment ) attachment = attachment[0];

				this.$emit( 'input', {
                    id: attachment.id,
                    url: attachment.url,
                    width: attachment.width,
                    height: attachment.height,
                });

			}.bind(this));

			this.frame.open();

		}
	}
}
</script>