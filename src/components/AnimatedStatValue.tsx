import { useEffect, useMemo, useRef, useState } from 'react';

type AnimatedStatValueProps = {
  value: number;
  suffix?: string;
  fractionDigits?: number;
  order: number;
};

export function AnimatedStatValue({
  value,
  suffix = '',
  fractionDigits = 0,
  order,
}: AnimatedStatValueProps) {
  const valueRef = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(0);
  const formatter = useMemo(() => new Intl.NumberFormat('fa-AF', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }), [fractionDigits]);

  useEffect(() => {
    const element = valueRef.current;
    if (!element) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setCount(value);
      return;
    }

    let frame = 0;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();

      const timing = getComputedStyle(element);
      const duration = Number.parseFloat(timing.getPropertyValue('--dur-count-up')) || 1500;
      const stagger = Number.parseFloat(timing.getPropertyValue('--dur-count-stagger')) || 100;
      timer = window.setTimeout(() => {
        const start = performance.now();
        const animate = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          setCount(value * (1 - (1 - progress) ** 3));
          if (progress < 1) frame = requestAnimationFrame(animate);
        };
        frame = requestAnimationFrame(animate);
      }, order * stagger);
    }, { threshold: 0.25 });

    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [order, value]);

  return (
    <dd className="landing-stat-value" aria-label={`${formatter.format(value)}${suffix}`}>
      <span ref={valueRef}>{formatter.format(count)}</span>
      {suffix && <span className="landing-stat-suffix">{suffix}</span>}
    </dd>
  );
}
