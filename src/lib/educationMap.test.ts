import { describe, expect, it } from 'vitest';
import { getEducationMapRootScope } from '@/lib/educationMap';

describe('getEducationMapRootScope', () => {
  it('uses the province ID for a province administrator', () => {
    expect(getEducationMapRootScope('province', {
      province_id: 'province-1',
      province: 'Kabul',
    })).toEqual({
      level: 'province',
      province: 'province-1',
      district: null,
    });
  });

  it('requires a province when a district administrator only has a district name', () => {
    expect(getEducationMapRootScope('district', { district: 'Central' })).toBeNull();
    expect(getEducationMapRootScope('district', {
      district: 'Central',
      province: 'Kabul',
    })).toEqual({
      level: 'district',
      province: 'Kabul',
      district: 'Central',
    });
  });

  it('does not expose the administrative explorer to school-tier users', () => {
    expect(getEducationMapRootScope('school', {
      province: 'Kabul',
      district: 'Central',
    })).toBeNull();
  });
});
