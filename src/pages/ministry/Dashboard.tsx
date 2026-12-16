import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import { useSubmissions } from '@/hooks/useSubmissions';
import { useSubmissionActions } from '@/hooks/useSubmissionActions';
import { MinistryMetricCard } from '@/components/ministry/MinistryMetricCard';
import { KpiCard } from '@/components/KpiCard';
import { SubmissionList } from '@/components/SubmissionList';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Building2, ChevronDown, Map, School, Users, BarChart3, TrendingUp, CheckCircle2 } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { NationalTargetsCard } from '@/components/NationalTargetsCard';
import { AcademicRollupDashboard } from '@/components/academic/AcademicRollupDashboard';
import { EducationMapPreview } from '@/components/geography/EducationMapPreview';
import { useLocalization } from '@/contexts/LocalizationContext';

export default function MinistryDashboard() {
  const { isDemoMode } = useAuth();
  const { t } = useTranslation();
  const { language } = useLocalization();
  const isEnglish = language === 'en';

  const { data, loading, error, refetch } = useSubmissions({ enabled: !isDemoMode });
  const { approve, reject, isUpdating } = useSubmissionActions();

  const provinceBreakdown = data?.schoolGroups;

  const stats = useMemo(() => {
    if (isDemoMode) {
      return {
        provinces: 34, schools: 1200, students: 925000, teachers: 26000,
        total: 4800, pending: 1900, approved: 2900, rejected: 0,
      };
    }
    return {
      provinces: provinceBreakdown?.length ?? 0,
      schools: data?.schoolCount ?? 0,
      students: data?.totalStudents ?? 0,
      teachers: data?.totalTeachers ?? 0,
      total: data?.stats.total ?? 0,
      pending: data?.stats.pending ?? 0,
      approved: data?.stats.approved ?? 0,
      rejected: data?.stats.rejected ?? 0,
    };
  }, [isDemoMode, data, provinceBreakdown]);

  const completionRate = stats.total > 0 ? Math.round((stats.approved / stats.total) * 100) : 0;
  const teacherRatio = stats.teachers > 0 ? Math.round(stats.students / stats.teachers) : 0;
  const recent = data?.submissions.slice(0, 8) ?? [];

  const submissionTrend = data?.submissionTrend ?? [];
  const approvedTrend = data?.approvedTrend ?? [];

  const half = Math.floor(submissionTrend.length / 2);
  const recentSum = submissionTrend.slice(half).reduce((a, b) => a + b, 0);
  const prevSum = submissionTrend.slice(0, half).reduce((a, b) => a + b, 0);
  const submissionDelta = prevSum > 0 ? Math.round(((recentSum - prevSum) / prevSum) * 100) : 0;

  return (
    <div className="space-y-6 pb-4 text-foreground">
      <section className="border-b border-border pb-6 pt-2 lg:pb-7">
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-4 gap-2 border border-primary/10 bg-card/70 px-3 py-1">
              <Building2 className="h-3.5 w-3.5" />
              {isEnglish ? 'National oversight center' : 'مرکز نظارت ملی'}
            </Badge>
            <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{t('ministry.dashboard')}</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-muted-foreground">{t('ministry.nationalDesc')}</p>
            <Button asChild variant="outline" className="mt-5 bg-card/80">
              <Link to="/ministry/analytics">
                {isEnglish ? 'View national analysis' : 'مشاهده تحلیل ملی'}
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="w-full max-w-sm rounded-lg border border-primary/15 bg-card/85 p-5 shadow-sm lg:min-w-[300px]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-muted-foreground">{isEnglish ? 'Submission completion rate' : 'نرخ تکمیل ارسال'}</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">{completionRate.toLocaleString(isEnglish ? 'en-US' : 'fa-AF')}{isEnglish ? '%' : '٪'}</p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-success/10 text-success">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-label={isEnglish ? `Completion rate ${completionRate}%` : `نرخ تکمیل ${completionRate} فیصد`}>
              <div className="h-full rounded-full bg-success " style={{ width: `${completionRate}%` }} />
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{stats.approved.toLocaleString(isEnglish ? 'en-US' : 'fa-AF')} {isEnglish ? 'approved' : 'تأییدشده'}</span>
              <span>{stats.pending.toLocaleString(isEnglish ? 'en-US' : 'fa-AF')} {isEnglish ? 'awaiting review' : 'در انتظار بررسی'}</span>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-destructive">
          <span className="text-sm">{error}</span>
          <Button variant="ghost" size="sm" onClick={() => void refetch()} className="text-destructive hover:bg-destructive/10 hover:text-destructive">{isEnglish ? 'Try again' : 'تلاش دوباره'}</Button>
        </div>
      )}

      <section aria-label={isEnglish ? 'Key ministry indicators' : 'شاخص‌های اصلی وزارت'} className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <MinistryMetricCard label={isEnglish ? 'Provinces' : 'ولایات'} value={stats.provinces} icon={Map} hint={isEnglish ? 'Provinces with registered schools' : 'ولایات دارای مکاتب ثبت‌شده'} loading={loading && !isDemoMode} />
        <MinistryMetricCard label={isEnglish ? 'Schools' : 'مکاتب'} value={stats.schools} icon={School} tone="info" hint={isEnglish ? 'Schools registered nationwide' : 'مکاتب ثبت‌شده در سطح ملی'} loading={loading && !isDemoMode} />
        <MinistryMetricCard label={isEnglish ? 'Students' : 'شاگردان'} value={stats.students} icon={Users} tone="success" hint={isEnglish ? 'Based on the latest verified statistics' : 'بر اساس آخرین آمار تأییدشده'} loading={loading && !isDemoMode} />
        <MinistryMetricCard label={isEnglish ? 'Teachers' : 'معلمان'} value={stats.teachers} icon={BarChart3} tone="warning" hint={isEnglish ? 'Total teachers in school reports' : 'مجموع معلمان در آمار مکاتب'} loading={loading && !isDemoMode} />
      </section>

      <section aria-label={isEnglish ? 'Submission trends' : 'روند ارسال‌ها'} className="grid gap-4 md:grid-cols-3">
        <KpiCard
          label={isEnglish ? 'Total submissions (last 14 days)' : 'مجموع ارسال‌ها (۱۴ روز اخیر)'}
          value={submissionTrend.reduce((a, b) => a + b, 0)}
          icon={BarChart3}
          loading={loading && !isDemoMode}
          sparkline={submissionTrend}
          trend={{ value: submissionDelta }}
          hint={isEnglish ? 'Weekly trend' : 'روند هفتگی'}
        />
        <KpiCard
          label={isEnglish ? 'Approved' : 'تأیید شده'}
          value={stats.approved}
          icon={TrendingUp}
          tone="success"
          loading={loading && !isDemoMode}
          sparkline={approvedTrend}
          hint={isEnglish ? `${completionRate}% completion rate` : `${completionRate}% نرخ تکمیل`}
        />
        <KpiCard
          label={isEnglish ? 'Student-to-teacher ratio' : 'نسبت معلم/شاگرد'}
          value={teacherRatio}
          icon={Users}
          tone="info"
          loading={loading && !isDemoMode}
          hint={isEnglish ? 'Students per teacher' : 'شاگرد به ازای هر معلم'}
        />
      </section>

      {!isDemoMode && <EducationMapPreview />}

      {!isDemoMode && (
        <DashboardSection
          title={isEnglish ? 'Academic oversight and provincial comparison' : 'نظارت تحصیلی و مقایسه ولایات'}
          description={isEnglish ? 'Academic information, attendance, and provincial comparisons' : 'معلومات تحصیلی، حاضری و مقایسه ولایات'}
        >
          <AcademicRollupDashboard level="ministry" showHeading={false} />
        </DashboardSection>
      )}

      {provinceBreakdown && provinceBreakdown.length > 0 && (
        <DashboardSection title={isEnglish ? 'Provinces' : 'ولایات'} description={isEnglish ? 'Overview of registered schools by province' : 'نمای کلی مکاتب ثبت‌شده در ولایات'}>
          <div className="space-y-2">
            {provinceBreakdown.slice(0, 10).map((p) => (
              <div key={p.name} className="flex items-center justify-between rounded-lg border border-border/70 p-3 transition-colors duration-[var(--dur-hover)] hover:bg-muted/50">
                <div className="flex items-center gap-2">
                  <Map className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm font-medium">{p.name}</p>
                </div>
                <Badge variant="outline" className="text-xs">{p.schoolCount} {isEnglish ? 'schools' : 'مکتب'}</Badge>
              </div>
            ))}
          </div>
        </DashboardSection>
      )}

      <DashboardSection title={isEnglish ? 'National NESP targets' : 'اهداف ملی NESP'} description={isEnglish ? 'National program targets and current progress' : 'هدف‌ها و وضعیت فعلی برنامه ملی'}>
        <NationalTargetsCard
          showHeader={false}
          liveValues={{
            total_students: stats.students,
            new_schools_target: stats.schools,
          }}
        />
      </DashboardSection>

      {!isDemoMode && (
        <DashboardSection title={isEnglish ? 'Recent national submissions' : 'ارسال‌های اخیر ملی'} description={isEnglish ? 'Latest submissions and approval actions' : 'آخرین ارسال‌ها و اقدامات تأیید یا رد'}>
          <SubmissionList
            title={isEnglish ? 'Recent national submissions' : 'ارسال‌های اخیر ملی'}
            submissions={recent}
            loading={loading}
            showActions
            showHeader={false}
            onApprove={approve}
            onReject={(id, table) => reject(id, table)}
            actionLoading={isUpdating}
          />
        </DashboardSection>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Link to="/ministry/submissions" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Card className="group h-full cursor-pointer rounded-lg border-border/70 transition-[border-color,box-shadow,transform] duration-[var(--dur-hover)] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-glow">
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-sm">{isEnglish ? 'View all submissions' : 'مشاهده تمام ارسال‌ها'}</CardTitle>
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent><p className="text-xs text-muted-foreground">{isEnglish ? 'Review submissions nationwide' : 'مرور ملی ارسال‌ها'}</p></CardContent>
          </Card>
        </Link>
        <Link to="/ministry/analytics" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Card className="group h-full cursor-pointer rounded-lg border-border/70 transition-[border-color,box-shadow,transform] duration-[var(--dur-hover)] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-glow">
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-sm">{isEnglish ? 'National analysis' : 'تحلیل ملی'}</CardTitle>
              <TrendingUp className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent><p className="text-xs text-muted-foreground">{isEnglish ? 'Combined provincial insights' : 'بینش‌های تجمیعی ولایات'}</p></CardContent>
          </Card>
        </Link>
      </div>

      <DashboardSection title={isEnglish ? 'National insights' : 'بینش‌های تجمیعی'} description={isEnglish ? 'Summary of national rates and key status indicators' : 'خلاصه نرخ‌ها و وضعیت‌های کلیدی ملی'}>
        <div className="space-y-2">
          {(loading && !isDemoMode) ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
            </div>
          ) : (
            <>
              <InsightRow label={isEnglish ? 'Submission completion rate' : 'نرخ تکمیل ارسال'} value={`${completionRate}%`} />
              <InsightRow label={isEnglish ? 'Active provinces' : 'ولایات فعال'} value={`${stats.provinces}/34`} />
              <InsightRow label={isEnglish ? 'Awaiting review' : 'در انتظار بررسی'} value={`${stats.pending}`} />
            </>
          )}
        </div>
      </DashboardSection>
    </div>
  );
}

function DashboardSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = `dashboard-section-${title.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <section className="border-t border-border pt-2">
      <h2>
        <Button
          variant="ghost"
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls={contentId}
          className="h-auto w-full justify-between gap-4 whitespace-normal px-0 py-4 text-right hover:bg-transparent hover:text-primary"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{title}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-[var(--dur-tab)] ${isOpen ? 'rotate-180' : ''}`}
          />
        </Button>
      </h2>
      {isOpen && (
        <div id={contentId} className="page-enter pb-4 pt-2">
          {children}
        </div>
      )}
    </section>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/70 p-3 transition-colors duration-[var(--dur-hover)] hover:bg-muted/50">
      <span className="text-sm">{label}</span>
      <Badge variant="outline">{value}</Badge>
    </div>
  );
}
