import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ColumnDef } from '@tanstack/react-table';
import { untypedRpc } from '@/lib/untypedRpc';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { sanitizeError } from '@/lib/sanitizeError';
import { DataTable } from '@/components/DataTable';
import { Users, CheckCircle2, XCircle } from 'lucide-react';

const ROLE_LABELS: Record<string, string> = {
  student: 'شاگرد',
  teacher: 'معلم',
  principal: 'مدیر مکتب',
  district_admin: 'رئیس معارف ولسوالی',
  province_admin: 'رئیس معارف ولایت',
  ministry_admin: 'وزارت معارف',
};

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  pending_verification: { label: 'در انتظار', className: 'bg-warning/15 text-warning' },
  verified: { label: 'تأیید شده', className: 'bg-success/15 text-success' },
  rejected: { label: 'رد شده', className: 'bg-destructive/15 text-destructive' },
};

type Profile = {
  id: string;
  user_id: string;
  full_name: string | null;
  role: string | null;
  status: string | null;
  school_name: string | null;
  district: string | null;
  province: string | null;
};

export default function MinistryUsers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { data: profiles, isLoading } = useQuery({
    queryKey: ['ministry-profile-reviews'],
    queryFn: async () => {
      const { data, error } = await untypedRpc('list_pending_profile_reviews');
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  const handleStatusChange = useCallback(async (userId: string, newStatus: string) => {
    setUpdatingId(userId);
    try {
      const { error } = await untypedRpc('admin_update_profile_status', {
        _target_user_id: userId,
        _status: newStatus,
      });
      if (error) throw error;
      toast({ title: 'موفقیت', description: 'وضعیت کاربر به‌روزرسانی شد' });
      queryClient.invalidateQueries({ queryKey: ['ministry-profile-reviews'] });
    } catch (err) {
      toast({ title: 'خطا', description: sanitizeError(err), variant: 'destructive' });
    } finally {
      setUpdatingId(null);
    }
  }, [queryClient, toast]);

  const columns = useMemo<ColumnDef<Profile>[]>(() => [
    {
      accessorKey: 'full_name',
      header: 'نام',
      cell: ({ row }) => <span className="font-medium">{row.original.full_name || 'بدون نام'}</span>,
    },
    {
      accessorKey: 'role',
      header: 'نقش',
      cell: ({ row }) => ROLE_LABELS[row.original.role ?? ''] ?? row.original.role ?? '—',
    },
    { accessorKey: 'school_name', header: 'مکتب', cell: ({ row }) => row.original.school_name ?? '—' },
    { accessorKey: 'district', header: 'ولسوالی', cell: ({ row }) => row.original.district ?? '—' },
    { accessorKey: 'province', header: 'ولایت', cell: ({ row }) => row.original.province ?? '—' },
    {
      accessorKey: 'status',
      header: 'وضعیت',
      cell: ({ row }) => {
        const info = STATUS_LABELS[row.original.status ?? ''] ?? STATUS_LABELS.pending_verification;
        return <Badge className={`text-xs ${info.className}`}>{info.label}</Badge>;
      },
    },
    {
      id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const disabled = updatingId === row.original.user_id;
        return (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" className="text-success" disabled={disabled}
              onClick={() => handleStatusChange(row.original.user_id, 'verified')}>
              <CheckCircle2 className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="outline" className="text-destructive" disabled={disabled}
              onClick={() => handleStatusChange(row.original.user_id, 'rejected')}>
              <XCircle className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ], [handleStatusChange, updatingId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" />
          تأیید مدیران ولایت
        </h1>
        <p className="text-muted-foreground">فقط درخواست‌های مدیران ولایت که منتظر تأیید وزارت هستند</p>
      </div>

      <DataTable
        columns={columns}
        data={profiles ?? []}
        loading={isLoading}
        searchPlaceholder="جستجوی نام، مکتب، ولسوالی یا ولایت..."
        searchableKeys={['full_name', 'school_name', 'district', 'province']}
        exportFilename="users"
      />
    </div>
  );
}
