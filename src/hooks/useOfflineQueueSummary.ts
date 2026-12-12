import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { getOfflineSubmissions } from '@/lib/offlineStore';

export function useOfflineQueueSummary() {
  const { user } = useAuth();
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);
  const [online, setOnline] = useState(() => navigator.onLine);

  const refresh = useCallback(async () => {
    if (!user) {
      setPending(0);
      setFailed(0);
      return;
    }
    try {
      const items = await getOfflineSubmissions();
      setPending(items.filter((item) => item.userId === user.id && item.status === 'pending').length);
      setFailed(items.filter((item) => item.userId === user.id && item.status === 'failed').length);
    } catch (error) {
      console.error('Could not read the offline queue summary:', error);
      setPending(0);
      setFailed(0);
    }
  }, [user]);

  useEffect(() => {
    const updateConnection = () => setOnline(navigator.onLine);
    const refreshQueue = () => { void refresh(); };
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    window.addEventListener('schoolbridge-offline-queue-change', refreshQueue);
    void refresh();
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
      window.removeEventListener('schoolbridge-offline-queue-change', refreshQueue);
    };
  }, [refresh]);

  return { pending, failed, online };
}
