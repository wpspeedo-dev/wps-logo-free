import $ from "jquery";
import { wps_logo_motion__init } from "./a11y.js";

"use strict";

/**
 * Carousel display type (Swiper).
 */
export function wps_logo_carousel__init() {

    class WPS_Logo_Carousel {

        constructor($widget) {

            this.$widget = $widget;
            this.settings = this.getCarouselSettings();
            this.instance = this.initCarousel();

            this.$widget.data("wpsCarousel", this.instance);
        }

        num(v, fallback = 0) {
            const n = parseInt(v, 10);
            return Number.isFinite(n) ? n : fallback;
        }

        getCarouselSettings() {
            const defaults = {
                columns: 4,
                columns_tablet: 4,
                columns_small_tablet: 3,
                columns_mobile: 2,

                gap: 16,
                gap_tablet: 16,
                gap_small_tablet: 12,
                gap_mobile: 12,

                loop: true,
                dots: true,
                navs: true,
                speed: 800,
            };

            const data = this.$widget.data("carousel-settings") || {};

            const config = $.extend({}, defaults, data);

            const bp = config.breakpoints && typeof config.breakpoints === "object" ? config.breakpoints : {};
            config._bpSwiperSm = this.num(bp.swiper_sm, 481);
            config._bpSwiperMd = this.num(bp.swiper_md, 768);
            config._bpSwiperLg = this.num(bp.swiper_lg, 1025);

            [ '', '_tablet', '_small_tablet', '_mobile' ].forEach( device => {
                config[ 'columns' + device ] = Math.max( 1, this.num( config[ 'columns' + device ], defaults[ 'columns' + device ] ) );
                config[ 'gap' + device ]     = this.num( config[ 'gap' + device ], defaults[ 'gap' + device ] );
            });

            config.speed = this.num(config.speed, defaults.speed);
            config.loop  = !!config.loop;
            config.dots  = !!config.dots;
            config.navs  = !!config.navs;

            return config;
        }

        getCarouselOptions() {
            const settings = this.settings;
            const rtl = document.documentElement.dir === "rtl" || $("body").attr("dir") === "rtl";
            const slides = this.slideCount;

            // A loop needs more logos than there are in view.
            const loop = settings.loop && slides > ( settings.columns );

            const base = {
                breakpoints: {
                    1: {
                        slidesPerView: settings.columns_mobile,
                        spaceBetween: settings.gap_mobile,
                    },
                    [settings._bpSwiperSm]: {
                        slidesPerView: settings.columns_small_tablet,
                        spaceBetween: settings.gap_small_tablet,
                    },
                    [settings._bpSwiperMd]: {
                        slidesPerView: settings.columns_tablet,
                        spaceBetween: settings.gap_tablet,
                    },
                    [settings._bpSwiperLg]: {
                        slidesPerView: settings.columns,
                        spaceBetween: settings.gap,
                    },
                },
                speed: settings.speed,
                spaceBetween: settings.gap,
                slidesPerView: settings.columns,
                slidesPerGroup: 1,
                loop,
                init: false,
                rtl,
                grabCursor: true,
                watchOverflow: true,
                // A second click counts while the logos still move.
                loopPreventsSliding: false,
                pagination: false,
                navigation: false,
                observer: true,
                observeParents: true,
                keyboard: { enabled: true, onlyInViewport: true },
            };

            // The words a screen reader says come from the page, in its language.
            // Swiper announces them as HTML, and anybody who can write a post can write
            // the markup of a carousel: without these two signs there is no tag.
            const plain = text => String( text || "" ).replace( /[<>]/g, "" );
            const label = selector => plain( this.$widget.find( selector ).attr( "aria-label" ) );
            const words = settings.words || {};

            base.a11y = {
                // initA11y() moves the carousel to a logo that takes the focus.
                scrollOnFocus: false,
                slideLabelMessage: `{{index}} / ${ slides }`,
                prevSlideMessage: label( ".swiper-button-prev" ) || "Previous logos",
                nextSlideMessage: label( ".swiper-button-next" ) || "Next logos",
                firstSlideMessage: plain( words.first ),
                lastSlideMessage: plain( words.last ),
                paginationBulletMessage: plain( words.go ) || "{{index}}",
            };

            // The arrows move by one logo.
            Object.values( base.breakpoints ).forEach( point => { point.slidesPerGroup = 1; } );

            if ( base.loop ) this.prepareLoop( base, slides );

            if (settings.dots) {
                const pg = this.$widget.find(".swiper-pagination").get(0);
                if (pg) base.pagination = { el: pg, clickable: true };
                if (pg && this.copies) this.countWithoutCopies(base, slides);
            }

            if (settings.navs) {
                const nextEl = this.$widget.find(".swiper-button-next").get(0);
                const prevEl = this.$widget.find(".swiper-button-prev").get(0);
                // The arrows are drawn in the CSS.
                if (nextEl && prevEl) base.navigation = { nextEl, prevEl, addIcons: false };
            }

            // Autoplay. Visitors who asked for less motion move the carousel themselves.
            const lessMotion = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

            if ( settings.autoplay && ! lessMotion ) {
                const delay = parseInt( settings.autoplay_delay, 10 );
                base.autoplay = {
                    delay: Number.isFinite( delay ) && delay >= 0 ? delay : 2000,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: !! settings.pause_on_hover,
                };
            }

            return base;
        }

        // A loop carries the logos that left the view to the other end, so there
        // must be some to spare. With too few, copies fill the row. A number of
        // logos that whole moves cannot share would leave a hole in the row: then
        // the carousel goes back to the start instead.
        prepareLoop(base, slides) {

            const points = Object.values( base.breakpoints );

            if ( points.some( point => slides % point.slidesPerGroup ) ) {
                base.loop = false;
                base.rewind = true;
                return;
            }

            const needed = Math.max( ...points.map( point => {
                const view = Math.ceil( point.slidesPerView );
                return view + point.slidesPerGroup;
            } ) );

            const row       = this.$widget.find( ".swiper-wrapper" ).get( 0 );
            const originals = Array.from( row.querySelectorAll( ".swiper-slide" ) );

            for ( let count = slides; count < needed; count += slides ) {
                originals.forEach( slide => {
                    const copy = slide.cloneNode( true );
                    // For the eye only: the keyboard and screen readers meet each logo once.
                    copy.classList.add( "wps-logo--slide-copy" );
                    copy.setAttribute( "aria-hidden", "true" );
                    copy.querySelectorAll( "a, button, [tabindex]" ).forEach( part => part.setAttribute( "tabindex", "-1" ) );
                    row.appendChild( copy );
                } );
                this.copies = true;
            }
        }

        // The dots count the logos, not their copies; so do the numbers and the bar of Pro.
        countWithoutCopies(base, slides) {

            const pages = swiper => slides / swiper.params.slidesPerGroup;
            const page  = swiper => Math.floor( swiper.realIndex / swiper.params.slidesPerGroup ) % pages( swiper );

            base.on = {
                paginationRender: ( swiper, el ) => {
                    Array.from( el.querySelectorAll( ".swiper-pagination-bullet" ) ).forEach( ( dot, index ) => { dot.style.display = index < pages( swiper ) ? "" : "none"; } );
                },
                paginationUpdate: ( swiper, el ) => {
                    const now = page( swiper );
                    el.querySelectorAll( ".swiper-pagination-bullet" ).forEach( ( dot, index ) => {
                        dot.classList.toggle( "swiper-pagination-bullet-active", index === now );
                        if ( index === now ) dot.setAttribute( "aria-current", "true" ); else dot.removeAttribute( "aria-current" );
                    } );
                },
            };
        }

        initCarousel() {
            const el = this.$widget.find(".swiper").get(0);
            // Swiper fails on a box without slides: no logos, in a page cache or a theme's own template.
            if (!el || !el.querySelector(".swiper-wrapper") || typeof WPS_Logo_Swiper === "undefined") return null;

            this.slideCount = el.querySelectorAll(".swiper-slide").length;
            this.copies     = false;

            const swiper = new WPS_Logo_Swiper(el, this.getCarouselOptions());

            this.initA11y(swiper, el);

            return swiper;
        }

        // A carousel that moves by itself waits while the keyboard is on its logos.
        initA11y(swiper, el) {

            if (!el.wpsLogoFocus) {

                el.wpsLogoFocus = true;

                // The browser scrolls the box to a logo that takes the focus, and all
                // logos would stand beside their places. The carousel moves instead.
                el.addEventListener("scroll", () => {
                    el.scrollLeft = 0;
                    el.scrollTop  = 0;
                });

                el.addEventListener("focusin", event => {
                    const now   = this.instance;
                    const slide = event.target.closest(".swiper-slide");
                    if (!now || now.destroyed || !slide || !event.target.matches(":focus-visible")) return;
                    const box  = el.getBoundingClientRect();
                    // Where the slide stands without the scroll of the browser.
                    const left = slide.getBoundingClientRect().left + el.scrollLeft - box.left;
                    const top  = slide.getBoundingClientRect().top + el.scrollTop - box.top;
                    if (left < -2 || top < -2 || left + slide.offsetWidth > box.width + 2 || top + slide.offsetHeight > box.height + 2) {
                        now.slideTo(Array.from(now.slides).indexOf(slide));
                    }
                });
            }

            if (!swiper.params.autoplay || !swiper.params.autoplay.enabled) return;

            wps_logo_motion__init({
                moving: el,
                button: true,
                hold: still => {
                    const now = this.instance;
                    if (!now || now.destroyed || !now.autoplay) return;
                    if (still) now.autoplay.stop();
                    else now.autoplay.start();
                },
            });
        }

    }

    $.fn.wpsLogoCarousel = function () {
        // Null when there is nothing to slide: no logos, or a browser that did not get Swiper.
        return $(this).data("wpsCarousel") || new WPS_Logo_Carousel($(this)).instance;
    };
}
