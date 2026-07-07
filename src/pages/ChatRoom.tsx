import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useMessages } from '../hooks/useMessages';
import { supabase, Chat, Profile } from '../lib/supabaseClient';
import { Avatar } from '../components/Avatar';
import { MessageBubble } from '../components/MessageBubble';

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(d, today)) return 'Today';
  if (sameDay(d, yesterday)) return 'Yesterday';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function ChatRoom() {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const myId = session?.user.id;
  const { messages, statusByMessage, sendMessage, bottomRef } = useMessages(chatId, myId);

  const [chat, setChat] = useState<Chat | null>(null);
  const [participants, setParticipants] = useState<Profile[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!chatId) return;
    supabase.from('chats').select('*').eq('id', chatId).single().then(({ data }) => setChat(data as Chat));

    supabase
      .from('chat_participants')
      .select('user_id')
      .eq('chat_id', chatId)
      .then(async ({ data }) => {
        const ids = (data ?? []).map((p) => p.user_id);
        if (ids.length === 0) return;
        const { data: profiles } = await supabase.from('profiles').select('*').in('id', ids);
        setParticipants((profiles ?? []) as Profile[]);
      });
  }, [chatId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const profileFor = (userId: string | null) => participants.find((p) => p.id === userId);

  const otherParticipant = !chat?.is_group ? participants.find((p) => p.id !== myId) : undefined;
  const headerName = chat?.is_group ? chat.name ?? 'Group' : otherParticipant?.display_name ?? '...';
  const headerStatus = chat?.is_group
    ? `${participants.length} participants`
    : otherParticipant?.is_online
    ? 'online'
    : otherParticipant?.last_seen
    ? `last seen ${new Date(otherParticipant.last_seen).toLocaleString()}`
    : '';

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft('');
    await sendMessage(text);
    setSending(false);
  };

  const handleAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !chatId || !myId) return;
    setSending(true);
    const path = `${chatId}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage.from('chat-media').upload(path, file);
    if (!uploadError) {
      const { data: pub } = supabase.storage.from('chat-media').getPublicUrl(path);
      await sendMessage('', pub.publicUrl, 'image');
    }
    setSending(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  let lastDay = '';

  return (
    <div className="app-shell">
      <div className="topbar chat-room-header">
        <button className="icon-btn" onClick={() => navigate('/')}>
          ←
        </button>
        <Avatar
          name={headerName}
          url={chat?.is_group ? chat.avatar_url : otherParticipant?.avatar_url}
          size="sm"
          online={!chat?.is_group && otherParticipant?.is_online}
        />
        <div className="chat-room-header-info">
          <div className="chat-room-name">{headerName}</div>
          <div className="chat-room-status">{headerStatus}</div>
        </div>
      </div>

      <div className="messages-scroll" ref={scrollRef}>
        {messages.map((m) => {
          const day = dayLabel(m.created_at);
          const showDivider = day !== lastDay;
          lastDay = day;
          const sender = profileFor(m.sender_id);
          return (
            <React.Fragment key={m.id}>
              {showDivider && <div className="date-divider">{day}</div>}
              <MessageBubble
                message={m}
                isMine={m.sender_id === myId}
                senderName={sender?.display_name}
                showSenderName={!!chat?.is_group}
                statuses={statusByMessage[m.id] ?? []}
              />
            </React.Fragment>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="composer">
        <button className="attach-btn" onClick={() => fileInputRef.current?.click()} disabled={sending}>
          📎
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAttach} />
        <div className="composer-input-wrap">
          <textarea
            rows={1}
            placeholder="Message"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
        </div>
        <button className="send-btn" onClick={handleSend} disabled={sending || !draft.trim()}>
          ➤
        </button>
      </div>
    </div>
  );
}
