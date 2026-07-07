import { useCallback, useEffect, useState } from 'react';
import { supabase, Chat, Profile, Message } from '../lib/supabaseClient';

export interface ChatListEntry {
  chat: Chat;
  otherParticipants: Profile[];
  lastMessage: Message | null;
  unreadCount: number;
  myLastReadAt: string;
}

export function useChats(myId: string | undefined) {
  const [entries, setEntries] = useState<ChatListEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!myId) return;
    setLoading(true);

    const { data: myParticipation } = await supabase
      .from('chat_participants')
      .select('chat_id, last_read_at')
      .eq('user_id', myId);

    const chatIds = (myParticipation ?? []).map((p) => p.chat_id);
    if (chatIds.length === 0) {
      setEntries([]);
      setLoading(false);
      return;
    }

    const readMap = new Map(myParticipation!.map((p) => [p.chat_id, p.last_read_at]));

    const { data: chats } = await supabase
      .from('chats')
      .select('*')
      .in('id', chatIds)
      .order('updated_at', { ascending: false });

    const { data: allParticipants } = await supabase
      .from('chat_participants')
      .select('chat_id, user_id')
      .in('chat_id', chatIds);

    const otherUserIdsByChat = new Map<string, string[]>();
    (allParticipants ?? []).forEach((p) => {
      if (p.user_id === myId) return;
      const list = otherUserIdsByChat.get(p.chat_id) ?? [];
      list.push(p.user_id);
      otherUserIdsByChat.set(p.chat_id, list);
    });

    const allOtherIds = Array.from(new Set(Array.from(otherUserIdsByChat.values()).flat()));
    const { data: profiles } = allOtherIds.length
      ? await supabase.from('profiles').select('*').in('id', allOtherIds)
      : { data: [] as Profile[] };
    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p as Profile]));

    const results: ChatListEntry[] = [];
    for (const chat of chats ?? []) {
      const { data: lastMsgs } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chat.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1);

      const myReadAt = readMap.get(chat.id) ?? new Date(0).toISOString();
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('chat_id', chat.id)
        .neq('sender_id', myId)
        .gt('created_at', myReadAt);

      results.push({
        chat: chat as Chat,
        otherParticipants: (otherUserIdsByChat.get(chat.id) ?? [])
          .map((id) => profileMap.get(id))
          .filter(Boolean) as Profile[],
        lastMessage: (lastMsgs && lastMsgs[0]) ?? null,
        unreadCount: count ?? 0,
        myLastReadAt: myReadAt
      });
    }

    setEntries(results);
    setLoading(false);
  }, [myId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!myId) return;
    const channel = supabase
      .channel('chat-list-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_participants' }, () => load())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [myId, load]);

  return { entries, loading, reload: load };
}
