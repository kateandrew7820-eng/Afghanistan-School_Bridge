CREATE OR REPLACE FUNCTION public.submit_own_profile_v2(
  _full_name text, _phone_number text, _role text,
  _province_id uuid DEFAULT NULL, _district_id uuid DEFAULT NULL,
  _school_id uuid DEFAULT NULL, _school_name text DEFAULT NULL,
  _profile_answers jsonb DEFAULT '{}'::jsonb, _school_not_listed boolean DEFAULT false
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  caller uuid := auth.uid();
  previous public.profiles%ROWTYPE;
  selected_school public.schools%ROWTYPE;
  province_name text;
  district_name text;
  answers jsonb := coalesce(_profile_answers, '{}'::jsonb);
  required_field text;
  is_active boolean;
BEGIN
  IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  IF nullif(btrim(_full_name),'') IS NULL OR length(_full_name)>255 THEN RAISE EXCEPTION 'Valid full name required'; END IF;
  IF nullif(btrim(_phone_number),'') IS NULL OR length(_phone_number)>32 THEN RAISE EXCEPTION 'Valid phone number required'; END IF;
  IF _role IS NULL OR _role NOT IN ('student','teacher','principal','district_admin','province_admin','ministry_admin') THEN RAISE EXCEPTION 'Invalid requested role'; END IF;
  IF jsonb_typeof(answers)<>'object' OR length(answers::text)>16384 THEN RAISE EXCEPTION 'Invalid profile answers'; END IF;
  FOR required_field IN SELECT unnest(CASE _role
    WHEN 'student' THEN ARRAY['grade'] WHEN 'teacher' THEN ARRAY['subject','experience']
    WHEN 'principal' THEN ARRAY['appointment_reference'] WHEN 'ministry_admin' THEN ARRAY['department','position','employee_reference']
    ELSE ARRAY['position','employee_reference'] END)
  LOOP
    IF nullif(btrim(answers->>required_field),'') IS NULL THEN RAISE EXCEPTION 'Missing role detail: %', required_field; END IF;
  END LOOP;
  SELECT * INTO previous FROM public.profiles WHERE user_id=caller FOR UPDATE;
  is_active := coalesce(previous.status IN ('verified','approved'), false);
  IF is_active AND (previous.role IS DISTINCT FROM _role OR previous.school_id IS DISTINCT FROM _school_id OR previous.province_id IS DISTINCT FROM _province_id OR previous.district_id IS DISTINCT FROM _district_id) THEN
    RAISE EXCEPTION 'Approved role and location require administrator review to change' USING ERRCODE='42501';
  END IF;
  IF NOT is_active AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=caller AND role IN ('admin','ministry_admin','province_admin','district_admin')) THEN
    RAISE EXCEPTION 'Existing administrative access cannot be changed through onboarding' USING ERRCODE='42501';
  END IF;
  answers := answers - 'school_addition_request';
  IF _role IN ('student','teacher','principal') THEN
    IF _school_id IS NOT NULL THEN
      SELECT * INTO selected_school FROM public.schools WHERE id=_school_id AND is_active IS NOT FALSE;
      IF NOT FOUND THEN RAISE EXCEPTION 'Selected school unavailable'; END IF;
      _school_name := selected_school.name;
      _province_id := coalesce(selected_school.province_id,_province_id);
      _district_id := coalesce(selected_school.district_id,_district_id);
    ELSIF _school_not_listed AND nullif(btrim(_school_name),'') IS NOT NULL AND length(_school_name)<=255 THEN
      answers := answers || jsonb_build_object('school_addition_request',btrim(_school_name));
    ELSE RAISE EXCEPTION 'Select a school or request a missing school'; END IF;
  ELSE _school_id:=NULL; _school_name:=NULL; END IF;
  IF _role='ministry_admin' THEN _province_id:=NULL; _district_id:=NULL;
  ELSIF _province_id IS NULL OR (_role<>'province_admin' AND _district_id IS NULL) THEN RAISE EXCEPTION 'Complete location required'; END IF;
  IF _province_id IS NOT NULL THEN
    SELECT name INTO province_name FROM public.provinces WHERE id=_province_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid province'; END IF;
  END IF;
  IF _role='province_admin' THEN _district_id:=NULL; END IF;
  IF _district_id IS NOT NULL THEN
    SELECT name INTO district_name FROM public.districts WHERE id=_district_id AND province_id=_province_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid district'; END IF;
  END IF;
  PERFORM set_config('app.onboarding_submission','on',true);
  IF previous.id IS NOT NULL THEN
    UPDATE public.profiles SET full_name=btrim(_full_name), phone_number=btrim(_phone_number),
      role=CASE WHEN is_active THEN previous.role ELSE _role END,
      status=CASE WHEN is_active THEN previous.status ELSE 'pending_verification' END,
      school_id=_school_id,school_name=_school_name,province_id=_province_id,province=province_name,district_id=_district_id,district=district_name,
      profile_answers=answers,is_profile_completed=true,profile_completed_at=coalesce(previous.profile_completed_at,now()),profile_completion_skipped=false,
      verified_at=CASE WHEN is_active THEN previous.verified_at ELSE NULL END,
      verified_by_user_id=CASE WHEN is_active THEN previous.verified_by_user_id ELSE NULL END,
      rejection_reason=CASE WHEN is_active THEN previous.rejection_reason ELSE NULL END,updated_at=now() WHERE user_id=caller;
  ELSE
    INSERT INTO public.profiles(user_id,full_name,phone_number,role,status,school_id,school_name,province_id,province,district_id,district,profile_answers,is_profile_completed,profile_completed_at)
    VALUES(caller,btrim(_full_name),btrim(_phone_number),_role,'pending_verification',_school_id,_school_name,_province_id,province_name,_district_id,district_name,answers,true,now());
  END IF;
  PERFORM set_config('app.onboarding_submission','off',true);
END; $$;
REVOKE ALL ON FUNCTION public.submit_own_profile_v2(text,text,text,uuid,uuid,uuid,text,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_own_profile_v2(text,text,text,uuid,uuid,uuid,text,jsonb,boolean) TO authenticated,service_role;
COMMENT ON FUNCTION public.submit_own_profile(text,text,text,uuid,uuid,uuid,text,jsonb,boolean) IS 'DEPRECATED: replaced by submit_own_profile_v2 which does not grant roles to pending applicants';
REVOKE EXECUTE ON FUNCTION public.submit_own_profile(text,text,text,uuid,uuid,uuid,text,jsonb,boolean) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.prevent_self_role_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF current_setting('app.onboarding_submission',true)='on' THEN RETURN NEW; END IF;
  IF OLD.role IS DISTINCT FROM NEW.role AND NEW.user_id=auth.uid() AND NOT public.has_role(auth.uid(),'ministry_admin') THEN NEW.role:=OLD.role; END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.prevent_self_role_change() FROM PUBLIC,anon,authenticated;