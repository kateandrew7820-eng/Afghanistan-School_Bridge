import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteDraft, readDraft, writeDraft } from '@/lib/offlineStore';

export type DraftSaveState = 'loading' | 'saving' | 'saved' | 'fallback' | 'error';

export function useDraft<T extends Record<string, unknown>>(
  key: string,
  initial: T,
  legacyKey?: string,
) {
  const storageKey = `draft:${key}`;
  const legacyStorageKey = legacyKey ? `draft:${legacyKey}` : storageKey;
  const [value, setStoredValue] = useState<T>(initial);
  const [hasDraft, setHasDraft] = useState(false);
  const [saveState, setSaveState] = useState<DraftSaveState>('loading');
  const [revision, setRevision] = useState(0);
  const revisionRef = useRef(0);
  const readyKey = useRef<string | null>(null);
  const initialValue = useRef(initial);
  initialValue.current = initial;

  useEffect(() => {
    let cancelled = false;
    readyKey.current = null;
    revisionRef.current = 0;
    setRevision(0);
    setSaveState('loading');
    setStoredValue(initialValue.current);
    setHasDraft(false);

    void (async () => {
      let saved: T | undefined;
      let indexedDbAvailable = true;
      try {
        saved = await readDraft<T>(storageKey);
      } catch (error) {
        indexedDbAvailable = false;
        console.warn('IndexedDB drafts are unavailable; trying browser storage:', error);
      }
      if (cancelled) return;

      if (saved) {
        if (revisionRef.current === 0) setStoredValue({ ...initialValue.current, ...saved });
        setHasDraft(true);
      } else {
        let legacy = localStorage.getItem(storageKey);
        if (!legacy && legacyStorageKey !== storageKey) {
          legacy = localStorage.getItem(legacyStorageKey);
        }
        if (legacy) {
          try {
            const parsed = JSON.parse(legacy) as Partial<T>;
            if (revisionRef.current === 0) setStoredValue({ ...initialValue.current, ...parsed });
            setHasDraft(true);
            await writeDraft(storageKey, { ...initialValue.current, ...parsed }).catch((error) => {
              console.warn('Could not migrate the browser draft to IndexedDB:', error);
            });
          } catch (error) {
            console.warn('Could not parse the saved browser draft:', error);
          }
        }
      }

      if (!cancelled) {
        readyKey.current = storageKey;
        setSaveState(!indexedDbAvailable && localStorage.getItem(storageKey) ? 'fallback' : 'saved');
      }
    })().catch((error) => {
      if (cancelled) return;
      console.error('Could not load the saved form draft:', error);
      readyKey.current = storageKey;
      setSaveState('error');
    });

    return () => { cancelled = true; };
  }, [legacyStorageKey, storageKey]);

  const setValue = useCallback<React.Dispatch<React.SetStateAction<T>>>((next) => {
    revisionRef.current += 1;
    setRevision(revisionRef.current);
    setStoredValue(next);
  }, []);

  useEffect(() => {
    if (readyKey.current !== storageKey || revision === 0) return;

    let cancelled = false;
    setSaveState('saving');
    let browserSaved = false;
    if (!containsBlob(value)) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(value));
        browserSaved = true;
      } catch (error) {
        console.warn('Could not save the draft to browser storage:', error);
      }
    }

    void writeDraft(storageKey, value).then(() => {
      if (cancelled) return;
      setHasDraft(true);
      setSaveState('saved');
    }).catch((error: unknown) => {
      if (cancelled) return;
      console.error('Could not save the form draft in IndexedDB:', error);
      if (containsBlob(value)) {
        setSaveState('error');
        return;
      }
      if (browserSaved) {
        setHasDraft(true);
        setSaveState('fallback');
      } else {
        setSaveState('error');
      }
    });

    return () => { cancelled = true; };
  }, [revision, storageKey, value]);

  const clear = useCallback(() => {
    setStoredValue(initialValue.current);
    setHasDraft(false);
    revisionRef.current = 0;
    setRevision(0);
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.warn('Could not remove the saved browser draft:', error);
    }
    void deleteDraft(storageKey).then(() => {
      setSaveState('saved');
    }).catch((error: unknown) => {
      console.error('Could not clear the saved form draft:', error);
      setSaveState('error');
    });
  }, [storageKey]);

  return [value, setValue, clear, hasDraft, saveState] as const;
}

function containsBlob(value: unknown): boolean {
  if (typeof Blob !== 'undefined' && value instanceof Blob) return true;
  if (!value || typeof value !== 'object') return false;
  return Object.values(value).some(containsBlob);
}
