import { useCallback, useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cacheConversations, readCachedConversations } from '@/lib/chat/offlineStore';

export interface ConversationSummary {
  id: string;
  type: 'direct' | 'group';
  title: string | null;
  avatar_url: string | null;
  last_message_at: string;
  created_by: string;
  members: {
    user_id: string;
    role: 'member' | 'admin';
    last_read_at: string;
    full_name: string | null;
    avatar_url: string | null;
  }[];
  last_message: {
    id: string;
    body: string | null;
    sender_id: string;
    attachment_name: string | null;
    created_at: string;
  } | null;
  unread_count: number;
}

export function useConversations() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const version = ++requestId.current;
    if (!user) {
      setConversations([]);
      setLoading(false);
      return;
    }
    const cached = await readCachedConversations(user.id).catch((error: unknown) => {
      console.error('Could not read cached conversations:', error);
      return [];
    });
    if (version !== requestId.current) return;
    if (cached.length > 0) {
      setConversations(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const responses = await Promise.all(Array.from({ length: pageCount }, (_, index) =>
        supabase.rpc('get_user_conversations', { _limit: 50, _offset: index * 50 })));
      const error = responses.find(response => response.error)?.error;
      if (error) throw error;
      if (version !== requestId.current) return;
      const built = responses.flatMap(response => (response.data ?? []) as unknown as ConversationSummary[]);
      setHasMore((responses.at(-1)?.data as unknown as ConversationSummary[] | null)?.length === 50);
      setConversations(built);
      await cacheConversations(user.id, built);
    } catch (error) {
      if (version !== requestId.current) return;
      console.error('Could not load conversations:', error);
      if (cached.length === 0) setConversations([]);
    } finally {
      if (version === requestId.current) setLoading(false);
    }
  }, [user, pageCount]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh on new messages / new memberships
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`conversations:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => load(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversation_members', filter: `user_id=eq.${user.id}` },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, load]);

  const totalUnread = conversations.reduce((s, c) => s + c.unread_count, 0);

  return { conversations, loading, reload: load, totalUnread, hasMore, loadMore: () => setPageCount(count => count + 1) };
}
