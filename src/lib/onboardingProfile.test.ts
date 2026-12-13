import { describe, expect, it } from 'vitest';
import {
  isOnboardingRole,
  requiresDistrict,
  requiresProvince,
  requiresSchool,
  validateOnboardingFields,
  validateSchoolSelection,
} from './onboardingProfile';

describe('onboarding profile configuration', () => {
  it('supports every verification role', () => {
    expect([
      'student',
      'teacher',
      'principal',
      'district_admin',
      'province_admin',
      'ministry_admin',
    ].every(isOnboardingRole)).toBe(true);
  });

  it('uses role-specific location requirements', () => {
    expect(requiresSchool('teacher')).toBe(true);
    expect(requiresSchool('province_admin')).toBe(false);
    expect(requiresDistrict('district_admin')).toBe(true);
    expect(requiresDistrict('ministry_admin')).toBe(false);
    expect(requiresProvince('province_admin')).toBe(true);
    expect(requiresProvince('ministry_admin')).toBe(false);
  });

  it('accepts either a listed school or a named addition request', () => {
    expect(validateSchoolSelection('school-1', '', false)).toBeNull();
    expect(validateSchoolSelection(null, 'مکتب تازه', true)).toBeNull();
    expect(validateSchoolSelection(null, '', true)).toBe('نام مکتب را بنویسید تا برای ثبت آن ارسال شود');
    expect(validateSchoolSelection(null, 'نتیجه انتخاب‌نشده', false)).toContain('مکتب را از نتایج انتخاب کنید');
  });

  it('validates only fields required by the selected role', () => {
    expect(validateOnboardingFields('teacher', {})).toEqual({
      subject: 'رشته یا مضمون اصلی الزامی است',
      experience: 'سابقه تدریس الزامی است',
    });
    expect(validateOnboardingFields('teacher', {
      subject: 'ریاضی',
      experience: '۴ تا ۷ سال',
    })).toEqual({});
  });
});
