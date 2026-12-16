import type { RollupLevel } from '@/lib/academicRollup';

export interface EducationMapScope {
  level: RollupLevel;
  province: string | null;
  district: string | null;
}

export interface EducationMapProfile {
  district?: string | null;
  district_id?: string | null;
  province?: string | null;
  province_id?: string | null;
}

export type EducationMapRoleTier = 'district' | 'province' | 'ministry' | 'school' | null;

function firstValue(...values: Array<string | null | undefined>): string | null {
  return values.map((value) => value?.trim()).find((value): value is string => Boolean(value)) ?? null;
}

export function getEducationMapRootScope(
  roleTier: EducationMapRoleTier,
  profile: EducationMapProfile | null,
): EducationMapScope | null {
  if (roleTier === 'ministry') {
    return { level: 'ministry', province: null, district: null };
  }

  const province = firstValue(profile?.province_id, profile?.province);
  if (roleTier === 'province') {
    return province ? { level: 'province', province, district: null } : null;
  }

  if (roleTier === 'district') {
    const district = firstValue(profile?.district_id, profile?.district);
    if (!district || (!profile?.district_id && !province)) return null;
    return { level: 'district', province, district };
  }

  return null;
}
