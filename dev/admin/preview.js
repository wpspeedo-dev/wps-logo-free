jQuery(function ($) {
    'use strict';

    // Normalize string/boolean flags coming from PHP/preview payloads.
    const normalizeBool = (v) => {
        if (v === true || v === false) return v;
        if (typeof v === 'number') return v === 1;
        if (typeof v === 'string') {
            const s = v.trim().toLowerCase();
            return s === '1' || s === 'true' || s === 'yes';
        }
        return false;
    };

    let is_pro = false;
    try {
        is_pro = normalizeBool(window._wps_logo_preview_data?.is_pro);
    } catch (e) {
        // leave as false if preview data is missing
    }

    class Style_Handler {

        constructor() {

            this.fields = {};
            this.style = {};
            this.style_tablet = {};
            this.style_small_tablet = {};
            this.style_mobile = {};
            // Dark Mode values of colors (keys ending in _dark), see _apply_dark().
            this.style_dark = {};
            this._darkPass = false;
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
            if (this._darkPass && !device) return 'style_dark';
            return device ? `style_${device}` : 'style';
        }

        // Same as Core\Color_Scheme::dark_selector() in PHP.
        _dark_selector(selector) {
            const light = '[data-wpspeedo-mode="light"],[data-wpspeedo-mode="light"] *';
            const dark = '[data-wpspeedo-mode="dark"],[data-wpspeedo-mode="dark"] *';
            const auto = '[data-wpspeedo-auto="dark"],[data-wpspeedo-auto="dark"] *';
            return String(selector).split(',').map((s) => s.trim()).filter(Boolean).map((s) =>
                `html[data-wpspeedo-scheme="dark"] ${s}:not(${light}),${s}:is(${dark}),${s}:is(${auto}):not(${light})`
            ).join(',');
        }

        // A color's Dark Mode value: run the color's own handler, writing to
        // the dark bucket. An empty value removes the dark rule (Light is used).
        _apply_dark(baseKey, value) {
            this._darkPass = true;
            try {
                const bg = this._background_group(baseKey);
                if (bg) {
                    this._apply_dark_background(bg);
                } else {
                    const method = 'handle_' + baseKey;
                    if (typeof this[method] === 'function') this[method](value, '');
                }
            } finally {
                this._darkPass = false;
            }
        }

        _background_group(key) {
            const m = String(key).match(/^(container_background_)/);
            return m && this.BACKGROUND_TARGETS[m[1]] ? m[1] : null;
        }

        // A background group in dark mode: its colors' Dark values over the
        // Light ones; nothing while the group has no Dark color.
        _apply_dark_background(group) {
            const wasDark = this._darkPass;
            this._darkPass = true;
            try {
                const target = this.BACKGROUND_TARGETS[group];
                const hasDark = ['color', 'color_b'].some((k) => {
                    const v = this.fields[`${group}${k}_dark`];
                    return typeof v === 'string' && v.trim() !== '';
                });
                if (hasDark) {
                    this._applyClassicOrGradient(group, target.cssVar, '');
                } else {
                    this.remove_style(target.selector(), target.cssVar, '');
                }
            } finally {
                this._darkPass = wasDark;
            }
        }

        handle_color_scheme(value) {
            const $targets = $(this.widgetSelector);
            if (value === 'light' || value === 'dark') {
                $targets.attr('data-wpspeedo-mode', value);
            } else {
                $targets.removeAttr('data-wpspeedo-mode');
            }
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

        // Settings of Pro: the Free preview leaves them alone, as the page does.
        pro_fields() {
            return [
                'logo_tint_color', 'container_background', 'container_padding', 'container_border_radius',
            ];
        }

        update_widget(data) {
            for (const key in data) {
                if (!is_pro && (this.pro_fields().indexOf(key) > -1 || /^(typo_|container_|tile_shadow)/.test(key))) continue;

                // Box shadows, before the Dark values: a shadow reads its own.
                if (this._route_shadow(key)) continue;

                const darkMatch = key.match(/^(.+)_dark$/);
                if (darkMatch) {
                    if (is_pro) this._apply_dark(darkMatch[1], data[key]);
                    continue;
                }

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

                // Handle Typography
                if (this._route_typography(key, device)) continue;

                // Handle Background (and its dark rule, which shares type and stops)
                if (this._route_background(key, device)) {
                    const group = this._background_group(key);
                    if (is_pro && group && !device) this._apply_dark_background(group);
                    continue;
                }

                if (typeof this[methodName] === 'function') {
                    this[methodName](data[key], device);
                }
            }
            this.print_style();
            this._refit_vertical_carousel();
        }

        // The dark rules on top of the default dark palette: each color without
        // a Dark value of its own. Same as Style_Manager::add_dark_palette() in PHP.
        _with_dark_palette(styleObj) {
            const palettes = (window._wps_logo_preview_data && window._wps_logo_preview_data.dark_palettes) || {};
            const out = {};
            if (!is_pro) return styleObj;
            (palettes[this.fields.theme] || []).forEach(([sub, prop, key, value]) => {
                if (key.indexOf('filter_') === 0 && this.fields.display_type !== 'filter') return;
                const own = this.fields[`${key}_dark`];
                if (typeof own === 'string' && own.trim() !== '') return;
                const selector = this.widgetSelector + sub;
                out[selector] = Object.assign(out[selector] || {}, { [prop]: value });
            });
            // The image for dark backgrounds, and White Logos in Dark Mode for the logos without one.
            out[`${this.widgetSelector} .wps-logo--has-dark .wps-logo--img-light`] = { display: 'none' };
            out[`${this.widgetSelector} .wps-logo--has-dark .wps-logo--img-dark`] = { display: 'block' };
            const white = this.fields.dark_auto_white;
            // Printed with the showcase (Shortcode::print_light_filter()).
            const light = `url(#${this.widget_id.replace('wps-widget--logo-', 'wps-logo-light-')})`;
            if ((white === true || white === 'true' || white === 'yes' || white === 1 || white === '1') && ['white', 'white-faded', 'mono', 'mono-color'].indexOf(this.fields.logo_color) < 0) {
                out[`${this.widgetSelector} .wps-logo--needs-light .wps-logo--img-light`] = { filter: light };
                out[this.widgetSelector] = Object.assign(out[this.widgetSelector] || {}, { '--wps-logo-auto-white': light });
            }
            for (const selector in styleObj) {
                out[selector] = Object.assign(out[selector] || {}, styleObj[selector]);
            }
            return out;
        }

        build_style(device = '') {
            // Always Light / Always Dark, as Style_Manager::build_css().
            const mode = device === 'dark' ? this.fields.color_scheme : '';
            if (mode === 'light') return '';
            const bucket = this._bucket(device);
            const styleObj = device === 'dark' ? this._with_dark_palette(this[bucket]) : this[bucket];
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
                out.push(device === 'dark' ? this._dark_selector(selector) + (mode === 'dark' ? ',' + selector : '') : selector, '{');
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
            const css = this.build_style('') + this.build_style('tablet') + this.build_style('small_tablet') + this.build_style('mobile') + this.build_style('dark');
            this.$styleEl.text(css);
        }

        get_dimension_style(value, unit = 'px') {
            // A value the AI assistant set carries its unit: { value: { top, … }, unit }.
            if (value && value.value && typeof value.value === 'object') {
                unit = value.unit || unit;
                value = value.value;
            }
            const v = Object.assign({ top: '', right: '', bottom: '', left: '' }, value || {});
            const parts = [];
            if (v.top !== '') parts.push(`${v.top}${unit}`);
            if (v.right !== '') parts.push(`${v.right}${unit}`);
            if (v.bottom !== '') parts.push(`${v.bottom}${unit}`);
            if (v.left !== '') parts.push(`${v.left}${unit}`);
            return parts.join(' ').trim();
        }

        group_fields(prefix, device = '') {
            const out = {};
            for (const field in this.fields) {
                if (field.indexOf(prefix) === 0) {
                    if (!device || field.includes(device)) {
                        out[field] = this.fields[field];
                    }
                }
            }
            // Dark pass: each color's Dark value, or its Light one.
            if (this._darkPass && !device) {
                ['color', 'color_b'].forEach((k) => {
                    const dark = this.fields[`${prefix}${k}_dark`];
                    if (typeof dark === 'string' && dark.trim() !== '') out[`${prefix}${k}`] = dark;
                });
            }
            return out;
        }

    }

    class Preview_Handler extends Style_Handler {

        // Typography groups (Pro): group prefix => selector, as Assets::generate_css().
        TYPO_TARGETS = {
            'typo_name_':     () => `${this.widgetSelector} .wps-logo--name`,
            'typo_category_': () => `${this.widgetSelector} .wps-logo--cat`,
            'typo_filter_':   () => `${this.widgetSelector} .wps-logo--filter-tab,${this.widgetSelector} .wps-logo--filter-search`,
            'typo_tooltip_':  () => `${this.widgetSelector} .wps-logo--tooltip`,
            // Section Layout, as Assets::section_typography().
            'section_typo_label_': () => this._in_widget('.wps-logo--section-label, .wps-logo--spotlight-label, .wps-logo--story-name'),
            'section_typo_title_': () => this._in_widget('.wps-logo--section-title, .wps-logo--cta strong, .wps-logo--bento-cta strong'),
            'section_typo_text_': () => this._in_widget('.wps-logo--section-text, .wps-logo--stat-label, .wps-logo--spotlight-about, .wps-logo--section figcaption'),
            'section_typo_number_': () => this._in_widget('.wps-logo--stat-number'),
            'section_typo_quote_': () => this._in_widget('.wps-logo--section blockquote'),
            'section_typo_button_': () => this._in_widget('.wps-logo--section-button, .wps-logo--cta > span, .wps-logo--spotlight-link, .wps-logo--story-link'),
            // The details on click: in the widget (Expand) and in the popup at the end of the page.
            'detail_typo_name_':   () => this._detail_targets('.wps-logo--detail-name'),
            'detail_typo_text_':   () => this._detail_targets('.wps-logo--detail-desc, .wps-logo--detail-about, .wps-logo--detail-facts'),
            'detail_typo_label_':  () => this._detail_targets('.wps-logo--detail-row dt, .wps-logo--detail-tag, .wps-logo--detail-result span'),
            'detail_typo_quote_':  () => this._detail_targets('.wps-logo--detail-quote blockquote'),
            'detail_typo_number_': () => this._detail_targets('.wps-logo--detail-result strong'),
            'detail_typo_button_': () => this._detail_targets('.wps-logo--detail-btn'),
        };

        _in_widget(targets) {
            return targets.split(',').map((target) => `${this.widgetSelector} ${target.trim()}`).join(',');
        }

        _detail_targets(targets) {
            return targets.split(',').map((target) => `${this.widgetSelector} ${target.trim()},.wps-logo--detail-host ${target.trim()}`).join(',');
        }

        BACKGROUND_TARGETS = {
            // group_prefix : { selector, cssVar }
            'container_background_': {
                selector: () => this.widgetSelector,
                cssVar: '--wps-widget-bg-color',
            },
        };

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

        // Typography
        _route_typography(key, device) {
            // Example keys: 'typo_name_font_family', 'typo_filter_line_height_small_tablet'
            const m = key.match(/^((?:detail_|section_)?typo_(?:name|category|filter|tooltip|text|label|quote|number|button|title))_(font_family|font_size|font_weight|text_transform|font_style|text_decoration|line_height|letter_spacing)(?:_.+)?$/);
            if (!m) return false;

            const group = `${m[1]}_`;

            const selResolver = this.TYPO_TARGETS[group];
            if (!selResolver) return false;

            // One call updates all props for the group on this device
            this.handle_typography(selResolver.call(this), group, device);

            return true;
        }

        // Background
        _route_background(key, device) {
            // Matches keys like: container_background_type, container_background_color_stop_tablet
            const m = key.match(/^(container_background_)(background|type|gradient_type|color|color_stop|color_b|color_b_stop|gradient_angle|gradient_position)(?:_.+)?$/);
            if (!m) return false;

            const target = this.BACKGROUND_TARGETS[m[1]];
            if (!target) return false;

            this._applyClassicOrGradient(m[1], target.cssVar, device);
            return true;
        }

        // Any change of a shadow group writes that shadow again.
        _route_shadow(key) {
            const part = key.match(/^(tile_shadow|container_shadow|detail_shadow)(_hover)?_(wrapper|horizontal|vertical|blur|spread|color|color_dark|position)$/);
            if (!part) return false;
            if (!is_pro) return true;
            if (part[1] === 'tile_shadow') this._write_tile_shadows();
            else if (part[1] === 'detail_shadow') { this._write_shadow_var(this.widgetSelector, '--wps-detail-shadow', this.box_shadow('detail_shadow')); this._sync_detail(); }
            else this._write_shadow_var(this.widgetSelector, '--wps-widget-shadow', this.box_shadow('container_shadow'));
            return true;
        }

        // As Utils::get_box_shadow().
        box_shadow(group, normal = '') {
            if (!is_pro) return null;
            const read = (key) => {
                const v = this.fields[key];
                const value = v && typeof v === 'object' ? v.value : v;
                return value === undefined || value === null ? '' : String(value).trim();
            };
            if (read(`${group}_wrapper`) !== 'yes') return null;

            const sizes = [['horizontal', -100], ['vertical', -100], ['blur', 0], ['spread', -100]].map(([key, min]) => {
                const n = parseFloat(read(`${group}_${key}`));
                return Number.isFinite(n) ? Math.min(100, Math.max(min, n)) : null;
            });
            if (sizes.every((n) => n === null)) return null;
            if (!sizes.some((n) => n)) return { light: 'none', dark: 'none' };

            const shadow = (read(`${group}_position`) === 'inset' ? 'inset ' : '') + sizes.map((n) => `${n || 0}px`).join(' ') + ' ';

            let light = read(`${group}_color`);
            let dark = read(`${group}_color_dark`);
            if (!light && normal && read(`${normal}_wrapper`) === 'yes') {
                light = read(`${normal}_color`);
                dark = dark || read(`${normal}_color_dark`);
            }
            return { light: shadow + (light || 'rgba(17, 24, 39, .16)'), dark: dark ? shadow + dark : 'none' };
        }

        _in_dark(fn) {
            const before = this._darkPass;
            this._darkPass = true;
            try { fn(); } finally { this._darkPass = before; }
        }

        _write_shadow_var(selector, name, shadow) {
            this._setVar(selector, name, shadow ? shadow.light : '');
            this._in_dark(() => this._setVar(selector, name, shadow && shadow.dark !== shadow.light ? shadow.dark : ''));
        }

        // As Assets::generate_css().
        _write_tile_shadows() {
            this._write_shadow_var(this.widgetSelector, '--wps-tile-shadow', this.box_shadow('tile_shadow'));
            this._write_shadow_var(this.widgetSelector, '--wps-tile-shadow-hover', this.box_shadow('tile_shadow_hover', 'tile_shadow'));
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

        handle_list_columns(v, d = '') {
            if (!is_pro) return;
            this._setNumber('--wps-list-cols', Number(v) >= 1 ? v : '', d, '');
            if (!d) $(this.widgetSelector).toggleClass('wps-logo--list-columns', Number(v) > 1);
        }
        handle_justified_row_height(v, d = '') { if (is_pro) this._setNumber('--wps-justified-h', v, d); }
        handle_tier_1_columns(v) { this._tier_columns(1, v); }
        handle_tier_2_columns(v) { this._tier_columns(2, v); }
        handle_tier_3_columns(v) { this._tier_columns(3, v); }
        _tier_columns(tier, v) { if (is_pro) this._setNumber(`--wps-tier-${tier}-cols`, Number(v) >= 1 ? v : '', '', ''); }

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

        // A vertical carousel shows only logos that fit whole, and counts them again
        // (fitVertical() in dev/public/modules/carousel.js).
        _refit_vertical_carousel() {
            clearTimeout(this._refitTimer);
            this._refitTimer = setTimeout(() => {
                const carousel = this.get_carousel();
                if (carousel && carousel.wpsRefit) carousel.wpsRefit();
            }, 120);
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

        _applyClassicOrGradient(groupPrefix, cssVarName, device = '') {
            const f = this.group_fields(groupPrefix, device);
            this.remove_style(this.BACKGROUND_TARGETS[groupPrefix].selector(), cssVarName, device);

            if (f[`${groupPrefix}background`] !== 'yes') return;

            if (f[`${groupPrefix}type`] === 'classic') {
                const c = f[`${groupPrefix}color`];
                if (c) this.add_style(this.BACKGROUND_TARGETS[groupPrefix].selector(), cssVarName, c, device);
                return;
            }

            if ( f[`${groupPrefix}type`] === 'gradient') {
                const start = `${f[`${groupPrefix}color`]} ${f[`${groupPrefix}color_stop`]?.value}%`;
                const end   = `${f[`${groupPrefix}color_b`]} ${f[`${groupPrefix}color_b_stop`]?.value}%`;
                let g = '';

                if (f[`${groupPrefix}gradient_type`] === 'linear') {
                    g = `linear-gradient(${f[`${groupPrefix}gradient_angle`]?.value}deg, ${start}, ${end})`;
                } else if (f[`${groupPrefix}gradient_type`] === 'radial') {
                    g = `radial-gradient(at ${f[`${groupPrefix}gradient_position`] || 'center center'}, ${start}, ${end})`;
                }
                if (g) this.add_style(this.BACKGROUND_TARGETS[groupPrefix].selector(), cssVarName, g, device);
            }
        }

        // =============== Simple setters, one per setting ===============
        _setVar(selector, varName, value, device = '') {
            if (value) this.add_style(selector, varName, value, device);
            else this.remove_style(selector, varName, device);
        }

        // On Dark glass the tile has colours of its own, and the ones of the user win.
        _setTileColor(varName, value, device = '') {
            this._setVar(this.widgetSelector, varName, value, device);
            this._setVar(`${this.widgetSelector}.wps-logo-tile--glass .wps-logo--tile`, varName, value, device);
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

        // Container border
        handle_container_border_width(v) { this._setNumber('--wps-widget-line-width', v); }
        handle_container_border_style(v) { this._setVar(this.widgetSelector, '--wps-widget-line-style', v === 'dashed' || v === 'dotted' ? v : ''); }
        handle_container_border_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-widget-line-color', v, d); }

        // Logo
        handle_logo_height(v, d = '') { this._setNumber('--wps-logo-height', v, d); }
        handle_logo_max_width(v, d = '') { this._setNumber('--wps-logo-max-w', parseFloat(v) > 0 ? v : '', d); }
        handle_logo_blur(v) { this._adjust('--wps-logo-blur', v, 0, 'px'); }
        handle_logo_brightness(v) { this._adjust('--wps-logo-bright', v, 100, '%'); }
        handle_logo_hover_blur(v) { this._adjust('--wps-logo-blur-hover', v, 0, 'px'); }
        handle_logo_hover_brightness(v) { this._adjust('--wps-logo-bright-hover', v, 100, '%'); }

        // The class of the page turns the filter on when one of the four is set.
        _adjust(name, value, none, unit) {
            if (!is_pro) return;
            this._setNumber(name, Number(value) === none ? '' : value, '', unit);
            const f = this.fields;
            const set = [['logo_blur', 0], ['logo_brightness', 100], ['logo_hover_blur', 0], ['logo_hover_brightness', 100]]
                .some(([key, rest]) => f[key] !== '' && f[key] !== null && typeof f[key] !== 'undefined' && Number(f[key]) !== rest);
            $(this.widgetSelector).toggleClass('wps-logo--adjusted', set && ['color', 'gray', 'gray-color', 'faded'].indexOf(f.logo_color) > -1);
        }

        handle_logo_tint_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-logo-tint-color', v, d); }

        // Hover
        handle_accent_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-accent-color', v, d); }

        handle_button_text_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-button-color', v, d); }
        handle_tint_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-tint-color', v, d); }
        handle_mark_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-mark-bg-color', v, d); }

        // Looks of single themes
        handle_mark_radius(v) { this._setNumber('--wps-mark-radius', v); }
        handle_zone_height(v) { this._setNumber('--wps-zone-h', v); }
        handle_result_size(v) { this._setNumber('--wps-result-size', v); }
        handle_quote_size(v) { this._setNumber('--wps-quote-size', v); }

        // Font of the Showcase: a name from the font list only.
        handle_widget_font_family(v) {
            const font = String(v || '');
            this._setVar(this.widgetSelector, '--wps-font', /^[A-Za-z0-9 ]{2,60}$/.test(font) ? `"${font}"` : '');
        }

        // Entrance animation
        _anim_time(name, v, min, max) {
            const time = parseFloat(v);
            this._setNumber(name, Number.isFinite(time) ? Math.round(Math.min(max, Math.max(min, time))) : '', '', 'ms');
        }
        handle_entrance_duration(v) { this._anim_time('--wps-anim-duration', v, 300, 1200); }
        handle_entrance_stagger(v) { this._anim_time('--wps-anim-stagger', v, 0, 250); }

        // Texts
        handle_description_color(v, d = '') { this._setTileColor('--wps-desc-color', v, d); }
        handle_table_head_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-table-head-bg-color', v, d); }
        handle_table_head_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-table-head-color', v, d); }
        handle_name_color(v, d = '') { this._setTileColor('--wps-name-color', v, d); }
        handle_category_color(v, d = '') { this._setTileColor('--wps-cat-color', v, d); }
        handle_tooltip_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-tooltip-bg-color', v, d); }
        handle_tooltip_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-tooltip-color', v, d); }

        // Details on Click (popup, side panel, expand). The open popup stands
        // outside the widget and has copies of the values, so they are copied again.
        _sync_detail() {
            const widget = document.querySelector(this.widgetSelector);
            if (!widget) return;
            const id = widget.getAttribute('data-widget-id');
            window.requestAnimationFrame(() => {
                const styles = window.getComputedStyle(widget);
                document.querySelectorAll('.wps-logo--detail-host-' + id).forEach((host) => {
                    Array.prototype.slice.call(host.style).filter((name) => name.indexOf('--wps-detail-') === 0 && ['--wps-detail-w', '--wps-detail-ox', '--wps-detail-oy'].indexOf(name) < 0).forEach((name) => host.style.removeProperty(name));
                    ['bg', 'title', 'text', 'soft', 'line', 'btn-bg', 'btn-color', 'overlay', 'radius', 'pad', 'shadow', 'width', 'nav-color', 'nav-bg', 'nav-hover-color', 'nav-hover-bg', 'nav-size', 'nav-icon', 'blur', 'label', 'link', 'tag-color', 'number', 'quote-bg', 'quote-color', 'gap', 'logo-h', 'logo-pad', 'box-radius', 'btn-pad', 'btn-radius'].forEach((part) => {
                        const value = styles.getPropertyValue('--wps-detail-' + part).trim();
                        if (value) host.style.setProperty('--wps-detail-' + part, value);
                    });
                    host.classList.toggle('has-nav-colors', !!(styles.getPropertyValue('--wps-detail-nav-bg').trim() || styles.getPropertyValue('--wps-detail-nav-color').trim()));
                });
            });
        }

        _detail_color(name, v, d) { this._setVar(this.widgetSelector, '--wps-detail-' + name, v, d); this._sync_detail(); }
        _detail_number(name, v, d) { this._setNumber('--wps-detail-' + name, v, d); this._sync_detail(); }

        handle_detail_bg_color(v, d = '') { this._detail_color('bg', v, d); }
        handle_detail_title_color(v, d = '') { this._detail_color('title', v, d); }
        handle_detail_text_color(v, d = '') { this._detail_color('text', v, d); }
        handle_detail_soft_color(v, d = '') { this._detail_color('soft', v, d); }
        handle_detail_line_color(v, d = '') { this._detail_color('line', v, d); }
        handle_detail_button_bg_color(v, d = '') { this._detail_color('btn-bg', v, d); }
        handle_detail_button_color(v, d = '') { this._detail_color('btn-color', v, d); }
        handle_detail_overlay_color(v, d = '') { this._detail_color('overlay', v, d); }
        handle_detail_nav_color(v, d = '') { this._detail_color('nav-color', v, d); }
        handle_detail_nav_bg_color(v, d = '') { this._detail_color('nav-bg', v, d); }
        handle_detail_nav_hover_color(v, d = '') { this._detail_color('nav-hover-color', v, d); }
        handle_detail_nav_hover_bg_color(v, d = '') { this._detail_color('nav-hover-bg', v, d); }
        handle_detail_width(v, d = '') { this._detail_number('width', v, d); }
        handle_detail_padding(v, d = '') { this._detail_number('pad', v, d); }
        handle_detail_radius(v) { this._detail_number('radius', v); }
        handle_detail_nav_size(v) { this._detail_number('nav-size', v); }
        handle_detail_nav_icon_size(v) { this._detail_number('nav-icon', v); }
        handle_detail_overlay_blur(v) { this._detail_number('blur', v); }
        handle_detail_label_color(v, d = '') { this._detail_color('label', v, d); }
        handle_detail_link_color(v, d = '') { this._detail_color('link', v, d); }
        handle_detail_tag_color(v, d = '') { this._detail_color('tag-color', v, d); }
        handle_detail_result_color(v, d = '') { this._detail_color('number', v, d); }
        handle_detail_quote_bg_color(v, d = '') { this._detail_color('quote-bg', v, d); }
        handle_detail_quote_color(v, d = '') { this._detail_color('quote-color', v, d); }
        handle_detail_gap(v) { this._detail_number('gap', v); }
        handle_detail_logo_height(v) { this._detail_number('logo-h', v); }
        handle_detail_logo_padding(v) { this._detail_number('logo-pad', v); }
        handle_detail_box_radius(v) { this._detail_number('box-radius', v); }
        handle_detail_button_padding(v) { this._detail_number('btn-pad', v); }
        handle_detail_button_radius(v) { this._detail_number('btn-radius', v); }

        // Carousel
        handle_carousel_nav_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-nav-color', v, d); }
        handle_carousel_nav_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-nav-bg-color', v, d); }
        handle_carousel_dot_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-dot-color', v, d); }
        handle_carousel_dot_active_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-carousel-dot-color-active', v, d); }

        // Marquee
        handle_marquee_button_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-marquee-btn-color', v, d); }
        handle_marquee_button_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-marquee-btn-bg-color', v, d); }

        handle_carousel_nav_size(v) { if (is_pro) this._setNumber('--wps-carousel-nav-size', v); }
        handle_carousel_nav_radius(v) { if (is_pro) this._setNumber('--wps-carousel-nav-radius', v); }
        handle_carousel_nav_line_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-carousel-nav-line-color', v, d); }
        handle_carousel_nav_hover_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-carousel-nav-hover-color', v, d); }
        handle_carousel_nav_hover_bg_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-carousel-nav-hover-bg-color', v, d); }
        handle_carousel_dot_size(v) { if (is_pro) this._setNumber('--wps-carousel-dot-size', v); }

        // Section Layout
        handle_section_label_color(v, d = '') { this._section_var('label', v, d); }
        handle_section_title_color(v, d = '') { this._section_var('title', v, d); }
        handle_section_text_color(v, d = '') { this._section_var('text', v, d); }
        handle_section_number_color(v, d = '') { this._section_var('number', v, d); }
        handle_section_quote_color(v, d = '') { this._section_var('quote', v, d); }
        handle_section_line_color(v, d = '') { this._section_var('line', v, d); }
        handle_section_card_bg_color(v, d = '') { this._section_var('card-bg', v, d); }
        handle_section_button_bg_color(v, d = '') { this._section_var('btn-bg', v, d); }
        handle_section_button_color(v, d = '') { this._section_var('btn-color', v, d); }
        handle_section_gap(v, d = '') { this._section_number('gap', v, d); }
        handle_section_text_gap(v, d = '') { this._section_number('text-gap', v, d); }
        handle_section_card_padding(v, d = '') { this._section_number('card-pad', v, d); }
        handle_section_card_radius(v) { this._section_number('card-radius', v); }
        handle_section_button_padding_vertical(v) { this._section_number('btn-pad-y', v); }
        handle_section_button_padding_horizontal(v) { this._section_number('btn-pad-x', v); }
        handle_section_button_radius(v) { this._section_number('btn-radius', v); }
        handle_section_align(v) { this._section_var('align', ['start', 'center', 'end'].indexOf(v) > -1 ? v : ''); }
        handle_section_logo_white(v) { this._section_var('logo-filter', v === false || v === 'false' || v === '' || v === 0 ? 'none' : ''); }
        _section_var(name, v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-section-' + name, v, d); }
        _section_number(name, v, d = '') { if (is_pro) this._setNumber('--wps-section-' + name, v, d); }

        // Inline: the popup with every logo
        handle_inline_popup_width(v) { if (is_pro) this._setNumber('--wps-list-popup-w', v); }
        handle_inline_popup_bg_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-list-popup-bg', v, d); }

        // Filter
        handle_filter_sticky_bg_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-filter-sticky-bg', v, d); }
        handle_filter_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-own-color', v, d); this._setVar(this.widgetSelector, '--wps-filter-color', v, d); }
        handle_filter_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-bg-color', v, d); }
        handle_filter_active_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-own-color-active', v, d); this._setVar(this.widgetSelector, '--wps-filter-color-active', v, d); }
        handle_filter_active_bg_color(v, d = '') { this._setVar(this.widgetSelector, '--wps-filter-own-bg-active', v, d); this._setVar(this.widgetSelector, '--wps-filter-bg-color-active', v, d); }
        handle_filter_hover_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-filter-hover-color', v, d); }
        handle_filter_hover_bg_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-filter-hover-bg', v, d); }
        handle_filter_line_color(v, d = '') { if (is_pro) this._setVar(this.widgetSelector, '--wps-filter-line-color', v, d); }
        handle_filter_radius(v) { if (is_pro) this._setNumber('--wps-filter-radius', v); }
        handle_filter_gap(v) { if (is_pro) this._setNumber('--wps-filter-gap', v); }
        handle_filter_space_bottom(v, d = '') { this._setNumber('--wps-filters-space', v, d); }

        // Container (Pro)
        handle_container_padding(value, device = '') {
            const val = this.get_dimension_style(value);
            if (val) this.add_style(this.widgetSelector, '--wps-widget-padding', val, device);
            else this.remove_style(this.widgetSelector, '--wps-widget-padding', device);
        }

        handle_container_border_radius(value, device = '') {
            const val = this.get_dimension_style(value);
            if (val) this.add_style(this.widgetSelector, '--wps-widget-br-radius', val, device);
            else this.remove_style(this.widgetSelector, '--wps-widget-br-radius', device);
        }

        handle_typography(selector, group, device = '', only = null) {
            const write = (prop, value) => { if (!only || only.includes(prop)) this.add_style(selector, prop, value, device); };
            const fields = this.group_fields(group, device);

            // Clear first (device-aware)
            ['font-family', 'font-size', 'font-weight', 'text-transform', 'font-style', 'text-decoration', 'line-height', 'letter-spacing']
                .forEach((prop) => this.remove_style(selector, prop, device));

            if (fields[`${group}font_family`]) {
                write('font-family', `${fields[`${group}font_family`]} !important`);
            }

            const sizeField = `${group}font_size${device ? '_' + device : ''}`;
            const size = fields[sizeField];
            if (size && typeof size === 'object' && size.unit && size.value !== '') {
                write('font-size', `${size.value}${size.unit} !important`);
            }

            if (fields[`${group}font_weight`]) {
                write('font-weight', `${fields[`${group}font_weight`]} !important`);
            }
            if (fields[`${group}text_transform`]) {
                write('text-transform', `${fields[`${group}text_transform`]} !important`);
            }
            if (fields[`${group}font_style`]) {
                write('font-style', `${fields[`${group}font_style`]} !important`);
            }
            if (fields[`${group}text_decoration`]) {
                write('text-decoration', `${fields[`${group}text_decoration`]} !important`);
            }

            const lhField = `${group}line_height${device ? '_' + device : ''}`;
            const lh = fields[lhField];
            if (lh && typeof lh === 'object' && lh.unit && lh.value !== '') {
                write('line-height', `${lh.value}${lh.unit} !important`);
            }

            const lsField = `${group}letter_spacing${device ? '_' + device : ''}`;
            const ls = fields[lsField];
            if (ls && typeof ls === 'object' && ls.unit && ls.value !== '') {
                write('letter-spacing', `${ls.value}${ls.unit} !important`);
            }
        }
    }

    const preview_handler = new Preview_Handler();

    // Receive updates from the parent builder
    window.addEventListener('message', (event) => {
        // Only the editor around this frame, no other window.
        if (event.source !== window.parent) return;
        // Current device is controlled by the parent; default to 'desktop' if absent
        preview_handler.currentDevice = window.parent?.wpsCurrentDevice || 'desktop';
        $('.wpspeedo-logo--customized').remove();
        preview_handler.update_fields(event.data || {});
    });

    // Disable following links in preview
    $('body').on('click', 'a', (e) => e.preventDefault());

});
