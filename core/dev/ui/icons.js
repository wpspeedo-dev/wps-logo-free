/**
 * The icon set of the admin UI: line icons on a 24px grid, drawn with the
 * current text color. Each entry is the inside of an <svg>. Add an icon here
 * and use it with <wps-ui-icon name="...">.
 */
export default {
	// Navigation and actions
	'chevron-left': '<path d="M15 6l-6 6 6 6"/>',
	'chevron-right': '<path d="M9 6l6 6-6 6"/>',
	'chevron-down': '<path d="M6 9l6 6 6-6"/>',
	'chevron-up': '<path d="M6 15l6-6 6 6"/>',
	'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
	'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
	'arrow-down': '<path d="M12 5v14M5 12l7 7 7-7"/>',
	'close': '<path d="M6 6l12 12M18 6L6 18"/>',
	'check': '<path d="M5 12l5 5L20 7"/>',
	'plus': '<path d="M12 5v14M5 12h14"/>',
	'minus': '<path d="M5 12h14"/>',
	'search': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
	'more': '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
	'more-vertical': '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
	'grip': '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
	'copy': '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
	'edit': '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
	'trash': '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
	'undo': '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
	'redo': '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
	'reset': '<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5"/>',
	'refresh': '<path d="M20 11A8 8 0 0 0 5.6 6.6L4 8M4 4v4h4M4 13a8 8 0 0 0 14.4 4.4L20 16M20 20v-4h-4"/>',
	'history': '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
	'link': '<path d="M9 12h6M8 8H7a4 4 0 0 0 0 8h1M16 8h1a4 4 0 0 1 0 8h-1"/>',
	'external': '<path d="M14 5h5v5M19 5l-8 8M11 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5"/>',
	'upload': '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
	'download': '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
	'eye': '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
	'eye-off': '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/>',
	'save': '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',

	// Status and marks
	'lock': '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
	'sparkle': '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
	'warning': '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
	'help': '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
	'info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
	'error': '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
	'star': '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
	'bell': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
	'bolt': '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
	'user': '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
	'users': '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',

	// Light and dark
	'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
	'moon': '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',

	// Devices
	'desktop': '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
	'tablet': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>',
	'tablet-landscape': '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M17 11v2"/>',
	'mobile': '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',

	// Editor tabs
	'tab-general': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 10v10"/>',
	'tab-elements': '<rect x="4" y="4" width="16" height="6" rx="1.5"/><path d="M4 14h16M4 18h10"/>',
	'tab-query': '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
	'tab-style': '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.5 0-1-.7-1.3-.7-2.2 0-.8.7-1.3 1.5-1.3H17a4 4 0 0 0 4-4c0-5-4-9-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
	'tab-typo': '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
	'tab-advance': '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',

	// Layouts
	'layout-grid': '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
	'layout-carousel': '<rect x="7" y="5" width="10" height="14" rx="1.5"/><path d="M3 8v8M21 8v8"/>',
	'layout-tree': '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
	'layout-ticker': '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
	'layout-masonry': '<rect x="4" y="4" width="7" height="10" rx="1.5"/><rect x="13" y="4" width="7" height="6" rx="1.5"/><rect x="4" y="16" width="7" height="4" rx="1.5"/><rect x="13" y="12" width="7" height="8" rx="1.5"/>',
	'layout-filter': '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>',
	'layout-table': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M3 14.5h18M9 5v14"/>',
	'layout-rows': '<rect x="3" y="5" width="18" height="5" rx="1.5"/><rect x="3" y="14" width="18" height="5" rx="1.5"/>',

	// Sort and align
	'sort-asc': '<path d="M7 18V6M3 10l4-4 4 4"/><path d="M14 8h3M14 12h5M14 16h7"/>',
	'sort-desc': '<path d="M7 6v12M3 14l4 4 4-4"/><path d="M14 8h7M14 12h5M14 16h3"/>',
	'align-left': '<path d="M4 6h16M4 12h10M4 18h13"/>',
	'align-center': '<path d="M4 6h16M7 12h10M5.5 18h13"/>',
	'align-right': '<path d="M4 6h16M10 12h10M7 18h13"/>',
	'align-justify': '<path d="M4 6h16M4 12h16M4 18h16"/>',
	'list': '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',

	// Pages
	'home': '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
	'settings': '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
	'code': '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
	'shortcode': '<path d="M8 4H5v16h3M16 4h3v16h-3M10 12h4"/>',
	'book': '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
	'play': '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>',
	'chat': '<path d="M4 5h16v11H9l-5 4z"/>',
	'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
	'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
	'file': '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
	'tools': '<path d="M14.5 5.5a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3z"/><path d="M14.5 5.5L17 3"/>',
	'fields': '<rect x="3" y="5" width="18" height="5" rx="1.5"/><rect x="3" y="14" width="18" height="5" rx="1.5"/>',
	'image': '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/>',
	'pin': '<path d="M9 4h6M10 4v6l-3 4h10l-3-4V4M12 14v6"/>',
	'expand': '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
	'collapse': '<path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M3 21l7-7"/>',
	'shield': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
	'cloud': '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1 0 8z"/>',
	'heart': '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
	'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
	'power': '<path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/>',
	'palette': '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.5 0-1-.7-1.3-.7-2.2 0-.8.7-1.3 1.5-1.3H17a4 4 0 0 0 4-4c0-5-4-9-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
};
