import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  FileText,
  GraduationCap,
  Megaphone,
  Printer,
  RotateCcw,
  School,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type {
  RejectedSubmission,
  ReportingPipelineItem,
  SchoolAnnouncement,
  SchoolDeadline,
  SchoolShift,
} from '@/hooks/useSchoolDashboard';
import type { SubmissionStats } from '@/hooks/useSubmissions';

const faDate = (value: string) => new Intl.DateTimeFormat('fa-AF', { dateStyle: 'medium' }).format(new Date(value));

const shiftLabel = (shift: SchoolShift | null) => {
  if (shift === 'evening') return 'نوبت عصر';
  if (shift === 'both') return 'دو نوبت';
  return 'نوبت صبح';
};

export function SchoolIdentityHeader({
  school,
  academicYear,
  online,
  pending,
  failed,
}: {
  school: {
    name: string;
    code: string | null;
    province: string | null;
    district: string | null;
    shift: SchoolShift | null;
  } | null;
  academicYear: { name: string } | null;
  online: boolean;
  pending: number;
  failed: number;
}) {
  const queueLabel = failed > 0
    ? `${failed} مورد نیازمند تلاش دوباره`
    : pending > 0
      ? `${pending} مورد در انتظار همگام‌سازی`
      : 'همه معلومات همگام است';

  return (
    <section className="print:block rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <School className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-primary">شناسنامه رسمی مکتب</p>
            <h1 className="mt-1 truncate text-xl font-bold sm:text-2xl">{school?.name ?? 'نام مکتب ثبت نشده'}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {school?.province ?? 'ولایت ثبت نشده'} · {school?.district ?? 'ولسوالی ثبت نشده'}
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden shrink-0 gap-2">
          <Printer className="h-4 w-4" />
          چاپ شناسنامه مکتب
        </Button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <IdentityItem label="کود مکتب" value={school?.code ?? 'ثبت نشده'} />
        <IdentityItem label="ولایت" value={school?.province ?? 'ثبت نشده'} />
        <IdentityItem label="ولسوالی" value={school?.district ?? 'ثبت نشده'} />
        <IdentityItem label="نوبت" value={shiftLabel(school?.shift ?? null)} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Badge variant="secondary" className="gap-1.5 bg-primary/10 text-primary">
          <CalendarClock className="h-3.5 w-3.5" />
          سال تحصیلی فعال: {academicYear?.name ?? 'ثبت نشده'}
        </Badge>
        <Badge
          variant="secondary"
          className={failed > 0
            ? 'gap-1.5 bg-destructive/10 text-destructive'
            : !online
              ? 'gap-1.5 bg-warning/10 text-warning'
              : 'gap-1.5 bg-success/10 text-success'}
        >
          {failed > 0 ? <CloudOff className="h-3.5 w-3.5" /> : online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {online ? queueLabel : 'آفلاین — اطلاعات روی این دستگاه محفوظ است'}
        </Badge>
      </div>
    </section>
  );
}

function IdentityItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold">{value}</p>
    </div>
  );
}

export function ActionRequiredPanel({
  rejected,
  deadlines,
}: {
  rejected: RejectedSubmission[];
  deadlines: SchoolDeadline[];
}) {
  const urgent = deadlines.filter((deadline) => {
    const days = differenceInCalendarDays(parseISO(deadline.due_date), new Date());
    return days >= 0 && days < 5;
  });
  if (rejected.length === 0 && urgent.length === 0) return null;

  return (
    <section className="rounded-2xl border border-warning/30 bg-warning/5 p-4 shadow-sm sm:p-5" aria-labelledby="action-required-title">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/15 text-warning">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <div>
          <h2 id="action-required-title" className="font-bold">مرکز اقدامات فوری</h2>
          <p className="text-xs text-muted-foreground">مواردی که برای حفظ انطباق نیازمند اقدام هستند</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {rejected.slice(0, 4).map((item) => (
          <article key={item.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.reviewer} · {faDate(item.updatedAt)}</p>
              </div>
              <Badge variant="destructive" className="shrink-0">مسترد شده</Badge>
            </div>
            <p className="mt-3 rounded-lg bg-destructive/5 p-3 text-sm leading-6 text-destructive">
              {item.reason || 'دلیل رد در یادداشت بررسی ثبت نشده است.'}
            </p>
            <Button asChild size="sm" className="mt-3 w-full gap-2 sm:w-auto">
              <Link to={item.editHref}>
                <RotateCcw className="h-4 w-4" />
                تصحیح و ارسال مجدد
              </Link>
            </Button>
          </article>
        ))}

        {urgent.slice(0, 4).map((deadline) => {
          const days = differenceInCalendarDays(parseISO(deadline.due_date), new Date());
          return (
            <article key={deadline.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{deadline.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{deadline.description || 'مهلت ارسال دوره‌ای'}</p>
                </div>
                <Badge variant="secondary" className="shrink-0 bg-warning/15 text-warning">{days} روز باقی</Badge>
              </div>
              <Button asChild variant="outline" size="sm" className="mt-3 w-full gap-2 sm:w-auto">
                <Link to="/school/submit?tab=reports">
                  ارسال الآن
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function VitalMetrics({
  stats,
  activeSections,
  activeTeachers,
  todayAttendance,
  submissionStats,
  loading,
}: {
  stats: {
    totalStudents: number;
    maleStudents: number;
    femaleStudents: number;
    totalTeachers: number;
    attendanceRate: number | null;
    academicYear: string;
  } | null;
  activeSections: number;
  activeTeachers: number;
  todayAttendance: { present: number; total: number; rate: number | null } | null;
  submissionStats?: SubmissionStats;
  loading: boolean;
}) {
  const total = submissionStats?.total ?? 0;
  const approvedPercent = total > 0 ? Math.round(((submissionStats?.approved ?? 0) / total) * 100) : 0;

  return (
    <section aria-labelledby="vital-metrics-title">
      <SectionHeading
        title="شاخص‌های اصلی مکتب"
        description={stats ? `آخرین آمار تأییدشده سال تحصیلی ${stats.academicYear}` : 'هنوز آمار تأییدشده‌ای ثبت نشده است'}
        id="vital-metrics-title"
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="شاگردان برحال"
          value={stats?.totalStudents}
          icon={<Users className="h-5 w-5" />}
          detail={stats ? `ذکور ${stats.maleStudents} · اناث ${stats.femaleStudents}` : 'آمار شاگردان ثبت نشده'}
          loading={loading}
        />
        <MetricCard
          title="معلمان و کارمندان"
          value={stats?.totalTeachers ?? activeTeachers}
          icon={<GraduationCap className="h-5 w-5" />}
          detail={`${activeTeachers} معلم فعال · وضعیت قرارداد در داده‌های فعلی ثبت نشده`}
          loading={loading}
        />
        <MetricCard
          title="حاضری امروز"
          value={todayAttendance?.rate != null ? `${todayAttendance.rate}%` : null}
          icon={<ClipboardCheck className="h-5 w-5" />}
          detail={todayAttendance ? `${todayAttendance.present} حاضر از ${todayAttendance.total} شاگرد` : 'حاضری صنف‌ها هنوز درج نشده'}
          loading={loading}
        />
        <MetricCard
          title="شعبات و صنوف فعال"
          value={activeSections}
          icon={<School className="h-5 w-5" />}
          detail="صنوف فعال در سال تحصیلی جاری"
          loading={loading}
        />
      </div>

      <Card className="mt-3 border-border/80">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">وضعیت کلی ارسال‌ها</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {submissionStats?.approved ?? 0} تأییدشده · {submissionStats?.pending ?? 0} در انتظار · {submissionStats?.rejected ?? 0} ردشده
            </p>
          </div>
          <div className="w-full sm:w-72">
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>نرخ تأیید</span>
              <span>{approvedPercent}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-success transition-[width] duration-[var(--dur-card)]" style={{ width: `${approvedPercent}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function MetricCard({
  title,
  value,
  icon,
  detail,
  loading,
}: {
  title: string;
  value: number | string | null | undefined;
  icon: ReactNode;
  detail: string;
  loading: boolean;
}) {
  return (
    <Card className="border-border/80 shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
        </div>
        {loading ? (
          <div className="mt-4 h-8 w-24 animate-pulse rounded bg-muted" />
        ) : (
          <p className="mt-3 text-2xl font-bold tabular-nums">{value ?? '—'}</p>
        )}
        <p className="mt-2 text-xs leading-5 text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

export function ReportingPipeline({ items, loading }: { items: ReportingPipelineItem[]; loading: boolean }) {
  return (
    <section aria-labelledby="reporting-pipeline-title">
      <SectionHeading title="وضعیت گزارش‌های دوره‌ای" description="پیشرفت الزامات ماهانه و دوره‌ای مکتب" id="reporting-pipeline-title" />
      <Card className="mt-4 border-border/80">
        <CardContent className="divide-y divide-border p-0">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-14 animate-pulse rounded-lg bg-muted" />)}
            </div>
          ) : items.map((item) => (
            <div key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.updatedAt ? `آخرین به‌روزرسانی: ${faDate(item.updatedAt)}` : 'هنوز ارسال نشده'}
                </p>
              </div>
              <PipelineStatus status={item.status} />
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

function PipelineStatus({ status }: { status: ReportingPipelineItem['status'] }) {
  const config = {
    complete: { label: 'تکمیل و تأیید شد', className: 'bg-success/10 text-success', icon: CheckCircle2 },
    review: { label: 'در حال بررسی', className: 'bg-primary/10 text-primary', icon: ClipboardCheck },
    rejected: { label: 'مسترد شده', className: 'bg-destructive/10 text-destructive', icon: AlertTriangle },
    missing: { label: 'ارسال نشده — اقدام کنید', className: 'bg-warning/10 text-warning', icon: AlertTriangle },
  }[status];
  const Icon = config.icon;
  return (
    <Badge variant="secondary" className={`gap-1.5 ${config.className}`}>
      <Icon className="h-3.5 w-3.5" />
      {config.label}
    </Badge>
  );
}

export function QuickActions() {
  const actions = [
    { href: '/school/academic', title: 'ثبت حاضری امروز', detail: 'ثبت حضور و غیاب صنف‌ها', icon: ClipboardCheck },
    { href: '/school/statistics', title: 'ارسال آمار و گزارش', detail: 'آمار ماهانه و گزارش‌های دوره‌ای', icon: FileText },
    { href: '/school/students', title: 'ثبت شاگرد جدید', detail: 'افزودن شاگرد به فهرست مکتب', icon: UserPlus },
    { href: '/school/submit?tab=forms&form=incident_report', title: 'گزارش رویداد عاجل', detail: 'ثبت حادثه یا رویداد مهم', icon: Megaphone },
  ];
  return (
    <section aria-labelledby="quick-actions-title">
      <SectionHeading title="ابزارهای سریع روزمره" description="اقدامات اصلی مدیریت مکتب" id="quick-actions-title" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.href} to={action.href} className="group rounded-2xl border border-border bg-card p-4 shadow-sm transition-[transform,box-shadow,border-color] duration-[var(--dur-card)] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors duration-[var(--dur-hover)] group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-sm font-bold">{action.title}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{action.detail}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function OfficialNotices({
  announcements,
  loading,
}: {
  announcements: SchoolAnnouncement[];
  loading: boolean;
}) {
  return (
    <section aria-labelledby="official-notices-title">
      <SectionHeading title="بخشنامه‌ها و هدایات رسمی" description="اطلاعیه‌های فعال از آمریت ولایت و وزارت معارف" id="official-notices-title" />
      <Card className="mt-4 border-border/80">
        <CardContent className="p-3 sm:p-4">
          {loading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-20 animate-pulse rounded-xl bg-muted" />)}</div>
          ) : announcements.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">هیچ بخشنامه فعالی وجود ندارد.</p>
          ) : announcements.map((announcement) => (
            <details key={announcement.id} className="group mb-2 rounded-xl border border-border bg-card p-4 last:mb-0">
              <summary className="cursor-pointer list-none">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{announcement.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{announcement.department} · {faDate(announcement.createdAt)}</p>
                  </div>
                  <Badge variant="secondary" className="shrink-0">{announcement.priority === 'urgent' ? 'فوری' : announcement.priority === 'high' ? 'مهم' : 'رسمی'}</Badge>
                </div>
              </summary>
              <div className="mt-3 border-t border-border pt-3">
                <p className="text-sm leading-7 text-muted-foreground">{announcement.content}</p>
                <Button asChild variant="outline" size="sm" className="mt-3 gap-2">
                  <Link to="/school/announcements">
                    مشاهده بخشنامه
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </details>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

function SectionHeading({ title, description, id }: { title: string; description: string; id: string }) {
  return (
    <div>
      <h2 id={id} className="text-lg font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
