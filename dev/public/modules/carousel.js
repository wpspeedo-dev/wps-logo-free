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
            this.$widget.data("wpsCarouselRestart", () => this.restart());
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
            const loop = settings.loop && slides > ( settings.center ? 2 : settings.columns );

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
                keyboard: settings.keyboard === false ? false : { enabled: true, onlyInViewport: true },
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

            // Move with the Mouse Wheel (Pro). At the ends of a carousel without a loop the page scrolls on.
            if ( settings.mousewheel ) base.mousewheel = { forceToAxis: false, releaseOnEdges: true };

            // Logos per Move (Pro): a fixed number, or as many as are in view.
            const move = settings.move === "view" ? 0 : Math.max( 1, this.num( settings.move, 1 ) );

            // Part of the Next Logo (Pro): it shows that there is more to see.
            const peek = settings.peek ? .4 : 0;

            Object.keys( base.breakpoints ).forEach( width => {
                const point = base.breakpoints[ width ];
                point.slidesPerGroup = settings.center ? 1 : Math.min( point.slidesPerView, move || point.slidesPerView );
                if ( ! settings.center ) point.slidesPerView += peek;
            } );

            // Up and down: one column of the height set in the editor.
            if ( settings.vertical ) base.direction = 'vertical';

            // Rows: a long list in two or three rows. Swiper cannot loop them.
            const rows = Math.min( 3, this.num( settings.rows, 1 ) );

            if ( rows > 1 ) {
                base.grid = { rows, fill: 'row' };
                base.loop = false;
                base.rewind = loop;
            }

            // Centre Mode: the logo in the middle is the active one.
            if ( settings.center && rows < 2 ) {
                base.centeredSlides = true;
                base.slideToClickedSlide = true;
            }

            // 3D Effect (Pro): the logos beside the middle one turn away, or stand behind it.
            if ( settings.effect && base.centeredSlides ) {
                base.effect = 'coverflow';
                base.coverflowEffect = settings.effect === 'stack'
                    ? { rotate: 0, stretch: '45%', depth: 170, modifier: 1, slideShadows: false }
                    : { rotate: 28, stretch: 0, depth: 100, modifier: 1, slideShadows: false };
            }

            if ( base.loop ) this.prepareLoop( base, slides );

            if (settings.dots) {
                const pg = this.$widget.find(".swiper-pagination").get(0);
                if (pg) base.pagination = { el: pg, clickable: true };
                // Dynamic Dots (Pro): a few dots that shrink towards the ends.
                if (pg && settings.dynamic_dots) {
                    base.pagination.dynamicBullets = true;
                    base.pagination.dynamicMainBullets = 3;
                }
                // Look of the Dots (Pro): numbers, or a bar that fills.
                if (pg && settings.dots_look === "numbers") base.pagination.type = "fraction";
                if (pg && settings.dots_look === "progress") base.pagination.type = "progressbar";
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
                    reverseDirection: !! settings.autoplay_reverse,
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
                return base.centeredSlides ? view + 1 + Math.ceil( ( view + 1 ) / 2 ) : view + point.slidesPerGroup;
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

        // The dots, the numbers and the bar count the logos, not their copies.
        countWithoutCopies(base, slides) {

            const pages = swiper => slides / swiper.params.slidesPerGroup;
            const page  = swiper => Math.floor( swiper.realIndex / swiper.params.slidesPerGroup ) % pages( swiper );

            base.pagination.dynamicBullets = false;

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
                    const current = el.querySelector( ".swiper-pagination-current" );
                    const total   = el.querySelector( ".swiper-pagination-total" );
                    const bar     = el.querySelector( ".swiper-pagination-progressbar-fill" );
                    if ( current ) current.textContent = now + 1;
                    if ( total ) total.textContent = pages( swiper );
                    if ( bar ) bar.style.transform = `translate3d(0,0,0) scaleX(${ ( now + 1 ) / pages( swiper ) }) scaleY(1)`;
                },
            };
        }

        // Up and down, the height of the carousel is fixed: as many logos in view
        // as fit whole, at most Columns of this screen. A card that is taller
        // than the carousel makes it higher.
        fitVertical(el) {

            const settings = this.settings;
            const width    = window.innerWidth;
            const device   = width >= settings._bpSwiperLg ? "" : width >= settings._bpSwiperMd ? "_tablet" : width >= settings._bpSwiperSm ? "_small_tablet" : "_mobile";
            const slides   = Array.from(el.querySelectorAll(".swiper-slide"));

            if (this.height === undefined) this.height = el.style.height;
            el.style.height = this.height;

            const style = window.getComputedStyle(el);
            const room  = el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);

            // In a closed tab there is nothing to measure.
            if (!(room > 0) || !el.offsetWidth || !slides.length) return;

            // How much the largest logo sticks out of a place of this height.
            const over = height => {
                slides.forEach(slide => { slide.style.height = height + "px"; });
                return Math.max(0, ...slides.map(slide => {
                    const box  = slide.getBoundingClientRect();
                    const tile = slide.querySelector(".wps-logo--tile");
                    if (!tile) return 0;
                    const frame = tile.getBoundingClientRect();
                    const inner = window.getComputedStyle(tile);
                    // Some of the space inside the tile stays free.
                    const space = side => Math.min(8, parseFloat(inner[side]) / 2 || 0);
                    let out = frame.height - box.height;
                    Array.from(tile.children).forEach(part => {
                        const place = part.getBoundingClientRect();
                        if (!place.height || window.getComputedStyle(part).position === "absolute") return;
                        out = Math.max(out, place.bottom - frame.bottom + space("paddingBottom"), frame.top - place.top + space("paddingTop"));
                    });
                    return out;
                }));
            };

            el.classList.add("is-measuring");

            let view = settings["columns" + device];
            let out  = 0;

            for (; view >= 1; view--) {
                out = over((room - settings["gap" + device] * (view - 1)) / view);
                if (out <= 2 || view === 1) break;
            }

            // One tall card alone looks empty: where a little more height holds two, the carousel grows.
            if (view === 1 && settings["columns" + device] > 1) {
                const half = (room - settings["gap" + device]) / 2;
                for (let more = 10; more <= half * .5; more += 10) {
                    if (over(half + more) > 2) continue;
                    view = 2;
                    out  = 0;
                    el.style.height = el.offsetHeight + more * 2 + "px";
                    break;
                }
            }

            // Content in the middle sticks out at both ends.
            if (out > 2) el.style.height = Math.ceil(el.offsetHeight + out * 2) + "px";

            el.classList.remove("is-measuring");
            slides.forEach(slide => { slide.style.height = ""; });

            settings["columns" + device] = Math.max(1, view);
        }

        initCarousel() {
            const el = this.$widget.find(".swiper").get(0);
            // Swiper fails on a box without slides: no logos, in a page cache or a theme's own template.
            if (!el || !el.querySelector(".swiper-wrapper") || typeof WPS_Logo_Swiper === "undefined") return null;

            // The carousel can start again on the same logos (refitOnResize).
            el.querySelectorAll(".wps-logo--slide-copy").forEach(copy => copy.remove());
            this.slideCount = el.querySelectorAll(".swiper-slide").length;
            this.copies     = false;

            if (this.settings.vertical) this.fitVertical(el);

            const swiper = new WPS_Logo_Swiper(el, this.getCarouselOptions());

            this.initPause(swiper);
            this.initA11y(swiper, el);

            if (this.settings.vertical) this.refitOnResize(swiper);

            // Centre Mode: the name and the line of the logo in the middle, under the carousel.
            const caption = this.settings.caption ? this.$widget.find(".wps-logo--carousel-caption").get(0) : null;

            if (caption) {
                const show = () => {
                    const slide = swiper.slides && swiper.slides[swiper.activeIndex];
                    if (!slide) return;
                    caption.querySelector("strong").textContent = slide.getAttribute("data-name") || "";
                    caption.querySelector("span").textContent = slide.getAttribute("data-text") || "";
                };
                swiper.on("init", show);
                swiper.on("slideChange", show);
            }

            return swiper;
        }

        // Starts the carousel again, on the logos that stand in it now.
        restart() {
            if (this.instance && !this.instance.destroyed) this.instance.destroy(true, true);
            // Swiper leaves the state of the old arrows: one that had nowhere to go would stay unavailable for a screen reader.
            this.$widget.find(".swiper-button-prev, .swiper-button-next").removeAttr("aria-disabled");
            this.settings = this.getCarouselSettings();
            this.instance = this.initCarousel();
            this.$widget.data("wpsCarousel", this.instance);
            if (this.instance) this.instance.init();
        }

        // Another width gives the texts other lines, so the logos in view are counted again.
        refitOnResize(swiper) {

            const width = window.innerWidth;
            let timer   = 0;

            const refit = () => {
                window.removeEventListener("resize", onResize);
                if (swiper.destroyed || !this.$widget.get(0).isConnected) return;
                this.restart();
            };

            const onResize = () => {
                clearTimeout(timer);
                timer = setTimeout(() => { if (window.innerWidth !== width) refit(); }, 200);
            };

            // The live preview of the editor counts again after a change of size.
            swiper.wpsRefit = refit;

            window.addEventListener("resize", onResize);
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

            const pause = this.$widget.find(".wps-logo--carousel-toggle").get(0);

            wps_logo_motion__init({
                moving: el,
                button: !pause,
                hold: still => {
                    const now = this.instance;
                    if (!now || now.destroyed || !now.autoplay) return;
                    if (still) now.autoplay.stop();
                    else if (!pause || !pause.classList.contains("is-paused")) now.autoplay.start();
                },
            });
        }

        // The Pause Button of the autoplay (Pro). Without autoplay there is nothing to pause.
        initPause(swiper) {

            const button = this.$widget.find(".wps-logo--carousel-toggle").get(0);

            if (!button) return;

            if (!swiper.params.autoplay || !swiper.params.autoplay.enabled) {
                button.hidden = true;
                return;
            }

            // One handler, also when the carousel starts again (refitOnResize).
            button.onclick = () => {
                const paused = !button.classList.contains("is-paused");
                button.classList.toggle("is-paused", paused);
                button.setAttribute("aria-label", button.getAttribute(paused ? "data-play-text" : "data-pause-text"));
                if (paused) swiper.autoplay.stop(); else swiper.autoplay.start();
            };
        }
    }

    $.fn.wpsLogoCarousel = function () {
        // Null when there is nothing to slide: no logos, or a browser that did not get Swiper.
        return $(this).data("wpsCarousel") || new WPS_Logo_Carousel($(this)).instance;
    };
}
