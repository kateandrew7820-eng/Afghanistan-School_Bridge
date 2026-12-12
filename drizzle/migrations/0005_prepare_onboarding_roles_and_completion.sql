ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'student';

UPDATE public.profiles
SET
  is_profile_completed = true,
  profile_completed_at = COALESCE(profile_completed_at, updated_at, created_at)
WHERE is_profile_completed IS NOT TRUE
  AND (
    status IN ('verified', 'approved')
    OR (
      NULLIF(BTRIM(full_name), '') IS NOT NULL
      AND role IN ('student', 'teacher', 'principal', 'district_admin', 'province_admin', 'ministry_admin')
    )
  );