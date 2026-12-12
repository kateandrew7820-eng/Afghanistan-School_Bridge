import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/offlineStore', () => ({
  readDraft: vi.fn().mockResolvedValue(undefined),
  writeDraft: vi.fn().mockResolvedValue(undefined),
  deleteDraft: vi.fn().mockResolvedValue(undefined),
}));

import { useDraft } from './useDraft';

describe('useDraft', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('backs up every form change to browser storage immediately', async () => {
    const key = `test-${crypto.randomUUID()}`;
    const { result } = renderHook(() => useDraft(key, { name: '', school: '' }));

    await waitFor(() => expect(result.current[4]).toBe('saved'));

    act(() => {
      result.current[1]((current) => ({ ...current, name: 'احمد', school: 'مکتب نمونه' }));
    });

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem(`draft:${key}`) ?? '{}')).toEqual({
        name: 'احمد',
        school: 'مکتب نمونه',
      });
    });
  });
});
