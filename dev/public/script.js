import { wps_logo_carousel__init } from "./modules/carousel.js";
import { wps_logo_marquee__init } from "./modules/marquee.js";
import { wps_logo_filter__init } from "./modules/filter.js";
import { wps_logo_status__init } from "./modules/a11y.js";
import { wps_logo_animations__init } from "./modules/animations.js";
import { wps_logo_tooltip_place__init } from "./modules/tooltip-place.js";
import { wps_logo_lightbox__init } from "./modules/lightbox.js";
import { wps_logo__boot, wps_logo__on_shown_again } from "./modules/boot.js";

jQuery(function($) {

	"use strict";

	function wps_logo__process( $wps_widget ) {

        // Carousel
        if ( $wps_widget.hasClass( 'wps-logo--type-carousel' ) ) {
            if ( ! ( 'wpsLogoCarousel' in $.fn ) ) wps_logo_carousel__init();
            const swiper = $wps_widget.wpsLogoCarousel();
            if ( swiper ) swiper.init();

            // A slide change that the closing tab cut off never ends, and Swiper waits for it
            // (autoplay stays paused). End it when the tab opens again.
            wps_logo__on_shown_again( $wps_widget[0], function() {
                var swiper = $wps_widget.data( 'wpsCarousel' );
                if ( ! swiper || swiper.destroyed ) return;
                if ( swiper.animating ) swiper.wrapperEl.dispatchEvent( new Event( 'transitionend' ) );
                swiper.update();
            });
        }

        // Marquee
        if ( $wps_widget.hasClass( 'wps-logo--type-marquee' ) ) {
            wps_logo_marquee__init( $wps_widget[0] );
        }

        // Filter
        if ( $wps_widget.hasClass( 'wps-logo--type-filter' ) ) {
            wps_logo_filter__init( $wps_widget[0] );
            wps_logo_status__init( $wps_widget[0] );
        }

        // Tooltips stay inside the screen
        wps_logo_tooltip_place__init( $wps_widget[0] );

        // Entrance animation
        wps_logo_animations__init( $wps_widget[0] );

	}

	// The pictures of a gallery open over the page (popup, side panel, logo page).
	wps_logo_lightbox__init();

	// Start every widget on the page, now or when its tab opens.
	wps_logo__boot( wps_logo__process );

});
