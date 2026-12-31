import mitt from 'mitt';

const emitter = mitt();

const Events = {
    $on: emitter.on,
    $off: emitter.off,
    $emit: emitter.emit,
};

export default Events;
