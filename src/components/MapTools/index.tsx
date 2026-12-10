import { useId, type ReactNode, type RefObject } from 'react';
import styles from './MapTools.module.css';

import '@esri/calcite-components/dist/components/calcite-icon';
import '@esri/calcite-components/dist/components/calcite-popover';
import '@arcgis/map-components/components/arcgis-basemap-gallery';
import '@arcgis/map-components/components/arcgis-compass';
import '@arcgis/map-components/components/arcgis-daylight';
import '@arcgis/map-components/components/arcgis-navigation-toggle';

export interface MapToolsProps {
  /** Ref the scene uses to feed the basemap gallery its choices. Omit to leave the basemap section out. */
  galleryRef?: RefObject<HTMLArcgisBasemapGalleryElement | null>;
  /** Adds compass and navigation-mode buttons. Phones need them here because the sheet covers the map's own. */
  showMove?: boolean;
  /** An icon-only square button for the bottom-left control stack; otherwise a labelled chip for the chip row. */
  compact?: boolean;
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className={styles.section}>
    <h3>{title}</h3>
    {children}
  </section>
);

/**
 * One "Map tools" chip that opens a panel with the 3D basemap, time of day and camera controls. They used to sit in a
 * stack at the bottom-left, which the phone's bottom sheet covered. Rendered inside MapChips, so the ArcGIS widgets
 * below still find their scene through the slot.
 */
export const MapTools = ({ galleryRef, showMove, compact }: MapToolsProps) => {
  const id = `map-tools-${useId().replace(/:/g, '')}`;
  return (
    <>
      <button
        type='button'
        id={id}
        className={compact ? styles.square : styles.button}
        aria-haspopup='dialog'
        aria-label={compact ? 'Map tools' : undefined}
        title={compact ? 'Map tools' : undefined}
      >
        <calcite-icon icon='sliders-horizontal' scale='s'></calcite-icon>
        {compact ? null : 'Map tools'}
      </button>
      <calcite-popover
        referenceElement={id}
        label='Map tools'
        placement={compact ? 'right-end' : 'bottom-start'}
        overlayPositioning='fixed'
        closable
      >
        <div className={styles.panel}>
          {galleryRef && (
            <Section title='Map style'>
              <arcgis-basemap-gallery ref={galleryRef}></arcgis-basemap-gallery>
            </Section>
          )}
          <Section title='Light'>
            <arcgis-daylight
              hideHeader
              hideDatePicker
              hidePlayButtons
              hideTimezone
              hideSunLightingToggle
              hideShadowsToggle
            ></arcgis-daylight>
          </Section>
          {showMove && (
            <Section title='Move around'>
              <div className={styles.row}>
                <arcgis-compass></arcgis-compass>
                <arcgis-navigation-toggle></arcgis-navigation-toggle>
              </div>
            </Section>
          )}
        </div>
      </calcite-popover>
    </>
  );
};
