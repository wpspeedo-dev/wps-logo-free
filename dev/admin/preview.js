
jQuery(function ($) {
    'use strict';

    class Style_Handler {

        constructor() {

            this.fields = {};
            this.style = {};
            this.style_tablet = {};
            this.style_small_tablet = {};
            this.style_mobile = {};
            this._timers = {};

            // Cache common nodes
            this.$widget = $('.wps-widget--logo');
            this.shortcode_id = this.$widget.data('widget-id');
            this.widget_id = this.$widget.attr('id') || '';

            // Selector of the widget, as Setting_Methods::shortcode_selector() in PHP.
            this.widgetSelector = `#${this.widget_id}.wps-widget--logo`;

            // Single, reusable <style> node to avoid remove/append churn
            this.$styleEl = $('#wps-logo--style');
            if (!this.$styleEl.length) {
                this.$styleEl = $('<style id="wps-logo--style" type="text/css"></style>').appendTo('head');
            }

            const b =
                typeof window !== 'undefined' &&
                window._wps_logo_preview_data &&
                window._wps_logo_preview_data.breakpoints
                    ? window._wps_logo_preview_data.breakpoints
                    : {};
            const nn = (v, d) => {
                const n = parseInt(v, 10);
                return Number.isFinite(n) ? n : d;
            };
            this.bpMobileMax = nn(b.mobile_max, 480);
            this.bpSmallTabletMax = nn(b.small_tablet_max, 767);
            this.bpTabletMax = nn(b.tablet_max, 1024);
            this.bpDesktopMin = nn(b.desktop_min, this.bpTabletMax + 1);
            this.bpSwiperSm = nn(b.swiper_sm, 481);
            this.bpSwiperMd = nn(b.swiper_md, 768);
            this.bpSwiperLg = nn(b.swiper_lg, 1025);
        }

        debounced(key, fn, time = 50) {
            if (this._timers[key]) clearTimeout(this._timers[key]);
            this._timers[key] = setTimeout(fn, time);
        }

        // Allow selector to be string or array; always store as a single comma-joined key
        _sel(sel) {
            return Array.isArray(sel) ? sel.join(',') : String(sel || '');
        }

        _bucket(device = '') {
            return device ? `style_${device}` : 'style';
        }

        add_style(selector, prop, value, device = '') {
            const bucket = this._bucket(device);
            const key = this._sel(selector);
            if (!key) return;
            if (!this[bucket][key]) this[bucket][key] = {};
            this[bucket][key][prop] = value;
        }

        remove_style(selector, prop, device = '') {
            const bucket = this._bucket(device);
            const key = this._sel(selector);
            if (!key || !this[bucket][key]) return;
            delete this[bucket][key][prop];
            // Clean empty selector buckets to keep style output tiny
            if (!Object.keys(this[bucket][key]).length) {
                delete this[bucket][key];
            }
        }

        update_fields(data) {
            // Only propagate truly changed keys (deep compare) to avoid redundant work
            const changed = {};
            for (const k in data) {
                const incoming = data[k];
                const existing = this.fields.hasOwnProperty(k) ? this.fields[k] : undefined;
                // _.isEqual is already present in your environment
                if (!_.isEqual(existing, incoming)) {
                changed[k] = incoming;
                this.fields[k] = incoming;
                }
            }
            if (Object.keys(changed).length) {
                this.update_widget(changed);
            }
        }

        update_widget(data) {
            for (const key in data) {

                let device = '';
                let methodName = 'handle_' + key;

                // Device suffix resolution (mirror original logic, but clearer)
                if (key.includes('_small_tablet')) {
                    device = 'small_tablet';
                    methodName = 'handle_' + key.split('_small_tablet').shift();
                } else if (key.includes('_tablet')) {
                    device = 'tablet';
                    methodName = 'handle_' + key.split('_tablet').shift();
                } else if (key.includes('_mobile')) {
                    device = 'mobile';
                    methodName = 'handle_' + key.split('_mobile').shift();
                }

                if (typeof this[methodName] === 'function') {
                    this[methodName](data[key], device);
                }
            }
            this.print_style();
        }

        build_style(device = '') {
            const bucket = this._bucket(device);
            const styleObj = this[bucket];
            const selectors = Object.keys(styleObj);
            if (!selectors.length) return '';

            const out = [];
            const openMQ =
                device === 'tablet'
                ? `@media screen and (max-width: ${this.bpTabletMax}px){`
                : device === 'small_tablet'
                ? `@media screen and (max-width: ${this.bpSmallTabletMax}px){`
                : device === 'mobile'
                ? `@media screen and (max-width: ${this.bpMobileMax}px){`
                : '';

            if (openMQ) out.push(openMQ);

            for (const selector of selectors) {
                out.push( selector, '{');
                const rules = styleObj[selector];
                for (const prop in rules) {
                    out.push(prop, ':', rules[prop], ';');
                }
                out.push('}');
            }

            if (openMQ) out.push('}');

            return out.join('');
        }

        print_style() {
            const css = this.build_style('') + this.build_style('tablet') + this.build_style('small_tablet') + this.build_style('mobile') ;
            this.$styleEl.text(css);
        }

    }

    class Preview_Handler extends Style_Handler {

        get_breakpoint_by_device(device) {
            if (!device) return this.bpSwiperLg;
            if (device === 'tablet') return this.bpSwiperMd;
            if (device === 'small_tablet') return this.bpSwiperSm;
            if (device === 'mobile') return 1;
            return this.bpSwiperLg;
        }

        // Safe Swiper accessor
        get_carousel() {
            const $carousel = $('.wps-logo--type-carousel .swiper');
            if ($carousel.length) {
                const inst = $carousel.get(0).swiper;
                return inst || null;
            }
            return null;
        }

        // Ensure breakpoints object & key exist before writing
        _ensureBreakpoint(carousel, device) {
            const bpKey = this.get_breakpoint_by_device(device);
            if (!carousel.params.breakpoints) carousel.params.breakpoints = {};
            if (!carousel.params.breakpoints[bpKey]) carousel.params.breakpoints[bpKey] = {};
            return bpKey;
        }

        // A number setting as a CSS variable with a unit; empty removes it.
        _setNumber(varName, value, device = '', unit = 'px') {
            if (value === '' || value === null || typeof value === 'undefined' || !Number.isFinite(Number(value))) {
                this.remove_style(this.widgetSelector, varName, device);
            } else {
                this.add_style(this.widgetSelector, varName, `${Number(value)}${unit}`, device);
            }
        }

        // =============== Container Width / Columns / Gap ===============
        handle_container_width(data, device = '') {
            if (data && data.value) {
                this.add_style(this.widgetSelector, '--wps-container-width', `${data.value}${data.unit}`, device);
            } else {
                this.remove_style(this.widgetSelector, '--wps-container-width', device);
            }
        }

        handle_columns(value, device = '') {
            this._setNumber('--wps-item-cols', Number(value) >= 1 ? value : '', device, '');

            this._carousel_setting('columns' + (device ? '_' + device : ''), Number(value) || 1);

            const carousel = this.get_carousel();
            if (carousel && this.currentDevice === (device || 'desktop')) {
                const bpKey = this._ensureBreakpoint(carousel, device);
                carousel.params.breakpoints[bpKey].slidesPerView = Number(value) || carousel.params.slidesPerView || 1;
                carousel.params.slidesPerView = Number(value) || carousel.params.slidesPerView || 1;
                carousel.update();
            }
        }

        handle_gap(value, device = '') {
            this._setNumber('--wps-item-col-gap', value, device);

            this._carousel_setting('gap' + (device ? '_' + device : ''), value === '' ? 16 : Number(value));

            const carousel = this.get_carousel();
            if (carousel && this.currentDevice === (device || 'desktop')) {
                const gapVal = value === '' ? 16 : Number(value);
                const bpKey = this._ensureBreakpoint(carousel, device);
                carousel.params.breakpoints[bpKey].spaceBetween = gapVal;
                carousel.params.spaceBetween = gapVal;
                carousel.update();
            }
        }

        // What the carousel reads when it starts again.
        _carousel_setting(key, value) {
            const data = $('.wps-logo--type-carousel').data('carousel-settings');
            if (data) data[key] = value;
        }

        handle_gap_vertical(value, device = '') {
            this._setNumber('--wps-item-col-gap-vert', value, device);
        }

        handle_speed(value) {
            const carousel = this.get_carousel();
            if (carousel) {
                carousel.params.speed = Number(value) || carousel.params.speed || 300;
                carousel.update();
            }
        }

        // =============== Simple setters, one per setting ===============
        _setVar(selector, varName, value, device = '') {
            if (value) this.add_style(selector, varName, value, device);
            else this.remove_style(selector, varName, device);
        }

        _setTileColor(varName, value, device = '') {
            this._setVar(this.widgetSelector, varName, value, device);
        }

        // Tile
        handle_tile_padding_vertical(v, d = '') { this._setNumber('--wps-tile-pad-y', v, d); }
        handle_tile_padding_horizontal(v, d = '') { this._setNumber('--wps-tile-pad-x', v, d); }
        handle_tile_radius(v) { this._setNumber('--wps-tile-br-radius', v); }
        handle_tile_min_height(v, d = '') { this._setNumber('--wps-tile-min-h', v, d); }
        handle_tile_border_width(v) { this._setNumber('--wps-tile-line-width', v); }
        handle_tile_bg_color(v, d = '') { this._setTileColor('--wps-tile-bg-color', v, d); }
        handle_tile_border_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-tile-line-color', v, d); }
        handle_tile_border_style(v) { this._setVar(this.widgetSelector, '--wps-tile-line-style', v === 'dashed' || v === 'dotted' ? v : ''); }

        // The frame of a Hairline grid. As Shortcode_Loader: the class is on only
        // while there is a radius, because the frame draws its lines another way.
        handle_hairline_radius(v) {
            this._setNumber('--wps-hairline-radius', v);
            $(this.widgetSelector).filter('.wps-logo-tile--hairline.wps-logo--type-grid, .wps-logo-tile--hairline.wps-logo--type-filter').toggleClass('wps-logo--hairline-framed', Number(v) > 0);
        }

        // Logo
        handle_logo_height(v, d = '') { this._setNumber('--wps-logo-height', v, d); }
        handle_logo_max_width(v, d = '') { this._setNumber('--wps-logo-max-w', parseFloat(v) > 0 ? v : '', d); }

        // Hover
        handle_accent_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-accent-color', v, d); }

        handle_button_text_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-button-color', v, d); }

        // Entrance animation
        _anim_time(name, v, min, max) {
            const time = parseFloat(v);
            this._setNumber(name, Number.isFinite(time) ? Math.round(Math.min(max, Math.max(min, time))) : '', '', 'ms');
        }
        handle_entrance_duration(v) { this._anim_time('--wps-anim-duration', v, 300, 1200); }
        handle_entrance_stagger(v) { this._anim_time('--wps-anim-stagger', v, 0, 250); }

        // Texts
        handle_description_color(v, d = '') { this._setTileColor('--wps-desc-color', v, d); }
        handle_table_head_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-table-head-color', v, d); }
        handle_name_color(v, d = '') { this._setTileColor('--wps-name-color', v, d); }
        handle_category_color(v, d = '') { this._setTileColor('--wps-cat-color', v, d); }
        handle_tooltip_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-tooltip-bg-color', v, d); }
        handle_tooltip_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-tooltip-color', v, d); }

        // Carousel
        handle_carousel_nav_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-nav-color', v, d); }
        handle_carousel_nav_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-nav-bg-color', v, d); }
        handle_carousel_dot_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-dot-color', v, d); }
        handle_carousel_dot_active_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-dot-color-active', v, d); }

        // Filter
        handle_filter_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-own-color', v, d); this._setVar(this.widgetSelector, '--wps-filter-color', v, d); }
        handle_filter_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-bg-color', v, d); }
        handle_filter_active_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-own-color-active', v, d); this._setVar(this.widgetSelector, '--wps-filter-color-active', v, d); }
        handle_filter_active_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-own-bg-active', v, d); this._setVar(this.widgetSelector, '--wps-filter-bg-color-active', v, d); }
        handle_filter_space_bottom(v, d = '') { this._setNumber('--wps-filters-space', v, d); }

    }

    const preview_handler = new Preview_Handler();

    // Receive updates from the parent builder
    window.addEventListener('message', (event) => {
        // Only the editor around this frame, no other window.
        if (event.source !== window.parent) return;
        // Current device is controlled by the parent; default to 'desktop' if absent
        preview_handler.currentDevice = window.parent?.wpsLogoCurrentDevice || 'desktop';
        $('.wpspeedo-logo--customized').remove();
        preview_handler.update_fields(event.data || {});
    });

    // Disable following links in preview
    $('body').on('click', 'a', (e) => e.preventDefault());

    // Page numbers without AJAX are links to the next page. Here the frame stays, with
    // the changes that are not saved: only the logos and the numbers of that page come in.
    $('body').on('click', '.wps-logo--pages a[data-page]', function () {
        const id = $(this).closest('.wps-widget--logo').attr('id');
        const widget = id && document.getElementById(id);
        if (!widget || widget.hasAttribute('data-wps-ondemand') || this.hasAttribute('aria-current')) return;
        window.fetch(this.href, { credentials: 'same-origin' })
            .then((response) => response.text())
            .then((html) => {
                const page = new DOMParser().parseFromString(html, 'text/html').getElementById(id);
                ['.wps-row', '.wps-logo--pages'].forEach((part) => {
                    const now = widget.querySelector(part);
                    const next = page && page.querySelector(part);
                    if (now && next) now.innerHTML = next.innerHTML;
                });
                widget.querySelectorAll('.wps-widget--item').forEach((item) => item.classList.add('wps-anim--in', 'wps-anim--done'));
            });
    });

});
