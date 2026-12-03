import React from 'react';

import { DarkModeSwitch } from '../DarkModeSwitch';
import { Identity } from '../Identity';

import '@esri/calcite-components/dist/components/calcite-navigation';
import '@esri/calcite-components/dist/components/calcite-navigation-logo';
import '@esri/calcite-components/dist/components/calcite-menu';
import '@esri/calcite-components/dist/components/calcite-action';
import '@esri/calcite-components/dist/components/calcite-navigation-user';

import { getConfig } from '../../config';

export const Navigation: React.FC = () => {
  const { applicationTitle, applicationDescription } = getConfig();
  return (
    <calcite-navigation slot='header'>
      <calcite-navigation-logo
        slot='logo'
        heading={applicationTitle}
        description={applicationDescription}
      ></calcite-navigation-logo>
      <DarkModeSwitch slot='content-end'></DarkModeSwitch>
      <Identity></Identity>
    </calcite-navigation>
  );
};
