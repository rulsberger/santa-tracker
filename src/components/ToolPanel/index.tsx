import React, { useState } from 'react';

// Calcite Components imports
import '@esri/calcite-components/dist/components/calcite-shell-panel';
import '@esri/calcite-components/dist/components/calcite-action-bar';
import '@esri/calcite-components/dist/components/calcite-action';
import '@esri/calcite-components/dist/components/calcite-panel';
import '@esri/calcite-components/dist/components/calcite-block';
import '@esri/calcite-components/dist/components/calcite-notice';

// Only allow valid calcite-shell-panel slots
type CalciteShellPanelSlot = 'panel-start' | 'panel-end';

interface ToolPanelProps {
  slot?: CalciteShellPanelSlot;
}

type PanelKey = 'layers' | 'styles' | 'filter' | 'configure';

export const ToolPanel: React.FC<ToolPanelProps> = ({ slot = 'panel-end' }) => {
  const [activePanel, setActivePanel] = useState<PanelKey | null>('layers');
  const position = slot === 'panel-start' ? 'start' : 'end';

  return (
    <calcite-shell-panel
      slot={slot}
      position={position}
      id={`shell-panel-${position}`}
      displayMode='dock'
      {...(!activePanel ? { collapsed: true } : {})}
    >
      <calcite-action-bar slot='action-bar'>
        <calcite-action
          text='Layer'
          icon='sliders-horizontal'
          text-enabled
          active={activePanel === 'layers'}
          onClick={() => setActivePanel(activePanel === 'layers' ? null : 'layers')}
        ></calcite-action>
        <calcite-action
          text='Styles'
          icon='shapes'
          text-enabled
          active={activePanel === 'styles'}
          onClick={() => setActivePanel(activePanel === 'styles' ? null : 'styles')}
        ></calcite-action>
        <calcite-action
          text='Filter'
          icon='layer-filter'
          text-enabled
          active={activePanel === 'filter'}
          onClick={() => setActivePanel(activePanel === 'filter' ? null : 'filter')}
        ></calcite-action>
        <calcite-action
          text='Configure'
          icon='popup'
          text-enabled
          active={activePanel === 'configure'}
          onClick={() => setActivePanel(activePanel === 'configure' ? null : 'configure')}
        ></calcite-action>
      </calcite-action-bar>

      {activePanel === 'layers' && (
        <calcite-panel heading='Layers' id='panel-layers'>
          <calcite-block
            collapsible
            heading='Symbology'
            description='Select type, color, and transparency'
            icon-start='map-pin'
          >
            <calcite-notice open>
              <div slot='message'>The viewers are going to love this</div>
            </calcite-notice>
          </calcite-block>
        </calcite-panel>
      )}

      {activePanel === 'styles' && (
        <calcite-panel heading='Styles' id='panel-styles'>
          <calcite-block
            collapsible
            heading='Style Options'
            description='Change the style of your map'
            icon-start='shapes'
          >
            <calcite-notice open>
              <div slot='message'>Style options coming soon!</div>
            </calcite-notice>
          </calcite-block>
        </calcite-panel>
      )}

      {activePanel === 'filter' && (
        <calcite-panel heading='Filter' id='panel-filter'>
          <calcite-block collapsible heading='Filter Options' description='Filter your data' icon-start='layer-filter'>
            <calcite-notice open>
              <div slot='message'>Filter options coming soon!</div>
            </calcite-notice>
          </calcite-block>
        </calcite-panel>
      )}

      {activePanel === 'configure' && (
        <calcite-panel heading='Configure' id='panel-configure'>
          <calcite-block collapsible heading='Configure Options' description='Configure your map' icon-start='popup'>
            <calcite-notice open>
              <div slot='message'>Configure options coming soon!</div>
            </calcite-notice>
          </calcite-block>
        </calcite-panel>
      )}
    </calcite-shell-panel>
  );
};
