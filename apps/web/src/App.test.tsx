import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';

afterEach(() => vi.unstubAllGlobals());

describe('App', () => {
  it('shows API as up when /api/health responds ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        json: async () => ({ status: 'ok', time: new Date().toISOString() }),
      }),
    );
    render(<App />);
    expect(await screen.findByText('API: up')).toBeInTheDocument();
  });

  it('shows API as down when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    render(<App />);
    expect(await screen.findByText('API: down')).toBeInTheDocument();
  });
});
