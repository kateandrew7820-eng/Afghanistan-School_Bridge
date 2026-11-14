const runners = new Map<string, Promise<void>>();

/** Serialize one outbox across tabs when Web Locks are available. */
export function withSyncLock(name: string, run: () => Promise<void>): Promise<void> {
  const existing = runners.get(name);
  if (existing) return existing;
  const promise = Promise.resolve().then(() => {
    if (navigator.locks?.request) return navigator.locks.request(name, run);
    return run();
  }).finally(() => {
    if (runners.get(name) === promise) runners.delete(name);
  });
  runners.set(name, promise);
  return promise;
}