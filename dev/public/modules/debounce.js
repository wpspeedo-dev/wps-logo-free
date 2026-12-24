"use strict";

export function wps_logo__debounce( func, wait, uniqueId ) {

    let timers = wps_logo__debounce.timers || (wps_logo__debounce.timers = {});

    return function( ...args ) {
        if ( timers[uniqueId] ) clearTimeout(timers[uniqueId]);

        timers[uniqueId] = setTimeout(() => {
            func.apply(this, args);
            delete timers[uniqueId];
        }, wait || 100);
    }
}