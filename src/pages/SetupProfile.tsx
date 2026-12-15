import { useDeferredValue, useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  UserRound,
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
  validateSchoolSelection,
  type OnboardingRole,
} from '@/lib/onboardingProfile';
import { getApproverLabel } from '@/lib/testMode';
import { getPostAuthRoute } from '@/lib/authRouting';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FormFieldWrapper } from '@/components/FormFieldError';
import NavigationBackButton from '@/components/NavigationBackButton';

type FormData = {
  full_name: string;
  role: OnboardingRole | '';
  phone_number: string;
  province: string;
  district: string;
  school_name: string;
  school_not_listed: boolean;
  selected_school_id: string | null;
  selected_province_id: string | null;
  selected_district_id: string | null;
  role_fields: Record<string, string>;
};

const selectClassName = 'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60';

export default function SetupProfile() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, profileLoading, role: authRole, roleTier, signOut, refreshProfile } = useAuth();
  const { showErrorMessage, showSuccess } = useErrorToast();
  const isQuickMode = searchParams.get('quickMode') === 'true';
  const isEditing = searchParams.get('edit') === 'true';
  const existingRole = profile?.role || authRole || '';

  const initialFormData: FormData = {
    full_name: isQuickMode ? 'سازنده' : profile?.full_name || '',
    role: isQuickMode ? 'teacher' : isOnboardingRole(existingRole) ? existingRole : '',
    phone_number: isQuickMode ? '+93 700 000 000' : profile?.phone_number || '',
    province: isQuickMode ? 'کابل' : profile?.province || '',
    district: isQuickMode ? 'ولسوالی تجربه' : profile?.district || '',
    school_name: isQuickMode ? 'مکتب توسعه' : profile?.school_name || profile?.schools?.name || '',
    school_not_listed: Boolean(profile?.profile_answers?.school_addition_request),
    selected_school_id: isQuickMode ? null : profile?.school_id || null,
    selected_province_id: isQuickMode ? null : profile?.province_id || null,
    selected_district_id: isQuickMode ? null : profile?.district_id || null,
    role_fields: isQuickMode ? { subject: 'ریاضی', experience: '۴ تا ۷ سال' } : profile?.profile_answers || {},
  };

  const [formData, setFormData, clearDraft, hadDraft, draftSaveState] = useDraft(
    `setup-profile:${user?.id ?? 'guest'}`,
    initialFormData,
  );
  const [schoolMenuOpen, setSchoolMenuOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [queuedSubmission, setQueuedSubmission] = useState<QueuedSubmissionResult | null>(null);
  const submissionStatus = useOfflineSubmissionStatus(queuedSubmission);
  const deferredSchoolSearch = useDeferredValue(formData.school_name.trim());

  const selectedRole = formData.role ? ONBOARDING_ROLES[formData.role] : null;
  const isActiveAccount = profile?.status === 'verified' || profile?.status === 'approved';
  const hasCompletedProfile = isActiveAccount || profile?.is_profile_completed === true;
  const completionDestination = isEditing && isActiveAccount ? '/profile' : '/pending-verification';

  const { data: masterProvinces = [] } = useQuery({
    queryKey: ['master-provinces'],
    queryFn: async () => {
      const { data, error } = await supabase.from('provinces').select('id, name, code').order('name');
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

  const schoolLookupEnabled = Boolean(
    user
    && formData.role
    && requiresSchool(formData.role)
    && !formData.selected_school_id
    && !formData.school_not_listed
    && schoolMenuOpen,
  );
  const { data: matchingSchools = [], isError: schoolsError, isLoading: schoolsLoading } = useQuery({
    queryKey: ['onboarding-schools', deferredSchoolSearch],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('search_schools_for_onboarding', {
        _search: deferredSchoolSearch,
        _limit: 25,
      });
      if (error) throw error;
      return data ?? [];
    },
    enabled: schoolLookupEnabled,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!queuedSubmission || submissionStatus !== 'synced') return;
    clearDraft();
    let active = true;
    void refreshProfile().then(() => { if (active) navigate(completionDestination, { replace: true }); });
    return () => { active = false; };
  }, [clearDraft, completionDestination, navigate, queuedSubmission, submissionStatus]);

  useEffect(() => {
    if (!user || profileLoading || isQuickMode || isEditing) return;
    if (hasCompletedProfile) navigate(getPostAuthRoute(profile, roleTier), { replace: true });
  }, [hasCompletedProfile, isEditing, isQuickMode, navigate, profile, profileLoading, roleTier, user]);

  const updateField = (name: keyof Omit<FormData, 'role_fields' | 'school_not_listed'>, value: string | null) => {
    setFormData((current) => ({ ...current, [name]: value }));
    setTouched((current) => ({ ...current, [name]: true }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleRoleChange = (value: string) => {
    if (!isOnboardingRole(value)) return;
    setFormData((current) => ({
      ...current,
      role: value,
      role_fields: {},
      selected_school_id: null,
      school_name: '',
      school_not_listed: false,
    }));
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
      selected_school_id: current.selected_province_id ? null : current.selected_school_id,
    }));
    setErrors((current) => ({ ...current, province: '', district: '' }));
  };

  const handleDistrictChange = (districtId: string) => {
    const district = masterDistricts.find((item) => item.id === districtId);
    setFormData((current) => ({
      ...current,
      selected_district_id: districtId || null,
      district: district?.name || '',
      selected_school_id: current.selected_district_id ? null : current.selected_school_id,
    }));
    setErrors((current) => ({ ...current, district: '' }));
  };

  const selectSchool = (school: typeof matchingSchools[number]) => {
    setFormData((current) => ({
      ...current,
      selected_school_id: school.id,
      school_name: school.name,
      school_not_listed: false,
      selected_province_id: school.province_id || current.selected_province_id,
      province: school.province || current.province,
      selected_district_id: school.district_id || current.selected_district_id,
      district: school.district || current.district,
    }));
    setSchoolMenuOpen(false);
    setErrors((current) => ({ ...current, school_name: '', province: '', district: '' }));
  };

  const validateForm = (): boolean => {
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
      if (requiresSchool(formData.role)) {
        const schoolError = validateSchoolSelection(
          formData.selected_school_id,
          formData.school_name,
          formData.school_not_listed,
        );
        if (schoolError) nextErrors.school_name = schoolError;
      }
    }

    setErrors(nextErrors);
    setTouched(Object.fromEntries(Object.keys(nextErrors).map((key) => [key, true])));
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !formData.role || !validateForm()) {
      showErrorMessage('لطفاً معلومات ضروری را تکمیل کنید.', 'بررسی فورم');
      return;
    }

    setIsLoading(true);
    try {
      const roleAnswers = { ...formData.role_fields };
      if (!formData.school_not_listed) delete roleAnswers.school_addition_request;

      const queued = await queueSubmissionForSync({
        userId: user.id,
        kind: 'profile',
        payload: {
          _full_name: formData.full_name.trim(),
          _phone_number: formData.phone_number.trim(),
          _role: formData.role,
          _province_id: requiresProvince(formData.role) ? formData.selected_province_id : null,
          _district_id: requiresDistrict(formData.role) ? formData.selected_district_id : null,
          _school_id: requiresSchool(formData.role) ? formData.selected_school_id : null,
          _school_name: requiresSchool(formData.role) ? formData.school_name.trim() : null,
          _profile_answers: roleAnswers,
          _school_not_listed: formData.school_not_listed,
        },
      });

      if (queued.status !== 'synced') {
        setQueuedSubmission(queued);
        if (queued.status === 'failed') {
          showErrorMessage('معلومات روی این دستگاه محفوظ است، اما ارسال ناموفق بود.', 'ارسال ناموفق');
        } else {
          showSuccess('معلومات ذخیره شد و پس از اتصال ارسال می‌شود.', 'ذخیره آفلاین');
        }
        return;
      }

      clearDraft();
      await refreshProfile();
      showSuccess(
        isActiveAccount ? 'تغییرات پروفایل ذخیره شد.' : `پروفایل شما ذخیره شد. منتظر تأیید ${getApproverLabel(formData.role)} باشید.`,
        'موفقیت',
      );
      window.setTimeout(() => navigate(completionDestination, { replace: true }), 500);
    } catch (error) {
      console.error('Profile setup failed:', error);
      showErrorMessage('پروفایل ذخیره نشد. لطفاً دوباره تلاش کنید.', 'خطا در ذخیره');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!profileLoading && !isQuickMode && !isEditing && hasCompletedProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center" dir="rtl">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="در حال انتقال" />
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
        <Button variant="ghost" size="sm" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          خروج از حساب
        </Button>
      </div>
    </header>
  );

  if (queuedSubmission) {
    return (
      <div className="min-h-screen bg-background">
        {pageHeader}
        <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
          <Card className="w-full max-w-lg" variant="elevated">
            <CardContent className="space-y-4 pt-6 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-primary" />
              <h1 className="text-xl font-semibold">
                {submissionStatus === 'failed' ? 'ارسال پروفایل ناموفق بود' : 'پروفایل ذخیره شد'}
              </h1>
              <Alert>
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

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {pageHeader}
      <main className="container mx-auto px-4 py-8 sm:px-6 lg:py-12">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              ثبت هویت برای بررسی رسمی
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {isEditing ? 'ویرایش پروفایل' : 'تکمیل معلومات حساب'}
            </h1>
            <p className="mt-3 leading-7 text-muted-foreground">
              فقط معلومات مرتبط با مقام شما نمایش داده می‌شود. پیش‌نویس به‌صورت خودکار روی همین دستگاه ذخیره می‌شود.
            </p>
          </div>

          {profile?.status === 'pending_verification' && profile.is_profile_completed && (
            <Alert className="mb-6 border-warning/20 bg-warning/10">
              <Clock className="h-4 w-4 text-warning" />
              <AlertDescription>حساب شما در انتظار تأیید است. برای اصلاح معلومات، از صفحه پروفایل وارد شوید.</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="min-h-5 text-sm text-muted-foreground" role="status" aria-live="polite">
              {draftSaveState === 'saving' ? 'در حال ذخیره پیش‌نویس…'
                : draftSaveState === 'saved' && hadDraft ? 'پیش‌نویس شما ذخیره و بازیابی شد'
                  : draftSaveState === 'fallback' ? 'پیش‌نویس روی مرورگر ذخیره شد'
                    : draftSaveState === 'error' ? 'ذخیره پیش‌نویس ناموفق بود' : null}
            </div>

            {Object.keys(errors).length > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <p className="mb-2 font-medium">لطفاً این موارد را بررسی کنید:</p>
                  <ul className="list-inside space-y-1">
                    {[...new Set(Object.values(errors).filter(Boolean))].map((error) => <li key={error}>{error}</li>)}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <Card variant="elevated">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg"><UserRound className="h-5 w-5 text-primary" />معلومات شما</CardTitle>
                <CardDescription>نام، تماس و مقام شما برای بررسی حساب استفاده می‌شود.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                <FormFieldWrapper name="full_name" label="نام مکمل" required error={errors.full_name} touched={touched.full_name}>
                  <Input id="full_name" value={formData.full_name} onChange={(event) => updateField('full_name', event.target.value)} placeholder="نام و تخلص" autoComplete="name" disabled={isLoading} />
                </FormFieldWrapper>
                <FormFieldWrapper name="phone_number" label="شماره تلفن" required error={errors.phone_number} touched={touched.phone_number}>
                  <Input id="phone_number" type="tel" value={formData.phone_number} onChange={(event) => updateField('phone_number', event.target.value)} placeholder="+93 700 000 000" autoComplete="tel" dir="ltr" disabled={isLoading} />
                </FormFieldWrapper>
                <FormFieldWrapper name="role" label="مقام" required error={errors.role} touched={touched.role} hint={isActiveAccount ? 'مقام حساب فعال تغییر نمی‌کند.' : undefined}>
                  <select id="role" value={formData.role} onChange={(event) => handleRoleChange(event.target.value)} disabled={isLoading || (isActiveAccount && Boolean(formData.role))} className={selectClassName}>
                    <option value="">انتخاب مقام</option>
                    {ONBOARDING_ROLE_OPTIONS.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                  </select>
                </FormFieldWrapper>
                <FormFieldWrapper name="email" label="ایمیل" hint="از حساب ورود شما گرفته شده است">
                  <Input id="email" value={user.email || ''} dir="ltr" readOnly disabled className="bg-muted" />
                </FormFieldWrapper>
              </CardContent>
            </Card>

            {formData.role && requiresSchool(formData.role) && (
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg"><Building2 className="h-5 w-5 text-primary" />مکتب شما</CardTitle>
                  <CardDescription>نام یا کود مکتب را جستجو کنید. با انتخاب مکتب، ولایت و ولسوالی هم تکمیل می‌شود.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {formData.selected_school_id ? (
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                        <div>
                          <p className="font-medium">{formData.school_name}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{formData.district}، {formData.province}</p>
                        </div>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => {
                        setFormData((current) => ({ ...current, selected_school_id: null }));
                        setSchoolMenuOpen(true);
                      }}>تغییر</Button>
                    </div>
                  ) : (
                    <FormFieldWrapper name="school_name" label={formData.school_not_listed ? 'نام مکتب درخواستی' : 'جستجوی مکتب'} required error={errors.school_name} touched={touched.school_name} hint={formData.school_not_listed ? 'این نام همراه حساب شما برای مسئولان ارسال می‌شود تا مکتب ثبت شود.' : 'برای دیدن نتایج، نام یا کود مکتب را بنویسید.'}>
                      <div className="relative">
                        <Search className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="school_name"
                          value={formData.school_name}
                          onChange={(event) => {
                            setFormData((current) => ({ ...current, school_name: event.target.value, selected_school_id: null }));
                            if (!formData.school_not_listed) setSchoolMenuOpen(true);
                            setErrors((current) => ({ ...current, school_name: '' }));
                          }}
                          onFocus={() => { if (!formData.school_not_listed) setSchoolMenuOpen(true); }}
                          onKeyDown={(event) => { if (event.key === 'Escape') setSchoolMenuOpen(false); }}
                          placeholder={formData.school_not_listed ? 'نام کامل مکتب' : 'مثلاً لیسه عالی…'}
                          disabled={isLoading}
                          className="pr-10"
                          autoComplete="off"
                          aria-expanded={schoolMenuOpen}
                          aria-controls="school-results"
                        />
                      </div>
                    </FormFieldWrapper>
                  )}

                  {schoolMenuOpen && !formData.selected_school_id && !formData.school_not_listed && (
                    <div id="school-results" className="max-h-64 overflow-y-auto rounded-lg border border-border bg-card shadow-sm">
                      {schoolsLoading && <p className="px-4 py-4 text-sm text-muted-foreground">در حال جستجوی مکاتب…</p>}
                      {matchingSchools.map((school) => (
                        <button key={school.id} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => selectSchool(school)} className="flex w-full items-start gap-3 border-b border-border px-4 py-3 text-right last:border-0 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                          <span>
                            <strong className="font-medium">{school.name}</strong>
                            <small className="mt-1 block text-muted-foreground">{school.district || 'ولسوالی نامشخص'}، {school.province || 'ولایت نامشخص'}{school.code ? ` · ${school.code}` : ''}</small>
                          </span>
                        </button>
                      ))}
                      {!schoolsLoading && !schoolsError && matchingSchools.length === 0 && (
                        <p className="px-4 py-4 text-sm text-muted-foreground">مکتبی با این نام پیدا نشد. می‌توانید درخواست ثبت آن را بدهید.</p>
                      )}
                      {schoolsError && <p className="px-4 py-4 text-sm text-destructive">فهرست مکاتب بارگیری نشد. اتصال را بررسی و دوباره تلاش کنید.</p>}
                    </div>
                  )}

                  {!formData.selected_school_id && (
                    <Button type="button" variant={formData.school_not_listed ? 'secondary' : 'link'} className="h-auto px-2 py-1" onClick={() => {
                      setFormData((current) => ({
                        ...current,
                        school_not_listed: !current.school_not_listed,
                        school_name: current.school_not_listed ? '' : current.school_name,
                        selected_school_id: null,
                      }));
                      setSchoolMenuOpen(false);
                      setErrors((current) => ({ ...current, school_name: '' }));
                    }}>
                      {formData.school_not_listed ? 'بازگشت به جستجوی مکاتب' : 'مکتب من در فهرست نیست'}
                    </Button>
                  )}

                  {formData.school_not_listed && (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>ثبت این درخواست شما را متوقف نمی‌کند. مسئولان مکتب را بررسی و به حساب شما وصل می‌کنند.</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            )}

            {formData.role && requiresProvince(formData.role) && (
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg"><MapPin className="h-5 w-5 text-primary" />موقعیت اداری</CardTitle>
                  <CardDescription>{formData.selected_school_id && formData.selected_province_id && formData.selected_district_id ? 'موقعیت از مکتب انتخاب‌شده گرفته شده است.' : 'ولایت و ولسوالی مربوط به وظیفه یا مکتب خود را انتخاب کنید.'}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-5 sm:grid-cols-2">
                  <FormFieldWrapper name="province" label="ولایت" required error={errors.province} touched={touched.province}>
                    <select id="province" value={formData.selected_province_id || ''} onChange={(event) => handleProvinceChange(event.target.value)} disabled={isLoading || Boolean(formData.selected_school_id && formData.selected_province_id)} className={selectClassName}>
                      <option value="">انتخاب ولایت</option>
                      {masterProvinces.map((province) => <option key={province.id} value={province.id}>{province.name}</option>)}
                    </select>
                  </FormFieldWrapper>
                  {requiresDistrict(formData.role) && (
                    <FormFieldWrapper name="district" label="ولسوالی" required error={errors.district} touched={touched.district}>
                      <select id="district" value={formData.selected_district_id || ''} onChange={(event) => handleDistrictChange(event.target.value)} disabled={isLoading || Boolean(formData.selected_school_id && formData.selected_district_id) || !formData.selected_province_id} className={selectClassName}>
                        <option value="">انتخاب ولسوالی</option>
                        {masterDistricts.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}
                      </select>
                    </FormFieldWrapper>
                  )}
                </CardContent>
              </Card>
            )}

            {formData.role && selectedRole && (
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle className="text-lg">{selectedRole.label}</CardTitle>
                  <CardDescription>{selectedRole.description}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-5 sm:grid-cols-2">
                  {selectedRole.fields.map((field) => (
                    <FormFieldWrapper key={field.name} name={field.name} label={field.label} required={field.required} error={errors[field.name]} touched={touched[field.name]}>
                      {field.type === 'select' ? (
                        <select id={field.name} value={formData.role_fields[field.name] || ''} onChange={(event) => {
                          setFormData((current) => ({ ...current, role_fields: { ...current.role_fields, [field.name]: event.target.value } }));
                          setTouched((current) => ({ ...current, [field.name]: true }));
                          setErrors((current) => ({ ...current, [field.name]: '' }));
                        }} disabled={isLoading} className={selectClassName}>
                          <option value="">انتخاب کنید</option>
                          {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                      ) : (
                        <Input id={field.name} value={formData.role_fields[field.name] || ''} onChange={(event) => {
                          setFormData((current) => ({ ...current, role_fields: { ...current.role_fields, [field.name]: event.target.value } }));
                          setTouched((current) => ({ ...current, [field.name]: true }));
                          setErrors((current) => ({ ...current, [field.name]: '' }));
                        }} placeholder={field.placeholder} disabled={isLoading} />
                      )}
                    </FormFieldWrapper>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card className="border-primary/15 bg-primary/5">
              <CardContent className="space-y-4 p-5">
                {!isActiveAccount && formData.role && (
                  <p className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    پس از ذخیره، حساب برای تأیید نزد {getApproverLabel(formData.role)} ارسال می‌شود.
                  </p>
                )}
                <Button type="submit" size="lg" disabled={isLoading || !formData.role} className="w-full">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {isLoading ? 'در حال ذخیره…' : isActiveAccount ? 'ذخیره تغییرات' : 'ذخیره و ارسال برای تأیید'}
                </Button>
              </CardContent>
            </Card>
          </form>
        </div>
      </main>
    </div>
  );
}
