import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useLocalization } from '@/contexts/LocalizationContext';

type MetricTone = 'primary' | 'success' | 'warning' | 'info';

interface MinistryMetricCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  hint?: string;
  suffix?: string;
  tone?: MetricTone;
  loading?: boolean;
  className?: string;
}

const TONES: Record<MetricTone, { icon: string; line: string }> = {
  primary: { icon: 'bg-primary/10 text-primary', line: 'bg-primary/70' },
  success: { icon: 'bg-success/10 text-success', line: 'bg-success/70' },
  warning: { icon: 'bg-warning/10 text-warning', line: 'bg-warning/70' },
  info: { icon: 'bg-accent/10 text-accent', line: 'bg-accent/70' },
};

export function MinistryMetricCard({
  label,
  value,
  icon: Icon,
  hint,
  suffix = '',
  tone = 'primary',
  loading = false,
  className,
}: MinistryMetricCardProps) {
  const { language } = useLocalization();
  const displayValue = typeof value === 'number' ? value.toLocaleString(language === 'en' ? 'en-US' : 'fa-AF') : value;

  return (
    <Card
      className={cn(
        'group relative min-h-[154px] overflow-hidden rounded-lg border-border/70 p-5',
        'transition-[border-color,box-shadow,transform] duration-[var(--dur-hover)] ease-out',
        'hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-glow',
        className,
      )}
    >
      <div aria-hidden="true" className={cn('absolute inset-x-5 top-0 h-0.5 rounded-full', TONES[tone].line)} />
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium leading-6 text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-3 h-9 w-24 rounded-lg" />
          ) : (
            <p className="mt-2 text-3xl font-bold leading-tight tabular-nums text-foreground">
              {displayValue}{suffix}
            </p>
          )}
        </div>
        <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', TONES[tone].icon)}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
      {hint && <p className="mt-4 border-t border-border/60 pt-3 text-[11px] leading-5 text-muted-foreground">{hint}</p>}
    </Card>
  );
}
