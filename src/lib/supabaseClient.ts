import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  // eslint-disable-next-line no-console
  console.error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env first.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false
  },
  realtime: {
    params: { eventsPerSecond: 10 }
  }
});

// ---- Shared types, matching the Postgres schema exactly ----

export interface Profile {
  id: string;
  display_name: string;
  phone: string | null;
  avatar_url: string | null;
  status_text: string | null;
  is_online: boolean;
  last_seen: string;
  created_at: string;
}

export interface Chat {
  id: string;
  is_group: boolean;
  name: string | null;
  avatar_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatParticipant {
  chat_id: string;
  user_id: string;
  is_admin: boolean;
  joined_at: string;
  last_read_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string | null;
  content: string | null;
  media_url: string | null;
  media_type: 'image' | 'video' | 'audio' | 'file' | null;
  reply_to_id: string | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
}

export interface MessageStatus {
  message_id: string;
  user_id: string;
  status: 'sent' | 'delivered' | 'read';
  updated_at: string;
}
