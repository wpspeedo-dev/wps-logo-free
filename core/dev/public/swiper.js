/**
 * Makes a Swiper carousel, but only when it has slides.
 *
 * A widget whose query finds nothing still prints the carousel markup with an
 * empty `.swiper-wrapper` (the "No results" box stands beside it). Swiper's
 * loop mode reads the first slide while it starts, so an empty loop carousel
 * throws "Cannot read properties of undefined (reading 'parentNode')" in the
 * console. Without slides there is nothing to slide: no Swiper is made.
 *
 * Needs the global `WPS_Swiper` (assets/libs/swiper).
 *
 * @param {HTMLElement|null} el      The `.swiper` element.
 * @param {Object}           options Swiper options.
 * @return {Object|null} The Swiper instance (not started when options.init is false), or null.
 */
export function wps_swiper_create( el, options ) {

    if ( ! el || typeof window.WPS_Swiper === 'undefined' ) return null;

    if ( ! wps_swiper_slide_count( el ) ) return null;

    return new window.WPS_Swiper( el, options );
}

/**
 * The number of slides in a `.swiper` element, the copies of loop mode left out.
 *
 * @param {HTMLElement} el The `.swiper` element.
 * @return {number}
 */
export function wps_swiper_slide_count( el ) {

    const wrapper = el.querySelector( '.swiper-wrapper' );
    if ( ! wrapper ) return 0;

    return Array.prototype.filter.call( wrapper.children, function( slide ) {
        return slide.classList.contains( 'swiper-slide' ) && ! slide.classList.contains( 'swiper-slide-duplicate' );
    } ).length;
}
