import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  FileBarChart,
  Map,
  RefreshCw,
  School,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSubmissions } from '@/hooks/useSubmissions';
import { MinistryMetricCard } from '@/components/ministry/MinistryMetricCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const CHART_COLORS = {
  primary: 'hsl(var(--primary))',
  accent: 'hsl(var(--accent))',
  success: 'hsl(var(--success))',
  warning: 'hsl(var(--warning))',
  destructive: 'hsl(var(--destructive))',
  muted: 'hsl(var(--muted-foreground))',
  border: 'hsl(var(--border))',
};

const TOOLTIP_STYLE = {
  backgroundColor: 'hsl(var(--popover))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '12px',
  boxShadow: 'var(--shadow-elegant)',
  color: 'hsl(var(--popover-foreground))',
  direction: 'rtl',
  fontFamily: 'Vazirmatn, sans-serif',
  fontSize: '12px',
  padding: '10px 12px',
} as const;

const AXIS_TICK = {
  fill: CHART_COLORS.muted,
  fontFamily: 'Vazirmatn, sans-serif',
  fontSize: 11,
};

export default function MinistryAnalytics() {
  const { data, loading, error, refetch } = useSubmissions({});

  const statusData = data ? [
    { name: 'در انتظار', value: data.stats.pending, color: CHART_COLORS.warning, icon: Clock3 },
    { name: 'تأیید شده', value: data.stats.approved, color: CHART_COLORS.success, icon: CheckCircle2 },
    { name: 'رد شده', value: data.stats.rejected, color: CHART_COLORS.destructive, icon: XCircle },
  ] : [];

  const typeData = data ? [
    { name: 'آمار', count: data.byType.statistics, color: CHART_COLORS.primary },
    { name: 'گزارش', count: data.byType.report, color: CHART_COLORS.accent },
    { name: 'فورم', count: data.byType.form, color: CHART_COLORS.warning },
  ] : [];

  const submissionTrend = data?.submissionTrend ?? [];
  const approvedTrend = data?.approvedTrend ?? [];
  const trendData = submissionTrend.map((count, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (submissionTrend.length - index - 1));
    return {
      name: new Intl.DateTimeFormat('fa-AF', { day: 'numeric', month: 'short' }).format(date),
      submissions: count,
      approved: approvedTrend[index] ?? 0,
    };
  });

  const provinceData = data?.byProvince.slice(0, 8) ?? [];
  const maxProvinceCount = Math.max(...provinceData.map((province) => province.count), 1);
  const approvalRate = data && data.stats.total > 0
    ? Math.round((data.stats.approved / data.stats.total) * 100)
    : 0;
  const recentSubmissions = submissionTrend.reduce((sum, count) => sum + count, 0);
  const hasTrend = trendData.some((point) => point.submissions > 0 || point.approved > 0);
  const hasStatuses = statusData.some((status) => status.value > 0);
  const hasTypes = typeData.some((type) => type.count > 0);

  if (loading) return <AnalyticsSkeleton />;

  return (
    <div className="space-y-6 pb-4">
      <section className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-l from-primary/10 via-card to-warning/5 p-5 shadow-elegant sm:p-6 lg:p-7">
        <div aria-hidden="true" className="absolute -left-16 -top-20 h-52 w-52 rounded-full border-[28px] border-warning/5" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-4 gap-2 border border-primary/10 bg-card/70 px-3 py-1">
              <Building2 className="h-3.5 w-3.5" />
              وزارت معارف افغانستان
            </Badge>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-glow">
                <TrendingUp className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-2xl font-bold leading-snug sm:text-3xl">تحلیل و آمار ملی</h1>
                <p className="mt-1 text-sm text-muted-foreground">نمای یکجای وضعیت ارسال‌ها، مکاتب و دانش‌آموزان در سراسر کشور</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:items-center">
            <div className="min-w-[190px] rounded-xl border border-primary/15 bg-card/85 px-4 py-3 shadow-sm">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                ارسال‌های ۱۴ روز اخیر
              </div>
              <p className="mt-1 text-2xl font-bold tabular-nums">{recentSubmissions.toLocaleString('fa-AF')}</p>
            </div>
            <Button asChild variant="outline" className="h-11 bg-card/80">
              <Link to="/ministry/export">
                <Download aria-hidden="true" />
                دریافت گزارش
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => void refetch()} className="border-destructive/25 bg-card text-destructive hover:bg-destructive/10">
            <RefreshCw aria-hidden="true" />
            تلاش دوباره
          </Button>
        </div>
      )}

      <section aria-label="شاخص‌های اصلی ملی" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MinistryMetricCard
          label="مجموع ارسال‌ها"
          value={data?.stats.total ?? 0}
          icon={FileBarChart}
          hint="آمار، گزارش‌ها و فورم‌های ثبت‌شده"
        />
        <MinistryMetricCard
          label="نرخ تأیید ملی"
          value={approvalRate}
          suffix="٪"
          icon={CheckCircle2}
          tone="success"
          hint={`${(data?.stats.approved ?? 0).toLocaleString('fa-AF')} ارسال تأییدشده`}
        />
        <MinistryMetricCard
          label="مکاتب ثبت‌شده"
          value={data?.schoolCount ?? 0}
          icon={School}
          tone="info"
          hint="مکاتب موجود در سطح ملی"
        />
        <MinistryMetricCard
          label="مجموع دانش‌آموزان"
          value={data?.totalStudents ?? 0}
          icon={Users}
          tone="warning"
          hint="بر اساس آخرین آمار تأییدشده هر مکتب"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(310px,0.8fr)]" aria-label="روند و وضعیت ارسال‌ها">
        <Card className="overflow-hidden rounded-2xl border-border/70">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0 px-5 pb-2 pt-5 sm:px-6">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
                روند ارسال و تأیید
              </CardTitle>
              <CardDescription className="mt-1 text-xs">فعالیت ثبت‌شده در ۱۴ روز اخیر</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" />ارسال‌ها</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent" />تأییدشده</span>
            </div>
          </CardHeader>
          <CardContent className="px-2 pb-4 pt-2 sm:px-4">
            {hasTrend ? (
              <div dir="ltr" className="h-[310px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ministrySubmissionFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.24} />
                        <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={CHART_COLORS.border} strokeDasharray="4 6" />
                    <XAxis dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={false} dy={10} interval="preserveStartEnd" />
                    <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={42} allowDecimals={false} tickFormatter={(value) => Number(value).toLocaleString('fa-AF')} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 700, marginBottom: 6 }}
                      formatter={(value, name) => [Number(value).toLocaleString('fa-AF'), name === 'submissions' ? 'ارسال‌ها' : 'تأییدشده']}
                    />
                    <Area type="monotone" dataKey="submissions" stroke={CHART_COLORS.primary} strokeWidth={2.5} fill="url(#ministrySubmissionFill)" activeDot={{ r: 5, strokeWidth: 3, stroke: 'hsl(var(--card))' }} animationDuration={450} />
                    <Area type="monotone" dataKey="approved" stroke={CHART_COLORS.accent} strokeWidth={2} fill="transparent" strokeDasharray="5 4" activeDot={{ r: 4 }} animationDuration={450} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty icon={Activity} message="برای نمایش روند، هنوز ارسالی در این بازه ثبت نشده است." />
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-2xl border-border/70">
          <CardHeader className="px-5 pb-0 pt-5 sm:px-6">
            <CardTitle className="text-base">وضعیت بررسی ارسال‌ها</CardTitle>
            <CardDescription className="text-xs">توزیع مجموع ارسال‌ها بر اساس وضعیت</CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-5 pt-2 sm:px-6">
            <div className="relative mx-auto h-[190px] max-w-[280px]">
              {hasStatuses ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={82} paddingAngle={4} cornerRadius={6} stroke="hsl(var(--card))" strokeWidth={2} animationDuration={450}>
                      {statusData.map((status) => <Cell key={status.name} fill={status.color} />)}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => Number(value).toLocaleString('fa-AF')} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="absolute inset-4 rounded-full border-[18px] border-muted" aria-hidden="true" />
              )}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold tabular-nums">{approvalRate.toLocaleString('fa-AF')}٪</span>
                <span className="text-[11px] text-muted-foreground">نرخ تأیید</span>
              </div>
            </div>
            <div className="space-y-2">
              {statusData.map((status) => {
                const StatusIcon = status.icon;
                return (
                  <div key={status.name} className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/25 px-3 py-2.5">
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <StatusIcon className="h-4 w-4" style={{ color: status.color }} aria-hidden="true" />
                      {status.name}
                    </span>
                    <span className="text-sm font-bold tabular-nums">{status.value.toLocaleString('fa-AF')}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 lg:grid-cols-5" aria-label="تحلیل نوع ارسال و ولایات">
        <Card className="overflow-hidden rounded-2xl border-border/70 lg:col-span-2">
          <CardHeader className="px-5 pb-2 pt-5 sm:px-6">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
              ارسال‌ها بر اساس نوع
            </CardTitle>
            <CardDescription className="text-xs">سهم آمار، گزارش‌ها و فورم‌ها از مجموع ارسال‌ها</CardDescription>
          </CardHeader>
          <CardContent className="px-3 pb-4 pt-2 sm:px-4">
            {hasTypes ? (
              <div dir="ltr" className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={typeData} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={CHART_COLORS.border} strokeDasharray="4 6" />
                    <XAxis dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={false} dy={10} />
                    <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={36} allowDecimals={false} tickFormatter={(value) => Number(value).toLocaleString('fa-AF')} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} formatter={(value) => [Number(value).toLocaleString('fa-AF'), 'تعداد']} />
                    <Bar dataKey="count" radius={[8, 8, 3, 3]} maxBarSize={54} animationDuration={450}>
                      {typeData.map((type) => <Cell key={type.name} fill={type.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty icon={BarChart3} message="هنوز ارسالی برای مقایسه انواع گزارش وجود ندارد." />
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-2xl border-border/70 lg:col-span-3">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0 px-5 pb-3 pt-5 sm:px-6">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Map className="h-5 w-5 text-primary" aria-hidden="true" />
                ولایات با بیشترین ارسال
              </CardTitle>
              <CardDescription className="mt-1 text-xs">مقایسه هشت ولایت نخست بر اساس تعداد ارسال</CardDescription>
            </div>
            <Badge variant="muted" className="shrink-0">۸ ولایت نخست</Badge>
          </CardHeader>
          <CardContent className="px-5 pb-5 pt-1 sm:px-6">
            {provinceData.length > 0 ? (
              <div className="space-y-3">
                {provinceData.map((province, index) => (
                  <div key={province.name} className="grid grid-cols-[minmax(90px,0.8fr)_minmax(100px,1.5fr)_auto] items-center gap-3 rounded-xl px-1 py-1.5 transition-colors duration-[130ms] hover:bg-muted/40">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-secondary text-[10px] font-bold text-secondary-foreground">{(index + 1).toLocaleString('fa-AF')}</span>
                      <span className="truncate text-xs font-medium">{province.name}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <div className="h-full rounded-full bg-gradient-to-l from-primary to-primary-glow" style={{ width: `${Math.max((province.count / maxProvinceCount) * 100, 3)}%` }} />
                    </div>
                    <span className="min-w-8 text-left text-xs font-bold tabular-nums">{province.count.toLocaleString('fa-AF')}</span>
                  </div>
                ))}
              </div>
            ) : (
              <ChartEmpty icon={Map} message="اطلاعات ولایات پس از ثبت ارسال‌ها اینجا نمایش داده می‌شود." />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function ChartEmpty({ icon: Icon, message }: { icon: typeof Activity; message: string }) {
  return (
    <div className="flex h-[250px] flex-col items-center justify-center gap-3 rounded-xl bg-muted/25 px-6 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="max-w-xs text-xs leading-6 text-muted-foreground">{message}</p>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6" aria-label="در حال بارگذاری تحلیل ملی">
      <Skeleton className="h-44 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[154px] rounded-2xl" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(310px,0.8fr)]">
        <Skeleton className="h-[390px] rounded-2xl" />
        <Skeleton className="h-[390px] rounded-2xl" />
      </div>
      <div className="grid gap-5 lg:grid-cols-5">
        <Skeleton className="h-[350px] rounded-2xl lg:col-span-2" />
        <Skeleton className="h-[350px] rounded-2xl lg:col-span-3" />
      </div>
    </div>
  );
}
