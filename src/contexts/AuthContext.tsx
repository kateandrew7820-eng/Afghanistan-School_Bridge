import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, getUserRole, getUserProfile, UserRole, getRoleTier, getRoleDefaultRoute } from '@/lib/supabase';

interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  school_id: string | null;
  district_id?: string | null;
  district: string | null;
  province_id?: string | null;
  province: string | null;
  school_name?: string | null;
  role?: string | null;
  phone_number?: string | null;
  status?: string;
  profile_answers?: Record<string, string> | null;
  is_profile_completed?: boolean;
  profile_completed_at?: string | null;
  verified_by_user_id?: string | null;
  verified_at?: string | null;
  rejection_reason?: string | null;
  schools?: {
    id: string;
    name: string;
    code: string | null;
    province: string | null;
    district: string | null;
    shift?: string | null;
  } | null;
}

interface CachedUserData {
  role: UserRole | null;
  profile: Profile | null;
}

function readCachedUserData(userId: string): CachedUserData | null {
  try {
    const raw = localStorage.getItem(`schoolbridge-offline-profile:${userId}`);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedUserData;
    if (cached.profile && cached.profile.user_id !== userId) return null;
    return cached;
  } catch (error) {
    console.warn('[Auth] Could not read offline profile data:', error);
    return null;
  }
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  profileLoading: boolean;
  role: UserRole | null;
  roleTier: 'school' | 'district' | 'province' | 'ministry' | null;
  loading: boolean;
  error: Error | null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{
    error: Error | null;
    requiresEmailVerification: boolean;
  }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  defaultRoute: string;
  isDemoMode: boolean;
  setDemoMode: (role: UserRole, tier: 'school' | 'district' | 'province' | 'ministry') => void;
  exitDemoMode: () => void;
  isDevQuickMode: boolean;
  setDevQuickMode: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  // Demo mode state
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoRole, setDemoRole] = useState<UserRole | null>(null);
  const [demoTier, setDemoTier] = useState<'school' | 'district' | 'province' | 'ministry' | null>(null);

  // Dev quick mode state
  const [isDevQuickMode, setIsDevQuickModeState] = useState(false);
  const [devQuickProfile, setDevQuickProfile] = useState<Profile | null>(null);

  // Prevent concurrent loadUserData calls
  const activeUserId = useRef<string | null>(null);
  const hydrationVersion = useRef(0);

  const effectiveRole = isDemoMode ? demoRole : (isDevQuickMode ? 'teacher' : role);
  const effectiveTier = isDemoMode ? demoTier : (isDevQuickMode ? 'school' : getRoleTier(role));
  const roleTier = effectiveTier;

  /**
   * Load user role and profile from database
   * Uses a ref guard to prevent concurrent calls
   */
  const loadUserData = useCallback(async (userId: string) => {
    const version = ++hydrationVersion.current;
    const cachedUserData = readCachedUserData(userId);
    const cachedRole = cachedUserData?.role
      ?? (cachedUserData?.profile?.role as UserRole | null)
      ?? null;

    if (cachedRole) setRole(cachedRole);
    if (cachedUserData?.profile) setProfile(cachedUserData.profile);
    setProfileLoading(!cachedRole || !cachedUserData?.profile);

    try {
      const [roleResult, profileResult] = await Promise.all([
        getUserRole(userId),
        getUserProfile(userId),
      ]);

      if (version !== hydrationVersion.current || activeUserId.current !== userId) return;
      if (roleResult.error) {
        console.warn('[Auth] Role fetch failed, using default:', roleResult.error.message);
        setRole(cachedUserData?.role ?? 'school');
      } else {
        setRole(roleResult.role);
      }

      if (profileResult.error) {
        console.warn('[Auth] Profile fetch failed:', profileResult.error.message);
      }
      const resolvedProfile = profileResult.error
        ? cachedUserData?.profile ?? null
        : profileResult.profile;
      setProfile(resolvedProfile);
      if (!profileResult.error && (profileResult.profile || roleResult.role)) {
        try {
          localStorage.setItem(`schoolbridge-offline-profile:${userId}`, JSON.stringify({
            role: roleResult.role,
            profile: profileResult.profile,
          } satisfies CachedUserData));
        } catch (cacheError) {
          console.warn('[Auth] Could not cache profile data for offline use:', cacheError);
        }
      }
    } catch (err) {
      if (version !== hydrationVersion.current || activeUserId.current !== userId) return;
      console.error('[Auth] loadUserData failed:', err);
      setRole(cachedUserData?.role ?? 'school');
      setProfile(cachedUserData?.profile ?? null);
    } finally {
      if (version === hydrationVersion.current && activeUserId.current === userId) setProfileLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (activeUserId.current) await loadUserData(activeUserId.current);
  }, [loadUserData]);

  /**
   * Initialize auth state
   * 1. Restore session from storage via getSession()
   * 2. Subscribe to auth changes (NO async inside callback — fire-and-forget)
   */
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        
        if (!isMounted) return;

        if (currentSession?.user) {
          activeUserId.current = currentSession.user.id;
          setUser(currentSession.user);
          setSession(currentSession);
          setLoading(false);
          void loadUserData(currentSession.user.id);
        } else {
          setUser(null);
          setSession(null);
          setRole(null);
          setProfile(null);
          setProfileLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error('Failed to initialize auth'));
          setProfileLoading(false);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    // Subscribe BEFORE getSession to avoid missing events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        if (!isMounted) return;

        // Only react to meaningful events
        if (event === 'INITIAL_SESSION') return;
        
        console.log('[Auth] onAuthStateChange:', event);
        activeUserId.current = newSession?.user.id ?? null;
        hydrationVersion.current++;
        setSession(newSession);
        setUser(newSession?.user ?? null);

        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'PASSWORD_RECOVERY') {
          if (newSession?.user) {
            setProfileLoading(true);
            window.setTimeout(() => { void loadUserData(newSession.user.id); }, 0);
          }
        } else if (event === 'SIGNED_OUT') {
          try {
            Object.keys(localStorage)
              .filter((key) => key.startsWith('schoolbridge-offline-profile:'))
              .forEach((key) => localStorage.removeItem(key));
          } catch (cacheError) {
            console.warn('[Auth] Could not clear cached profile data:', cacheError);
          }
          setRole(null);
          setProfile(null);
          setProfileLoading(false);
        }
      }
    );

    initializeAuth();

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [loadUserData]);

  /**
   * Sign in with email and password
   */
  const signIn = async (email: string, password: string): Promise<{ error: Error | null }> => {
    try {
      setError(null);

      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

      if (signInError) {
        let message = signInError.message;
        if (message.includes('Invalid login credentials')) {
          message = 'ایمیل یا رمز عبور اشتباه است. لطفاً دوباره تلاش کنید.';
        } else if (message.includes('Email not confirmed')) {
          message = 'لطفاً ابتدا ایمیل خود را تأیید کنید.';
        }
        const error = new Error(message);
        setError(error);
        return { error };
      }

      setError(null);
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Sign in failed');
      setError(error);
      return { error };
    }
  };

  /**
   * Sign up with email, password, and full name
   * Account is created → email confirmation required → no auto-login
   */
  const signUp = async (
    email: string,
    password: string,
    fullName: string,
  ): Promise<{ error: Error | null; requiresEmailVerification: boolean }> => {
    try {
      setError(null);

      const { data: { user: newUser, session: newSession }, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        }
      });

      if (signUpError) {
        const lowerMessage = signUpError.message.toLowerCase();
        let message = 'ثبت‌نام ناموفق شد. لطفاً اتصال اینترنت و اطلاعات خود را بررسی کرده و دوباره تلاش کنید.';
        if (lowerMessage.includes('already registered')) {
          message = 'این ایمیل قبلاً ثبت شده است. لطفاً با حساب موجود وارد شوید.';
        } else if (lowerMessage.includes('password') && lowerMessage.includes('characters')) {
          message = 'رمز عبور باید حداقل ۶ حرف باشد.';
        } else if (lowerMessage.includes('rate limit') || lowerMessage.includes('too many')) {
          message = 'درخواست‌های زیادی انجام شده است. لطفاً کمی بعد دوباره تلاش کنید.';
        }
        const error = new Error(message);
        setError(error);
        return { error, requiresEmailVerification: false };
      }

      if (!newUser) {
        const error = new Error('ایجاد حساب ناموفق بود. لطفاً دوباره تلاش کنید.');
        setError(error);
        return { error, requiresEmailVerification: false };
      }

      // If user was auto-confirmed (e.g. auto_confirm is on), identities will exist
      // If email confirmation is required, identities array may be empty or user won't have a session
      if (newUser.identities && newUser.identities.length === 0) {
        // This means the email is already registered
        const error = new Error('این ایمیل قبلاً ثبت شده است. لطفاً با حساب موجود وارد شوید.');
        setError(error);
        return { error, requiresEmailVerification: false };
      }

      setError(null);
      return {
        error: null,
        requiresEmailVerification: !newSession && !newUser.email_confirmed_at,
      };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Sign up failed');
      setError(error);
      return { error, requiresEmailVerification: false };
    }
  };

  const signOut = async () => {
    activeUserId.current = null;
    hydrationVersion.current++;
    setUser(null);
    setSession(null);
    setProfile(null);
    setRole(null);
    setError(null);
    setIsDemoMode(false);
    setDemoRole(null);
    setDemoTier(null);

    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Sign out error:', err);
      setError(err instanceof Error ? err : new Error('Sign out failed'));
    }
  };

  const setDemoModeFunc = (role: UserRole, tier: 'school' | 'district' | 'province' | 'ministry') => {
    setDemoRole(role);
    setDemoTier(tier);
    setIsDemoMode(true);
    setLoading(false);
    setUser({
      id: 'demo-user',
      email: 'demo@example.com',
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: new Date().toISOString(),
    });
  };

  const exitDemoModeFunc = () => {
    setIsDemoMode(false);
    setDemoRole(null);
    setDemoTier(null);
    setUser(null);
    setRole(null);
  };

  const setDevQuickModeFunc = () => {
    if (import.meta.env.MODE !== 'development') return;
    
    const mockDevUser: User = {
      id: 'dev-quick-user-' + Date.now(),
      email: 'developer@test.local',
      user_metadata: { full_name: 'سازنده' },
      app_metadata: {},
      aud: 'authenticated',
      created_at: new Date().toISOString(),
    };

    const mockDevProfile: Profile = {
      id: 'dev-profile-' + Date.now(),
      user_id: mockDevUser.id,
      full_name: 'سازنده',
      school_id: null,
      district: 'ولسوالی توسعه',
      province: 'کابل',
      school_name: 'مکتب توسعه',
      role: 'teacher',
      phone_number: '+93 700 000 000',
      status: 'verified',
      verified_by_user_id: null,
      verified_at: new Date().toISOString(),
      rejection_reason: null,
      schools: null,
    };

    setUser(mockDevUser);
    setProfile(mockDevProfile);
    setRole('teacher');
    setIsDevQuickModeState(true);
    setDevQuickProfile(mockDevProfile);
    setLoading(false);
    setError(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile: isDevQuickMode ? devQuickProfile : profile,
      profileLoading: isDevQuickMode || isDemoMode ? false : profileLoading,
      role: effectiveRole,
      roleTier,
      loading,
      error,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      defaultRoute: isDemoMode ? (demoTier === 'school' ? '/school' : `/${demoTier}`) : (isDevQuickMode ? '/setup-profile?quickMode=true' : getRoleDefaultRoute(role)),
      isDemoMode,
      setDemoMode: setDemoModeFunc,
      exitDemoMode: exitDemoModeFunc,
      isDevQuickMode,
      setDevQuickMode: setDevQuickModeFunc,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
