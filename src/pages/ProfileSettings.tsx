import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { Avatar } from '../components/Avatar';

export function ProfileSettings() {
  const { profile, session, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [statusText, setStatusText] = useState(profile?.status_text ?? '');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const save = async () => {
    if (!session) return;
    setSaving(true);
    await supabase
      .from('profiles')
      .update({ display_name: displayName, status_text: statusText })
      .eq('id', session.user.id);
    await refreshProfile();
    setSaving(false);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session) return;
    const path = `${session.user.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (!error) {
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
      await supabase.from('profiles').update({ avatar_url: pub.publicUrl }).eq('id', session.user.id);
      await refreshProfile();
    }
  };

  return (
    <div className="app-shell">
      <div className="topbar">
        <button className="icon-btn" onClick={() => navigate('/')}>
          ←
        </button>
        <div className="topbar-title">Profile</div>
      </div>

      <div className="profile-screen">
        <div className="profile-hero">
          <div style={{ position: 'relative' }} onClick={() => fileInputRef.current?.click()}>
            <Avatar name={profile?.display_name ?? '?'} url={profile?.avatar_url} size="lg" />
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
          <div style={{ color: 'white', fontSize: 13, opacity: 0.8 }}>Tap photo to change</div>
        </div>

        <div className="profile-fields">
          <div className="field">
            <label>Display name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div className="field">
            <label>Status</label>
            <input value={statusText} onChange={(e) => setStatusText(e.target.value)} />
          </div>
          <div className="field">
            <label>Email</label>
            <input value={session?.user.email ?? ''} disabled />
          </div>
          <button className="btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <button
            className="btn-primary"
            style={{ background: '#EA0038', marginTop: 12 }}
            onClick={async () => {
              await signOut();
              navigate('/login');
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
