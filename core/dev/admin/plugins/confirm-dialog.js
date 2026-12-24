import { h, reactive } from 'vue';

const state = reactive({
    visible: false,
    title: '',
    message: '',
    noText: 'Cancel',
    yesText: 'OK',
    callback: null
});

const close = (confirmed = false) => {
    const callback = state.callback;
    state.visible = false;
    state.callback = null;
    if (typeof callback === 'function') {
        callback(confirmed);
    }
};

const ConfirmDialog = {
    name: 'VueConfirmDialog',
    setup() {
        return () => {
            if (!state.visible) {
                return null;
            }

            return h('div', { class: 'vcd-overlay', onClick: ( event ) => { if ( event.target === event.currentTarget ) close(false); } }, [
                h('div', { class: 'vcd-card', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'vcd-title', 'aria-describedby': 'vcd-message' }, [
                    h('h3', { class: 'vcd-title', id: 'vcd-title' }, state.title),
                    h('div', { class: 'vcd-message', id: 'vcd-message', innerHTML: state.message }),
                    h('div', { class: 'vcd-actions' }, [
                        // Focus starts on the safe choice.
                        h('button', {
                            type: 'button',
                            class: 'wps-btn btn-sm',
                            onVnodeMounted: ( vnode ) => vnode.el && vnode.el.focus(),
                            onClick: () => close(false)
                        }, state.noText),
                        h('button', {
                            type: 'button',
                            class: 'wps-btn btn-sm btn-red',
                            onClick: () => close(true)
                        }, state.yesText)
                    ])
                ])
            ]);
        };
    }
};

const install = (app) => {
    app.component('vue-confirm-dialog', ConfirmDialog);
    document.addEventListener('keydown', (event) => {
        if (state.visible && event.key === 'Escape') close(false);
    });
    app.config.globalProperties.$confirm = (options = {}) => {
        state.title = options.title || '';
        state.message = options.message || '';
        state.noText = options.button?.no || 'Cancel';
        state.yesText = options.button?.yes || 'OK';
        state.callback = options.callback || null;
        state.visible = true;
    };
};

export default {
    install
};
