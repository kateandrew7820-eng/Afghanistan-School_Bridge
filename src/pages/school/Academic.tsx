import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { sanitizeError } from '@/lib/sanitizeError';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2, ClipboardCheck, Loader2, Users } from 'lucide-react';

type AttendanceStatus = 'present' | 'absent';

type StudentEnrollment = {
  student_id: string;
  section_id: string;
  students: {
    full_name: string;
    student_code: string | null;
  } | null;
};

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

export default function SchoolAcademic() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const schoolId = profile?.school_id ?? null;
  const today = kabulDateKey();
  const [sectionId, setSectionId] = useState('');
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});

  const academicQuery = useQuery({
    queryKey: ['school-academic-setup', schoolId],
    enabled: !!schoolId,
    queryFn: async () => {
      const { data: year, error: yearError } = await supabase
        .from('academic_years')
        .select('id, name')
        .eq('school_id', schoolId!)
        .eq('status', 'active')
        .order('start_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (yearError) throw yearError;
      if (!year) return { year: null, sections: [], enrollments: [] };

      const [{ data: sections, error: sectionError }, { data: enrollments, error: enrollmentError }] = await Promise.all([
        supabase
          .from('sections')
          .select('id, name')
          .eq('school_id', schoolId!)
          .eq('academic_year_id', year.id)
          .eq('status', 'active')
          .order('name'),
        supabase
          .from('enrollments')
          .select('student_id, section_id, students(full_name, student_code)')
          .eq('school_id', schoolId!)
          .eq('academic_year_id', year.id)
          .eq('status', 'active'),
      ]);
      if (sectionError) throw sectionError;
      if (enrollmentError) throw enrollmentError;
      return {
        year,
        sections: sections ?? [],
        enrollments: (enrollments ?? []) as unknown as StudentEnrollment[],
      };
    },
  });

  const attendanceQuery = useQuery({
    queryKey: ['school-attendance', schoolId, sectionId, today],
    enabled: !!schoolId && !!sectionId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_records')
        .select('id, student_id, status')
        .eq('school_id', schoolId!)
        .eq('section_id', sectionId)
        .eq('attendance_date', today);
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!sectionId && academicQuery.data?.sections.length) {
      setSectionId(academicQuery.data.sections[0].id);
    }
  }, [academicQuery.data?.sections, sectionId]);

  useEffect(() => {
    setStatuses(
      Object.fromEntries(
        (attendanceQuery.data ?? []).map((row) => [
          row.student_id,
          row.status === 'present' ? 'present' : 'absent',
        ]),
      ),
    );
  }, [attendanceQuery.data]);

  const students = useMemo(
    () => (academicQuery.data?.enrollments ?? []).filter((item) => item.section_id === sectionId),
    [academicQuery.data?.enrollments, sectionId],
  );

  const saveAttendance = useMutation({
    mutationFn: async () => {
      if (!schoolId || !academicQuery.data?.year || !sectionId) {
        throw new Error('سال تحصیلی یا صنف فعال یافت نشد.');
      }
      const existing = attendanceQuery.data ?? [];
      const existingByStudent = new Map(existing.map((row) => [row.student_id, row.id]));
      const missing = students.filter((student) => !existingByStudent.has(student.student_id));
      const updates = existing.map((row) => {
        const status = statuses[row.student_id] ?? 'absent';
        return supabase.from('attendance_records').update({ status }).eq('id', row.id);
      });
      const inserts = missing.map((student) => ({
        school_id: schoolId,
        academic_year_id: academicQuery.data!.year!.id,
        section_id: sectionId,
        student_id: student.student_id,
        attendance_date: today,
        status: statuses[student.student_id] ?? 'absent',
      }));

      const results = await Promise.all([
        ...updates,
        inserts.length > 0
          ? supabase.from('attendance_records').insert(inserts)
          : Promise.resolve({ error: null }),
      ]);
      const error = results.find((result) => result.error)?.error;
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['school-attendance', schoolId, sectionId, today] });
      queryClient.invalidateQueries({ queryKey: ['school-dashboard', schoolId] });
      toast({ title: 'حاضری امروز ثبت شد' });
    },
    onError: (error) => {
      toast({ title: 'ثبت حاضری ناموفق بود', description: sanitizeError(error), variant: 'destructive' });
    },
  });

  const presentCount = students.filter((student) => statuses[student.student_id] === 'present').length;
  const markedCount = students.filter((student) => statuses[student.student_id]).length;

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <ClipboardCheck className="h-6 w-6 text-primary" />
          حاضری امروز
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {academicQuery.data?.year?.name ?? 'سال تحصیلی فعال'} · {today}
        </p>
      </div>

      {academicQuery.isLoading ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : !academicQuery.data?.year ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            سال تحصیلی فعال برای مکتب ثبت نشده است.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">انتخاب صنف</CardTitle>
              <CardDescription>حاضری شاگردان را برای صنف منتخب ثبت کنید.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <label htmlFor="attendance-section" className="mb-2 block text-sm font-medium">صنف فعال</label>
                <select
                  id="attendance-section"
                  value={sectionId}
                  onChange={(event) => setSectionId(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {academicQuery.data.sections.map((section) => (
                    <option key={section.id} value={section.id}>{section.name}</option>
                  ))}
                </select>
              </div>
              <div className="rounded-xl bg-primary/10 px-4 py-3 text-sm text-primary">
                <strong>{presentCount}</strong> حاضر از <strong>{students.length}</strong> شاگرد
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4" />
                فهرست شاگردان
              </CardTitle>
              <CardDescription>{markedCount} از {students.length} شاگرد ثبت شده</CardDescription>
            </CardHeader>
            <CardContent>
              {attendanceQuery.isLoading ? (
                <div className="space-y-2">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}</div>
              ) : students.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">در این صنف شاگرد فعال ثبت نشده است.</p>
              ) : (
                <div className="space-y-2">
                  {students.map((student) => {
                    const status = statuses[student.student_id];
                    return (
                      <div key={student.student_id} className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{student.students?.full_name ?? 'شاگرد'}</p>
                          <p className="text-xs text-muted-foreground">{student.students?.student_code ?? 'بدون کد'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            variant={status === 'present' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setStatuses((current) => ({ ...current, [student.student_id]: 'present' }))}
                          >
                            حاضر
                          </Button>
                          <Button
                            type="button"
                            variant={status === 'absent' ? 'destructive' : 'outline'}
                            size="sm"
                            onClick={() => setStatuses((current) => ({ ...current, [student.student_id]: 'absent' }))}
                          >
                            غایب
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  <Button
                    className="mt-4 w-full gap-2"
                    disabled={saveAttendance.isPending || students.length === 0}
                    onClick={() => saveAttendance.mutate()}
                  >
                    {saveAttendance.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    ذخیره حاضری امروز
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
