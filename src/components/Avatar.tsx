import React from 'react';

interface AvatarProps {
  name: string;
  url?: string | null;
  size?: 'sm' | 'md' | 'lg';
  online?: boolean;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ name, url, size = 'md', online }: AvatarProps) {
  const cls = size === 'sm' ? 'avatar avatar-sm' : size === 'lg' ? 'profile-avatar-lg' : 'avatar';
  return (
    <div className={cls} style={url ? { backgroundImage: `url(${url})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
      {!url && initials(name || '?')}
      {online && size !== 'lg' && <span className="online-dot" />}
    </div>
  );
}
