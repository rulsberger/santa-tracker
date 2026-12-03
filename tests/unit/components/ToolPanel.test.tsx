import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';

vi.mock('@esri/calcite-components/dist/components/calcite-shell-panel', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-action-bar', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-action', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-panel', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-block', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-notice', () => ({}));

import { ToolPanel } from '../../../src/components/ToolPanel';

describe('ToolPanel', () => {
  it('renders four calcite-action elements', () => {
    const { container } = render(<ToolPanel />);
    expect(container.querySelectorAll('calcite-action').length).toBe(4);
  });

  it('shows Layers panel by default', () => {
    const { container } = render(<ToolPanel />);
    const panel = container.querySelector('calcite-panel[id="panel-layers"]');
    expect(panel).toBeTruthy();
  });

  it('clicking Styles action shows Styles panel', () => {
    const { container } = render(<ToolPanel />);
    const actions = container.querySelectorAll('calcite-action');
    const stylesAction = Array.from(actions).find(
      (a) => (a as HTMLElement & { text?: string }).text === 'Styles' || a.getAttribute('text') === 'Styles'
    )!;
    fireEvent.click(stylesAction);
    expect(container.querySelector('calcite-panel[id="panel-styles"]')).toBeTruthy();
  });

  it('clicking Filter action shows Filter panel', () => {
    const { container } = render(<ToolPanel />);
    const actions = container.querySelectorAll('calcite-action');
    const filterAction = Array.from(actions).find(
      (a) => (a as HTMLElement & { text?: string }).text === 'Filter' || a.getAttribute('text') === 'Filter'
    )!;
    fireEvent.click(filterAction);
    expect(container.querySelector('calcite-panel[id="panel-filter"]')).toBeTruthy();
  });

  it('clicking Configure action shows Configure panel', () => {
    const { container } = render(<ToolPanel />);
    const actions = container.querySelectorAll('calcite-action');
    const configAction = Array.from(actions).find(
      (a) => (a as HTMLElement & { text?: string }).text === 'Configure' || a.getAttribute('text') === 'Configure'
    )!;
    fireEvent.click(configAction);
    expect(container.querySelector('calcite-panel[id="panel-configure"]')).toBeTruthy();
  });

  it('clicking the active action collapses the panel', () => {
    const { container } = render(<ToolPanel />);
    // Default active is Layers — click it again to collapse
    const actions = container.querySelectorAll('calcite-action');
    const layersAction = Array.from(actions).find(
      (a) => (a as HTMLElement & { text?: string }).text === 'Layer' || a.getAttribute('text') === 'Layer'
    )!;
    fireEvent.click(layersAction);
    const shellPanel = container.querySelector('calcite-shell-panel')!;
    const collapsed =
      (shellPanel as HTMLElement & { collapsed?: boolean }).collapsed ?? shellPanel.hasAttribute('collapsed');
    expect(collapsed).toBe(true);
  });

  it('clicking active Styles action again collapses the panel', () => {
    const { container } = render(<ToolPanel />);
    const actions = container.querySelectorAll('calcite-action');
    const stylesAction = Array.from(actions).find(
      (a) => (a as HTMLElement & { text?: string }).text === 'Styles' || a.getAttribute('text') === 'Styles'
    )!;
    fireEvent.click(stylesAction); // open styles
    fireEvent.click(stylesAction); // collapse styles
    const shellPanel = container.querySelector('calcite-shell-panel')!;
    const collapsed =
      (shellPanel as HTMLElement & { collapsed?: boolean }).collapsed ?? shellPanel.hasAttribute('collapsed');
    expect(collapsed).toBe(true);
  });

  it('clicking active Filter action again collapses the panel', () => {
    const { container } = render(<ToolPanel />);
    const actions = container.querySelectorAll('calcite-action');
    const filterAction = Array.from(actions).find(
      (a) => (a as HTMLElement & { text?: string }).text === 'Filter' || a.getAttribute('text') === 'Filter'
    )!;
    fireEvent.click(filterAction);
    fireEvent.click(filterAction);
    const shellPanel = container.querySelector('calcite-shell-panel')!;
    const collapsed =
      (shellPanel as HTMLElement & { collapsed?: boolean }).collapsed ?? shellPanel.hasAttribute('collapsed');
    expect(collapsed).toBe(true);
  });

  it('clicking active Configure action again collapses the panel', () => {
    const { container } = render(<ToolPanel />);
    const actions = container.querySelectorAll('calcite-action');
    const configAction = Array.from(actions).find(
      (a) => (a as HTMLElement & { text?: string }).text === 'Configure' || a.getAttribute('text') === 'Configure'
    )!;
    fireEvent.click(configAction);
    fireEvent.click(configAction);
    const shellPanel = container.querySelector('calcite-shell-panel')!;
    const collapsed =
      (shellPanel as HTMLElement & { collapsed?: boolean }).collapsed ?? shellPanel.hasAttribute('collapsed');
    expect(collapsed).toBe(true);
  });

  it('uses panel-end slot by default', () => {
    const { container } = render(<ToolPanel />);
    const shellPanel = container.querySelector('calcite-shell-panel')!;
    expect(shellPanel.getAttribute('slot')).toBe('panel-end');
  });

  it('accepts a custom slot prop', () => {
    const { container } = render(<ToolPanel slot='panel-start' />);
    const shellPanel = container.querySelector('calcite-shell-panel')!;
    expect(shellPanel.getAttribute('slot')).toBe('panel-start');
  });
});
