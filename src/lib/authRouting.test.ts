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

  it('routes registered users directly to their role page', () => {
    expect(getPostAuthRoute({ role: 'teacher', status: 'verified' })).toBe('/school');
    expect(getPostAuthRoute({ role: 'district_admin', status: 'verified' })).toBe('/district');
    expect(getPostAuthRoute({ role: 'province_admin', status: 'verified' })).toBe('/province');
    expect(getPostAuthRoute({ role: 'ministry_admin', status: 'verified' })).toBe('/ministry');
  });
});
