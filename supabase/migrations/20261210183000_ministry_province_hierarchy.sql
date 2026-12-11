CREATE OR REPLACE FUNCTION public.get_ministry_province_hierarchy()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN NOT public.is_admin() THEN '[]'::jsonb
    ELSE COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', province.id,
          'name', province.name,
          'districts', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', district.id,
                'name', district.name,
                'schools', COALESCE((
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'id', school.id,
                      'name', school.name,
                      'code', school.code,
                      'province', school.province,
                      'district', school.district,
                      'is_active', school.is_active
                    )
                    ORDER BY school.name
                  )
                  FROM public.schools AS school
                  WHERE school.district_id = district.id
                    OR (
                      school.district = district.name
                      AND (school.province = province.name OR school.province_id = province.id)
                    )
                ), '[]'::jsonb)
              )
              ORDER BY district.name
            )
            FROM public.districts AS district
            WHERE district.province_id = province.id
          ), '[]'::jsonb),
          'unassignedSchools', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', school.id,
                'name', school.name,
                'code', school.code,
                'province', school.province,
                'district', school.district,
                'is_active', school.is_active
              )
              ORDER BY school.name
            )
            FROM public.schools AS school
            WHERE (school.province_id = province.id OR school.province = province.name)
              AND NOT EXISTS (
                SELECT 1
                FROM public.districts AS district
                WHERE district.province_id = province.id
                  AND (
                    school.district_id = district.id
                    OR school.district = district.name
                  )
              )
          ), '[]'::jsonb)
        )
        ORDER BY province.name
      )
      FROM public.provinces AS province
    ), '[]'::jsonb)
  END;
$$;

DROP POLICY IF EXISTS "Ministry hierarchy can read provinces" ON public.provinces;
CREATE POLICY "Ministry hierarchy can read provinces"
ON public.provinces FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Ministry hierarchy can read districts" ON public.districts;
CREATE POLICY "Ministry hierarchy can read districts"
ON public.districts FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Ministry hierarchy can read schools" ON public.schools;
CREATE POLICY "Ministry hierarchy can read schools"
ON public.schools FOR SELECT TO authenticated
USING (public.is_admin());

REVOKE ALL ON FUNCTION public.get_ministry_province_hierarchy() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_ministry_province_hierarchy() TO authenticated;
