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

export default function MinistryDashboard() {
  const { isDemoMode } = useAuth();
  const { t } = useTranslation();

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
      <section className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-l from-primary/10 via-card to-warning/5 p-5 shadow-elegant sm:p-6 lg:p-7">
        <div aria-hidden="true" className="absolute -left-16 -top-20 h-52 w-52 rounded-full border-[28px] border-warning/5" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-4 gap-2 border border-primary/10 bg-card/70 px-3 py-1">
              <Building2 className="h-3.5 w-3.5" />
              مرکز نظارت ملی
            </Badge>
            <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{t('ministry.dashboard')}</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-muted-foreground">{t('ministry.nationalDesc')}</p>
            <Button asChild variant="outline" className="mt-5 bg-card/80">
              <Link to="/ministry/analytics">
                مشاهده تحلیل ملی
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="w-full max-w-sm rounded-2xl border border-primary/15 bg-card/85 p-5 shadow-sm lg:min-w-[300px]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-muted-foreground">نرخ تکمیل ارسال</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">{completionRate.toLocaleString('fa-AF')}٪</p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/10 text-success">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-label={`نرخ تکمیل ${completionRate} فیصد`}>
              <div className="h-full rounded-full bg-success transition-[width] duration-300" style={{ width: `${completionRate}%` }} />
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{stats.approved.toLocaleString('fa-AF')} تأییدشده</span>
              <span>{stats.pending.toLocaleString('fa-AF')} در انتظار بررسی</span>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-destructive">
          <span className="text-sm">{error}</span>
          <Button variant="ghost" size="sm" onClick={() => void refetch()} className="text-destructive hover:bg-destructive/10 hover:text-destructive">تلاش دوباره</Button>
        </div>
      )}

      <section aria-label="شاخص‌های اصلی وزارت" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <MinistryMetricCard label="ولایات" value={stats.provinces} icon={Map} hint="ولایات دارای مکاتب ثبت‌شده" loading={loading && !isDemoMode} />
        <MinistryMetricCard label="مکاتب" value={stats.schools} icon={School} tone="info" hint="مکاتب ثبت‌شده در سطح ملی" loading={loading && !isDemoMode} />
        <MinistryMetricCard label="شاگردان" value={stats.students} icon={Users} tone="success" hint="بر اساس آخرین آمار تأییدشده" loading={loading && !isDemoMode} />
        <MinistryMetricCard label="معلمان" value={stats.teachers} icon={BarChart3} tone="warning" hint="مجموع معلمان در آمار مکاتب" loading={loading && !isDemoMode} />
      </section>

      <section aria-label="روند ارسال‌ها" className="grid gap-4 md:grid-cols-3">
        <KpiCard
          label="مجموع ارسال‌ها (۱۴ روز اخیر)"
          value={submissionTrend.reduce((a, b) => a + b, 0)}
          icon={BarChart3}
          loading={loading && !isDemoMode}
          sparkline={submissionTrend}
          trend={{ value: submissionDelta }}
          hint="روند هفتگی"
        />
        <KpiCard
          label="تأیید شده"
          value={stats.approved}
          icon={TrendingUp}
          tone="success"
          loading={loading && !isDemoMode}
          sparkline={approvedTrend}
          hint={`${completionRate}% نرخ تکمیل`}
        />
        <KpiCard
          label="نسبت معلم/شاگرد"
          value={teacherRatio}
          icon={Users}
          tone="info"
          loading={loading && !isDemoMode}
          hint="شاگرد به ازای هر معلم"
        />
      </section>

      {!isDemoMode && (
        <DashboardSection
          title="نظارت تحصیلی و مقایسه ولایات"
          description="معلومات تحصیلی، حاضری و مقایسه ولایات"
        >
          <AcademicRollupDashboard level="ministry" showHeading={false} />
        </DashboardSection>
      )}

      {provinceBreakdown && provinceBreakdown.length > 0 && (
        <DashboardSection title="ولایات" description="نمای کلی مکاتب ثبت‌شده در ولایات">
          <div className="space-y-2">
            {provinceBreakdown.slice(0, 10).map((p) => (
              <div key={p.name} className="flex items-center justify-between rounded-xl border border-border/70 p-3 transition-colors duration-[130ms] hover:bg-muted/50">
                <div className="flex items-center gap-2">
                  <Map className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm font-medium">{p.name}</p>
                </div>
                <Badge variant="outline" className="text-xs">{p.schoolCount} مکتب</Badge>
              </div>
            ))}
          </div>
        </DashboardSection>
      )}

      <DashboardSection title="اهداف ملی NESP" description="هدف‌ها و وضعیت فعلی برنامه ملی">
        <NationalTargetsCard
          showHeader={false}
          liveValues={{
            total_students: stats.students,
            new_schools_target: stats.schools,
          }}
        />
      </DashboardSection>

      {!isDemoMode && (
        <DashboardSection title="ارسال‌های اخیر ملی" description="آخرین ارسال‌ها و اقدامات تأیید یا رد">
          <SubmissionList
            title="ارسال‌های اخیر ملی"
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
        <Link to="/ministry/submissions" className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Card className="group h-full cursor-pointer rounded-2xl border-border/70 transition-[border-color,box-shadow,transform] duration-[130ms] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-glow">
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-sm">مشاهده تمام ارسال‌ها</CardTitle>
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent><p className="text-xs text-muted-foreground">مرور ملی ارسال‌ها</p></CardContent>
          </Card>
        </Link>
        <Link to="/ministry/analytics" className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Card className="group h-full cursor-pointer rounded-2xl border-border/70 transition-[border-color,box-shadow,transform] duration-[130ms] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-glow">
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-sm">تحلیل ملی</CardTitle>
              <TrendingUp className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent><p className="text-xs text-muted-foreground">بینش‌های تجمیعی ولایات</p></CardContent>
          </Card>
        </Link>
      </div>

      <DashboardSection title="بینش‌های تجمیعی" description="خلاصه نرخ‌ها و وضعیت‌های کلیدی ملی">
        <div className="space-y-2">
          {(loading && !isDemoMode) ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
            </div>
          ) : (
            <>
              <InsightRow label="نرخ تکمیل ارسال" value={`${completionRate}%`} />
              <InsightRow label="ولایات فعال" value={`${stats.provinces}/34`} />
              <InsightRow label="در انتظار بررسی" value={`${stats.pending}`} />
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
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-elegant">
      <h2>
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls={contentId}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right transition-colors duration-[130ms] hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{title}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-[180ms] ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </h2>
      {isOpen && (
        <div id={contentId} className="border-t border-border/70 p-4 sm:p-5">
          {children}
        </div>
      )}
    </section>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border/70 p-3 transition-colors duration-[130ms] hover:bg-muted/50">
      <span className="text-sm">{label}</span>
      <Badge variant="outline">{value}</Badge>
    </div>
  );
}
