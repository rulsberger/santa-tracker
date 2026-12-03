import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

vi.mock('@esri/calcite-components/dist/components/calcite-label', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-switch', () => ({}));

import { DarkModeSwitch } from '../../../src/components/DarkModeSwitch';

describe('DarkModeSwitch', () => {
  beforeEach(() => {
    document.body.className = '';
    const existing = document.getElementById('arcgis-maps-sdk-theme');
    if (existing) existing.remove();
    const link = document.createElement('link');
    link.id = 'arcgis-maps-sdk-theme';
    link.href = 'https://js.arcgis.com/4.33/esri/themes/light/main.css';
    document.head.appendChild(link);
  });

  it('renders a calcite-switch', () => {
    const { container } = render(<DarkModeSwitch />);
    expect(container.querySelector('calcite-switch')).toBeTruthy();
  });

  it('renders a calcite-label', () => {
    const { container } = render(<DarkModeSwitch />);
    expect(container.querySelector('calcite-label')).toBeTruthy();
  });

  it('enabling dark mode via handler sets calcite-mode-dark on body', () => {
    const { container } = render(<DarkModeSwitch />);
    const switchEl = container.querySelector('calcite-switch') as any;
    switchEl.checked = true;
    switchEl.dispatchEvent(new CustomEvent('calciteSwitchChange', { bubbles: true }));
    expect(document.body.classList.contains('calcite-mode-dark')).toBe(true);
  });

  it('disabling dark mode via handler sets calcite-mode-light on body', () => {
    const { container } = render(<DarkModeSwitch />);
    const switchEl = container.querySelector('calcite-switch') as any;
    switchEl.checked = true;
    switchEl.dispatchEvent(new CustomEvent('calciteSwitchChange', { bubbles: true }));
    switchEl.checked = false;
    switchEl.dispatchEvent(new CustomEvent('calciteSwitchChange', { bubbles: true }));
    expect(document.body.classList.contains('calcite-mode-light')).toBe(true);
  });

  it('swaps arcgis theme link href to dark when enabled', () => {
    const { container } = render(<DarkModeSwitch />);
    const switchEl = container.querySelector('calcite-switch') as any;
    const link = document.getElementById('arcgis-maps-sdk-theme') as HTMLLinkElement;
    switchEl.checked = true;
    switchEl.dispatchEvent(new CustomEvent('calciteSwitchChange', { bubbles: true }));
    expect(link.href).toBe(`https://js.arcgis.com/${__ARCGIS_THEME_VERSION__}/esri/themes/dark/main.css`);
  });

  it('handles esri-ui widget class toggling on dark mode enable', () => {
    const widget = document.createElement('div');
    widget.className = 'esri-ui';
    document.body.appendChild(widget);
    const { container } = render(<DarkModeSwitch />);
    const switchEl = container.querySelector('calcite-switch') as any;
    switchEl.checked = true;
    switchEl.dispatchEvent(new CustomEvent('calciteSwitchChange', { bubbles: true }));
    expect(widget.classList.contains('calcite-mode-dark')).toBe(true);
    widget.remove();
  });

  it('accepts a custom slot prop', () => {
    const { container } = render(<DarkModeSwitch slot='content-start' />);
    expect(container.querySelector('[slot="content-start"]')).toBeTruthy();
  });
});
