import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { api } from '../../services/api.js';
import ContactEnquiryForm from './ContactEnquiryForm.jsx';

const ENQUIRY_OPTIONS = [
  { id: 'opt-1', value: 'athlete-registration', label: 'Athlete Registration' },
  { id: 'opt-2', value: 'feature-dojo', label: 'Get My Dojo Featured' },
];

describe('ContactEnquiryForm validation messages', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows inline field validation errors and summary alert when submitted empty', async () => {
    const submitSpy = vi.spyOn(api, 'submitEnquiry');
    render(<ContactEnquiryForm enquiryOptions={ENQUIRY_OPTIONS} />);

    fireEvent.click(screen.getByRole('button', { name: /SEND MESSAGE/i }));

    expect(screen.getByText('Please enter your full name.')).toBeTruthy();
    expect(screen.getByText('Please enter your email address.')).toBeTruthy();
    expect(screen.getByText('Please enter your 10-digit phone number.')).toBeTruthy();
    expect(screen.getByText('Please enter a subject.')).toBeTruthy();
    expect(screen.getByText('Please write your message.')).toBeTruthy();
    expect(
      screen.getByText('Please fix the highlighted fields above before sending.'),
    ).toBeTruthy();
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it('validates email format and enforces numeric-only 10-digit phone rules', () => {
    render(<ContactEnquiryForm enquiryOptions={ENQUIRY_OPTIONS} />);

    const emailInput = screen.getByLabelText('Email Address');
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.blur(emailInput);
    expect(screen.getByText('Please enter a valid email address.')).toBeTruthy();

    const phoneInput = screen.getByLabelText('Phone Number');
    fireEvent.change(phoneInput, { target: { value: '+91-98765abc' } });
    expect(phoneInput.value).toBe('9198765');
    fireEvent.blur(phoneInput);
    expect(screen.getByText('Phone number must be exactly 10 digits.')).toBeTruthy();
  });

  it('validates conditional Get My Dojo Featured fields and omits them when switched back', async () => {
    const submitSpy = vi.spyOn(api, 'submitEnquiry').mockResolvedValueOnce({
      message: 'Enquiry received.',
    });

    render(<ContactEnquiryForm enquiryOptions={ENQUIRY_OPTIONS} />);
    const querySelect = screen.getByLabelText('Type of Query');

    fireEvent.change(querySelect, { target: { value: 'feature-dojo' } });
    expect(screen.getByLabelText(/Dojo \/ Club Name/i)).toBeTruthy();
    expect(screen.getByLabelText(/Location \/ Address/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /SEND MESSAGE/i }));
    expect(screen.getByText('Please enter your dojo or club name.')).toBeTruthy();
    expect(screen.getByText('Please enter your dojo location or address.')).toBeTruthy();

    // Fill stale dojo name then switch away before submitting
    fireEvent.change(screen.getByLabelText(/Dojo \/ Club Name/i), {
      target: { value: 'Stale Dojo Name' },
    });
    fireEvent.change(querySelect, { target: { value: 'athlete-registration' } });
    expect(screen.queryByLabelText(/Dojo \/ Club Name/i)).toBeNull();

    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Parent One' } });
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'p@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Admission' } });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'Need evening batch.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /SEND MESSAGE/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        sourceType: 'contact',
        fullName: 'Parent One',
        email: 'p@example.com',
        phone: '9876543210',
        queryType: 'athlete-registration',
        subject: 'Admission',
        message: 'Need evening batch.',
      });
    });
    expect(screen.getByText('Enquiry received.')).toBeTruthy();
  });
});
