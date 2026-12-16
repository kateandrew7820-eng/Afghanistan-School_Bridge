import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimatedStatValue } from './AnimatedStatValue';

class TestIntersectionObserver implements IntersectionObserver {
  static latest: TestIntersectionObserver | undefined;

  readonly root: Element | Document | null = null;
  readonly rootMargin = '';
  readonly thresholds = [0.25];
  private target: Element | undefined;

  constructor(private readonly callback: IntersectionObserverCallback) {
    TestIntersectionObserver.latest = this;
  }

  observe(target: Element) {
    this.target = target;
  }

  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  enterView() {
    if (!this.target) throw new Error('No observed element');
    const rect = this.target.getBoundingClientRect();
    const entry: IntersectionObserverEntry = {
      boundingClientRect: rect,
      intersectionRatio: 1,
      intersectionRect: rect,
      isIntersecting: true,
      rootBounds: null,
      target: this.target,
      time: 0,
    };
    this.callback([entry], this);
  }
}

describe('AnimatedStatValue', () => {
  let animationFrames: FrameRequestCallback[];

  beforeEach(() => {
    animationFrames = [];
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', TestIntersectionObserver);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      animationFrames.push(callback);
      return animationFrames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    vi.spyOn(performance, 'now').mockReturnValue(100);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    TestIntersectionObserver.latest = undefined;
  });

  it('counts up to the localized target when the statistic enters view', () => {
    const { container } = render(<AnimatedStatValue value={18_000} suffix="+" order={0} />);
    const value = container.querySelector('dd');
    expect(value?.textContent).toBe('۰+');

    act(() => TestIntersectionObserver.latest?.enterView());
    act(() => vi.advanceTimersByTime(0));
    act(() => animationFrames.shift()?.(100));
    act(() => animationFrames.shift()?.(850));
    expect(value?.textContent).toBe('۱۵٬۷۵۰+');

    act(() => animationFrames.shift()?.(1600));
    expect(value?.textContent).toBe('۱۸٬۰۰۰+');
  });

  it('shows the localized final value without animation when reduced motion is enabled', () => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    vi.spyOn(window, 'matchMedia').mockReturnValue({ ...mediaQuery, matches: true });

    const { container } = render(
      <AnimatedStatValue value={11.7} suffix=" میلیون+" fractionDigits={1} order={1} />,
    );

    expect(container.querySelector('dd')?.textContent).toBe('۱۱٫۷ میلیون+');
    expect(TestIntersectionObserver.latest).toBeUndefined();
  });

  it('still counts up in browsers without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { container } = render(<AnimatedStatValue value={34} order={0} />);

    act(() => vi.advanceTimersByTime(0));
    act(() => animationFrames.shift()?.(100));
    act(() => animationFrames.shift()?.(1600));

    expect(container.querySelector('dd')?.textContent).toBe('۳۴');
  });
});
