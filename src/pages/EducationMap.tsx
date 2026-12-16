import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, CheckCircle2, Info, Map, RotateCcw, School, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLocalization } from '@/contexts/LocalizationContext';
import { useEducationMapRollup } from '@/hooks/useEducationMapRollup';
import { getEducationMapRootScope, type EducationMapScope } from '@/lib/educationMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

type CoverageFilter = 'all' | 'with-data' | 'without-data';

interface ExplorerStep {
  scope: EducationMapScope;
  title: string;
}

export default function EducationMapPage() {
  const { profile, roleTier, isDemoMode } = useAuth();
  const { language } = useLocalization();
  const isEnglish = language === 'en';
  const numberFormat = new Intl.NumberFormat(isEnglish ? 'en-US' : 'fa-AF');
  const rootScope = useMemo(
    () => getEducationMapRootScope(roleTier, profile),
    [roleTier, profile?.district, profile?.district_id, profile?.province, profile?.province_id],
  );
  const rootTitle = roleTier === 'ministry'
    ? (isEnglish ? 'Afghanistan' : 'افغانستان')
    : roleTier === 'province'
      ? profile?.province || (isEnglish ? 'Your province' : 'ولایت شما')
      : roleTier === 'district'
        ? profile?.district || (isEnglish ? 'Your district' : 'ولسوالی شما')
        : profile?.schools?.name || profile?.school_name || (isEnglish ? 'Your school' : 'مکتب شما');
  const [steps, setSteps] = useState<ExplorerStep[]>(
    () => rootScope ? [{ scope: rootScope, title: rootTitle }] : [],
  );
  const [search, setSearch] = useState('');
  const [coverageFilter, setCoverageFilter] = useState<CoverageFilter>('all');
  const [academicYear, setAcademicYear] = useState('');

  useEffect(() => {
    setSteps(rootScope ? [{ scope: rootScope, title: rootTitle }] : []);
    setSearch('');
    setCoverageFilter('all');
    setAcademicYear('');
  }, [rootScope, rootTitle]);

  const currentStep = steps[steps.length - 1];
  const fallbackScope: EducationMapScope = { level: 'ministry', province: null, district: null };
  const query = useEducationMapRollup(
    currentStep?.scope ?? fallbackScope,
    { academicYear: academicYear || null, enabled: Boolean(currentStep) && !isDemoMode },
  );
  useEffect(() => {
    if (academicYear && query.data && !query.data.years.includes(academicYear)) {
      setAcademicYear('');
    }
  }, [academicYear, query.data]);
  const summary = query.data?.summary;
  const coverageRate = summary && summary.totalSchools > 0
    ? Math.round((summary.reportingSchools / summary.totalSchools) * 100)
    : null;

  const groups = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return (query.data?.groups ?? []).filter((group) => {
      const matchesSearch = !normalizedSearch || group.label.toLocaleLowerCase().includes(normalizedSearch);
      const hasData = group.reportingSchools > 0;
      return matchesSearch
        && (coverageFilter === 'all'
          || (coverageFilter === 'with-data' && hasData)
          || (coverageFilter === 'without-data' && !hasData));
    }).sort((a, b) => {
      const aCoverage = a.totalSchools > 0 ? a.reportingSchools / a.totalSchools : 0;
      const bCoverage = b.totalSchools > 0 ? b.reportingSchools / b.totalSchools : 0;
      return bCoverage - aCoverage || b.totalSchools - a.totalSchools || a.label.localeCompare(b.label);
    });
  }, [coverageFilter, query.data?.groups, search]);

  const drillInto = (groupId: string, title: string) => {
    if (!currentStep) return;
    let scope: EducationMapScope | null = null;
    if (currentStep.scope.level === 'ministry') {
      scope = { level: 'province', province: groupId, district: null };
    } else if (currentStep.scope.level === 'province') {
      scope = {
        level: 'district',
        province: currentStep.scope.province,
        district: groupId,
      };
    }
    if (scope) {
      setSteps((current) => [...current, { scope, title }]);
      setSearch('');
      setCoverageFilter('all');
    }
  };

  const title = currentStep?.title ?? (roleTier === 'school'
    ? rootTitle
    : (isEnglish ? 'Geographic explorer' : 'کاوشگر جغرافیایی'));
  const levelLabel = currentStep?.scope.level === 'ministry'
    ? (isEnglish ? 'Province' : 'ولایت')
    : currentStep?.scope.level === 'province'
      ? (isEnglish ? 'District' : 'ولسوالی')
      : (isEnglish ? 'School' : 'مکتب');

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <header className="relative isolate overflow-hidden rounded-3xl bg-[hsl(var(--hero-scrim))] p-5 text-[hsl(var(--hero-foreground))] shadow-elegant sm:p-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-70" aria-hidden="true">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: 'radial-gradient(circle at 82% 18%, hsl(var(--primary-glow) / 0.2), transparent 38%)',
            }}
          />
          <svg viewBox="0 0 900 360" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
            <g fill="none" stroke="hsl(var(--primary-glow) / 0.2)" strokeWidth="1.2">
              <path d="M470 48c84-62 202-48 257 4 62 58 26 114 87 149 42 24 72 67 34 107-39 42-134 18-174 62-46 50-140 34-181-10-47-51-115-44-142-92-31-55 48-97 39-147-6-31 34-53 80-73Z" />
              <path d="M499 73c68-49 163-39 207 4 50 46 21 91 70 119 35 20 57 53 27 85-31 34-108 14-140 49-37 40-112 28-145-8-38-41-92-35-114-74-25-44 39-77 31-117-5-25 28-42 64-58Z" />
              <path d="M529 98c52-37 124-30 157 3 38 35 16 69 53 90 26 15 43 40 20 64-23 26-82 11-106 37-28 31-85 21-110-6-29-31-70-27-86-56-19-33 30-58 24-88-4-19 21-32 48-44Z" />
              <path d="M559 122c36-26 86-21 108 2 26 24 11 47 36 61 18 10 29 27 14 43-16 17-56 8-73 25-19 21-58 15-75-4-20-21-48-18-59-38-13-22 20-40 16-60-3-13 14-22 33-29Z" />
              <path d="M120 32c45 26 25 58 67 75 33 14 45 45 21 68-25 24-64 9-81 36-19 31 16 52-13 79-31 29-78 3-83-29-5-34 25-57 8-86-15-26-49-33-46-65 3-33 38-41 64-31 21 8 38 21 63 22Z" />
            </g>
            <circle cx="734" cy="114" r="3" fill="hsl(var(--primary-glow))" />
            <circle cx="674" cy="250" r="2" fill="hsl(var(--primary-glow))" />
            <circle cx="192" cy="164" r="2.5" fill="hsl(var(--primary-glow))" />
          </svg>
        </div>
        <div className="relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)] lg:items-center">
          <div className="space-y-4">
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-[hsl(var(--hero-foreground))]">
              <Map className="me-1.5 h-3.5 w-3.5" />
              {roleTier === 'ministry'
                ? (isEnglish ? 'National intelligence' : 'نمای ملی')
                : roleTier === 'province'
                  ? (isEnglish ? 'Provincial intelligence' : 'نمای ولایتی')
                  : roleTier === 'district'
                    ? (isEnglish ? 'District intelligence' : 'نمای ولسوالی')
                    : (isEnglish ? 'School profile' : 'پروفایل مکتب')}
            </Badge>
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold leading-tight tracking-tight text-[hsl(var(--hero-foreground))] sm:text-4xl">
                {roleTier === 'school'
                  ? (isEnglish ? 'Your school, at a glance' : 'نمای کلی مکتب شما')
                  : (isEnglish ? 'Afghanistan education explorer' : 'کاوشگر معارف افغانستان')}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-[hsl(var(--hero-foreground))] opacity-75 sm:text-base">
                {isEnglish
                  ? 'A trusted view of active schools and approved academic reporting in your authorized scope.'
                  : 'نمایی قابل‌اعتماد از مکاتب فعال و آمار تحصیلی تأییدشده در حوزه دسترسی شما.'}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-sm">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              <span className="opacity-75">{isEnglish ? 'Current scope' : 'حوزه فعلی'}:</span>
              <span className="font-semibold">{title}</span>
            </div>
          </div>

          {roleTier !== 'school' && (
            <div className="rounded-2xl border border-[hsl(var(--hero-foreground)/0.16)] bg-[hsl(var(--hero-foreground)/0.05)] p-5 backdrop-blur-sm">
              <div className="flex items-end justify-between gap-5">
                <div>
                  <p className="text-sm opacity-75">{isEnglish ? 'Active schools' : 'مکاتب فعال'}</p>
                  {query.isPending ? (
                    <Skeleton className="mt-2 h-10 w-32 bg-[hsl(var(--hero-foreground)/0.12)]" />
                  ) : (
                    <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight">
                      {summary ? numberFormat.format(summary.totalSchools) : '—'}
                    </p>
                  )}
                  <p className="mt-1 text-xs opacity-70">
                    {isEnglish ? 'in the selected administrative scope' : 'در حوزه اداری انتخاب‌شده'}
                  </p>
                </div>
                <div
                  className="relative grid h-24 w-24 shrink-0 place-items-center rounded-full"
                  style={{
                    background: `conic-gradient(hsl(var(--success)) ${coverageRate ?? 0}%, hsl(var(--hero-foreground) / 0.14) 0)`,
                  }}
                  role="img"
                  aria-label={isEnglish
                    ? `Approved statistics coverage: ${coverageRate === null ? 'unavailable' : `${coverageRate}%`}`
                    : `پوشش آمار تأییدشده: ${coverageRate === null ? 'در دسترس نیست' : `${coverageRate}٪`}`}
                >
                  <span className="absolute inset-1.5 rounded-full bg-[hsl(var(--hero-scrim))]" />
                  <span className="relative text-center">
                    <span className="block text-xl font-bold tabular-nums">
                      {coverageRate === null ? '—' : `${numberFormat.format(coverageRate)}${isEnglish ? '%' : '٪'}`}
                    </span>
                    <span className="mt-0.5 block text-[10px] opacity-70">
                      {isEnglish ? 'with approved data' : 'دارای آمار تأییدشده'}
                    </span>
                  </span>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[hsl(var(--hero-foreground)/0.14)] pt-3 text-xs">
                <span className="opacity-75">{isEnglish ? 'Approved statistics' : 'آمار تأییدشده'}</span>
                <span className="font-semibold tabular-nums">
                  {summary
                    ? `${numberFormat.format(summary.reportingSchools)} / ${numberFormat.format(summary.totalSchools)}`
                    : '—'}
                </span>
              </div>
            </div>
          )}
        </div>
      </header>

      {roleTier !== 'school' && (
        <Card className="border-primary/15 bg-primary/[0.035]">
          <CardContent className="flex items-start gap-3 p-4 sm:p-5">
            <span className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
              <Info className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm leading-6 text-muted-foreground">
                {isEnglish
                  ? 'Statistics and administrative IDs are available, but geographic boundaries are not yet matched to registered regions. For accuracy, explore the verified directory for now.'
                  : 'داده‌های آماری و شناسه‌های اداری در دسترس هستند، اما مرزهای جغرافیایی هنوز به‌طور کامل با اطلاعات ثبت‌شده تطبیق نشده‌اند. برای اطمینان از دقت اطلاعات، فعلاً از نمای فهرستی استفاده می‌شود.'}
              </p>
              <details className="group pt-2">
                <summary className="w-fit cursor-pointer text-xs font-medium text-primary underline-offset-4 hover:underline">
                  {isEnglish ? 'Boundary dataset details' : 'جزئیات داده‌های مرزی'}
                </summary>
                <div className="mt-2 space-y-2 border-s-2 border-primary/20 ps-3 text-xs leading-5 text-muted-foreground">
                  <p>
                    {isEnglish
                      ? 'The current candidate is OCHA HDX COD-AB v01, reviewed 30 September 2026: 34 provinces and 457 district features. It includes P-codes and uses CC BY-IGO. Of the district boundaries, 430 are official ARAZI boundaries; 27 temporary boundaries were digitized from GSIA population-estimate maps and may be inaccurate. No crosswalk to SchoolBridge UUIDs has been verified.'
                      : 'گزینه فعلی، مجموعه OCHA HDX COD-AB نسخه ۰۱ است که در ۳۰ سپتامبر ۲۰۲۶ بازبینی شده و ۳۴ ولایت و ۴۵۷ ویژگی ولسوالی دارد. این مجموعه کدهای P و مجوز CC BY-IGO دارد. از مرزهای ولسوالی، ۴۳۰ مرز رسمی از ARAZI است؛ ۲۷ مرز موقت از نقشه‌های برآورد جمعیت GSIA ترسیم شده و ممکن است دقیق نباشد. تطبیق آن با شناسه‌های SchoolBridge تأیید نشده است.'}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <a href="https://data.humdata.org/dataset/4c303d7b-8eae-4a5a-a3aa-b2331fa39d74" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                      {isEnglish ? 'OCHA HDX dataset' : 'مجموعه داده OCHA در HDX'}
                    </a>
                    <a href="https://www.geoboundaries.org/api/current/gbOpen/AFG/ADM1/" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                      {isEnglish ? 'Older geoBoundaries province metadata' : 'فراداده قدیمی مرز ولایات'}
                    </a>
                    <a href="https://www.geoboundaries.org/api/current/gbOpen/AFG/ADM2/" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                      {isEnglish ? 'Older geoBoundaries district metadata' : 'فراداده قدیمی مرز ولسوالی‌ها'}
                    </a>
                  </div>
                  <p>
                    {isEnglish
                      ? 'The current rollup includes active schools only and reports approved academic statistics; it does not identify pending submissions or overdue reporting.'
                      : 'آمار فعلی تنها مکاتب فعال و آمار تحصیلی تأییدشده را دربر می‌گیرد؛ ارسال‌های در انتظار یا گزارش‌های به‌تعویق‌افتاده را مشخص نمی‌کند.'}
                  </p>
                </div>
              </details>
            </div>
          </CardContent>
        </Card>
      )}

      {roleTier === 'school' ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <School className="h-5 w-5 text-primary" aria-hidden="true" />
              {isEnglish ? 'Your school' : 'مکتب شما'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {profile?.schools || profile?.school_name ? (
              <>
                <p className="text-xl font-semibold">
                  {profile.schools?.name || profile.school_name}
                </p>
                <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                  {(profile.schools?.province || profile.province) && (
                    <span>{profile.schools?.province || profile.province}</span>
                  )}
                  {(profile.schools?.district || profile.district) && (
                    <span>{profile.schools?.district || profile.district}</span>
                  )}
                  {profile.schools?.code && <span>{profile.schools.code}</span>}
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  {isEnglish
                    ? 'Your account shows only its assigned school. No coordinates are stored, so no map pin is displayed.'
                    : 'حساب شما تنها مکتب تعیین‌شده برای خود را نشان می‌دهد. مختصات ثبت نشده است، بنابراین نشانگر نقشه نمایش داده نمی‌شود.'}
                </p>
              </>
            ) : (
              <p role="alert" className="text-sm text-muted-foreground">
                {isEnglish
                  ? 'No school is linked to your profile yet. Contact your administrator.'
                  : 'هنوز مکتبی به پروفایل شما پیوند نشده است. با مدیر خود تماس بگیرید.'}
              </p>
            )}
          </CardContent>
        </Card>
      ) : !currentStep ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {isDemoMode
            ? (isEnglish ? 'The geographic explorer requires a verified account.' : 'کاوشگر جغرافیایی به حساب تأییدشده نیاز دارد.')
            : (isEnglish ? 'Your administrative scope is missing. Contact an administrator to update your profile.' : 'حوزه اداری شما ثبت نشده است. برای به‌روزرسانی پروفایل با مدیر تماس بگیرید.')}
        </div>
      ) : (
        <>
          <section aria-label={isEnglish ? 'Education indicators' : 'شاخص‌های معارف'} className="grid gap-3 sm:grid-cols-3">
            <MetricCard
              label={academicYear
                ? (isEnglish ? `Students in ${academicYear}` : `شاگردان در سال ${academicYear}`)
                : (isEnglish ? 'Students in latest approved data' : 'شاگردان در آخرین آمار تأییدشده')}
              value={summary?.students}
              icon={<Users className="h-4 w-4" />}
              loading={query.isPending}
              numberFormat={numberFormat}
            />
            <MetricCard
              label={academicYear
                ? (isEnglish ? 'Reported attendance in selected year' : 'حاضری گزارش‌شده در سال انتخاب‌شده')
                : (isEnglish ? 'Reported attendance rate' : 'نرخ حاضری گزارش‌شده')}
              value={summary?.attendanceRate}
              unit={isEnglish ? '%' : '٪'}
              icon={<CheckCircle2 className="h-4 w-4" />}
              loading={query.isPending}
              numberFormat={numberFormat}
            />
            <MetricCard
              label={academicYear
                ? (isEnglish ? 'Approved assessment average in selected year' : 'میانگین ارزیابی تأییدشده در سال انتخاب‌شده')
                : (isEnglish ? 'Approved assessment average' : 'میانگین ارزیابی‌های تأییدشده')}
              value={summary?.averageScore}
              icon={<Map className="h-4 w-4" />}
              loading={query.isPending}
              numberFormat={numberFormat}
            />
          </section>

          {query.error && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <span>{query.error instanceof Error ? query.error.message : (isEnglish ? 'Could not load education data.' : 'بارگذاری داده‌های معارف ناموفق بود.')}</span>
              <Button variant="ghost" size="sm" onClick={() => void query.refetch()} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                {isEnglish ? 'Try again' : 'تلاش دوباره'}
              </Button>
            </div>
          )}

          <Card>
            <CardHeader className="gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">
                    {currentStep.scope.level === 'district'
                      ? (isEnglish ? 'Schools in this district' : 'مکاتب این ولسوالی')
                      : (isEnglish ? 'Regional coverage ranking' : 'رتبه‌بندی پوشش مناطق')}
                  </CardTitle>
                  {query.data && (
                    <Badge variant="muted">
                      {numberFormat.format(groups.length)} {isEnglish ? 'shown' : 'نمایش'}
                    </Badge>
                  )}
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  {isEnglish
                    ? 'Only regions containing active schools are included. Coverage means the active school has a latest approved statistics record.'
                    : 'تنها مناطق دارای مکتب فعال نمایش داده می‌شوند. پوشش یعنی مکتب فعال آخرین آمار تأییدشده را دارد.'}
                </p>
              </div>
              {steps.length > 1 && (
                <Button variant="outline" size="sm" onClick={() => setSteps((current) => current.slice(0, -1))}>
                  <ArrowLeft aria-hidden="true" />
                  {isEnglish ? 'Back one level' : 'بازگشت به سطح قبل'}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {steps.length > 1 && (
                <nav aria-label={isEnglish ? 'Geographic breadcrumb' : 'مسیر جغرافیایی'} className="flex flex-wrap items-center gap-2 text-sm">
                  {steps.map((step, index) => (
                    <span key={`${step.scope.level}-${index}`} className="flex items-center gap-2">
                      {index > 0 && <span aria-hidden="true" className="text-muted-foreground">/</span>}
                      <button
                        type="button"
                        onClick={() => setSteps((current) => current.slice(0, index + 1))}
                        aria-current={index === steps.length - 1 ? 'page' : undefined}
                        className={index === steps.length - 1 ? 'font-semibold' : 'text-muted-foreground underline-offset-4 hover:underline'}
                      >
                        {step.title}
                      </button>
                    </span>
                  ))}
                </nav>
              )}

              <div className="flex flex-wrap items-center gap-2" aria-label={isEnglish ? 'Coverage legend' : 'راهنمای پوشش'}>
                <Badge variant="success">{isEnglish ? 'All active schools have data' : 'همه مکاتب فعال دارای آمار'}</Badge>
                <Badge variant="warning">{isEnglish ? 'Partial coverage' : 'پوشش نسبی'}</Badge>
                <Badge variant="muted">{isEnglish ? 'No approved data' : 'بدون آمار تأییدشده'}</Badge>
              </div>

              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]">
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={isEnglish ? `Search ${levelLabel.toLowerCase()}s` : `جستجوی ${levelLabel}`}
                  aria-label={isEnglish ? `Search ${levelLabel.toLowerCase()}s` : `جستجوی ${levelLabel}`}
                />
                <Select
                  value={academicYear || 'latest'}
                  onValueChange={(value) => setAcademicYear(value === 'latest' ? '' : value)}
                >
                  <SelectTrigger aria-label={isEnglish ? 'Filter by academic year' : 'فیلتر بر اساس سال تعلیمی'}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="latest">{isEnglish ? 'Latest per school' : 'آخرین آمار هر مکتب'}</SelectItem>
                    {query.data?.years.map((year) => <SelectItem key={year} value={year}>{year}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select
                  value={coverageFilter}
                  onValueChange={(value) => {
                    if (value === 'all' || value === 'with-data' || value === 'without-data') {
                      setCoverageFilter(value);
                    }
                  }}
                >
                  <SelectTrigger aria-label={isEnglish ? 'Filter by approved statistics' : 'فیلتر بر اساس آمار تأییدشده'}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isEnglish ? 'All regions' : 'همه واحدها'}</SelectItem>
                    <SelectItem value="with-data">{isEnglish ? 'Has approved data' : 'دارای آمار تأییدشده'}</SelectItem>
                    <SelectItem value="without-data">{isEnglish ? 'No approved data' : 'بدون آمار تأییدشده'}</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setCoverageFilter('all');
                    setAcademicYear('');
                  }}
                  disabled={!search && coverageFilter === 'all' && !academicYear}
                  aria-label={isEnglish ? 'Reset filters' : 'پاک کردن فیلترها'}
                >
                  <RotateCcw aria-hidden="true" />
                  {isEnglish ? 'Reset' : 'پاک کردن'}
                </Button>
              </div>

              {query.isPending ? (
                <div className="space-y-2" aria-label={isEnglish ? 'Loading regions' : 'در حال بارگذاری واحدها'}>
                  {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-16 w-full rounded-xl" />)}
                </div>
              ) : groups.length ? (
                <div className="space-y-2">
                  {groups.map((group, index) => {
                    const coverage = group.totalSchools > 0
                      ? Math.round((group.reportingSchools / group.totalSchools) * 100)
                      : 0;
                    const complete = group.totalSchools > 0 && group.reportingSchools === group.totalSchools;
                    const hasData = group.reportingSchools > 0;
                    const statusVariant = complete ? 'success' : hasData ? 'warning' : 'muted';
                    const statusLabel = complete
                      ? (isEnglish ? 'Complete' : 'کامل')
                      : hasData
                        ? (isEnglish ? 'Partial' : 'نسبی')
                        : (isEnglish ? 'No data' : 'بدون آمار');
                    const canDrill = currentStep.scope.level !== 'district';
                    const content = (
                      <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-7 shrink-0 text-center text-xs font-semibold tabular-nums text-muted-foreground">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="rounded-lg bg-primary/10 p-2 text-primary">
                            {currentStep.scope.level === 'district'
                              ? <School className="h-4 w-4" aria-hidden="true" />
                              : <Map className="h-4 w-4" aria-hidden="true" />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{group.label}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {numberFormat.format(group.reportingSchools)} / {numberFormat.format(group.totalSchools)}{' '}
                              {isEnglish ? 'active schools with approved statistics' : 'مکتب فعال دارای آمار تأییدشده'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 sm:min-w-64">
                          <Badge variant={statusVariant}>{statusLabel}</Badge>
                          <span className="w-11 text-end text-xs tabular-nums text-muted-foreground">
                            {numberFormat.format(coverage)}{isEnglish ? '%' : '٪'}
                          </span>
                          <div
                            className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-muted sm:w-24 sm:flex-none"
                            role="progressbar"
                            aria-label={isEnglish ? `${group.label} approved statistics coverage` : `پوشش آمار تأییدشده ${group.label}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={coverage}
                          >
                            <div
                              className={`h-full rounded-full transition-[width] duration-[var(--dur-hover)] ${complete ? 'bg-success' : hasData ? 'bg-warning' : 'bg-muted-foreground/35'}`}
                              style={{ width: `${coverage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );

                    return canDrill ? (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => drillInto(group.id, group.label)}
                        className="group flex w-full min-w-0 items-center gap-3 rounded-xl border border-border/70 bg-card p-3 text-start transition-[border-color,background-color,transform] duration-[var(--dur-hover)] hover:-translate-y-0.5 hover:border-primary/40 hover:bg-muted/30 sm:p-4"
                        aria-label={isEnglish ? `Open ${group.label}` : `باز کردن ${group.label}`}
                      >
                        {content}
                        <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-[var(--dur-hover)] group-hover:-translate-x-0.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <div key={group.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-border/70 bg-card p-3 sm:p-4">
                        {content}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  {isEnglish ? 'No matching regions or schools were found.' : 'واحد جغرافیایی یا مکتبی پیدا نشد.'}
                </p>
              )}
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            {academicYear
              ? `${isEnglish ? 'Academic year:' : 'سال تعلیمی:'} ${academicYear}`
              : (isEnglish ? 'Showing the latest approved statistics available for each school.' : 'آخرین آمار تأییدشده موجود برای هر مکتب نمایش داده می‌شود.')}
          </p>
        </>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  unit,
  icon,
  loading,
  numberFormat,
}: {
  label: string;
  value?: number | null;
  unit?: string;
  icon: ReactNode;
  loading: boolean;
  numberFormat: Intl.NumberFormat;
}) {
  return (
    <Card>
      <CardContent className="flex min-h-24 items-center gap-3 p-4">
        <span className="rounded-lg bg-primary/10 p-2 text-primary">{icon}</span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          {loading ? <Skeleton className="mt-2 h-6 w-16" /> : (
            <p className="mt-1 truncate text-xl font-bold tabular-nums">
              {value == null ? '—' : `${numberFormat.format(value)}${unit ?? ''}`}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
