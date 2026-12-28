import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { LandingPage } from '@/components/landing/LandingPage';
import {
  getInitialLandingOpen,
  LANDING_SKIP_STORAGE_KEY,
  useUiStore,
} from '@/state/useUiStore';

describe('Wave 4: Welcome Landing Page', () => {
  beforeEach(() => {
    useUiStore.setState({ landingOpen: false, skipLandingForReturning: false });
  });

  it('renders product overview, animated demo, Start CTA, 1-click examples, Sparky, GitHub link, and privacy note', () => {
    const html = renderToStaticMarkup(React.createElement(LandingPage));
    expect(html).toContain('CircuitForge');
    expect(html).toContain('landing-start-btn');
    expect(html).toContain('Start Building');
    expect(html).toContain('landing-animated-demo');
    expect(html).toContain('landing-sparky-mascot');
    expect(html).toContain('https://github.com/tejaskillerop/CircuitForge');
    expect(html).toContain('landing-privacy-note');
    expect(html).toContain('landing-example-blinking-led');
    expect(html).toContain('landing-example-button-led');
  });

  it('tracks returning-user skip preference and re-opens cleanly from Home button state', () => {
    useUiStore.getState().openLandingPage();
    expect(useUiStore.getState().landingOpen).toBe(true);

    useUiStore.getState().enterWorkspace(true);
    expect(useUiStore.getState().landingOpen).toBe(false);
    expect(useUiStore.getState().skipLandingForReturning).toBe(true);

    useUiStore.getState().openLandingPage();
    expect(useUiStore.getState().landingOpen).toBe(true);
  });

  it('skips initial landing when returning-user localStorage key is set', () => {
    const origWindow = (globalThis as { window?: unknown }).window;
    try {
      (globalThis as { window: unknown }).window = {
        location: { hash: '', search: '' },
        localStorage: {
          getItem: (k: string) => (k === LANDING_SKIP_STORAGE_KEY ? '1' : null),
        },
      };
      expect(getInitialLandingOpen()).toBe(false);

      (globalThis as { window: unknown }).window = {
        location: { hash: '', search: '' },
        localStorage: {
          getItem: () => null,
        },
      };
      expect(getInitialLandingOpen()).toBe(true);
    } finally {
      (globalThis as { window?: unknown }).window = origWindow;
    }
  });
});
