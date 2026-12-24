# WPS Logo: source of the compiled files

The readable source of the JavaScript and CSS in the free WordPress plugin
[WPS Logo](https://wpspeedo.com/logo/). The PHP files are readable in the plugin itself.

## Build

Needs Node.js 20 or later.

```bash
npm ci
npm run build   # the minified files, as in the plugin
npm run dev     # the same files, not minified
```

| Source | Compiled file in the plugin |
| --- | --- |
| `dev/public/` | `assets/js/script.min.js`, `assets/css/style.min.css`, `assets/css/style-divi.min.css` |
| `dev/admin/` | `assets/admin/js/`, `assets/admin/css/` |
| `core/dev/` | shared code of the admin app, `core/assets/js/color-scheme.min.js` |
| `includes/integrations/` | the scripts of the page builders, next to their source |

Every output file and its source is listed in `webpack.config.js`.

Swiper (`assets/libs/swiper/`) comes from https://github.com/nolimits4web/swiper/tree/v14.5.0;
only the name of its global variable is changed.

## License

GPLv2 or later.
