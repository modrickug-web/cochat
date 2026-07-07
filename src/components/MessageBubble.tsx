import React from 'react';
import { Message, MessageStatus } from '../lib/supabaseClient';

interface Props {
  message: Message;
  isMine: boolean;
  senderName?: string;
  statuses?: MessageStatus[];
  showSenderName?: boolean;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function Ticks({ statuses }: { statuses: MessageStatus[] }) {
  const allRead = statuses.length > 0 && statuses.every((s) => s.status === 'read');
  const anyDelivered = statuses.some((s) => s.status === 'read' || s.status === 'delivered');
  if (!anyDelivered) return <span className="tick">✓</span>;
  return <span className={`tick ${allRead ? 'read' : ''}`}>✓✓</span>;
}

export function MessageBubble({ message, isMine, senderName, statuses = [], showSenderName }: Props) {
  return (
    <div className={`bubble-row ${isMine ? 'out' : 'in'}`}>
      <div className={`bubble ${isMine ? 'out' : 'in'}`}>
        {showSenderName && !isMine && senderName && <div className="bubble-sender">{senderName}</div>}
        {message.media_url && message.media_type === 'image' && (
          <img src={message.media_url} alt="attachment" className="bubble-media" />
        )}
        {message.content && <span>{message.content}</span>}
        <div className="bubble-meta">
          <span>{formatTime(message.created_at)}</span>
          {isMine && <Ticks statuses={statuses} />}
        </div>
      </div>
    </div>
  );
}
