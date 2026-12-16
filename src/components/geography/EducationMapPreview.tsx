import { Link } from 'react-router-dom';
import { ArrowLeft, Map, School } from 'lucide-react';
import { useLocalization } from '@/contexts/LocalizationContext';
import { useEducationMapRollup } from '@/hooks/useEducationMapRollup';
import type { EducationMapScope } from '@/lib/educationMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const ministryScope: EducationMapScope = {
  level: 'ministry',
  province: null,
  district: null,
};

export function EducationMapPreview() {
  const { language } = useLocalization();
  const isEnglish = language === 'en';
  const numberFormat = new Intl.NumberFormat(isEnglish ? 'en-US' : 'fa-AF');
  const { data, error, isPending, refetch } = useEducationMapRollup(ministryScope);

  const regions = [...(data?.groups ?? [])]
    .sort((a, b) => {
      const aCoverage = a.totalSchools > 0 ? a.reportingSchools / a.totalSchools : 0;
      const bCoverage = b.totalSchools > 0 ? b.reportingSchools / b.totalSchools : 0;
      return bCoverage - aCoverage || a.label.localeCompare(b.label);
    })
    .slice(0, 4);

  return (
    <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/[0.07] via-card to-card">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Badge variant="secondary" className="gap-1.5">
            <Map className="h-3.5 w-3.5" />
            {isEnglish ? 'Geographic overview' : 'نمای جغرافیایی'}
          </Badge>
          <CardTitle className="text-lg">
            {isEnglish ? 'Afghanistan education map' : 'نقشه معارف افغانستان'}
          </CardTitle>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            {isEnglish
              ? 'Explore active schools and the latest approved academic reporting by province.'
              : 'مکاتب فعال و آخرین گزارش‌های آماری تأییدشده را بر اساس ولایت بررسی کنید.'}
          </p>
        </div>
        <Button asChild variant="outline" className="shrink-0">
          <Link to="/map">
            {isEnglish ? 'Open explorer' : 'باز کردن کاوشگر'}
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="grid gap-4 pt-1 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border/70 bg-background/80 p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <School className="h-4 w-4 text-primary" />
              {isEnglish ? 'Active schools' : 'مکاتب فعال'}
            </div>
            {isPending ? (
              <Skeleton className="mt-3 h-7 w-20" />
            ) : (
              <p className="mt-2 text-2xl font-bold tabular-nums">
              {data ? numberFormat.format(data.summary.totalSchools) : '—'}
              </p>
            )}
          </div>
          <div className="rounded-xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs text-muted-foreground">
              {isEnglish ? 'With approved statistics' : 'دارای آمار تأییدشده'}
            </p>
            {isPending ? (
              <Skeleton className="mt-3 h-7 w-20" />
            ) : (
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {data ? numberFormat.format(data.summary.reportingSchools) : '—'}
                <span className="ms-1 text-sm font-medium text-muted-foreground">
                  / {data ? numberFormat.format(data.summary.totalSchools) : '—'}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          {error ? (
            <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <p>{isEnglish ? 'Map overview could not be loaded.' : 'بارگذاری نمای جغرافیایی ناموفق بود.'}</p>
              <button type="button" className="mt-1 underline" onClick={() => void refetch()}>
                {isEnglish ? 'Try again' : 'تلاش دوباره'}
              </button>
            </div>
          ) : isPending ? (
            <div className="space-y-2">
              {[0, 1, 2].map((item) => <Skeleton key={item} className="h-10 w-full rounded-lg" />)}
            </div>
          ) : regions.length ? (
            regions.map((region) => {
              const coverage = region.totalSchools > 0
                ? Math.round((region.reportingSchools / region.totalSchools) * 100)
                : 0;
              return (
                <div key={region.id} className="rounded-lg border border-border/70 bg-background/75 p-3">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="truncate text-sm font-medium">{region.label}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {numberFormat.format(region.reportingSchools)} / {numberFormat.format(region.totalSchools)}
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label={isEnglish ? `${region.label} approved academic reporting coverage` : `پوشش آمار تأییدشده ${region.label}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={coverage}
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-[var(--dur-hover)]"
                      style={{ width: `${coverage}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="rounded-lg border border-border/70 p-4 text-sm text-muted-foreground">
              {isEnglish ? 'No approved academic rollups are available yet.' : 'هنوز آمار تحصیلی تأییدشده‌ای در دسترس نیست.'}
            </p>
          )}
        </div>
        <p className="text-xs leading-5 text-muted-foreground lg:col-span-2">
          {isEnglish
            ? 'Coverage reflects schools with approved statistics, not all submission types or overdue reports.'
            : 'پوشش، مکاتب دارای آمار تأییدشده را نشان می‌دهد؛ نه همه انواع ارسال یا گزارش‌های به‌تعویق‌افتاده را.'}
        </p>
      </CardContent>
    </Card>
  );
}
