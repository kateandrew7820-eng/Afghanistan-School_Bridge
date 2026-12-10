CREATE OR REPLACE FUNCTION public.is_district_admin_for_scope(_province text, _district text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'district_admin'
      AND province = _province
      AND district = _district
  );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_for_school(_school_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'teacher'
      AND school_id = _school_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_principal_for_school(_school_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'principal'
      AND school_id = _school_id
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_school_records(_school_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS approver
    JOIN public.schools AS school ON school.id = _school_id
    WHERE approver.user_id = auth.uid()
      AND (
        approver.role IN ('teacher', 'principal') AND approver.school_id = _school_id
        OR approver.role = 'district_admin' AND approver.district = school.district
        OR approver.role = 'province_admin' AND approver.province = school.province
        OR approver.role IN ('admin', 'ministry_admin')
      )
  );
$$;

-- Schools: districts create pending records; provinces confirm them.
DROP POLICY IF EXISTS "District admins can insert schools" ON public.schools;
DROP POLICY IF EXISTS "District and higher admins can insert schools" ON public.schools;
DROP POLICY IF EXISTS "District admins can update schools" ON public.schools;
DROP POLICY IF EXISTS "Province admins can update province schools" ON public.schools;
DROP POLICY IF EXISTS "Admins can manage schools" ON public.schools;
DROP POLICY IF EXISTS "Ministry admins manage all schools" ON public.schools;
DROP POLICY IF EXISTS "Ministry admins can manage all schools" ON public.schools;

CREATE POLICY "District admins add pending schools"
ON public.schools FOR INSERT TO authenticated
WITH CHECK (
  public.is_district_admin_for_scope(province, district)
  AND is_active IS FALSE
);

REVOKE UPDATE, DELETE ON public.schools FROM authenticated;
GRANT SELECT, INSERT ON public.schools TO authenticated;

CREATE OR REPLACE FUNCTION public.confirm_school(_school_id uuid)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target public.schools%ROWTYPE;
BEGIN
  SELECT * INTO target FROM public.schools WHERE id = _school_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'School not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'province_admin'
      AND province = target.province
  ) THEN
    RAISE EXCEPTION 'Only the province administrator can confirm this school';
  END IF;

  IF target.is_active IS TRUE THEN
    RETURN true;
  END IF;

  UPDATE public.schools
  SET is_active = true, updated_at = now()
  WHERE id = _school_id AND is_active IS NOT TRUE;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_school(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_school(uuid) TO authenticated;

-- Students: teachers create pending records; principals approve them.
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  student_code text,
  gender text CHECK (gender IN ('male', 'female')),
  birth_year integer CHECK (birth_year BETWEEN 1900 AND 2100),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS students_school_code_unique
ON public.students (school_id, student_code)
WHERE student_code IS NOT NULL;

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School hierarchy can view students" ON public.students;
CREATE POLICY "School hierarchy can view students"
ON public.students FOR SELECT TO authenticated
USING (public.can_view_school_records(school_id));

REVOKE INSERT, UPDATE, DELETE ON public.students FROM authenticated;
GRANT SELECT ON public.students TO authenticated;

CREATE OR REPLACE FUNCTION public.create_pending_student(
  _school_id uuid,
  _full_name text,
  _student_code text DEFAULT NULL,
  _gender text DEFAULT NULL,
  _birth_year integer DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
BEGIN
  IF NOT public.is_teacher_for_school(_school_id) THEN
    RAISE EXCEPTION 'Only a teacher can add a pending student';
  END IF;

  IF NULLIF(btrim(_full_name), '') IS NULL THEN
    RAISE EXCEPTION 'Student name is required';
  END IF;

  IF _gender IS NOT NULL AND _gender NOT IN ('male', 'female') THEN
    RAISE EXCEPTION 'Invalid gender';
  END IF;

  INSERT INTO public.students (
    school_id, full_name, student_code, gender, birth_year, status, created_by
  )
  VALUES (
    _school_id,
    btrim(_full_name),
    NULLIF(btrim(_student_code), ''),
    _gender,
    _birth_year,
    'pending',
    auth.uid()
  )
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_student(
  _student_id uuid,
  _status text,
  _rejection_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target public.students%ROWTYPE;
BEGIN
  IF _status NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid student review status';
  END IF;

  SELECT * INTO target FROM public.students WHERE id = _student_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student not found';
  END IF;

  IF target.status <> 'pending' THEN
    RAISE EXCEPTION 'This student has already been reviewed';
  END IF;

  IF NOT public.is_principal_for_school(target.school_id) THEN
    RAISE EXCEPTION 'Only the school principal can review this student';
  END IF;

  UPDATE public.students
  SET
    status = _status,
    rejection_reason = CASE WHEN _status = 'rejected' THEN NULLIF(btrim(_rejection_reason), '') ELSE NULL END,
    approved_by = auth.uid(),
    updated_at = now()
  WHERE id = _student_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_school_students()
RETURNS TABLE (
  id uuid,
  school_id uuid,
  full_name text,
  student_code text,
  gender text,
  birth_year integer,
  status text,
  rejection_reason text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    student.id,
    student.school_id,
    student.full_name,
    student.student_code,
    student.gender,
    student.birth_year,
    student.status,
    student.rejection_reason,
    student.created_at,
    student.updated_at
  FROM public.students AS student
  WHERE public.can_view_school_records(student.school_id)
  ORDER BY student.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.create_pending_student(uuid, text, text, text, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.review_student(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_school_students() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_pending_student(uuid, text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_student(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_school_students() TO authenticated;

-- User accounts: each role is confirmed only by the next higher role.
CREATE OR REPLACE FUNCTION public.list_pending_profile_reviews()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  full_name text,
  role text,
  school_id uuid,
  school_name text,
  district text,
  province text,
  phone_number text,
  status text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH approver AS (
    SELECT profile.*
    FROM public.profiles AS profile
    WHERE profile.user_id = auth.uid()
  ),
  expected_role AS (
    SELECT CASE
      WHEN public.has_role(auth.uid(), 'teacher') THEN 'student'
      WHEN public.has_role(auth.uid(), 'principal') THEN 'teacher'
      WHEN public.has_role(auth.uid(), 'district_admin') THEN 'principal'
      WHEN public.has_role(auth.uid(), 'province_admin') THEN 'district_admin'
      WHEN public.has_role(auth.uid(), 'ministry_admin')
        OR public.has_role(auth.uid(), 'admin') THEN 'province_admin'
      ELSE NULL
    END AS role
  )
  SELECT
    target.id,
    target.user_id,
    target.full_name,
    target.role,
    target.school_id,
    target.school_name,
    target.district,
    target.province,
    target.phone_number,
    target.status,
    target.created_at
  FROM public.profiles AS target
  CROSS JOIN expected_role
  CROSS JOIN approver
  WHERE target.status = 'pending_verification'
    AND target.role = expected_role.role
    AND (
      expected_role.role = 'student'
      AND target.school_id = approver.school_id
      OR expected_role.role = 'teacher'
      AND target.school_id = approver.school_id
      OR expected_role.role = 'principal'
      AND target.district = approver.district
      OR expected_role.role = 'district_admin'
      AND target.province = approver.province
      OR expected_role.role = 'province_admin'
    )
  ORDER BY target.created_at;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_profile_status(
  _target_user_id uuid,
  _status text,
  _rejection_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target public.profiles%ROWTYPE;
  approver public.profiles%ROWTYPE;
  required_role text;
BEGIN
  IF _status NOT IN ('verified', 'rejected') THEN
    RAISE EXCEPTION 'Invalid profile status';
  END IF;

  SELECT * INTO target FROM public.profiles WHERE user_id = _target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  IF target.status <> 'pending_verification' THEN
    RAISE EXCEPTION 'This user has already been reviewed';
  END IF;

  required_role := CASE target.role
    WHEN 'student' THEN 'teacher'
    WHEN 'teacher' THEN 'principal'
    WHEN 'principal' THEN 'district_admin'
    WHEN 'district_admin' THEN 'province_admin'
    WHEN 'province_admin' THEN 'ministry_admin'
    ELSE NULL
  END;

  IF required_role IS NULL
    OR NOT public.has_role(auth.uid(), required_role::public.app_role) THEN
    RAISE EXCEPTION 'Not authorized to review this user';
  END IF;

  SELECT * INTO approver FROM public.profiles WHERE user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approver profile not found';
  END IF;

  IF required_role IN ('teacher', 'principal')
    AND (approver.school_id IS NULL OR approver.school_id <> target.school_id) THEN
    RAISE EXCEPTION 'The target user is outside your school';
  END IF;

  IF required_role = 'district_admin'
    AND (approver.district IS NULL OR approver.district <> target.district) THEN
    RAISE EXCEPTION 'The target user is outside your district';
  END IF;

  IF required_role = 'province_admin'
    AND (approver.province IS NULL OR approver.province <> target.province) THEN
    RAISE EXCEPTION 'The target user is outside your province';
  END IF;

  UPDATE public.profiles
  SET
    status = _status,
    verified_at = CASE WHEN _status = 'verified' THEN now() ELSE verified_at END,
    verified_by_user_id = auth.uid(),
    rejection_reason = CASE WHEN _status = 'rejected' THEN NULLIF(btrim(_rejection_reason), '') ELSE NULL END,
    updated_at = now()
  WHERE user_id = _target_user_id;

  IF _status = 'verified' THEN
    DELETE FROM public.user_roles WHERE user_id = _target_user_id;
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_target_user_id, target.role::public.app_role);
  END IF;

  INSERT INTO public.verification_audit (
    user_id, verified_by_user_id, action, reason
  )
  VALUES (
    _target_user_id,
    auth.uid(),
    CASE WHEN _status = 'verified' THEN 'approved' ELSE 'rejected' END,
    CASE WHEN _status = 'rejected' THEN NULLIF(btrim(_rejection_reason), '') ELSE NULL END
  );

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.list_pending_profile_reviews() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_update_profile_status(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_pending_profile_reviews() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_profile_status(uuid, text, text) TO authenticated;
