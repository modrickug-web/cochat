import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, Message, MessageStatus } from '../lib/supabaseClient';

export function useMessages(chatId: string | undefined, myId: string | undefined) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [statusByMessage, setStatusByMessage] = useState<Record<string, MessageStatus[]>>({});
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadStatuses = useCallback(async (messageIds: string[]) => {
    if (messageIds.length === 0) return;
    const { data } = await supabase.from('message_status').select('*').in('message_id', messageIds);
    const grouped: Record<string, MessageStatus[]> = {};
    (data ?? []).forEach((s) => {
      grouped[s.message_id] = grouped[s.message_id] ?? [];
      grouped[s.message_id].push(s as MessageStatus);
    });
    setStatusByMessage(grouped);
  }, []);

  const load = useCallback(async () => {
    if (!chatId) return;
    setLoading(true);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true });
    setMessages((data ?? []) as Message[]);
    await loadStatuses((data ?? []).map((m) => m.id));
    setLoading(false);
  }, [chatId, loadStatuses]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: new/updated messages in this chat
  useEffect(() => {
    if (!chatId) return;
    const channel = supabase
      .channel(`chat-room-${chatId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
        (payload) => {
          setMessages((prev) => prev.map((m) => (m.id === payload.new.id ? (payload.new as Message) : m)));
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_status' }, () => {
        setMessages((current) => {
          loadStatuses(current.map((m) => m.id));
          return current;
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId, loadStatuses]);

  // Mark incoming messages as read once they've been fetched/rendered
  useEffect(() => {
    if (!chatId || !myId || messages.length === 0) return;
    const incoming = messages.filter((m) => m.sender_id !== myId);
    if (incoming.length === 0) return;

    (async () => {
      const rows = incoming.map((m) => ({ message_id: m.id, user_id: myId, status: 'read' as const }));
      await supabase.from('message_status').upsert(rows, { onConflict: 'message_id,user_id' });
      await supabase
        .from('chat_participants')
        .update({ last_read_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .eq('user_id', myId);
    })();
  }, [chatId, myId, messages]);

  const sendMessage = async (content: string, mediaUrl?: string, mediaType?: Message['media_type']) => {
    if (!chatId || !myId) return;
    const { error } = await supabase.from('messages').insert({
      chat_id: chatId,
      sender_id: myId,
      content: content || null,
      media_url: mediaUrl ?? null,
      media_type: mediaType ?? null
    });
    return error;
  };

  return { messages, statusByMessage, loading, sendMessage, bottomRef, reload: load };
}
