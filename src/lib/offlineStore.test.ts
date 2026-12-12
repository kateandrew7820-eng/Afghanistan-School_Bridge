import 'fake-indexeddb/auto';
import { Blob as NodeBlob } from 'node:buffer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  insert: vi.fn(),
  upsert: vi.fn(),
  storageFrom: vi.fn(),
  upload: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: mocks.from,
    auth: { getSession: mocks.getSession },
    storage: { from: mocks.storageFrom },
  },
}));

import {
  enqueueSubmission,
  getOfflineSubmissions,
  readDraft,
  retryOfflineSubmission,
  syncOfflineSubmissions,
  writeDraft,
} from './offlineStore';

describe('offline persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.from.mockReturnValue({ insert: mocks.insert, upsert: mocks.upsert });
    mocks.insert.mockResolvedValue({ error: null });
    mocks.upsert.mockResolvedValue({ error: null });
    mocks.storageFrom.mockReturnValue({ upload: mocks.upload });
    mocks.upload.mockResolvedValue({ error: null });
    mocks.getSession.mockImplementation(async () => {
      const pending = (await getOfflineSubmissions()).find(s => s.status === 'pending');
      return { data: { session: { user: { id: pending?.userId } } } };
    });
  });

  it('restores a saved form draft and preserves attached file blobs', async () => {
    const key = `draft:test-${crypto.randomUUID()}`;
    const file = new NodeBlob(['report bytes'], { type: 'application/pdf' }) as unknown as Blob;
    await writeDraft(key, { title: 'Monthly report', file });

    const restored = await readDraft<{ title: string; file: Blob }>(key);
    expect(restored?.title).toBe('Monthly report');
    expect(await restored?.file.text()).toBe('report bytes');
  });

  it('keeps queued submissions until the authenticated request succeeds', async () => {
    const userId = `user-${crypto.randomUUID()}`;
    const queued = await enqueueSubmission({
      userId,
      kind: 'form',
      payload: {
        school_id: 'school-1',
        submitted_by: userId,
        form_type: 'incident_report',
        form_data: { title: 'Road closure', details: 'Bridge is closed' },
      },
    });

    expect(queued.status).toBe('pending');
    await syncOfflineSubmissions(userId);

    const saved = (await getOfflineSubmissions()).find(({ id }) => id === queued.id);
    expect(saved?.status).toBe('synced');
    expect(mocks.from).toHaveBeenCalledWith('form_submissions');
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({
      id: queued.id,
      submitted_by: userId,
      form_type: 'incident_report',
      status: 'pending',
    }), { onConflict: 'id' });
  });

  it('syncs role-specific profile identity details', async () => {
    const userId = `user-${crypto.randomUUID()}`;
    await enqueueSubmission({
      userId,
      kind: 'profile',
      payload: {
        user_id: userId,
        full_name: 'احمد احمدی',
        district: null,
        district_id: null,
        province: null,
        province_id: null,
        role: 'ministry_admin',
        school_name: null,
        school_id: null,
        phone_number: '+93 700 000 000',
        profile_answers: {
          department: 'تعلیمات عمومی',
          position: 'مدیر',
          employee_reference: 'EMP-101',
        },
        is_profile_completed: true,
        profile_completed_at: '2026-12-12T06:00:00.000Z',
        status: 'pending_verification',
        updated_at: '2026-12-12T06:00:00.000Z',
      },
    });

    await syncOfflineSubmissions(userId);

    expect(mocks.from).toHaveBeenCalledWith('profiles');
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({
      user_id: userId,
      role: 'ministry_admin',
      profile_answers: {
        department: 'تعلیمات عمومی',
        position: 'مدیر',
        employee_reference: 'EMP-101',
      },
      is_profile_completed: true,
    }), { onConflict: 'user_id' });
  });

  it('resubmits a rejected submission under its existing id', async () => {
    const userId = `user-${crypto.randomUUID()}`;
    const submissionId = crypto.randomUUID();
    await enqueueSubmission({
      userId,
      kind: 'form',
      payload: {
        submission_id: submissionId,
        school_id: 'school-1',
        submitted_by: userId,
        form_type: 'resource_request',
        form_data: { title: 'کتاب‌ها', details: 'نیاز به کتاب' },
      },
    });

    await syncOfflineSubmissions(userId);

    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({
      id: submissionId,
      status: 'pending',
      current_stage: 'district',
    }), { onConflict: 'id' });
  });

  it('retains a report attachment in the outbox if the upload fails', async () => {
    const userId = `user-${crypto.randomUUID()}`;
    mocks.upload.mockResolvedValueOnce({ error: { status: 503, message: 'Storage unavailable' } });
    const queued = await enqueueSubmission({
      userId,
      kind: 'report',
      payload: {
        school_id: 'school-1',
        submitted_by: userId,
        title: 'Monthly report',
        description: null,
      },
      file: new NodeBlob(['report bytes'], { type: 'application/pdf' }) as unknown as Blob,
      fileName: 'report.pdf',
    });

    await syncOfflineSubmissions(userId);

    const saved = (await getOfflineSubmissions()).find(({ id }) => id === queued.id);
    expect(saved?.status).toBe('pending');
    expect(saved?.attempts).toBe(1);
    expect(saved?.nextAttemptAt).toBeGreaterThan(Date.now());
    expect(saved?.file).toBeInstanceOf(NodeBlob);
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it('marks permanent server errors for attention and permits a manual retry', async () => {
    const userId = `user-${crypto.randomUUID()}`;
    mocks.getSession.mockResolvedValue({ data: { session: { user: { id: userId } } } });
    mocks.upsert.mockResolvedValueOnce({ error: { status: 400, message: 'Invalid submission' } });
    const queued = await enqueueSubmission({
      userId,
      kind: 'form',
      payload: {
        school_id: 'school-1',
        submitted_by: userId,
        form_type: 'incident_report',
        form_data: { title: 'Incident', details: 'Details' },
      },
    });

    await syncOfflineSubmissions(userId);
    let saved = (await getOfflineSubmissions()).find(({ id }) => id === queued.id);
    expect(saved?.status).toBe('failed');
    expect(saved?.lastError).toBe('Invalid submission');

    await retryOfflineSubmission(queued.id);
    await syncOfflineSubmissions(userId);
    saved = (await getOfflineSubmissions()).find(({ id }) => id === queued.id);
    expect(saved?.status).toBe('synced');
  });

  it('does not send another account’s queued work', async () => {
    const userId = crypto.randomUUID();
    const queued = await enqueueSubmission({ userId, kind: 'form', payload: { school_id: 'school-1', submitted_by: userId, form_type: 'test', form_data: { title: 'Saved' } } });
    mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'other-user' } } } });
    await syncOfflineSubmissions(userId);
    expect(mocks.insert).not.toHaveBeenCalled();
    expect((await getOfflineSubmissions()).find(s => s.id === queued.id)?.status).toBe('pending');
  });
});
