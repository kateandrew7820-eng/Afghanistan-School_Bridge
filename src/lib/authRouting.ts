import { getRoleTier, type UserRole } from '@/lib/supabase';

type AuthRoutingProfile = {
  role?: string | null;
  status?: string | null;
  is_profile_completed?: boolean | null;
} | null;

export function getPostAuthRoute(
  profile: AuthRoutingProfile,
  roleTier?: 'school' | 'district' | 'province' | 'ministry' | null,
): string {
  if (!profile) return '/setup-profile';

  const role = profile.role as UserRole | null;
  const resolvedTier = roleTier ?? getRoleTier(role);
  const status = profile.status;

  if (status === 'rejected' || status === 'denied') return '/setup-profile';

  // Approval is authoritative for legacy accounts: never make an active user
  // repeat onboarding just because newer completion fields were added later.
  if (status === 'verified' || status === 'approved') {
    return resolvedTier ? `/${resolvedTier}` : '/setup-profile';
  }

  // A newly created auth profile starts as pending before onboarding. The
  // explicit completion flag distinguishes it from a submitted application.
  if (profile.is_profile_completed === false) return '/setup-profile';
  if (!resolvedTier) return '/setup-profile';

  if (status === 'pending_verification' || status === 'pending') {
    return '/pending-verification';
  }

  return `/${resolvedTier}`;
}
