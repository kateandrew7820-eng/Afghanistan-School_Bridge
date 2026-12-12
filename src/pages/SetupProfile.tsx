import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  MapPin,
  ShieldCheck,
  UserRound,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDraft } from '@/hooks/useDraft';
import { useOfflineSubmissionStatus } from '@/hooks/useOfflineSubmissionStatus';
import { useErrorToast } from '@/lib/errorToast';
import { queueSubmissionForSync, type QueuedSubmissionResult } from '@/lib/offlineStore';
import {
  isOnboardingRole,
  ONBOARDING_ROLE_OPTIONS,
  ONBOARDING_ROLES,
  requiresDistrict,
  requiresProvince,
  requiresSchool,
  validateOnboardingFields,
  type OnboardingRole,
} from '@/lib/onboardingProfile';
import { getApproverLabel } from '@/lib/testMode';
import { getPostAuthRoute } from '@/lib/authRouting';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FormErrorSummary, FormFieldWrapper } from '@/components/FormFieldError';
import NavigationBackButton from '@/components/NavigationBackButton';

type FormData = {
  full_name: string;
  role: OnboardingRole | '';
  phone_number: string;
  province: string;
  district: string;
  school_name: string;
  selected_school_id: string | null;
  selected_province_id: string | null;
  selected_district_id: string | null;
  role_fields: Record<string, string>;
};

export default function SetupProfile() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, profileLoading, roleTier, signOut } = useAuth();
  const { showErrorMessage, showSuccess } = useErrorToast();
  const isQuickMode = searchParams.get('quickMode') === 'true';
  const isEditing = searchParams.get('edit') === 'true';

  const initialFormData: FormData = {
    full_name: isQuickMode ? 'سازنده' : profile?.full_name || '',
    role: isQuickMode ? 'teacher' : isOnboardingRole(profile?.role || '') ? profile?.role as OnboardingRole : '',
    phone_number: isQuickMode ? '+93 700 000 000' : profile?.phone_number || '',
    province: isQuickMode ? 'کابل' : profile?.province || '',
    district: isQuickMode ? 'ولسوالی تجربه' : profile?.district || '',
    school_name: isQuickMode ? 'مکتب توسعه' : profile?.school_name || '',
    selected_school_id: isQuickMode ? null : profile?.school_id || null,
    selected_province_id: isQuickMode ? null : profile?.province_id || null,
    selected_district_id: isQuickMode ? null : profile?.district_id || null,
    role_fields: isQuickMode
      ? { subject: 'ریاضی', experience: '۴ تا ۷ سال' }
      : profile?.profile_answers || {},
  };

  const [formData, setFormData, clearDraft, hadDraft, draftSaveState] = useDraft(
    `setup-profile:${user?.id ?? 'guest'}`,
    initialFormData,
  );
  const [schoolSearch, setSchoolSearch] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [queuedSubmission, setQueuedSubmission] = useState<QueuedSubmissionResult | null>(null);
  const submissionStatus = useOfflineSubmissionStatus(queuedSubmission);
  const handleSubmitRef = useRef<(event: React.FormEvent) => Promise<void>>(async () => undefined);

  const selectedRole = formData.role ? ONBOARDING_ROLES[formData.role] : null;
  const hasCompletedProfile = profile?.is_profile_completed
    || profile?.status === 'verified'
    || profile?.status === 'approved'
    || profile?.status === 'pending_verification'
    || profile?.status === 'pending';

  const { data: masterProvinces = [] } = useQuery({
    queryKey: ['master-provinces'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('provinces')
        .select('id, name, code')
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: masterDistricts = [] } = useQuery({
    queryKey: ['master-districts', formData.selected_province_id],
    queryFn: async () => {
      if (!formData.selected_province_id) return [];
      const { data, error } = await supabase
        .from('districts')
        .select('id, name')
        .eq('province_id', formData.selected_province_id)
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
    enabled: Boolean(formData.selected_province_id),
  });

  const { data: existingSchools = [], isError: schoolsError, isLoading: schoolsLoading } = useQuery({
    queryKey: ['schools-lookup'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schools')
        .select('id, name, province, district, province_id, district_id, is_active')
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
  });

  const filteredSchools = useMemo(() => existingSchools.filter((school) => {
    const matchesSearch = !schoolSearch || school.name.toLowerCase().includes(schoolSearch.toLowerCase());
    const matchesProvince = !formData.selected_province_id || school.province_id === formData.selected_province_id;
    const matchesDistrict = !formData.selected_district_id || school.district_id === formData.selected_district_id;
    return matchesSearch && matchesProvince && matchesDistrict;
  }), [existingSchools, formData.selected_district_id, formData.selected_province_id, schoolSearch]);

  useEffect(() => {
    if (!queuedSubmission || submissionStatus !== 'synced') return;
    localStorage.setItem('setupProfileCompleted', 'true');
    const timer = window.setTimeout(() => navigate('/pending-verification'), 500);
    return () => window.clearTimeout(timer);
  }, [navigate, queuedSubmission, submissionStatus]);

  useEffect(() => {
    if (!user || profileLoading || isQuickMode || isEditing) return;
    if (hasCompletedProfile) navigate(getPostAuthRoute(profile, roleTier), { replace: true });
  }, [hasCompletedProfile, isEditing, isQuickMode, navigate, profile, profileLoading, roleTier, user]);

  const updateField = (name: keyof Omit<FormData, 'role_fields'>, value: string | null) => {
    setFormData((current) => ({ ...current, [name]: value }));
    setTouched((current) => ({ ...current, [name]: true }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleRoleChange = (value: string) => {
    if (!isOnboardingRole(value)) return;
    setFormData((current) => ({ ...current, role: value, role_fields: {} }));
    setTouched((current) => ({ ...current, role: true }));
    setErrors({});
  };

  const handleProvinceChange = (provinceId: string) => {
    const province = masterProvinces.find((item) => item.id === provinceId);
    setFormData((current) => ({
      ...current,
      selected_province_id: provinceId || null,
      province: province?.name || '',
      selected_district_id: null,
      district: '',
      selected_school_id: null,
      school_name: '',
    }));
    setSchoolSearch('');
  };

  const handleDistrictChange = (districtId: string) => {
    const district = masterDistricts.find((item) => item.id === districtId);
    setFormData((current) => ({
      ...current,
      selected_district_id: districtId || null,
      district: district?.name || '',
      selected_school_id: null,
      school_name: '',
    }));
  };

  const selectSchool = (school: typeof existingSchools[number]) => {
    setFormData((current) => ({
      ...current,
      selected_school_id: school.id,
      school_name: school.name,
      selected_province_id: school.province_id || current.selected_province_id,
      province: school.province || current.province,
      selected_district_id: school.district_id || current.selected_district_id,
      district: school.district || current.district,
    }));
    setSchoolSearch('');
  };

  const validateForm = useCallback((): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!formData.full_name.trim()) nextErrors.full_name = 'نام مکمل الزامی است';
    if (!formData.role) nextErrors.role = 'مقام انتخاب کردن الزامی است';
    if (!formData.phone_number.trim()) nextErrors.phone_number = 'شماره تلفن الزامی است';

    if (formData.role) {
      Object.assign(nextErrors, validateOnboardingFields(formData.role, formData.role_fields));
      if (requiresProvince(formData.role) && !formData.selected_province_id) {
        nextErrors.province = 'ولایت انتخاب کردن الزامی است';
      }
      if (requiresDistrict(formData.role) && !formData.selected_district_id) {
        nextErrors.district = 'ولسوالی انتخاب کردن الزامی است';
      }
      if (requiresSchool(formData.role) && !formData.selected_school_id) {
        nextErrors.school_name = 'مکتب انتخاب کردن الزامی است';
      }
    }

    setErrors(nextErrors);
    setTouched(Object.fromEntries(Object.keys(nextErrors).map((key) => [key, true])));
    return Object.keys(nextErrors).length === 0;
  }, [formData]);

  const handleSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !formData.role || (!isQuickMode && !validateForm())) {
      if (!formData.role) showErrorMessage('لطفاً مقام خود را انتخاب کنید', 'خطای اعتبارسنجی');
      else showErrorMessage('لطفاً فیلدهای الزامی را تکمیل کنید', 'خطای اعتبارسنجی');
      return;
    }

    setIsLoading(true);
    try {
      const completedAt = new Date().toISOString();
      const profileData: Database['public']['Tables']['profiles']['Insert'] = {
        user_id: user.id,
        full_name: formData.full_name.trim(),
        district: requiresDistrict(formData.role) ? formData.district : null,
        district_id: requiresDistrict(formData.role) ? formData.selected_district_id : null,
        province: requiresProvince(formData.role) ? formData.province : null,
        province_id: requiresProvince(formData.role) ? formData.selected_province_id : null,
        role: formData.role,
        school_name: requiresSchool(formData.role) ? formData.school_name : null,
        school_id: requiresSchool(formData.role) ? formData.selected_school_id : null,
        phone_number: formData.phone_number.trim(),
        profile_answers: formData.role_fields,
        is_profile_completed: true,
        profile_completed_at: completedAt,
        profile_completion_skipped: false,
        status: 'pending_verification',
        updated_at: completedAt,
      };

      const queued = await queueSubmissionForSync({
        userId: user.id,
        kind: 'profile',
        payload: profileData,
      });
      if (queued.status !== 'synced') {
        setQueuedSubmission(queued);
        if (queued.status === 'failed') {
          showErrorMessage('معلومات روی این دستگاه محفوظ است، اما ارسال ناموفق بود.', 'ارسال ناموفق');
        } else {
          showSuccess('معلومات ذخیره شد و پس از اتصال برای تأیید ارسال می‌شود.', 'ذخیره آفلاین');
        }
        return;
      }

      clearDraft();
      localStorage.setItem('setupProfileCompleted', 'true');
      showSuccess(`پروفایل شما ذخیره شد. منتظر تأیید ${getApproverLabel(formData.role)} باشید.`, 'موفقیت');
      window.setTimeout(() => navigate('/pending-verification'), 500);
    } catch (error) {
      console.error('Profile setup failed:', error);
      showErrorMessage('پروفایل ذخیره نشد. لطفاً دوباره تلاش کنید.', 'خطا در ذخیره');
    } finally {
      setIsLoading(false);
    }
  }, [clearDraft, formData, isQuickMode, navigate, showErrorMessage, showSuccess, user, validateForm]);

  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);

  useEffect(() => {
    if (!isQuickMode || isLoading) return;
    const timer = window.setTimeout(() => {
      void handleSubmitRef.current({ preventDefault: () => undefined } as React.FormEvent);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [isQuickMode, isLoading, formData.full_name]);

  if (!user) {
    navigate('/login', { replace: true });
    return null;
  }

  if (!profileLoading && !isQuickMode && !isEditing && hasCompletedProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const pageHeader = (
    <header className="border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="container mx-auto flex items-center justify-between gap-3 px-4 py-3" dir="rtl">
        <NavigationBackButton fallback={isEditing ? '/profile' : '/'} />
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          <LogOut className="ml-2 h-4 w-4" />
          خروج از حساب
        </Button>
      </div>
    </header>
  );

  if (queuedSubmission) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10">
        {pageHeader}
        <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <CardContent className="space-y-4 pt-6 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-primary" />
              <h1 className="text-xl font-semibold">
                {submissionStatus === 'failed' ? 'ارسال پروفایل ناموفق بود' : 'پروفایل ذخیره شد'}
              </h1>
              <Alert className="text-right">
                <AlertDescription className="space-y-4">
                  <span>
                    {submissionStatus === 'failed'
                      ? 'معلومات شما روی این دستگاه محفوظ است. اتصال را بررسی کرده و دوباره تلاش کنید.'
                      : 'معلومات شما پس از اتصال دوباره برای تأیید ارسال می‌شود.'}
                  </span>
                  <span className="flex flex-wrap justify-center gap-2">
                    <Button variant="outline" onClick={() => setQueuedSubmission(null)}>ویرایش معلومات</Button>
                    <Button onClick={() => navigate('/')}>بازگشت به خانه</Button>
                  </span>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (isQuickMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10">
        {pageHeader}
        <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <Zap className="mx-auto h-10 w-10 text-primary" />
              <CardTitle>ورود سریع</CardTitle>
              <CardDescription>پروفایل آزمایشی معلم آماده ارسال است</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" disabled={isLoading} onClick={() => void handleSubmit({ preventDefault: () => undefined } as React.FormEvent)}>
                {isLoading ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Zap className="ml-2 h-4 w-4" />}
                ورود به سیستم
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10" dir="rtl">
      {pageHeader}
      <main className="container mx-auto px-4 py-8 sm:px-6 lg:py-12">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              تکمیل هویت برای تأیید حساب
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {isEditing ? 'ویرایش پروفایل' : 'پروفایل خود را تکمیل کنید'}
            </h1>
            <p className="mt-3 text-muted-foreground">مقام خود را انتخاب کنید؛ فیلدهای مرتبط با نقش شما نمایش داده می‌شود.</p>
          </div>

          {profile?.status === 'pending_verification' && (
            <Alert className="mb-6 border-warning/20 bg-warning/10">
              <Clock className="h-4 w-4 text-warning" />
              <AlertDescription className="text-warning">حساب شما در انتظار تأیید است. می‌توانید معلومات را اصلاح و دوباره ارسال کنید.</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="space-y-6">
              {draftSaveState !== 'loading' && (
                <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
                  {draftSaveState === 'saving' ? 'در حال ذخیره پیش‌نویس…'
                    : draftSaveState === 'saved' && hadDraft ? 'پیش‌نویس قبلی بازیابی شد'
                      : draftSaveState === 'fallback' ? 'پیش‌نویس روی مرورگر ذخیره شد'
                        : draftSaveState === 'error' ? 'ذخیره پیش‌نویس ناموفق بود' : null}
                </p>
              )}
              {Object.keys(errors).length > 0 && <FormErrorSummary errors={errors} />}

              <Card className="border-border/70 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary" />معلومات اصلی</CardTitle>
                  <CardDescription>این معلومات هویت حساب شما را تشکیل می‌دهد.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-5 sm:grid-cols-2">
                  <FormFieldWrapper label="نام مکمل" required error={touched.full_name ? errors.full_name : undefined}>
                    <Input id="full_name" value={formData.full_name} onChange={(event) => updateField('full_name', event.target.value)} placeholder="نام و تخلص" autoComplete="name" disabled={isLoading} />
                  </FormFieldWrapper>
                  <FormFieldWrapper label="ایمیل" hint="از حساب ورود شما گرفته شده است">
                    <Input value={user.email || ''} dir="ltr" readOnly disabled className="bg-muted" />
                  </FormFieldWrapper>
                  <FormFieldWrapper label="شماره تلفن" required error={touched.phone_number ? errors.phone_number : undefined}>
                    <Input id="phone_number" type="tel" value={formData.phone_number} onChange={(event) => updateField('phone_number', event.target.value)} placeholder="+93 700 000 000" autoComplete="tel" dir="ltr" disabled={isLoading} />
                  </FormFieldWrapper>
                  <FormFieldWrapper label="مقام" required error={touched.role ? errors.role : undefined}>
                    <select id="role" value={formData.role} onChange={(event) => handleRoleChange(event.target.value)} disabled={isLoading} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">انتخاب مقام</option>
                      {ONBOARDING_ROLE_OPTIONS.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                    </select>
                  </FormFieldWrapper>
                </CardContent>
              </Card>

              {formData.role && (
                <>
                  {requiresProvince(formData.role) && (
                    <Card className="border-border/70 shadow-sm">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" />موقعیت اداری</CardTitle>
                        <CardDescription>ولایت، ولسوالی و مکتب خود را از فهرست رسمی انتخاب کنید.</CardDescription>
                      </CardHeader>
                      <CardContent className="grid gap-5 sm:grid-cols-2">
                        <FormFieldWrapper label="ولایت" required error={touched.province ? errors.province : undefined}>
                          <select value={formData.selected_province_id || ''} onChange={(event) => handleProvinceChange(event.target.value)} disabled={isLoading} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                            <option value="">انتخاب ولایت</option>
                            {masterProvinces.map((province) => <option key={province.id} value={province.id}>{province.name}</option>)}
                          </select>
                        </FormFieldWrapper>
                        {requiresDistrict(formData.role) && (
                          <FormFieldWrapper label="ولسوالی" required error={touched.district ? errors.district : undefined}>
                            <select value={formData.selected_district_id || ''} onChange={(event) => handleDistrictChange(event.target.value)} disabled={isLoading || !formData.selected_province_id} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50">
                              <option value="">انتخاب ولسوالی</option>
                              {masterDistricts.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}
                            </select>
                          </FormFieldWrapper>
                        )}
                        {requiresSchool(formData.role) && (
                          <div className="sm:col-span-2">
                            <FormFieldWrapper label="مکتب" required error={touched.school_name ? errors.school_name : undefined} hint="نام مکتب را تایپ کنید؛ سپس گزینه درست را انتخاب کنید.">
                              <Input value={schoolSearch || formData.school_name} onChange={(event) => {
                                setSchoolSearch(event.target.value);
                                setFormData((current) => ({ ...current, selected_school_id: null, school_name: '' }));
                              }} placeholder="جستجوی نام مکتب" disabled={isLoading} />
                              {(schoolSearch || formData.school_name) && !formData.selected_school_id && (
                                <div className="mt-2 max-h-44 overflow-y-auto rounded-md border border-border bg-card shadow-sm">
                                  {schoolsLoading && <p className="px-3 py-3 text-sm text-muted-foreground">در حال بارگذاری فهرست مکاتب…</p>}
                                  {filteredSchools.map((school) => (
                                    <button key={school.id} type="button" onClick={() => selectSchool(school)} className="flex w-full items-center gap-2 border-b border-border px-3 py-2 text-right text-sm last:border-0 hover:bg-muted">
                                      <Building2 className="h-4 w-4 text-primary" />
                                      <span>
                                        <strong>{school.name}</strong>
                                        <small className="block text-muted-foreground">
                                          {school.district} — {school.province}
                                          {school.is_active === false ? ' · در انتظار فعال‌سازی' : ''}
                                        </small>
                                      </span>
                                    </button>
                                  ))}
                                  {!schoolsLoading && filteredSchools.length === 0 && <p className="px-3 py-3 text-sm text-muted-foreground">مکتب مطابق پیدا نشد.</p>}
                                  {schoolsError && <p className="px-3 py-3 text-sm text-destructive">فهرست مکاتب بارگیری نشد. دوباره تلاش کنید.</p>}
                                </div>
                              )}
                            </FormFieldWrapper>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  <Card className="border-border/70 shadow-sm">
                    <CardHeader>
                      <CardTitle>{selectedRole?.label}</CardTitle>
                      <CardDescription>{selectedRole?.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-5 sm:grid-cols-2">
                      {selectedRole?.fields.map((field) => (
                        <FormFieldWrapper key={field.name} label={field.label} required={field.required} error={touched[field.name] ? errors[field.name] : undefined}>
                          {field.type === 'select' ? (
                            <select
                              value={formData.role_fields[field.name] || ''}
                              onChange={(event) => {
                                setFormData((current) => ({ ...current, role_fields: { ...current.role_fields, [field.name]: event.target.value } }));
                                setTouched((current) => ({ ...current, [field.name]: true }));
                              }}
                              disabled={isLoading}
                              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                            >
                              <option value="">انتخاب کنید</option>
                              {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
                            </select>
                          ) : (
                            <Input
                              value={formData.role_fields[field.name] || ''}
                              onChange={(event) => {
                                setFormData((current) => ({ ...current, role_fields: { ...current.role_fields, [field.name]: event.target.value } }));
                                setTouched((current) => ({ ...current, [field.name]: true }));
                              }}
                              placeholder={field.placeholder}
                              disabled={isLoading}
                            />
                          )}
                        </FormFieldWrapper>
                      ))}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>

            <aside className="lg:sticky lg:top-6 lg:self-start">
              <Card className="border-border/70 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">خلاصه پروفایل</CardTitle>
                  <CardDescription>قبل از ارسال معلومات را مرور کنید.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <SummaryItem label="نام" value={formData.full_name} />
                  <SummaryItem label="مقام" value={selectedRole?.label} />
                  <SummaryItem label="ولایت" value={formData.province} />
                  {requiresDistrict(formData.role || 'student') && <SummaryItem label="ولسوالی" value={formData.district} />}
                  {requiresSchool(formData.role || 'student') && <SummaryItem label="مکتب" value={formData.school_name} />}
                  {formData.role && (
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-primary">
                      <p className="flex items-center gap-2 font-medium"><Clock className="h-4 w-4" />مرحله تأیید</p>
                      <p className="mt-1 text-xs text-muted-foreground">حساب شما برای تأیید نزد {getApproverLabel(formData.role)} ارسال می‌شود.</p>
                    </div>
                  )}
                  <Button type="submit" disabled={isLoading || !formData.role} className="w-full">
                    {isLoading ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="ml-2 h-4 w-4" />}
                    {isEditing ? 'ذخیره و ارسال دوباره' : 'ارسال برای تأیید'}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">با ارسال، معلومات شما برای بررسی رسمی ثبت می‌شود.</p>
                </CardContent>
              </Card>
            </aside>
          </form>
        </div>
      </main>
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border pb-3 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <strong className="max-w-[160px] text-left font-medium">{value || 'تکمیل نشده'}</strong>
    </div>
  );
}
