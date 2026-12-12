import { getRoleTier, type UserRole } from '@/lib/supabase';

type AuthRoutingProfile = {
  role?: string | null;
  status?: string | null;
} | null;

export function getPostAuthRoute(
  profile: AuthRoutingProfile,
  roleTier?: 'school' | 'district' | 'province' | 'ministry' | null,
): string {
  const role = profile?.role as UserRole | null;
  const resolvedTier = roleTier ?? getRoleTier(role);

  if (!profile || !role || !resolvedTier) return '/setup-profile';
  if (profile.status === 'pending_verification' || profile.status === 'pending') {
    return '/pending-verification';
  }
  if (profile.status === 'rejected' || profile.status === 'denied') {
    return '/setup-profile';
  }

  return `/${resolvedTier}`;
}
