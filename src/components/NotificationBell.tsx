import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCheck,
  ClipboardCheck,
  Loader2,
  Megaphone,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useNotifications, type AppNotification } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';

function timeAgoFa(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'همین حالا';
  if (m < 60) return `${m} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ساعت پیش`;
  const d = Math.floor(h / 24);
  return `${d} روز پیش`;
}

interface Props {
  className?: string;
  align?: 'start' | 'end' | 'center';
}

export function NotificationBell({ className, align = 'end' }: Props) {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, error, markAsRead, markAllRead, reload } = useNotifications();

  const handleClick = async (n: AppNotification) => {
    if (!n.read_at) await markAsRead(n.id);
    if (n.link) navigate(n.link);
  };

  const NotificationIcon = ({ type }: { type: string }) => {
    if (type.startsWith('chat')) return <MessageSquare className="h-4 w-4" />;
    if (type.startsWith('profile')) return <UserPlus className="h-4 w-4" />;
    if (type.startsWith('submission')) return <ClipboardCheck className="h-4 w-4" />;
    if (type === 'announcement' || type === 'deadline') return <Megaphone className="h-4 w-4" />;
    return <Bell className="h-4 w-4" />;
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn('relative rounded-full transition-colors data-[state=open]:bg-primary/10 data-[state=open]:text-primary', className)}
          aria-label="اعلان‌ها"
          aria-haspopup="dialog"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-[min(22rem,calc(100vw-2rem))] p-0" dir="rtl">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="text-sm font-semibold">اعلان‌ها</h3>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={markAllRead}>
              <CheckCheck className="h-3 w-3" />
              همه را خواندم
            </Button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {loading && notifications.length === 0 && (
            <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              در حال بارگذاری اعلان‌ها…
            </div>
          )}
          {error && (
            <div className="m-3 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p>{error}</p>
                  <Button variant="link" size="sm" className="h-auto p-0 text-destructive" onClick={() => void reload()}>
                    تلاش دوباره
                  </Button>
                </div>
              </div>
            </div>
          )}
          {!loading && !error && notifications.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              هنوز اعلان جدیدی ندارید
            </div>
          )}
          {notifications.length > 0 && notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => handleClick(n)}
                className={cn(
                  'w-full text-right px-4 py-3 border-b last:border-b-0 hover:bg-muted transition-colors block',
                  !n.read_at && 'bg-primary/5'
                )}
              >
                <div className="flex items-start gap-2">
                  <span
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      n.read_at ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'
                    )}
                  >
                    <NotificationIcon type={n.type} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <p className="min-w-0 flex-1 text-sm font-medium leading-tight">{n.title}</p>
                      {!n.read_at && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    </div>
                    {n.body && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.body}</p>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-1">{timeAgoFa(n.created_at)}</p>
                  </div>
                </div>
              </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
