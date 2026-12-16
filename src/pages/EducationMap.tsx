import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, Map, School, Users } from 'lucide-react';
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

  useEffect(() => {
    setSteps(rootScope ? [{ scope: rootScope, title: rootTitle }] : []);
    setSearch('');
    setCoverageFilter('all');
  }, [rootScope, rootTitle]);

  const currentStep = steps[steps.length - 1];
  const fallbackScope: EducationMapScope = { level: 'ministry', province: null, district: null };
  const query = useEducationMapRollup(
    currentStep?.scope ?? fallbackScope,
    Boolean(currentStep) && !isDemoMode,
  );

  const groups = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return (query.data?.groups ?? []).filter((group) => {
      const matchesSearch = !normalizedSearch || group.label.toLocaleLowerCase().includes(normalizedSearch);
      const hasData = group.reportingSchools > 0;
      return matchesSearch
        && (coverageFilter === 'all'
          || (coverageFilter === 'with-data' && hasData)
          || (coverageFilter === 'without-data' && !hasData));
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
      <header className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.12] via-card to-card p-5 sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl space-y-3">
            <Badge variant="secondary" className="gap-1.5">
              <Map className="h-3.5 w-3.5" />
              {isEnglish ? 'Scoped education data' : 'داده‌های معارف بر اساس حوزه'}
            </Badge>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {isEnglish ? 'Afghanistan education map' : 'نقشه معارف افغانستان'}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {isEnglish
                  ? 'Explore school reporting from your authorized administrative scope.'
                  : 'گزارش‌های مکاتب را در محدوده دسترسی اداری خود بررسی کنید.'}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/75 px-4 py-3">
            <p className="text-xs text-muted-foreground">{isEnglish ? 'Current scope' : 'حوزه فعلی'}</p>
            <p className="mt-1 font-semibold">{title}</p>
          </div>
        </div>
      </header>

      <Card className="border-amber-500/30 bg-amber-500/[0.04]">
        <CardContent className="flex items-start gap-3 p-4 sm:p-5">
          <span className="mt-0.5 rounded-lg bg-amber-500/10 p-2 text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="font-semibold">
              {isEnglish ? 'Verified boundary shapes are not installed' : 'حدود جغرافیایی تأییدشده نصب نشده است'}
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              {isEnglish
                ? 'This project has administrative IDs and secure academic rollups, but no local province or district geometry. To avoid misleading borders, this explorer uses a searchable region list until boundaries can be matched to the database IDs.'
                : 'پروژه شناسه‌های اداری و آمار تحصیلی امن دارد، اما هندسه محلی ولایت‌ها و ولسوالی‌ها موجود نیست. برای جلوگیری از نمایش مرزهای نادرست، تا زمان تطبیق مرزها با شناسه‌های پایگاه داده از فهرست جستجوپذیر استفاده می‌شود.'}
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              {isEnglish
                ? 'The public boundary datasets reviewed are dated 2007 (provinces) and 2014 (districts); they have not been matched to the app’s UUIDs. Only regions containing active schools appear below.'
                : 'داده‌های عمومی مرزی بررسی‌شده مربوط به سال‌های ۲۰۰۷ (ولایات) و ۲۰۱۴ (ولسوالی‌ها) است و با شناسه‌های برنامه تطبیق نشده‌اند. در فهرست زیر تنها واحدهای دارای مکتب فعال دیده می‌شوند.'}
            </p>
          </div>
        </CardContent>
      </Card>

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
              label={isEnglish ? 'Active schools in scope' : 'مکاتب فعال در حوزه'}
              value={query.data?.summary.totalSchools}
              icon={<School className="h-4 w-4" />}
              loading={query.isPending}
              numberFormat={numberFormat}
            />
            <MetricCard
              label={isEnglish ? 'With approved statistics' : 'دارای آمار تأییدشده'}
              value={query.data?.summary.reportingSchools}
              icon={<Map className="h-4 w-4" />}
              loading={query.isPending}
              numberFormat={numberFormat}
            />
            <MetricCard
              label={isEnglish ? 'Students in latest approved data' : 'شاگردان در آخرین آمار تأییدشده'}
              value={query.data?.summary.students}
              icon={<Users className="h-4 w-4" />}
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
            <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="text-base">
                  {isEnglish ? `Explore by ${levelLabel.toLowerCase()}` : `بررسی بر اساس ${levelLabel}`}
                </CardTitle>
                <p className="text-xs leading-5 text-muted-foreground">
                  {isEnglish
                    ? 'Coverage means an active school has a latest approved statistics record; it does not indicate overdue submissions.'
                    : 'پوشش یعنی مکتب فعال دارای آخرین آمار تأییدشده است؛ این شاخص تأخیر در ارسال را نشان نمی‌دهد.'}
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

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={isEnglish ? `Search ${levelLabel.toLowerCase()}s` : `جستجوی ${levelLabel}`}
                  aria-label={isEnglish ? `Search ${levelLabel.toLowerCase()}s` : `جستجوی ${levelLabel}`}
                />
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
              </div>

              {query.isPending ? (
                <div className="space-y-2" aria-label={isEnglish ? 'Loading regions' : 'در حال بارگذاری واحدها'}>
                  {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-16 w-full rounded-xl" />)}
                </div>
              ) : groups.length ? (
                <div className="grid gap-2 lg:grid-cols-2">
                  {groups.map((group) => {
                    const coverage = group.totalSchools > 0
                      ? Math.round((group.reportingSchools / group.totalSchools) * 100)
                      : 0;
                    const canDrill = currentStep.scope.level !== 'district';
                    const content = (
                      <>
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="rounded-lg bg-primary/10 p-2 text-primary">
                            {currentStep.scope.level === 'district'
                              ? <School className="h-4 w-4" aria-hidden="true" />
                              : <Map className="h-4 w-4" aria-hidden="true" />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{group.label}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {numberFormat.format(group.reportingSchools)} / {numberFormat.format(group.totalSchools)}{' '}
                              {isEnglish ? 'schools with approved data' : 'مکتب دارای آمار تأییدشده'}
                            </p>
                          </div>
                        </div>
                        <div className="flex min-w-24 items-center gap-2">
                          <div
                            className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                            role="progressbar"
                            aria-label={isEnglish ? `${group.label} approved statistics coverage` : `پوشش آمار تأییدشده ${group.label}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={coverage}
                          >
                            <div
                              className="h-full rounded-full bg-primary transition-[width] duration-[var(--dur-hover)]"
                              style={{ width: `${coverage}%` }}
                            />
                          </div>
                          <span className="w-10 text-end text-xs tabular-nums text-muted-foreground">
                            {numberFormat.format(coverage)}{isEnglish ? '%' : '٪'}
                          </span>
                        </div>
                      </>
                    );

                    return canDrill ? (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => drillInto(group.id, group.label)}
                        className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border/70 bg-card p-4 text-start transition-[border-color,background-color,transform] duration-[var(--dur-hover)] hover:-translate-y-0.5 hover:border-primary/40 hover:bg-muted/30 sm:flex-row sm:items-center"
                        aria-label={isEnglish ? `Open ${group.label}` : `باز کردن ${group.label}`}
                      >
                        {content}
                      </button>
                    ) : (
                      <div key={group.id} className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border/70 bg-card p-4 sm:flex-row sm:items-center">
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

          {query.data?.academicYear && (
            <p className="text-xs text-muted-foreground">
              {isEnglish ? 'Latest available academic year:' : 'آخرین سال تعلیمی موجود:'} {query.data.academicYear}
            </p>
          )}
        </>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
  loading,
  numberFormat,
}: {
  label: string;
  value?: number;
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
              {value === undefined ? '—' : numberFormat.format(value)}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
