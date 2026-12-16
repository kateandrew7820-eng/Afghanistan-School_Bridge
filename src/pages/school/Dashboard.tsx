import { useAuth } from '@/contexts/AuthContext';
import { useSubmissions } from '@/hooks/useSubmissions';
import { useSchoolDashboard } from '@/hooks/useSchoolDashboard';
import { useOfflineQueueSummary } from '@/hooks/useOfflineQueueSummary';
import {
  ActionRequiredPanel,
  OfficialNotices,
  QuickActions,
  ReportingPipeline,
  SchoolIdentityHeader,
  VitalMetrics,
} from '@/components/school/SchoolDashboardSections';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLocalization } from '@/contexts/LocalizationContext';

export default function SchoolDashboard() {
  const { profile } = useAuth();
  const { language, isRTL } = useLocalization();
  const isEnglish = language === 'en';
  const submissions = useSubmissions({
    school_id: profile?.school_id ?? undefined,
    enabled: !!profile?.school_id,
  });
  const dashboard = useSchoolDashboard();
  const queue = useOfflineQueueSummary();

  const loading = submissions.loading || dashboard.isLoading;
  const error = submissions.error || dashboard.error?.message;

  const refetch = async () => {
    await Promise.all([submissions.refetch(), dashboard.refetch()]);
  };

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {dashboard.isLoading ? (
        <Skeleton className="h-52 w-full rounded-2xl" />
      ) : (
        <SchoolIdentityHeader
          school={dashboard.data?.school ?? null}
          academicYear={dashboard.data?.academicYear ?? null}
          online={queue.online}
          pending={queue.pending}
          failed={queue.failed}
        />
      )}

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-destructive sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm">{isEnglish ? 'Some school information could not be loaded. Available information is still shown.' : 'بعضی معلومات مکتب بارگیری نشد. معلومات موجود همچنان نمایش داده می‌شود.'}</span>
          <Button variant="ghost" size="sm" onClick={() => void refetch()} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
            {isEnglish ? 'Try again' : 'تلاش دوباره'}
          </Button>
        </div>
      )}

      <div className="print:hidden space-y-6">
        <ActionRequiredPanel
          rejected={dashboard.data?.rejectedSubmissions ?? []}
          deadlines={dashboard.data?.deadlines ?? []}
        />

        <VitalMetrics
          stats={dashboard.data?.latestStats ?? null}
          activeSections={dashboard.data?.activeSections ?? 0}
          activeTeachers={dashboard.data?.activeTeachers ?? 0}
          todayAttendance={dashboard.data?.todayAttendance ?? null}
          submissionStats={submissions.data?.stats}
          loading={loading}
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <ReportingPipeline
            items={dashboard.data?.reportingPipeline ?? []}
            loading={dashboard.isLoading}
          />
          <QuickActions />
        </div>

        <OfficialNotices
          announcements={dashboard.data?.announcements ?? []}
          loading={dashboard.isLoading}
        />
      </div>
    </div>
  );
}
