import { supabase } from '@/integrations/supabase/client';
import type { Submission, SubmissionsData, SubmissionStatus, SubmissionType, ReviewStage } from '@/hooks/useSubmissions';

export interface SubmissionFilters {
  province?: string | null;
  district?: string | null;
  school_id?: string | null;
  status?: string;
  type?: string;
  stage?: ReviewStage | null;
  search?: string;
  from?: string;
  to?: string;
}
export const SUBMISSION_PAGE_SIZE = 50;

function listQuery(opts: SubmissionFilters) {
  let query = supabase.from('submission_listing').select('*');
  if (opts.province) query = query.eq('province', opts.province);
  if (opts.district) query = query.eq('district', opts.district);
  if (opts.school_id) query = query.eq('school_id', opts.school_id);
  if (opts.status && opts.status !== 'all') query = query.eq('status', opts.status);
  if (opts.type && opts.type !== 'all') query = query.eq('type', opts.type);
  if (opts.stage) query = query.eq('current_stage', opts.stage);
  // Escape filter grammar as well as wildcard characters in free-text searches.
  const search = opts.search?.trim().replace(/[,%_*()\\"']/g, ' ').slice(0, 100);
  if (search) query = query.or(`title.ilike.%${search}%,school_name.ilike.%${search}%`);
  if (opts.from) query = query.gte('created_at', `${opts.from}T00:00:00Z`);
  if (opts.to) query = query.lte('created_at', `${opts.to}T23:59:59.999Z`);
  return query.order('created_at', { ascending: false }).order('id', { ascending: false }).order('type');
}

export async function fetchSubmissionPage(opts: SubmissionFilters, page = 0, signal?: AbortSignal): Promise<Submission[]> {
  let query = listQuery(opts).range(page * SUBMISSION_PAGE_SIZE, (page + 1) * SUBMISSION_PAGE_SIZE - 1);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(row => ({
    id: row.id ?? '', type: row.type as SubmissionType, status: row.status as SubmissionStatus,
    current_stage: row.current_stage as ReviewStage, created_at: row.created_at ?? '',
    school_id: row.school_id ?? '', province: row.province, district: row.district,
    title: row.title, school_name: row.school_name,
  }));
}

/** Exports deliberately fetch every page on demand, never just the visible page. */
export async function fetchAllSubmissions(opts: SubmissionFilters): Promise<Submission[]> {
  const rows: Submission[] = [];
  for (let page = 0; ; page++) {
    const batch = await fetchSubmissionPage(opts, page);
    rows.push(...batch);
    if (batch.length < SUBMISSION_PAGE_SIZE) return rows;
  }
}

export async function fetchSubmissionSummary(opts: SubmissionFilters, signal?: AbortSignal): Promise<Omit<SubmissionsData, 'submissions'>> {
  let request = supabase.rpc('get_submissions_summary', {
    _province: opts.province ?? undefined, _district: opts.district ?? undefined,
    _school_id: opts.school_id ?? undefined,
    _status: opts.status === 'all' ? undefined : opts.status,
    _type: opts.type === 'all' ? undefined : opts.type, _stage: opts.stage ?? undefined,
    _q: opts.search?.trim().replace(/[,%_*()\\"']/g, ' ').slice(0, 100) || undefined,
    _from: opts.from ? `${opts.from}T00:00:00Z` : undefined,
    _to: opts.to ? `${opts.to}T23:59:59.999Z` : undefined,
  });
  if (signal) request = request.abortSignal(signal);
  const { data, error } = await request;
  if (error) throw error;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid summary');
  return data as unknown as Omit<SubmissionsData, 'submissions'>;
}