import { readFileSync } from 'node:fs';

// The ArcGIS Maps SDK theme CSS is served from js.arcgis.com/<major.minor>/. Derive that segment from the
// installed @arcgis/map-components so upgrading the package keeps the theme stylesheet in sync.
export function getArcgisThemeVersion() {
  const pkgUrl = new URL('./node_modules/@arcgis/map-components/package.json', import.meta.url);
  const [major, minor] = JSON.parse(readFileSync(pkgUrl, 'utf8')).version.split('.');
  return `${major}.${minor}`;
}

export const arcgisThemeVersionDefine = {
  __ARCGIS_THEME_VERSION__: JSON.stringify(getArcgisThemeVersion())
};

// Replaces the __ARCGIS_THEME_VERSION__ token in index.html.
export function arcgisThemeVersionHtmlPlugin() {
  return {
    name: 'arcgis-theme-version-html',
    transformIndexHtml: (html) => html.replaceAll('__ARCGIS_THEME_VERSION__', getArcgisThemeVersion())
  };
}
