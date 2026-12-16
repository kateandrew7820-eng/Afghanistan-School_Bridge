import { Link } from 'react-router-dom';
import { ArrowLeft, Map, School } from 'lucide-react';
import { useLocalization } from '@/contexts/LocalizationContext';
import { useEducationMapRollup } from '@/hooks/useEducationMapRollup';
import type { EducationMapScope } from '@/lib/educationMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  const coverage = data && data.summary.totalSchools > 0
    ? Math.round((data.summary.reportingSchools / data.summary.totalSchools) * 100)
    : null;

  const regions = [...(data?.groups ?? [])]
    .sort((a, b) => {
      const aCoverage = a.totalSchools > 0 ? a.reportingSchools / a.totalSchools : 0;
      const bCoverage = b.totalSchools > 0 ? b.reportingSchools / b.totalSchools : 0;
      return bCoverage - aCoverage || b.totalSchools - a.totalSchools || a.label.localeCompare(b.label);
    })
    .slice(0, 4);

  return (
    <Card className="overflow-hidden border-primary/20 p-0">
      <header className="relative overflow-hidden bg-[hsl(var(--hero-scrim))] p-5 text-[hsl(var(--hero-foreground))] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage: 'repeating-radial-gradient(ellipse at 84% 42%, transparent 0 16px, hsl(var(--primary-glow) / 0.2) 17px 18px, transparent 19px 34px)',
          }}
        />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-3">
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-[hsl(var(--hero-foreground))]">
              <Map className="me-1.5 h-3.5 w-3.5" />
              {isEnglish ? 'National intelligence' : 'نمای ملی'}
            </Badge>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[hsl(var(--hero-foreground))] sm:text-2xl">
                {isEnglish ? 'Afghanistan education explorer' : 'کاوشگر معارف افغانستان'}
              </h2>
              <p className="mt-1 text-sm leading-6 opacity-75">
                {isEnglish
                  ? 'Explore verified academic coverage by province.'
                  : 'پوشش آمار تحصیلی تأییدشده را بر اساس ولایت بررسی کنید.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div>
              <p className="flex items-center gap-2 text-xs opacity-75">
                <School className="h-4 w-4" aria-hidden="true" />
                {isEnglish ? 'Active schools' : 'مکاتب فعال'}
              </p>
              {isPending ? (
                <Skeleton className="mt-2 h-9 w-28 bg-[hsl(var(--hero-foreground)/0.12)]" />
              ) : (
                <p className="mt-1 text-3xl font-bold tabular-nums">
                  {data ? numberFormat.format(data.summary.totalSchools) : '—'}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div
                className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full"
                style={{
                  background: `conic-gradient(hsl(var(--success)) ${coverage ?? 0}%, hsl(var(--hero-foreground) / 0.14) 0)`,
                }}
                role="img"
                aria-label={isEnglish
                  ? `Approved statistics coverage: ${coverage === null ? 'unavailable' : `${coverage}%`}`
                  : `پوشش آمار تأییدشده: ${coverage === null ? 'در دسترس نیست' : `${coverage}٪`}`}
              >
                <span className="absolute inset-1 rounded-full bg-[hsl(var(--hero-scrim))]" />
                <span className="relative text-center text-xs font-bold tabular-nums">
                  {coverage === null ? '—' : `${numberFormat.format(coverage)}${isEnglish ? '%' : '٪'}`}
                </span>
              </div>
              <span className="max-w-20 text-xs leading-4 opacity-70">
                {isEnglish ? 'Approved statistics coverage' : 'پوشش آمار تأییدشده'}
              </span>
            </div>
            <Button
              asChild
              variant="outline"
              className="border-[hsl(var(--hero-foreground)/0.25)] bg-[hsl(var(--hero-foreground)/0.06)] text-[hsl(var(--hero-foreground))] hover:bg-[hsl(var(--hero-foreground)/0.12)]"
            >
              <Link to="/map">
                {isEnglish ? 'Open explorer' : 'باز کردن کاوشگر'}
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">
              {isEnglish ? 'Regional coverage highlights' : 'مناطق با پوشش برتر'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {isEnglish ? 'Approved statistics / active schools' : 'آمار تأییدشده / مکاتب فعال'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label={isEnglish ? 'Coverage legend' : 'راهنمای پوشش'}>
            <Badge variant="success">{isEnglish ? 'Complete' : 'کامل'}</Badge>
            <Badge variant="warning">{isEnglish ? 'Partial' : 'نسبی'}</Badge>
            <Badge variant="muted">{isEnglish ? 'No data' : 'بدون آمار'}</Badge>
          </div>
        </div>

        {error ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <span>{isEnglish ? 'Regional overview could not be loaded.' : 'بارگذاری نمای مناطق ناموفق بود.'}</span>
            <button type="button" className="underline underline-offset-2" onClick={() => void refetch()}>
              {isEnglish ? 'Try again' : 'تلاش دوباره'}
            </button>
          </div>
        ) : isPending ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-16 w-full rounded-xl" />)}
          </div>
        ) : regions.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {regions.map((region, index) => {
              const regionCoverage = region.totalSchools > 0
                ? Math.round((region.reportingSchools / region.totalSchools) * 100)
                : 0;
              const complete = region.totalSchools > 0 && region.reportingSchools === region.totalSchools;
              const variant = complete ? 'success' : region.reportingSchools > 0 ? 'warning' : 'muted';
              return (
                <div key={region.id} className="rounded-xl border border-border/70 bg-card p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate text-sm font-medium">{region.label}</span>
                    </span>
                    <Badge variant={variant}>
                      {numberFormat.format(regionCoverage)}{isEnglish ? '%' : '٪'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      {numberFormat.format(region.reportingSchools)} / {numberFormat.format(region.totalSchools)}
                    </span>
                    <div
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-label={isEnglish ? `${region.label} approved academic statistics coverage` : `پوشش آمار تحصیلی تأییدشده ${region.label}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={regionCoverage}
                    >
                      <div
                        className={`h-full rounded-full transition-[width] duration-[var(--dur-hover)] ${complete ? 'bg-success' : region.reportingSchools > 0 ? 'bg-warning' : 'bg-muted-foreground/35'}`}
                        style={{ width: `${regionCoverage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            {isEnglish ? 'No approved academic rollups are available yet.' : 'هنوز آمار تحصیلی تأییدشده‌ای در دسترس نیست.'}
          </p>
        )}

        <p className="text-xs leading-5 text-muted-foreground">
          {isEnglish
            ? 'The directory is used while boundaries are being verified. Coverage shows approved statistics, not overdue submissions.'
            : 'تا زمان تأیید مرزها از فهرست مناطق استفاده می‌شود. پوشش، آمار تأییدشده را نشان می‌دهد، نه ارسال‌های به‌تعویق‌افتاده را.'}
        </p>
      </CardContent>
    </Card>
  );
}
