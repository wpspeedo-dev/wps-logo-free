<template>
    <field-wrapper :label="label" :name="name" :field_options="field_options">
        <div class="custom-code-editor-cm" :class="[className, field_options.lineNumbers ? 'editor-has-line-numbers' : '']">
            <textarea ref="codeMirrorTextArea" name="code" :id="name" :mode="field_options.mode" v-model="computedValue"></textarea>
        </div>
    </field-wrapper>
</template>

<script>

    const CodeMirror = require('codemirror/lib/codemirror.js');

    require('codemirror/mode/javascript/javascript.js');
    require('codemirror/mode/css/css.js');
    require('codemirror/mode/htmlmixed/htmlmixed.js');
    require('codemirror/addon/hint/show-hint.js');
    require('codemirror/addon/display/autorefresh.js');

    export default {
        props: {
            value: {
                default: ''
            },
            modelValue: {
                default: undefined
            },
            label: {
                type: String,
                default: '',
                required: false,
            },
            className: {
                type: String,
                required: false
            },
            name: {
                type: String,
                required: false
            },
            field_options: {
                type: Object,
                required: false,
                default() {
                    return {
                        separator: '',
                        label_block: true,
                        class: '',
                        description: '',
                        minHeight: '',
                        lineNumbers: true,
                        mode: 'css',
                    }
                }
            }
        },
        emits: ['input', 'update:modelValue'],
        computed: {

            computedValue() {
                if (typeof this.modelValue !== 'undefined') return this.modelValue;
                return this.value;
            }

        },

        mounted() {

            const _this = this;

            this.editor = CodeMirror.fromTextArea( this.$refs.codeMirrorTextArea, {
                lineNumbers: _this.field_options.lineNumbers,
                mode: this.field_options.mode,
                theme: 'monokai',
                lineWrapping: true,
                autoRefresh: true,
                extraKeys: {
                    Tab: 'defaultTab',
                    'Shift-Tab': 'indentLess',
                },
            });

            // Tab indents inside the code. Esc, then Tab, leaves the editor, so
            // the keyboard is never trapped (WCAG 2.1.2): CodeMirror ignores that
            // Tab and the browser moves the focus. `CodeMirror.Pass` is not enough,
            // the default keys of CodeMirror would indent then.
            this.editor.on( 'keydown', ( cm, e ) => {
                if ( e.key === 'Tab' && this.leaveOnTab ) e.codemirrorIgnore = true;
                if ( e.key !== 'Shift' ) this.leaveOnTab = e.key === 'Escape';
            } );

            // CodeMirror types into its own hidden textarea: give it a name.
            const input = this.editor.getInputField();
            if ( input ) {
                const help = typeof this.trans_ === 'function' ? this.trans_( 'code-editor-help' ) : '';
                input.setAttribute( 'aria-label', [ this.label || 'Code', help || 'Press Escape, then Tab, to leave the editor.' ].join( '. ' ) );
            }

            // In CSS, `$selector` (the element the CSS is for) stands out.
            if ( this.field_options.mode === 'css' || ! this.field_options.mode ) {
                this.editor.addOverlay( {
                    token( stream ) {
                        if ( stream.match( /\$?selector(?![\w-])/ ) && ! /[\w\-.#:@$]/.test( stream.string.charAt( stream.start - 1 ) || ' ' ) ) return 'scope-token';
                        stream.next();
                        while ( ! stream.eol() && ! stream.match( /\$?selector/, false ) ) stream.next();
                        return null;
                    },
                } );
            }

            if ( this.field_options.minHeight ) {
                jQuery(this.$el).find('.CodeMirror').css('min-height', this.field_options.minHeight + 'px');
            }
            
            this.editor.refresh();

            this.editor.on('blur', function(instance){
                const nextValue = instance.getValue();
                this.$emit('input', nextValue);
                this.$emit('update:modelValue', nextValue);
            }.bind(this));

            if ( this.computedValue ) {
                this.updateValue();
            }

            Events.$on('editor:refresh', () => {
                if ( this.editor ) this.editor.refresh();
            });

        },

        methods: {
            updateValue() {
                this.editor.setValue( this.computedValue || '' );
                this.editor.refresh();
            }
        },

        watch: {
            value() {
                if (typeof this.modelValue !== 'undefined') return;
                this.updateValue();
            },
            modelValue() {
                this.updateValue();
            }
        }

    }

</script>