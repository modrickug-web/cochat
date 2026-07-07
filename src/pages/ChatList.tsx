import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useChats } from '../hooks/useChats';
import { Avatar } from '../components/Avatar';
import { NewChatModal } from '../components/NewChatModal';

function chatDisplayName(entry: ReturnType<typeof useChats>['entries'][number]): string {
  if (entry.chat.is_group) return entry.chat.name ?? 'Group chat';
  return entry.otherParticipants[0]?.display_name ?? 'Unknown user';
}

function relativeTime(iso?: string) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString();
}

export function ChatList() {
  const { profile, session } = useAuth();
  const navigate = useNavigate();
  const { entries, loading } = useChats(session?.user.id);
  const [showNewChat, setShowNewChat] = useState(false);

  return (
    <div className="app-shell">
      <div className="topbar">
        <div onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
          <Avatar name={profile?.display_name ?? '?'} url={profile?.avatar_url} size="sm" />
        </div>
        <div className="topbar-title">CoChat</div>
      </div>

      <div className="chat-list">
        {loading && <div className="spinner" />}
        {!loading && entries.length === 0 && (
          <div className="empty-state">
            No chats yet.<br />Tap the green button to message someone.
          </div>
        )}
        {entries.map((entry) => (
          <div key={entry.chat.id} className="chat-list-item" onClick={() => navigate(`/chat/${entry.chat.id}`)}>
            <Avatar
              name={chatDisplayName(entry)}
              url={entry.chat.is_group ? entry.chat.avatar_url : entry.otherParticipants[0]?.avatar_url}
              online={!entry.chat.is_group && entry.otherParticipants[0]?.is_online}
            />
            <div className="chat-list-content">
              <div className="chat-list-row1">
                <div className="chat-list-name">{chatDisplayName(entry)}</div>
                <div className="chat-list-time">{relativeTime(entry.lastMessage?.created_at)}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="chat-list-preview">
                  {entry.lastMessage
                    ? entry.lastMessage.media_url
                      ? '📷 Photo'
                      : entry.lastMessage.content
                    : 'Say hello 👋'}
                </div>
                {entry.unreadCount > 0 && <div className="unread-badge">{entry.unreadCount}</div>}
              </div>
            </div>
          </div>
        ))}
      </div>

      <button className="fab" onClick={() => setShowNewChat(true)}>
        +
      </button>

      {showNewChat && session && (
        <NewChatModal
          myId={session.user.id}
          onClose={() => setShowNewChat(false)}
          onOpenChat={(chatId) => {
            setShowNewChat(false);
            navigate(`/chat/${chatId}`);
          }}
        />
      )}
    </div>
  );
}
