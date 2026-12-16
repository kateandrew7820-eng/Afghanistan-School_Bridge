import { useQuery } from '@tanstack/react-query';
import { parseAcademicRollup } from '@/lib/academicRollup';
import type { EducationMapScope } from '@/lib/educationMap';
import { untypedRpc } from '@/lib/untypedRpc';

interface EducationMapRollupOptions {
  academicYear?: string | null;
  enabled?: boolean;
}

export function useEducationMapRollup(
  scope: EducationMapScope,
  { academicYear = null, enabled = true }: EducationMapRollupOptions = {},
) {
  return useQuery({
    queryKey: ['education-map-rollup', scope.level, scope.province, scope.district, academicYear],
    queryFn: async () => {
      const { data, error } = await untypedRpc('get_academic_admin_rollup', {
        _level: scope.level,
        _academic_year: academicYear,
        _gender: 'all',
        _subject: null,
        _province: scope.province,
        _district: scope.district,
      });
      if (error) throw error;
      if (!data) throw new Error('No education rollup data was returned.');
      return parseAcademicRollup(data);
    },
    enabled,
    staleTime: 5 * 60_000,
  });
}
