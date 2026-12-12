CREATE OR REPLACE FUNCTION public.search_schools_for_onboarding(
  _search text DEFAULT '',
  _province_id uuid DEFAULT NULL,
  _district_id uuid DEFAULT NULL,
  _limit integer DEFAULT 30
)
RETURNS TABLE (
  id uuid,
  name text,
  code text,
  province text,
  district text,
  province_id uuid,
  district_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.name, s.code, s.province, s.district, s.province_id, s.district_id
  FROM public.schools AS s
  WHERE (select auth.uid()) IS NOT NULL
    AND s.is_active IS NOT FALSE
    AND (_province_id IS NULL OR s.province_id = _province_id)
    AND (_district_id IS NULL OR s.district_id = _district_id)
    AND (
      NULLIF(BTRIM(_search), '') IS NULL
      OR s.name ILIKE '%' || BTRIM(_search) || '%'
      OR s.code ILIKE '%' || BTRIM(_search) || '%'
    )
  ORDER BY s.name
  LIMIT LEAST(GREATEST(COALESCE(_limit, 30), 1), 50);
$$;

REVOKE ALL ON FUNCTION public.search_schools_for_onboarding(text, uuid, uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_schools_for_onboarding(text, uuid, uuid, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.prevent_sensitive_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('app.onboarding_submission', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NOT (
    public.has_role(auth.uid(), 'admin') OR
    public.has_role(auth.uid(), 'ministry_admin')
  ) THEN
    NEW.status := OLD.status;
    NEW.verified_at := OLD.verified_at;
    NEW.verified_by_user_id := OLD.verified_by_user_id;
    NEW.rejection_reason := OLD.rejection_reason;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_sensitive_profile_update() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.submit_own_profile(
  _full_name text,
  _phone_number text,
  _role text,
  _province_id uuid DEFAULT NULL,
  _district_id uuid DEFAULT NULL,
  _school_id uuid DEFAULT NULL,
  _school_name text DEFAULT NULL,
  _profile_answers jsonb DEFAULT '{}'::jsonb,
  _school_not_listed boolean DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := auth.uid();
  _existing public.profiles%ROWTYPE;
  _school public.schools%ROWTYPE;
  _answers jsonb := COALESCE(_profile_answers, '{}'::jsonb);
  _effective_role text;
  _effective_status text;
  _province_name text;
  _district_name text;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NULLIF(BTRIM(_full_name), '') IS NULL OR LENGTH(_full_name) > 255 THEN
    RAISE EXCEPTION 'A valid full name is required';
  END IF;
  IF NULLIF(BTRIM(_phone_number), '') IS NULL OR LENGTH(_phone_number) > 32 THEN
    RAISE EXCEPTION 'A valid phone number is required';
  END IF;
  IF _role NOT IN ('student', 'teacher', 'principal', 'district_admin', 'province_admin', 'ministry_admin') THEN
    RAISE EXCEPTION 'Invalid onboarding role';
  END IF;
  IF jsonb_typeof(_answers) <> 'object' OR LENGTH(_answers::text) > 16384 THEN
    RAISE EXCEPTION 'Invalid profile answers';
  END IF;

  IF _role = 'student' AND NULLIF(BTRIM(_answers ->> 'grade'), '') IS NULL THEN
    RAISE EXCEPTION 'Student grade is required';
  ELSIF _role = 'teacher' AND (
    NULLIF(BTRIM(_answers ->> 'subject'), '') IS NULL
    OR NULLIF(BTRIM(_answers ->> 'experience'), '') IS NULL
  ) THEN
    RAISE EXCEPTION 'Teacher subject and experience are required';
  ELSIF _role = 'principal' AND NULLIF(BTRIM(_answers ->> 'appointment_reference'), '') IS NULL THEN
    RAISE EXCEPTION 'Principal appointment reference is required';
  ELSIF _role IN ('district_admin', 'province_admin') AND (
    NULLIF(BTRIM(_answers ->> 'position'), '') IS NULL
    OR NULLIF(BTRIM(_answers ->> 'employee_reference'), '') IS NULL
  ) THEN
    RAISE EXCEPTION 'Position and employee reference are required';
  ELSIF _role = 'ministry_admin' AND (
    NULLIF(BTRIM(_answers ->> 'department'), '') IS NULL
    OR NULLIF(BTRIM(_answers ->> 'position'), '') IS NULL
    OR NULLIF(BTRIM(_answers ->> 'employee_reference'), '') IS NULL
  ) THEN
    RAISE EXCEPTION 'Department, position and employee reference are required';
  END IF;

  SELECT * INTO _existing FROM public.profiles WHERE user_id = _user_id FOR UPDATE;

  IF _existing.status IN ('verified', 'approved') THEN
    _effective_role := _existing.role;
    _effective_status := _existing.status;
  ELSE
    _effective_role := _role;
    _effective_status := 'pending_verification';
    IF EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role IN ('admin', 'ministry_admin')
    ) AND _existing.role IS DISTINCT FROM _role THEN
      RAISE EXCEPTION 'Privileged roles cannot be changed through onboarding';
    END IF;
  END IF;

  IF _role IN ('student', 'teacher', 'principal') THEN
    IF _school_id IS NOT NULL THEN
      SELECT * INTO _school FROM public.schools WHERE id = _school_id AND is_active IS NOT FALSE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'The selected school is not active';
      END IF;
      _school_name := _school.name;
      _province_id := COALESCE(_school.province_id, _province_id);
      _district_id := COALESCE(_school.district_id, _district_id);
    ELSIF _school_not_listed THEN
      IF NULLIF(BTRIM(_school_name), '') IS NULL OR LENGTH(_school_name) > 255 THEN
        RAISE EXCEPTION 'Enter the missing school name';
      END IF;
      _answers := _answers || jsonb_build_object('school_addition_request', BTRIM(_school_name));
    ELSE
      RAISE EXCEPTION 'Select a school or request a missing school';
    END IF;
  ELSE
    _school_id := NULL;
    _school_name := NULL;
  END IF;

  IF _role = 'ministry_admin' THEN
    _province_id := NULL;
    _district_id := NULL;
  ELSIF _province_id IS NULL OR (_role <> 'province_admin' AND _district_id IS NULL) THEN
    RAISE EXCEPTION 'Complete location is required';
  END IF;

  IF _province_id IS NOT NULL THEN
    SELECT name INTO _province_name FROM public.provinces WHERE id = _province_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid province'; END IF;
  END IF;
  IF _district_id IS NOT NULL THEN
    SELECT name INTO _district_name FROM public.districts
    WHERE id = _district_id AND province_id = _province_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid district'; END IF;
  END IF;

  PERFORM set_config('app.onboarding_submission', 'on', true);

  IF FOUND THEN
    UPDATE public.profiles
    SET
      full_name = BTRIM(_full_name),
      phone_number = BTRIM(_phone_number),
      role = _effective_role,
      province_id = _province_id,
      province = _province_name,
      district_id = _district_id,
      district = _district_name,
      school_id = _school_id,
      school_name = _school_name,
      profile_answers = _answers,
      is_profile_completed = true,
      profile_completed_at = COALESCE(_existing.profile_completed_at, now()),
      profile_completion_skipped = false,
      status = _effective_status,
      verified_at = CASE WHEN _existing.status IN ('verified', 'approved') THEN _existing.verified_at ELSE NULL END,
      verified_by_user_id = CASE WHEN _existing.status IN ('verified', 'approved') THEN _existing.verified_by_user_id ELSE NULL END,
      rejection_reason = CASE WHEN _existing.status IN ('verified', 'approved') THEN _existing.rejection_reason ELSE NULL END,
      updated_at = now()
    WHERE user_id = _user_id;
  ELSE
    INSERT INTO public.profiles (
      user_id, full_name, phone_number, role,
      province_id, province, district_id, district, school_id, school_name,
      profile_answers, is_profile_completed, profile_completed_at,
      profile_completion_skipped, status, updated_at
    ) VALUES (
      _user_id, BTRIM(_full_name), BTRIM(_phone_number), _effective_role,
      _province_id, _province_name, _district_id, _district_name, _school_id, _school_name,
      _answers, true, now(), false, 'pending_verification', now()
    );
  END IF;

  IF _existing.status NOT IN ('verified', 'approved')
    AND _effective_role IN ('student', 'teacher', 'principal') THEN
    DELETE FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('school', 'student', 'teacher', 'principal');
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, _effective_role::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_own_profile(text, text, text, uuid, uuid, uuid, text, jsonb, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_own_profile(text, text, text, uuid, uuid, uuid, text, jsonb, boolean) TO authenticated, service_role;