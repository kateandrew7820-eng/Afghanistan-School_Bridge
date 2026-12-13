import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export { supabase };

export type UserRole = 'student' | 'teacher' | 'principal' | 'district_admin' | 'province_admin' | 'ministry_admin' | 'admin' | 'school';

function mapRole(role: string): UserRole {
  const validRoles: UserRole[] = ['student', 'school', 'teacher', 'principal', 'district_admin', 'province_admin', 'ministry_admin', 'admin'];
  return validRoles.includes(role as UserRole) ? role as UserRole : 'school';
}

export function getRoleTier(role: UserRole | null): 'school' | 'district' | 'province' | 'ministry' | null {
  if (!role) return null;
  switch (role) {
    case 'student':
    case 'teacher':
    case 'principal':
    case 'school':
      return 'school';
    case 'district_admin':
      return 'district';
    case 'province_admin':
      return 'province';
    case 'ministry_admin':
    case 'admin':
      return 'ministry';
    default:
      return 'school';
  }
}

export function getRoleDefaultRoute(role: UserRole | null): string {
  const tier = getRoleTier(role);
  switch (tier) {
    case 'school': return '/school';
    case 'district': return '/district';
    case 'province': return '/province';
    case 'ministry': return '/ministry';
    case null: return '/login';
    default: return '/school';
  }
}

export interface FetchUserRoleResponse {
  role: UserRole | null;
  error: Error | null;
}

export async function getUserRole(userId: string): Promise<FetchUserRoleResponse> {
  try {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();

    if (error?.code === 'PGRST116') return { role: 'school', error: null };
    if (error?.code === '42501') {
      return { role: null, error: new Error('Permission denied accessing user roles') };
    }
    if (error) return { role: null, error };
    if (!data) return { role: 'school', error: null };
    return { role: mapRole(data.role as string), error: null };
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Failed to fetch user role');
    return { role: null, error };
  }
}

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export type ProfileWithSchool = Omit<ProfileRow, 'profile_answers'> & {
  profile_answers: Record<string, string> | null;
  schools: {
    id: string;
    name: string;
    code: string | null;
    province: string | null;
    district: string | null;
  } | null;
};

export interface FetchUserProfileResponse {
  profile: ProfileWithSchool | null;
  error: Error | null;
}

function stringAnswers(value: Database['public']['Tables']['profiles']['Row']['profile_answers']): Record<string, string> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
}

export async function getUserProfile(userId: string): Promise<FetchUserProfileResponse> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*, schools(id, name, code, province, district)')
      .eq('user_id', userId)
      .maybeSingle();

    if (error?.code === 'PGRST116') return { profile: null, error: null };
    if (error?.code === '42501') {
      return { profile: null, error: new Error('Permission denied accessing profile') };
    }
    if (error) return { profile: null, error };

    return {
      profile: data ? { ...data, profile_answers: stringAnswers(data.profile_answers) } : null,
      error: null,
    };
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Failed to fetch user profile');
    return { profile: null, error };
  }
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delayMs * Math.pow(2, i)));
      }
    }
  }

  throw lastError || new Error('All retries exhausted');
}
