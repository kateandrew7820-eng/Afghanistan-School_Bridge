DO $$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.submit_own_profile_v2(text,text,text,uuid,uuid,uuid,text,jsonb,boolean)'::regprocedure) INTO definition;
  definition := replace(definition,
    'SELECT * INTO selected_school FROM public.schools WHERE id=_school_id AND is_active IS NOT FALSE;',
    'SELECT s.* INTO selected_school FROM public.schools s WHERE s.id=_school_id AND s.is_active IS NOT FALSE;');
  EXECUTE definition;
END;
$$;