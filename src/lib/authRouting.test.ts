import { describe, expect, it } from 'vitest';
import { getPostAuthRoute } from './authRouting';

describe('post-auth routing', () => {
  it('sends incomplete profiles to setup', () => {
    expect(getPostAuthRoute(null)).toBe('/setup-profile');
    expect(getPostAuthRoute({ role: null, status: null })).toBe('/setup-profile');
  });

  it('keeps pending and rejected accounts in their required flow', () => {
    expect(getPostAuthRoute({ role: 'teacher', status: 'pending_verification' })).toBe('/pending-verification');
    expect(getPostAuthRoute({ role: 'teacher', status: 'rejected' })).toBe('/setup-profile');
  });

  it('distinguishes a new pending account from a submitted application', () => {
    expect(getPostAuthRoute({ role: null, status: 'pending_verification', is_profile_completed: false })).toBe('/setup-profile');
    expect(getPostAuthRoute({ role: 'teacher', status: 'pending_verification', is_profile_completed: true })).toBe('/pending-verification');
  });

  it('never asks an active legacy account to repeat onboarding', () => {
    expect(getPostAuthRoute({ role: null, status: 'verified', is_profile_completed: false }, 'ministry')).toBe('/ministry');
    expect(getPostAuthRoute({ role: 'teacher', status: 'approved', is_profile_completed: false })).toBe('/school');
  });

  it('routes registered users directly to their role page', () => {
    expect(getPostAuthRoute({ role: 'teacher', status: 'verified' })).toBe('/school');
    expect(getPostAuthRoute({ role: 'district_admin', status: 'verified' })).toBe('/district');
    expect(getPostAuthRoute({ role: 'province_admin', status: 'verified' })).toBe('/province');
    expect(getPostAuthRoute({ role: 'ministry_admin', status: 'verified' })).toBe('/ministry');
  });
});
