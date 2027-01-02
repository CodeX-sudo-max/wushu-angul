import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary.jsx';

function CrashableView({ shouldThrow }) {
  if (shouldThrow) {
    throw new Error('Simulated page crash');
  }
  return <div>Recovered Page View</div>;
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('catches rendering errors and recovers when Retry is clicked', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();

    const { rerender } = render(
      <ErrorBoundary onRetry={onRetry}>
        <CrashableView shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Something went wrong loading this view.')).toBeTruthy();

    rerender(
      <ErrorBoundary onRetry={onRetry}>
        <CrashableView shouldThrow={false} />
      </ErrorBoundary>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Recovered Page View')).toBeTruthy();
  });
});
