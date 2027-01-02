import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { api } from '../services/api.js';
import LoginModal from './LoginModal.jsx';

describe('LoginModal', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('does not render when closed and handles sign-in success and error', async () => {
    const { rerender } = render(
      <LoginModal open={false} onClose={() => {}} onSuccess={() => {}} />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    const onSuccess = vi.fn();
    vi.spyOn(api, 'login').mockRejectedValueOnce(new Error('Invalid email or password.'));

    rerender(<LoginModal open onClose={() => {}} onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'coach@angulwushu.org' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'WrongPassword!1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect((await screen.findByRole('alert')).textContent).toBe('Invalid email or password.');

    vi.spyOn(api, 'login').mockResolvedValueOnce({
      user: { id: 'user-coach', email: 'coach@angulwushu.org' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith({ id: 'user-coach', email: 'coach@angulwushu.org' });
    });
  });

  it('switches to forgot-password and reset-token flows and checks password confirmation match', async () => {
    vi.spyOn(api, 'forgotPassword').mockResolvedValueOnce({
      message: 'Recovery instructions issued.',
    });

    render(<LoginModal open onClose={() => {}} onSuccess={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /Forgot password\?/i }));

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'staff@angulwushu.org' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Request Reset Instructions/i }));

    expect((await screen.findByRole('status')).textContent).toBe('Recovery instructions issued.');

    fireEvent.click(screen.getByRole('button', { name: /I have a reset token/i }));
    fireEvent.change(screen.getByLabelText('Reset Token'), { target: { value: 'abc123' } });
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'StrongPass@2026' },
    });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Mismatch@2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Reset Password/i }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'New password and confirmation do not match.',
    );
  });
});
