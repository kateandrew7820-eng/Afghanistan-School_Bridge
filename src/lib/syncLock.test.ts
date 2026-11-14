import { expect, it, vi } from 'vitest';
import { withSyncLock } from './syncLock';

it('coalesces concurrent sync triggers and releases the lock after completion', async () => {
  let release: (() => void) | undefined;
  const run = vi.fn(() => new Promise<void>(resolve => { release = resolve; }));
  const first = withSyncLock('test-outbox', run);
  const second = withSyncLock('test-outbox', run);
  await Promise.resolve();
  expect(run).toHaveBeenCalledTimes(1);
  release?.();
  await Promise.all([first, second]);
  await withSyncLock('test-outbox', async () => { run.mockClear(); });
  expect(run).not.toHaveBeenCalled();
});

it('different accounts do not discard each other’s sync request', async () => {
  const a = vi.fn(async () => {});
  const b = vi.fn(async () => {});
  await Promise.all([withSyncLock('user-a', a), withSyncLock('user-b', b)]);
  expect(a).toHaveBeenCalledTimes(1);
  expect(b).toHaveBeenCalledTimes(1);
});

it('uses the browser cross-tab lock when supported', async () => {
  const original = navigator.locks;
  const request = vi.fn(async (_name: string, fn: () => Promise<void>) => fn());
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request } });
  try {
    await withSyncLock('cross-tab', async () => {});
    expect(request).toHaveBeenCalledWith('cross-tab', expect.any(Function));
  } finally {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: original });
  }
});