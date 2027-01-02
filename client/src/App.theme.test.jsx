import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App.jsx';
import { api } from './services/api.js';

function makeBootstrap(defaultTheme) {
  return {
    settings: {
      siteName: 'ANGUL WUSHU ASSOCIATION',
      defaultTheme,
      navbarItems: [],
      sectionVisibility: {},
    },
    singletons: { homeHero: {}, footer: {} },
    collections: { homeButtons: [] },
  };
}

describe('App default theme initialisation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    window.location.hash = '#/';
    vi.spyOn(api, 'me').mockResolvedValue({ user: null });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('Scenario 1: opens in Light when localStorage is clear and admin defaultTheme is light without auto-saving', async () => {
    vi.spyOn(api, 'getBootstrap').mockResolvedValue(makeBootstrap('light'));
    render(<App />);

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
    expect(window.localStorage.getItem('wushu-theme')).toBeNull();
  });

  it('Scenario 2: opens in Dark when localStorage is clear and admin defaultTheme is dark without auto-saving', async () => {
    vi.spyOn(api, 'getBootstrap').mockResolvedValue(makeBootstrap('dark'));
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Switch to light theme/i })).toBeTruthy();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('wushu-theme')).toBeNull();
  });

  it('Scenario 3: saves manual toggle to dark on light-default site and preserves dark on reload', async () => {
    vi.spyOn(api, 'getBootstrap').mockResolvedValue(makeBootstrap('light'));
    const firstRender = render(<App />);

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    fireEvent.click(screen.getByRole('button', { name: /Switch to dark theme/i }));
    expect(window.localStorage.getItem('wushu-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    firstRender.unmount();

    // Reload with admin default still light
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Switch to light theme/i })).toBeTruthy();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('wushu-theme')).toBe('dark');
  });

  it('Scenario 4: preserves saved visitor preference when admin changes defaultTheme later', async () => {
    window.localStorage.setItem('wushu-theme', 'dark');
    vi.spyOn(api, 'getBootstrap').mockResolvedValue(makeBootstrap('light'));
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Switch to light theme/i })).toBeTruthy();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('wushu-theme')).toBe('dark');
  });

  it('Scenario 5: does not overwrite pending defaultTheme or mid-load visitor toggle while server is loading', async () => {
    let resolvePending;
    vi.spyOn(api, 'getBootstrap').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePending = resolve;
        }),
    );

    const view = render(<App />);
    // Still loading: localStorage must remain untouched before settings arrive
    expect(window.localStorage.getItem('wushu-theme')).toBeNull();

    resolvePending(makeBootstrap('light'));
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
    expect(window.localStorage.getItem('wushu-theme')).toBeNull();
    view.unmount();

    // Subcase: visitor toggles to light while server (returning dark) is still in flight
    let resolveSecond;
    vi.spyOn(api, 'getBootstrap').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSecond = resolve;
        }),
    );
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Switch to light theme/i }));
    expect(window.localStorage.getItem('wushu-theme')).toBe('light');

    resolveSecond(makeBootstrap('dark'));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Switch to dark theme/i })).toBeTruthy();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('Scenario 6: handles settings API failure gracefully without corrupting preference and allows recovery on Retry', async () => {
    const bootSpy = vi
      .spyOn(api, 'getBootstrap')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(makeBootstrap('light'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/We couldn't load this page\./i)).toBeTruthy();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('wushu-theme')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
    expect(bootSpy).toHaveBeenCalledTimes(2);
    expect(window.localStorage.getItem('wushu-theme')).toBeNull();
  });
});
