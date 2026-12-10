import { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useConversations } from '@/hooks/useConversations';
import { useMessages } from '@/hooks/useMessages';
import { useChatPresence } from '@/hooks/useChatPresence';
import { ConversationList } from '@/components/chat/ConversationList';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { MessageThread } from '@/components/chat/MessageThread';
import { MessageComposer } from '@/components/chat/MessageComposer';
import { DetailsPanel } from '@/components/chat/DetailsPanel';
import { NewConversationModal } from '@/components/chat/NewConversationModal';
import { cn } from '@/lib/utils';

export default function Chat() {
  const { user } = useAuth();
  const { conversations, loading, reload, hasMore: hasMoreConversations, loadMore } = useConversations();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('c');
  const activeConv = useMemo(() => conversations.find((c) => c.id === activeId) ?? null, [conversations, activeId]);
  const [newOpen, setNewOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);

  const { messages, hasMore, loadOlder, sendMessage, markRead, retryMessage } = useMessages(activeId);
  const { onlineUserIds, typingUserIds, broadcastTyping } = useChatPresence(activeId);

  const setActive = useCallback((id: string | null) => {
    if (id) setSearchParams({ c: id });
    else setSearchParams({});
  }, [setSearchParams]);

  useEffect(() => {
    if (!activeId && conversations.length > 0 && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setActive(conversations[0].id);
    }
  }, [conversations, activeId, setActive]);

  useEffect(() => {
    const onAccessRevoked = (event: Event) => {
      const detail = (event as CustomEvent<{ conversationId: string }>).detail;
      if (detail?.conversationId === activeId) setActive(null);
    };
    window.addEventListener('schoolbridge-chat-access-revoked', onAccessRevoked);
    return () => window.removeEventListener('schoolbridge-chat-access-revoked', onAccessRevoked);
  }, [activeId, setActive]);

  if (!user) return null;

  return (
    <div className="h-full pb-16 lg:pb-0 flex flex-col bg-background" dir="rtl">
      <Helmet>
        <title>گفتگو | پل آموزش افغانستان</title>
      </Helmet>
      <div className="flex flex-1 min-h-0">
        {/* Conversation list (right in RTL) — ordered last so it visually sits at the right */}
        <div
          className={cn(
            'w-full md:w-[340px] shrink-0 order-last',
            activeId && 'hidden md:block',
          )}
        >
          <ConversationList
            conversations={conversations}
            activeId={activeId}
            currentUserId={user.id}
            onSelect={(id) => setActive(id)}
            onNewConversation={() => setNewOpen(true)}
            loading={loading}
            hasMore={hasMoreConversations}
            onLoadMore={loadMore}
          />
        </div>

        {/* Active chat (center) */}
        <div className={cn('flex-1 flex flex-col min-w-0', !activeId && 'hidden md:flex')}>
          {activeConv ? (
            <>
              <ChatHeader
                conv={activeConv}
                currentUserId={user.id}
                onlineUserIds={onlineUserIds}
                onToggleDetails={() => setDetailsOpen((v) => !v)}
                onBlocked={() => setActive(null)}
              />
              <MessageThread
                messages={messages}
                conv={activeConv}
                currentUserId={user.id}
                typingUserIds={typingUserIds}
                onLoadOlder={loadOlder}
                hasMore={hasMore}
                onVisible={markRead}
                onRetryMessage={retryMessage}
              />
              <MessageComposer
                onSend={async (input) => {
                  await sendMessage(input);
                  reload();
                }}
                onTyping={broadcastTyping}
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <MessageSquare className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-lg font-semibold mb-1">گفتگو را انتخاب کنید</h2>
              <p className="text-sm text-muted-foreground max-w-xs">
                از فهرست کناری یک گفتگو انتخاب کنید یا گفتگوی جدیدی آغاز کنید.
              </p>
            </div>
          )}
        </div>

        {/* Details (left in RTL) */}
        {activeConv && detailsOpen && (
          <div className="hidden lg:block">
            <DetailsPanel
              conv={activeConv}
              currentUserId={user.id}
              onlineUserIds={onlineUserIds}
              onClose={() => setDetailsOpen(false)}
              onBlocked={() => setActive(null)}
            />
          </div>
        )}
      </div>

      <NewConversationModal
        open={newOpen}
        onOpenChange={setNewOpen}
        conversations={conversations}
        onCreated={(id) => {
          setActive(id);
          reload();
        }}
      />
    </div>
  );
}
