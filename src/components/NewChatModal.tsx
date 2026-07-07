import React, { useEffect, useState } from 'react';
import { supabase, Profile } from '../lib/supabaseClient';
import { Avatar } from './Avatar';

interface Props {
  myId: string;
  onClose: () => void;
  onOpenChat: (chatId: string) => void;
}

export function NewChatModal({ myId, onClose, onOpenChat }: Props) {
  const [users, setUsers] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [groupName, setGroupName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    supabase
      .from('profiles')
      .select('*')
      .neq('id', myId)
      .order('display_name')
      .then(({ data }) => setUsers((data ?? []) as Profile[]));
  }, [myId]);

  const filtered = users.filter((u) => u.display_name.toLowerCase().includes(search.toLowerCase()));

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startDirectChat = async (otherUserId: string) => {
    setCreating(true);
    // Look for an existing 1-1 chat between the two users
    const { data: myChats } = await supabase.from('chat_participants').select('chat_id').eq('user_id', myId);
    const myChatIds = (myChats ?? []).map((c) => c.chat_id);

    if (myChatIds.length > 0) {
      const { data: sharedChats } = await supabase
        .from('chat_participants')
        .select('chat_id')
        .eq('user_id', otherUserId)
        .in('chat_id', myChatIds);

      for (const row of sharedChats ?? []) {
        const { data: chat } = await supabase.from('chats').select('*').eq('id', row.chat_id).single();
        if (chat && !chat.is_group) {
          setCreating(false);
          onOpenChat(chat.id);
          return;
        }
      }
    }

    const { data: newChat, error } = await supabase
      .from('chats')
      .insert({ is_group: false, created_by: myId })
      .select()
      .single();

    if (error || !newChat) {
      setCreating(false);
      return;
    }

    await supabase.from('chat_participants').insert([
      { chat_id: newChat.id, user_id: myId },
      { chat_id: newChat.id, user_id: otherUserId }
    ]);

    setCreating(false);
    onOpenChat(newChat.id);
  };

  const createGroup = async () => {
    if (selected.size < 2 || !groupName.trim()) return;
    setCreating(true);
    const { data: newChat, error } = await supabase
      .from('chats')
      .insert({ is_group: true, name: groupName.trim(), created_by: myId })
      .select()
      .single();

    if (error || !newChat) {
      setCreating(false);
      return;
    }

    const rows = [
      { chat_id: newChat.id, user_id: myId, is_admin: true },
      ...Array.from(selected).map((uid) => ({ chat_id: newChat.id, user_id: uid, is_admin: false }))
    ];
    await supabase.from('chat_participants').insert(rows);

    setCreating(false);
    onOpenChat(newChat.id);
  };

  const groupMode = selected.size > 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ height: '85%' }}>
        <div className="modal-header">
          <span>{groupMode ? `New group (${selected.size} selected)` : 'New chat'}</span>
          <button className="icon-btn" style={{ color: '#111B21' }} onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-search">
          <input
            placeholder="Search contacts"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {groupMode && (
          <div style={{ padding: '0 16px 10px' }}>
            <input
              placeholder="Group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #D1D7DB' }}
            />
          </div>
        )}
        <div className="modal-list">
          {filtered.length === 0 && (
            <div className="empty-state">No other users yet. Once someone else signs up, they'll appear here.</div>
          )}
          {filtered.map((u) => (
            <div
              key={u.id}
              className="select-row"
              onClick={() => (groupMode ? toggle(u.id) : startDirectChat(u.id))}
            >
              <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggle(u.id)} onClick={(e) => e.stopPropagation()} />
              <Avatar name={u.display_name} url={u.avatar_url} online={u.is_online} />
              <div>
                <div style={{ fontWeight: 600 }}>{u.display_name}</div>
                <div style={{ fontSize: 12.5, color: '#667781' }}>{u.status_text}</div>
              </div>
            </div>
          ))}
        </div>
        {groupMode && (
          <div className="modal-footer">
            <button className="btn-primary" disabled={selected.size < 2 || !groupName.trim() || creating} onClick={createGroup}>
              {creating ? 'Creating…' : 'Create group'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
