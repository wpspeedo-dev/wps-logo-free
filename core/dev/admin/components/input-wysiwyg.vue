<template>

    <field-wrapper :label="label" :name="name" :field_options="field_options">
        <textarea ref="editor" :id="name" :value="value" :placeholder="placeholder"></textarea>
    </field-wrapper>

</template>

<script>

export default {

    mounted() {
        this.initTinyMCE();
    },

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

        value: {
            type: String,
            required: true,
            default: ''
        },

        placeholder: {
            type: String,
            required: false,
            default: ''
        },
        
        field_options: {
            type: Object,
            required: false,
            default() {
                return {
                    separator: '',
                    label_block: true,
                    class: '',
                    description: ''
                }
            }
        }

    },

    methods: {

        initTinyMCE() {

            tinymce.init({
                target: this.$refs.editor,
                height: 300,
                menubar: false,
                plugins: 'lists link',
                toolbar: 'formatselect bold italic bullist numlist alignleft aligncenter alignright link removeformat',
                setup: (editor) => {
                    editor.on( 'change', () => {
                        this.$emit( 'input', editor.getContent() );
                    });
                }
            });

        }

    }

}
</script>