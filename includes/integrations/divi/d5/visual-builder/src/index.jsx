import React, { useEffect, useState } from 'react';
import { addAction } from '@wordpress/hooks';
import { registerModule } from '@divi/module-library';
import { ModuleContainer, StyleContainer, elementClassnames } from '@divi/module';
import baseMetadata from '../../module.json';
import conversionOutline from '../../conversion-outline.json';

const apiFetch = window?.wp?.apiFetch || window?.vendor?.wp?.apiFetch;

const ModuleStyles = ( { attrs, elements, settings, orderClass, mode, state, noStyleTag } ) => (
	<StyleContainer mode={ mode } state={ state } noStyleTag={ noStyleTag }>
		{ elements.style( {
			attrName: 'module',
			styleProps: {
				disabledOn: {
					disabledModuleVisibility: settings?.disabledModuleVisibility,
				},
			},
		} ) }
	</StyleContainer>
);

const ModuleScriptData = ( { elements } ) => (
	<React.Fragment>
		{ elements.scriptData( { attrName: 'module' } ) }
	</React.Fragment>
);

const moduleClassnames = ( { classnamesInstance, attrs } ) => {
	classnamesInstance.add(
		elementClassnames( {
			attrs: attrs?.module?.decoration ?? {},
		} )
	);
};

const getShortcodeId = ( attrs ) => {
	const value = attrs?.shortcodeId?.innerContent?.desktop?.value;
	if ( value && typeof value === 'object' ) {
		return String( value.value ?? '' );
	}
	return value != null ? String( value ) : '';
};

const LogoEdit = ( { attrs, id, name, elements } ) => {
	const shortcodeId = getShortcodeId( attrs );
	const [ html, setHtml ] = useState( '' );
	const [ loading, setLoading ] = useState( false );

	useEffect( () => {
		let cancelled = false;

		if ( ! shortcodeId || shortcodeId === '0' ) {
			setHtml( '' );
			return undefined;
		}

		if ( typeof apiFetch !== 'function' ) {
			setHtml( '' );
			return undefined;
		}

		setLoading( true );
		apiFetch( {
			path: '/wps-logo/v1/divi-preview?id=' + encodeURIComponent( shortcodeId ),
		} )
			.then( ( response ) => {
				if ( ! cancelled ) {
					setHtml( response?.html || '' );
					setLoading( false );
				}
			} )
			.catch( () => {
				if ( ! cancelled ) {
					setHtml( '' );
					setLoading( false );
				}
			} );

		return () => {
			cancelled = true;
		};
	}, [ shortcodeId ] );

	// Shortcode HTML starts hidden (visibility/opacity) until wps_logo:init.
	// Divi 4 fires this after computed AJAX; Divi 5 must after REST preview mounts.
	useEffect( () => {
		if ( ! html || loading ) {
			return undefined;
		}

		const $ = window.jQuery || window?.vendor?.jQuery;
		if ( typeof $ !== 'function' ) {
			return undefined;
		}

		let count = 0;
		const pulse = () => {
			$( window ).trigger( 'wps_logo:init' );
			$( document ).trigger( 'wps_logo:init' );
		};

		// DOM from dangerouslySetInnerHTML is committed after paint.
		const raf = window.requestAnimationFrame
			? window.requestAnimationFrame( () => pulse() )
			: 0;
		pulse();

		const interval = window.setInterval( () => {
			pulse();
			count += 1;
			if ( count > 19 ) {
				window.clearInterval( interval );
			}
		}, 100 );

		return () => {
			if ( raf ) {
				window.cancelAnimationFrame( raf );
			}
			window.clearInterval( interval );
		};
	}, [ html, loading ] );

	let preview;
	if ( ! shortcodeId || shortcodeId === '0' ) {
		preview = <div className="wps--empty-message">Please Select a Shortcode from the Dropdown</div>;
	} else if ( loading ) {
		preview = <div className="wps--empty-message">Loading…</div>;
	} else if ( html ) {
		preview = (
			<div
				className="wps_logo_divi"
				dangerouslySetInnerHTML={ { __html: html } }
			/>
		);
	} else {
		preview = <div className="wps--empty-message">WPS Logo — shortcode #{ shortcodeId }</div>;
	}

	return (
		<ModuleContainer
			attrs={ attrs }
			elements={ elements }
			id={ id }
			moduleClassName="wps_logo_divi"
			name={ name }
			scriptDataComponent={ ModuleScriptData }
			stylesComponent={ ModuleStyles }
			classnamesFunction={ moduleClassnames }
		>
			{ elements.styleComponents( { attrName: 'module' } ) }
			<div className="et_pb_module_inner">
				{ preview }
			</div>
		</ModuleContainer>
	);
};

const applyShortcodeOptions = ( metadata, options ) => {
	if ( ! metadata?.attributes?.shortcodeId?.settings?.innerContent?.item?.component?.props ) {
		return metadata;
	}

	// REST/PHP can accidentally JSON-encode sequential ids as an array — unusable for divi/select.
	if ( ! options || Array.isArray( options ) || typeof options !== 'object' ) {
		return metadata;
	}

	metadata.attributes.shortcodeId.settings.innerContent.item.component.props.options = options;
	if ( metadata.attributes.shortcodeId.settings.innerContent.item.component.props.defaultValue == null ) {
		metadata.attributes.shortcodeId.settings.innerContent.item.component.props.defaultValue = '0';
	}
	return metadata;
};

const registerWpsLogoModule = ( options ) => {
	const metadata = applyShortcodeOptions(
		JSON.parse( JSON.stringify( baseMetadata ) ),
		options
	);

	registerModule( metadata, {
		metadata,
		conversionOutline,
		renderers: {
			edit: LogoEdit,
		},
	} );
};

addAction( 'divi.moduleLibrary.registerModuleLibraryStore.after', 'wpsLogo.divi5', () => {
	if ( typeof apiFetch === 'function' ) {
		apiFetch( { path: '/wps-logo/v1/divi-shortcodes' } )
			.then( ( response ) => {
				registerWpsLogoModule( response?.options || null );
			} )
			.catch( () => {
				registerWpsLogoModule( null );
			} );
		return;
	}
	registerWpsLogoModule( null );
} );
