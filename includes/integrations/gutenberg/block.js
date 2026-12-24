import { createShortcodeBlock } from '@core/builders/shortcode-block';
import metadata from './block.json';

createShortcodeBlock({
    metadata,
    // WPSpeedo Redline icon (images/icon.svg), the same mark as the admin menu and header.
    icon: (<svg width="24" height="24" viewBox="3.75 7.75 52.5 52.5" xmlns="http://www.w3.org/2000/svg"><path d="M48.32 27.33A19.5 19.5 0 1 1 36.67 15.68" fill="none" stroke="#1F2FD6" strokeWidth="9.5"/><path d="M33.36 37.36L53.26 13.42A1.9 1.9 0 0 0 50.58 10.74L26.64 30.64A4.75 4.75 0 0 0 33.36 37.36Z" fill="#FF6A2B"/></svg>),
    data: wps_logo_block_data,
    action: 'wps_logo_block_data',
    initEvent: 'wps_logo:init',
    classPrefix: 'wps-logo',
    widget: '.wps-widget--logo',
});
