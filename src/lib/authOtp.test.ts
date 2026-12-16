import { describe, expect, it } from 'vitest';
import { maskEmail } from './authOtp';

describe('maskEmail', () => {
  it('masks the local part while keeping the email domain visible', () => {
    expect(maskEmail('mohammad@example.com')).toBe('m•••••@example.com');
  });

  it('does not expose a full one-character local part', () => {
    expect(maskEmail('a@example.com')).toBe('a•••••@example.com');
  });

  it('returns an empty string for invalid input', () => {
    expect(maskEmail('not-an-email')).toBe('');
  });
});
