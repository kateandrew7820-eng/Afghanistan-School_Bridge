import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { VerificationPanel } from '@/components/VerificationPanel';
import { getVerificationQueueFilter } from '@/lib/verificationHierarchy';

export default function ProfileReviews() {
  const { role } = useAuth();
  const [searchParams] = useSearchParams();
  const filterRole = getVerificationQueueFilter(role ?? '');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">تأیید کاربران</h1>
        <p className="text-sm text-muted-foreground">
          درخواست‌های کاربران در سطح مسئولیت شما
        </p>
      </div>
      <VerificationPanel
        filterRole={filterRole ?? undefined}
        focusUserId={searchParams.get('user')}
        limit={50}
      />
    </div>
  );
}
