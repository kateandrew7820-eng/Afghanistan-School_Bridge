import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import { useSubmissions } from '@/hooks/useSubmissions';
import { useSubmissionActions } from '@/hooks/useSubmissionActions';
import { DashboardStatCard } from '@/components/DashboardStatCard';
import { KpiCard } from '@/components/KpiCard';
import { SubmissionList } from '@/components/SubmissionList';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronDown, Map, School, Users, BarChart3, TrendingUp, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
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
    <div className="min-h-screen bg-background text-foreground px-4 py-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('ministry.dashboard')}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t('ministry.nationalDesc')}</p>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg flex justify-between items-center">
          <span className="text-sm">{error}</span>
          <button onClick={() => refetch()} className="text-sm underline">تلاش دوباره</button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <KpiCard label="ولایات" value={stats.provinces} icon={Map} loading={loading && !isDemoMode} />
        <KpiCard label="مکاتب" value={stats.schools} icon={School} tone="info" loading={loading && !isDemoMode} />
        <KpiCard label="شاگردان" value={`${Math.round(stats.students / 1000)}K`} icon={Users} tone="success" loading={loading && !isDemoMode} />
        <KpiCard label="معلمان" value={`${Math.round(stats.teachers / 1000)}K`} icon={BarChart3} loading={loading && !isDemoMode} />
      </div>

      {/* Second Row with sparklines */}
      <div className="grid gap-3 md:grid-cols-3">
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
      </div>

      {!isDemoMode && (
        <DashboardSection
          title="نظارت تحصیلی و مقایسه ولایات"
          description="معلومات تحصیلی، حاضری و مقایسه ولایات"
        >
          <AcademicRollupDashboard level="ministry" showHeading={false} />
        </DashboardSection>
      )}

      {/* Province Breakdown */}
      {provinceBreakdown && provinceBreakdown.length > 0 && (
        <DashboardSection title="ولایات" description="نمای کلی مکاتب ثبت‌شده در ولایات">
          <div className="space-y-2">
            {provinceBreakdown.slice(0, 10).map((p) => (
              <div key={p.name} className="flex justify-between items-center p-3 rounded-xl border hover:bg-muted/50 transition">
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

      {/* National NESP Targets */}
      <DashboardSection title="اهداف ملی NESP" description="هدف‌ها و وضعیت فعلی برنامه ملی">
        <NationalTargetsCard
          showHeader={false}
          liveValues={{
            total_students: stats.students,
            new_schools_target: stats.schools,
          }}
        />
      </DashboardSection>


      {/* Submissions with Actions */}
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

      {/* Actions */}
      <div className="grid md:grid-cols-2 gap-3">
        <Link to="/ministry/submissions">
          <Card className="group cursor-pointer border hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
            <CardHeader className="flex flex-row justify-between pb-1">
              <CardTitle className="text-sm group-hover:text-foreground transition">مشاهده تمام ارسال‌ها</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><p className="text-xs text-muted-foreground">مرور ملی ارسال‌ها</p></CardContent>
          </Card>
        </Link>
        <Link to="/ministry/analytics">
          <Card className="border hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
            <CardHeader className="flex flex-row justify-between pb-1">
              <CardTitle className="text-sm">تحلیل ملی</CardTitle>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><p className="text-xs text-muted-foreground">بینش‌های تجمیعی ولایات</p></CardContent>
          </Card>
        </Link>
      </div>

      {/* Insights */}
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
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <h2>
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls={contentId}
          className="flex w-full items-center justify-between gap-4 px-4 py-4 text-right transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{title}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </h2>
      {isOpen && (
        <div id={contentId} className="border-t p-4">
          {children}
        </div>
      )}
    </section>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition">
      <span className="text-sm">{label}</span>
      <Badge variant="outline">{value}</Badge>
    </div>
  );
}
