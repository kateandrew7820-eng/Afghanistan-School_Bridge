import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

export type SchoolShift = 'morning' | 'evening' | 'both';

export type RejectedSubmission = {
  id: string;
  type: 'statistics' | 'report' | 'form';
  title: string;
  reason: string | null;
  reviewer: string;
  updatedAt: string;
  editHref: string;
};

export type ReportingPipelineItem = {
  id: 'statistics' | 'attendance' | 'needs';
  title: string;
  status: 'complete' | 'review' | 'rejected' | 'missing';
  updatedAt: string | null;
};

export type SchoolAnnouncement = {
  id: string;
  title: string;
  content: string;
  priority: string | null;
  createdAt: string;
  department: string;
};

export type SchoolDeadline = {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
};

type SchoolDashboardData = {
  school: {
    id: string;
    name: string;
    code: string | null;
    province: string | null;
    district: string | null;
    shift: SchoolShift | null;
  } | null;
  academicYear: { id: string; name: string; startDate: string; endDate: string } | null;
  latestStats: {
    totalStudents: number;
    maleStudents: number;
    femaleStudents: number;
    totalTeachers: number;
    attendanceRate: number | null;
    academicYear: string;
    updatedAt: string;
  } | null;
  activeSections: number;
  activeTeachers: number;
  todayAttendance: { present: number; total: number; rate: number | null } | null;
  rejectedSubmissions: RejectedSubmission[];
  reportingPipeline: ReportingPipelineItem[];
  announcements: SchoolAnnouncement[];
  deadlines: SchoolDeadline[];
};

async function safeQuery<T>(request: PromiseLike<{ data: T | null; error: unknown }>): Promise<T | null> {
  try {
    const { data, error } = await request;
    if (error) {
      console.error('School dashboard query failed:', error);
      return null;
    }
    return data;
  } catch (error) {
    console.error('School dashboard query failed:', error);
    return null;
  }
}

function kabulDateKey(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kabul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function normalizeSubmissionStatus(status: string | null): ReportingPipelineItem['status'] {
  if (status === 'approved') return 'complete';
  if (status === 'rejected') return 'rejected';
  if (status === 'pending' || status === 'reviewed') return 'review';
  return 'missing';
}

function departmentLabel(role: string | null): string {
  if (role === 'ministry_admin' || role === 'admin') return 'وزارت معارف';
  if (role === 'province_admin') return 'ریاست معارف ولایت';
  if (role === 'district_admin') return 'آمریت معارف ولسوالی';
  return 'اداره مربوط';
}

export function useSchoolDashboard() {
  const { profile } = useAuth();
  const schoolId = profile?.school_id ?? null;

  return useQuery({
    queryKey: ['school-dashboard', schoolId],
    enabled: !!schoolId,
    staleTime: 60_000,
    queryFn: async (): Promise<SchoolDashboardData> => {
      if (!schoolId) {
        return {
          school: null,
          academicYear: null,
          latestStats: null,
          activeSections: 0,
          activeTeachers: 0,
          todayAttendance: null,
          rejectedSubmissions: [],
          reportingPipeline: [],
          announcements: [],
          deadlines: [],
        };
      }

      const today = kabulDateKey();
      const [
        schoolRows,
        academicYearRows,
        latestStatsRows,
        sectionRows,
        assignmentRows,
        attendanceRows,
        rejectedStatistics,
        rejectedReports,
        rejectedForms,
        statisticsPipeline,
        reportPipeline,
        formPipeline,
        announcementRows,
        deadlineRows,
      ] = await Promise.all([
        safeQuery(supabase.from('schools').select('id, name, code, province, district, shift').eq('id', schoolId).maybeSingle()),
        safeQuery(supabase.from('academic_years').select('id, name, start_date, end_date').eq('school_id', schoolId).eq('status', 'active').order('start_date', { ascending: false }).limit(1).maybeSingle()),
        safeQuery(supabase.from('statistics_submissions').select('total_students, male_students, female_students, total_teachers, attendance_rate, academic_year, updated_at').eq('school_id', schoolId).eq('status', 'approved').order('updated_at', { ascending: false }).limit(1).maybeSingle()),
        safeQuery(supabase.from('sections').select('id').eq('school_id', schoolId).eq('status', 'active')),
        safeQuery(supabase.from('teacher_assignments').select('teacher_user_id').eq('school_id', schoolId).eq('status', 'active')),
        safeQuery(supabase.from('attendance_records').select('status').eq('school_id', schoolId).eq('attendance_date', today)),
        safeQuery(supabase.from('statistics_submissions').select('id, academic_year, current_stage, rejection_reason, updated_at').eq('school_id', schoolId).eq('status', 'rejected').order('updated_at', { ascending: false }).limit(5)),
        safeQuery(supabase.from('report_submissions').select('id, title, current_stage, rejection_reason, updated_at').eq('school_id', schoolId).eq('status', 'rejected').order('updated_at', { ascending: false }).limit(5)),
        safeQuery(supabase.from('form_submissions').select('id, form_type, form_data, current_stage, rejection_reason, updated_at').eq('school_id', schoolId).eq('status', 'rejected').order('updated_at', { ascending: false }).limit(5)),
        safeQuery(supabase.from('statistics_submissions').select('status, updated_at').eq('school_id', schoolId).order('updated_at', { ascending: false }).limit(1).maybeSingle()),
        safeQuery(supabase.from('report_submissions').select('status, updated_at').eq('school_id', schoolId).order('updated_at', { ascending: false }).limit(1).maybeSingle()),
        safeQuery(supabase.from('form_submissions').select('status, updated_at').eq('school_id', schoolId).in('form_type', ['infrastructure', 'resource_request']).order('updated_at', { ascending: false }).limit(1).maybeSingle()),
        safeQuery(supabase.from('announcements').select('id, title, content, priority, created_at, created_by').eq('is_published', true).order('created_at', { ascending: false }).limit(6)),
        safeQuery(supabase.from('deadlines').select('id, title, description, due_date').eq('is_active', true).order('due_date', { ascending: true }).limit(10)),
      ]);

      const school = schoolRows
        ? {
            id: schoolRows.id,
            name: schoolRows.name,
            code: schoolRows.code,
            province: schoolRows.province,
            district: schoolRows.district,
            shift: schoolRows.shift as SchoolShift | null,
          }
        : null;

      const academicYear = academicYearRows
        ? {
            id: academicYearRows.id,
            name: academicYearRows.name,
            startDate: academicYearRows.start_date,
            endDate: academicYearRows.end_date,
          }
        : null;

      const latestStats = latestStatsRows
        ? {
            totalStudents: latestStatsRows.total_students ?? 0,
            maleStudents: latestStatsRows.male_students ?? 0,
            femaleStudents: latestStatsRows.female_students ?? 0,
            totalTeachers: latestStatsRows.total_teachers ?? 0,
            attendanceRate: latestStatsRows.attendance_rate,
            academicYear: latestStatsRows.academic_year,
            updatedAt: latestStatsRows.updated_at,
          }
        : null;

      const attendanceTotal = attendanceRows?.length ?? 0;
      const attendancePresent = attendanceRows?.filter((row) => row.status === 'present').length ?? 0;

      const rejectedSubmissions: RejectedSubmission[] = [
        ...(rejectedStatistics ?? []).map((row) => ({
          id: row.id,
          type: 'statistics' as const,
          title: `آمار سال تحصیلی ${row.academic_year}`,
          reason: row.rejection_reason,
          reviewer: reviewerLabel(row.current_stage),
          updatedAt: row.updated_at,
          editHref: `/school/submit?tab=statistics&edit=${row.id}`,
        })),
        ...(rejectedReports ?? []).map((row) => ({
          id: row.id,
          type: 'report' as const,
          title: row.title,
          reason: row.rejection_reason,
          reviewer: reviewerLabel(row.current_stage),
          updatedAt: row.updated_at,
          editHref: `/school/submit?tab=reports&edit=${row.id}`,
        })),
        ...(rejectedForms ?? []).map((row) => {
          const formData = row.form_data as Record<string, unknown>;
          return {
            id: row.id,
            type: 'form' as const,
            title: typeof formData.title === 'string' ? formData.title : row.form_type,
            reason: row.rejection_reason,
            reviewer: reviewerLabel(row.current_stage),
            updatedAt: row.updated_at,
            editHref: `/school/submit?tab=forms&edit=${row.id}`,
          };
        }),
      ].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

      const reportingPipeline: ReportingPipelineItem[] = [
        {
          id: 'statistics',
          title: 'آمار ماهانه شاگردان',
          status: statisticsPipeline ? normalizeSubmissionStatus(statisticsPipeline.status) : 'missing',
          updatedAt: statisticsPipeline?.updated_at ?? null,
        },
        {
          id: 'attendance',
          title: 'راپور حاضری و غیابت',
          status: reportPipeline ? normalizeSubmissionStatus(reportPipeline.status) : 'missing',
          updatedAt: reportPipeline?.updated_at ?? null,
        },
        {
          id: 'needs',
          title: 'فورم ارزیابی و ضروریات',
          status: formPipeline ? normalizeSubmissionStatus(formPipeline.status) : 'missing',
          updatedAt: formPipeline?.updated_at ?? null,
        },
      ];

      const creatorIds = (announcementRows ?? []).map((row) => row.created_by);
      const creators = creatorIds.length > 0
        ? await safeQuery(supabase.from('profiles').select('user_id, full_name, role').in('user_id', creatorIds))
        : [];
      const creatorMap = new Map((creators ?? []).map((creator) => [creator.user_id, creator]));

      const announcements: SchoolAnnouncement[] = (announcementRows ?? []).map((row) => {
        const creator = creatorMap.get(row.created_by);
        return {
          id: row.id,
          title: row.title,
          content: row.content,
          priority: row.priority,
          createdAt: row.created_at,
          department: departmentLabel(creator?.role ?? null),
        };
      });

      const deadlines: SchoolDeadline[] = (deadlineRows ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        dueDate: row.due_date,
      }));

      return {
        school,
        academicYear,
        latestStats,
        activeSections: sectionRows?.length ?? 0,
        activeTeachers: new Set((assignmentRows ?? []).map((row) => row.teacher_user_id)).size,
        todayAttendance: attendanceTotal > 0
          ? { present: attendancePresent, total: attendanceTotal, rate: Math.round((attendancePresent / attendanceTotal) * 100) }
          : null,
        rejectedSubmissions,
        reportingPipeline,
        announcements,
        deadlines,
      };
    },
  });
}

function reviewerLabel(stage: string): string {
  if (stage === 'district') return 'آمریت معارف ولسوالی';
  if (stage === 'province') return 'ریاست معارف ولایت';
  if (stage === 'ministry') return 'وزارت معارف';
  return 'مقام بررسی‌کننده';
}
