# CoChat

A WhatsApp-style messaging app: React + TypeScript frontend, wrapped as a native iOS/Android app with Capacitor, backed by your Supabase project (`r-delocker`, project ref `drqoxrmnlqvqrcchmfqo`).

## What's already done for you

The Supabase backend is fully set up and live — you don't need to run any SQL yourself:

- **Tables**: `profiles`, `chats`, `chat_participants`, `messages`, `message_status`
- **Triggers**: auto-creates a `profiles` row on signup; bumps `chats.updated_at` on new messages
- **Row Level Security**: enabled on every table — users only ever see chats they participate in
- **Realtime**: enabled on `messages`, `message_status`, `chat_participants`, `profiles`
- **Storage**: `avatars` and `chat-media` public buckets with policies
- Security advisories reviewed and hardened (pinned function search paths, revoked unnecessary public execute on trigger functions)

## Features implemented

- Email/password auth (sign up, sign in, sign out) with an auto-created profile
- 1-on-1 chats and group chats (create groups, add multiple people)
- Real-time message delivery (Supabase Realtime, no polling)
- Read receipts — single/double/blue tick semantics like WhatsApp
- Online / last-seen status per user
- Image attachments (camera roll or file picker) uploaded to Supabase Storage
- Unread message badges and chat list sorted by latest activity
- Editable profile: display name, status text, avatar
- WhatsApp-style UI: teal header, green accents, chat bubbles, date dividers

## 1. Run it in the browser first

```bash
cd cochat
npm install
cp .env.example .env   # already pre-filled with your Supabase URL + anon key
npm run dev
```

Open the printed localhost URL. Sign up two different accounts (e.g. two browser profiles or incognito) to test real-time chat between them.

## 2. Turn it into a native app with Capacitor

Capacitor wraps the built web app in a native shell. This step needs to run on your machine (it needs Xcode for iOS or Android Studio for Android — this sandbox doesn't have those installed).

```bash
npm run build              # builds the web app into dist/
npx cap add android        # one-time: adds the native android/ project
npx cap add ios            # one-time: adds the native ios/ project (macOS + Xcode only)
npx cap sync                # copies the web build + plugins into both native projects
```

Then open and run:

```bash
npx cap open android   # opens Android Studio
npx cap open ios       # opens Xcode
```

From there, hit Run in Android Studio / Xcode like any native project. Whenever you change the web code, re-run `npm run build && npx cap sync` to push the update into the native shells.

### Included native plugins

- `@capacitor/camera` — for taking photos directly (wired up for future use; the current image picker uses a plain file input which also works fine inside Capacitor's WebView)
- `@capacitor/push-notifications` — scaffolded for future push support (not wired to a push server yet)
- `@capacitor/status-bar` — colors the native status bar to match the app's teal header

## 3. Project structure

```
cochat/
  capacitor.config.ts       # app id: com.cochat.app, app name: CoChat
  src/
    lib/supabaseClient.ts   # Supabase client + shared TypeScript types
    contexts/AuthContext.tsx
    hooks/useChats.ts        # chat list + unread counts, realtime
    hooks/useMessages.ts     # messages in a room, read receipts, realtime
    components/              # Avatar, MessageBubble, NewChatModal
    pages/                    # Login, Signup, ChatList, ChatRoom, ProfileSettings
```

## 4. Database reference

```
profiles(id, display_name, phone, avatar_url, status_text, is_online, last_seen, created_at)
chats(id, is_group, name, avatar_url, created_by, created_at, updated_at)
chat_participants(chat_id, user_id, is_admin, joined_at, last_read_at)
messages(id, chat_id, sender_id, content, media_url, media_type, reply_to_id, created_at, edited_at, deleted_at)
message_status(message_id, user_id, status, updated_at)   -- status: sent | delivered | read
```

Supabase project dashboard: https://supabase.com/dashboard/project/drqoxrmnlqvqrcchmfqo

## 5. Things you may want to add next

- Push notifications (server-side trigger + `@capacitor/push-notifications` registration)
- Phone-number/OTP auth instead of email+password (Supabase supports this, needs an SMS provider configured in the dashboard)
- Voice messages / video attachments (schema already supports `media_type = 'audio' | 'video'`)
- Message editing/deleting UI (columns `edited_at` / `deleted_at` already exist)
- Group admin controls (remove member, promote admin — `chat_participants.is_admin` already exists)
