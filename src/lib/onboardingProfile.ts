export type OnboardingRole =
  | 'student'
  | 'teacher'
  | 'principal'
  | 'district_admin'
  | 'province_admin'
  | 'ministry_admin';

export type OnboardingField = {
  name: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'tel' | 'select';
  options?: readonly string[];
  required?: boolean;
};

export type OnboardingRoleConfig = {
  label: string;
  description: string;
  fields: readonly OnboardingField[];
};

export const ONBOARDING_ROLES: Record<OnboardingRole, OnboardingRoleConfig> = {
  student: {
    label: 'شاگرد',
    description: 'معلومات تحصیلی و مکتب شما',
    fields: [
      { name: 'grade', label: 'صنف', type: 'select', options: ['صنف ۱', 'صنف ۲', 'صنف ۳', 'صنف ۴', 'صنف ۵', 'صنف ۶', 'صنف ۷', 'صنف ۸', 'صنف ۹', 'صنف ۱۰', 'صنف ۱۱', 'صنف ۱۲'], required: true },
    ],
  },
  teacher: {
    label: 'معلم',
    description: 'معلومات تدریس و مکتب شما',
    fields: [
      { name: 'subject', label: 'رشته یا مضمون اصلی', placeholder: 'مثلاً ریاضی', required: true },
      { name: 'experience', label: 'سابقه تدریس', type: 'select', options: ['کمتر از ۱ سال', '۱ تا ۳ سال', '۴ تا ۷ سال', '۸ تا ۱۵ سال', 'بیش از ۱۵ سال'], required: true },
    ],
  },
  principal: {
    label: 'مدیر مکتب',
    description: 'معلومات مسئولیت و مکتب شما',
    fields: [
      { name: 'appointment_reference', label: 'شماره حکم یا مرجع انتصاب', placeholder: 'شماره حکم انتصاب', required: true },
    ],
  },
  district_admin: {
    label: 'رئیس معارف ولسوالی',
    description: 'معلومات مسئولیت شما در ولسوالی',
    fields: [
      { name: 'position', label: 'عنوان وظیفه', placeholder: 'مثلاً رئیس امور آموزشی', required: true },
      { name: 'employee_reference', label: 'شماره کارمندی یا مرجع استخدام', placeholder: 'شماره کارمندی', required: true },
    ],
  },
  province_admin: {
    label: 'رئیس معارف ولایت',
    description: 'معلومات مسئولیت شما در ولایت',
    fields: [
      { name: 'position', label: 'عنوان وظیفه', placeholder: 'مثلاً رئیس تعلیمات عمومی', required: true },
      { name: 'employee_reference', label: 'شماره کارمندی یا مرجع استخدام', placeholder: 'شماره کارمندی', required: true },
    ],
  },
  ministry_admin: {
    label: 'مسئول وزارت',
    description: 'معلومات مسئولیت شما در وزارت',
    fields: [
      { name: 'department', label: 'معاونت یا اداره', placeholder: 'مثلاً اداره تعلیمات عمومی', required: true },
      { name: 'position', label: 'عنوان وظیفه', placeholder: 'مثلاً مدیر', required: true },
      { name: 'employee_reference', label: 'شماره کارمندی یا مرجع استخدام', placeholder: 'شماره کارمندی', required: true },
    ],
  },
};

export const ONBOARDING_ROLE_OPTIONS = Object.entries(ONBOARDING_ROLES).map(([value, config]) => ({
  value: value as OnboardingRole,
  label: config.label,
}));

export function isOnboardingRole(value: string): value is OnboardingRole {
  return Object.prototype.hasOwnProperty.call(ONBOARDING_ROLES, value);
}

export function requiresSchool(role: OnboardingRole): boolean {
  return role === 'student' || role === 'teacher' || role === 'principal';
}

export function requiresDistrict(role: OnboardingRole): boolean {
  return role !== 'ministry_admin' && role !== 'province_admin';
}

export function requiresProvince(role: OnboardingRole): boolean {
  return role !== 'ministry_admin';
}

export function validateSchoolSelection(
  selectedSchoolId: string | null,
  schoolName: string,
  schoolNotListed: boolean,
): string | null {
  if (schoolNotListed) {
    return schoolName.trim() ? null : 'نام مکتب را بنویسید تا برای ثبت آن ارسال شود';
  }
  return selectedSchoolId
    ? null
    : 'مکتب را از نتایج انتخاب کنید، یا گزینه «مکتب من در فهرست نیست» را بزنید';
}

export function validateOnboardingFields(
  role: OnboardingRole,
  values: Record<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of ONBOARDING_ROLES[role].fields) {
    if (field.required && !values[field.name]?.trim()) {
      errors[field.name] = `${field.label} الزامی است`;
    }
  }
  return errors;
}
