import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { sanitizeError } from '@/lib/sanitizeError';
import { fetchSubmissionPage, fetchSubmissionSummary, type SubmissionFilters } from '@/lib/submissionQueries';
import { supabase } from '@/integrations/supabase/client';

/* ------------------------------------------------------------------ */
/*  TYPES                                                              */
/* ------------------------------------------------------------------ */

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';
export type SubmissionType = 'statistics' | 'report' | 'form';

export type ReviewStage = 'school' | 'district' | 'province' | 'ministry' | 'completed';

export interface Submission {
  id: string;
  type: SubmissionType;
  status: SubmissionStatus;
  current_stage: ReviewStage;
  created_at: string;
  school_id: string;
  province: string | null;
  district: string | null;
  title?: string | null;
  school_name?: string | null;
}

export interface SubmissionStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface SubmissionsData {
  submissions: Submission[];
  stats: SubmissionStats;
  schoolCount: number;
  totalStudents: number;
  totalTeachers: number;
  activeSchoolCount: number;
  filteredTotal: number;
  byType: Record<SubmissionType, number>;
  byProvince: { name: string; count: number }[];
  schoolGroups: { name: string; schoolCount: number }[];
  submissionTrend: number[];
  approvedTrend: number[];
}

export interface UseSubmissionsOptions extends SubmissionFilters { enabled?: boolean; }

/* ------------------------------------------------------------------ */
/*  HOOK                                                               */
/* ------------------------------------------------------------------ */

export function useSubmissions(opts: UseSubmissionsOptions = {}) {
  const queryClient = useQueryClient();
  const { user, isDemoMode } = useAuth();
  const [pageState, setPageState] = useState({ filter: '', page: 0 });
  const filter = JSON.stringify(opts);
  const page = pageState.filter === filter ? pageState.page : 0;
  const setPage = (value: number) => setPageState({ filter, page: Math.max(0, value) });
  const key = ['submissions', user?.id, filter, page];
  const enabled = opts.enabled !== false && !!user && !isDemoMode;
  const summary = useQuery({
    queryKey: ['submissions', user?.id, filter, 'summary'],
    queryFn: ({ signal }) => fetchSubmissionSummary(opts, signal),
    enabled, staleTime: 30_000, refetchOnWindowFocus: false,
  });
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchSubmissionPage(opts, page, signal),
    enabled, staleTime: 30_000, refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });

  // ---------- realtime subscription ----------
  useEffect(() => {
    if (!enabled) return;
    const tables = ['statistics_submissions', 'report_submissions', 'form_submissions'] as const;

    const channel = supabase
      .channel(`submissions-${opts.province ?? 'all'}-${opts.district ?? 'all'}-${opts.school_id ?? 'all'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: tables[0] }, () => queryClient.invalidateQueries({ queryKey: ['submissions', user?.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: tables[1] }, () => queryClient.invalidateQueries({ queryKey: ['submissions', user?.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: tables[2] }, () => queryClient.invalidateQueries({ queryKey: ['submissions', user?.id] }))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled, opts.province, opts.district, opts.school_id, user?.id, queryClient]);

  return {
    data: summary.data ? { ...summary.data, submissions: query.data ?? [] } : null,
    loading: enabled && (query.isLoading || summary.isLoading),
    error: query.error || summary.error ? sanitizeError(query.error ?? summary.error) : null,
    refetch: async () => { await Promise.all([query.refetch(), summary.refetch()]); },
    page, setPage, hasNextPage: (page + 1) * 50 < (summary.data?.filteredTotal ?? 0),
    fetching: query.isFetching,
  };
}
