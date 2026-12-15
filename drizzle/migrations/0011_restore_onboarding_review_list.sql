CREATE OR REPLACE FUNCTION public.list_pending_profile_reviews()
RETURNS TABLE(id uuid,user_id uuid,full_name text,role text,school_name text,school_id uuid,district text,province text,phone_number text,status text,created_at timestamptz,school_addition_request text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT p.id,p.user_id,p.full_name::text,p.role,p.school_name::text,p.school_id,p.district::text,p.province::text,p.phone_number::text,p.status,p.created_at,
    p.profile_answers->>'school_addition_request'
  FROM public.profiles p
  WHERE (select auth.uid()) IS NOT NULL AND (select public.is_admin())
    AND p.status IN ('pending','pending_verification') AND p.is_profile_completed IS TRUE
  ORDER BY p.updated_at DESC,p.id DESC LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.list_pending_profile_reviews() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_pending_profile_reviews() TO authenticated,service_role;