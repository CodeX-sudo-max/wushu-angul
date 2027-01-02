import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { api } from '../services/api.js';
import FaqPage from './FaqPage.jsx';
import DojosPage from './dojos/DojosPage.jsx';

describe('FAQ and Explore Dojos enquiry validation', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('validates FAQ contactInfo for email or 10-digit phone and rejects invalid or empty values', async () => {
    const submitSpy = vi.spyOn(api, 'submitEnquiry').mockResolvedValue({
      message: 'Question sent.',
    });

    render(<FaqPage data={{ settings: {}, collections: { faqs: [] } }} />);
    fireEvent.click(screen.getByRole('button', { name: /Ask a Question/i }));

    expect(
      screen.getByText('Enter a valid email address or a 10-digit phone number.'),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Athlete One' } });
    fireEvent.change(screen.getByLabelText('Your Question'), {
      target: { value: 'When are trials held?' },
    });

    const contactInput = screen.getByLabelText('Email or Phone');

    // Empty rejected
    fireEvent.click(screen.getByRole('button', { name: /Send Question/i }));
    expect(
      screen.getByText('Please enter your email address or 10-digit phone number.'),
    ).toBeTruthy();
    expect(submitSpy).not.toHaveBeenCalled();

    // "abc", invalid email, and 8-digit phone rejected
    for (const invalidValue of ['abc', 'not-an-email@', '12345678']) {
      fireEvent.change(contactInput, { target: { value: invalidValue } });
      fireEvent.click(screen.getByRole('button', { name: /Send Question/i }));
      expect(
        screen.getAllByText('Enter a valid email address or a 10-digit phone number.').length,
      ).toBe(2);
      expect(submitSpy).not.toHaveBeenCalled();
    }

    // Valid email accepted
    fireEvent.change(contactInput, { target: { value: 'parent@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Question/i }));
    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        sourceType: 'faq',
        fullName: 'Athlete One',
        contactInfo: 'parent@example.com',
        message: 'When are trials held?',
      });
    });

    // Valid 10-digit phone accepted
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Parent Two' } });
    fireEvent.change(screen.getByLabelText('Email or Phone'), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText('Your Question'), {
      target: { value: 'Do you have evening classes?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Question/i }));
    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        sourceType: 'faq',
        fullName: 'Parent Two',
        contactInfo: '9876543210',
        message: 'Do you have evening classes?',
      });
    });
  });

  it('splits Dojo form into Locality and 10-digit Contact Phone and blocks invalid submissions', async () => {
    const submitSpy = vi.spyOn(api, 'submitEnquiry').mockResolvedValue({
      message: 'Dojo enquiry recorded.',
    });

    render(
      <DojosPage
        data={{
          settings: { sectionVisibility: {} },
          collections: { dojos: [], coaches: [], whyTrainPillars: [] },
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Submit a Dojo Enquiry/i }));

    expect(screen.queryByLabelText(/Locality & Contact Phone/i)).toBeNull();
    const dojoInput = screen.getByLabelText('Dojo / Academy Name');
    const localityInput = screen.getByLabelText('Locality');
    const phoneInput = screen.getByLabelText('Contact Phone');

    // Empty locality & empty phone rejected
    fireEvent.change(dojoInput, { target: { value: 'Angul Dragon Wushu' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Enquiry/i }));
    expect(screen.getByText('Please enter your dojo locality.')).toBeTruthy();
    expect(screen.getByText('Please enter your 10-digit phone number.')).toBeTruthy();
    expect(submitSpy).not.toHaveBeenCalled();

    // Enter "abc" into phone (non-digits stripped -> empty error shown)
    fireEvent.change(localityInput, { target: { value: 'Nalco Nagar' } });
    fireEvent.change(phoneInput, { target: { value: 'abc' } });
    expect(phoneInput.value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: /Send Enquiry/i }));
    expect(screen.getByText('Please enter your 10-digit phone number.')).toBeTruthy();
    expect(submitSpy).not.toHaveBeenCalled();

    // Enter 8-digit phone -> rejected
    fireEvent.change(phoneInput, { target: { value: '12345678' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Enquiry/i }));
    expect(screen.getByText('Phone number must be exactly 10 digits.')).toBeTruthy();
    expect(submitSpy).not.toHaveBeenCalled();

    // Valid locality and 10-digit phone -> accepted
    fireEvent.change(phoneInput, { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Enquiry/i }));
    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        sourceType: 'dojo',
        dojoName: 'Angul Dragon Wushu',
        locality: 'Nalco Nagar',
        phone: '9876543210',
      });
    });
  });
});
