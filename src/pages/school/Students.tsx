import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { untypedRpc } from '@/lib/untypedRpc';
import { useToast } from '@/hooks/use-toast';
import { sanitizeError } from '@/lib/sanitizeError';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2, Loader2, UserPlus, Users, XCircle } from 'lucide-react';

interface StudentRow {
  id: string;
  school_id: string;
  full_name: string;
  student_code: string | null;
  gender: 'male' | 'female' | null;
  birth_year: number | null;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_LABELS = {
  pending: 'در انتظار تأیید',
  approved: 'تأیید شده',
  rejected: 'رد شده',
} as const;

export default function SchoolStudents() {
  const { profile, role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    fullName: '',
    studentCode: '',
    gender: '',
    birthYear: '',
  });

  const studentsQuery = useQuery({
    queryKey: ['school-students', profile?.school_id],
    queryFn: async () => {
      const { data, error } = await untypedRpc('list_school_students');
      if (error) throw error;
      return (data ?? []) as StudentRow[];
    },
    enabled: !!profile?.school_id,
  });

  const addStudent = useMutation({
    mutationFn: async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!profile?.school_id) throw new Error('مکتب شما ثبت نشده است.');
      const { error } = await untypedRpc('create_pending_student', {
        _school_id: profile.school_id,
        _full_name: form.fullName,
        _student_code: form.studentCode || null,
        _gender: form.gender || null,
        _birth_year: form.birthYear ? Number(form.birthYear) : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setForm({ fullName: '', studentCode: '', gender: '', birthYear: '' });
      queryClient.invalidateQueries({ queryKey: ['school-students', profile?.school_id] });
      toast({ title: 'شاگرد برای تأیید ثبت شد' });
    },
    onError: (error) => {
      toast({ title: 'ثبت شاگرد ناموفق بود', description: sanitizeError(error), variant: 'destructive' });
    },
  });

  const reviewStudent = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'approved' | 'rejected' }) => {
      const { error } = await untypedRpc('review_student', {
        _student_id: id,
        _status: status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['school-students', profile?.school_id] });
      toast({ title: 'حالت شاگرد به‌روزرسانی شد' });
    },
    onError: (error) => {
      toast({ title: 'تأیید شاگرد ناموفق بود', description: sanitizeError(error), variant: 'destructive' });
    },
  });

  const students = studentsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Users className="h-6 w-6" />
          شاگردان
        </h1>
        <p className="text-muted-foreground">معلم شاگردان را ثبت می‌کند و مدیر مکتب آن‌ها را تأیید می‌کند.</p>
      </div>

      {role === 'teacher' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <UserPlus className="h-4 w-4" />
              ثبت شاگرد جدید
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(event) => addStudent.mutate(event)} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="student-name">نام مکمل *</Label>
                <Input
                  id="student-name"
                  value={form.fullName}
                  onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-code">کد شاگرد</Label>
                <Input
                  id="student-code"
                  value={form.studentCode}
                  onChange={(event) => setForm((current) => ({ ...current, studentCode: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-gender">جنسیت</Label>
                <select
                  id="student-gender"
                  value={form.gender}
                  onChange={(event) => setForm((current) => ({ ...current, gender: event.target.value }))}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">انتخاب نشده</option>
                  <option value="male">پسر</option>
                  <option value="female">دختر</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-birth-year">سال تولد</Label>
                <Input
                  id="student-birth-year"
                  type="number"
                  min="1900"
                  max="2100"
                  value={form.birthYear}
                  onChange={(event) => setForm((current) => ({ ...current, birthYear: event.target.value }))}
                />
              </div>
              <Button type="submit" className="md:col-span-2" disabled={addStudent.isPending}>
                {addStudent.isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                ثبت برای تأیید مدیر مکتب
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">فهرست شاگردان</CardTitle>
        </CardHeader>
        <CardContent>
          {studentsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-16 w-full" />)}
            </div>
          ) : students.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">هنوز شاگردی ثبت نشده است.</p>
          ) : (
            <div className="space-y-2">
              {students.map((student) => (
                <div key={student.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{student.full_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {student.student_code || 'بدون کد'}
                      {student.birth_year ? ` · سال تولد ${student.birth_year}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={student.status === 'approved' ? 'default' : 'secondary'}>
                      {STATUS_LABELS[student.status]}
                    </Badge>
                    {role === 'principal' && student.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive"
                          disabled={reviewStudent.isPending}
                          onClick={() => reviewStudent.mutate({ id: student.id, status: 'rejected' })}
                        >
                          <XCircle className="ml-1 h-4 w-4" />
                          رد
                        </Button>
                        <Button
                          size="sm"
                          disabled={reviewStudent.isPending}
                          onClick={() => reviewStudent.mutate({ id: student.id, status: 'approved' })}
                        >
                          <CheckCircle2 className="ml-1 h-4 w-4" />
                          تأیید
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
