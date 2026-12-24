import mitt from 'mitt';

const emitter = mitt();

const Events = {
    on: emitter.on,
    off: emitter.off,
    emit: emitter.emit,
    once(event, handler) {
        const onceHandler = (payload) => {
            emitter.off(event, onceHandler);
            handler(payload);
        };
        emitter.on(event, onceHandler);
    },
    $on: emitter.on,
    $off: emitter.off,
    $emit: emitter.emit,
    $once(event, handler) {
        Events.once(event, handler);
    }
};

export default Events;
