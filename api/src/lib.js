// Shared helpers for the Valora City API.
export const RANK = { user: 0, mod: 1, admin: 2, owner: 3 };
export const now = () => Date.now();

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });

export function randomToken(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function body(req) {
  try { return await req.json(); } catch (e) { return {}; }
}

// Trim + clamp a string field; returns '' for non-strings.
export function str(v, max = 200) {
  if (v == null) return '';
  return String(v).replace(/\u0000/g, '').trim().slice(0, max);
}
export function int(v, def = 0, min = -Infinity, max = Infinity) {
  const n = Number.parseInt(v, 10);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

export async function getSetting(env, key, def) {
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  if (!row) return def;
  try { return JSON.parse(row.value); } catch (e) { return def; }
}
export async function setSetting(env, key, value) {
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(key, JSON.stringify(value)).run();
}

export function apiBase(req) {
  const u = new URL(req.url);
  return u.origin;
}

export function avatarUrl(u, base) {
  if (!u) return null;
  if (u.avatar_key) return `${base}/media/${u.avatar_key}`;
  if (u.discord_avatar) {
    const ext = u.discord_avatar.startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${u.discord_id}/${u.discord_avatar}.${ext}?size=128`;
  }
  return null;
}

// What anyone may see about a user. `viewer` is the signed-in user or null.
export function publicUser(u, base, online = null, viewer = null) {
  if (!u) return null;
  const self = viewer && viewer.id === u.id;
  let presence = 'offline';
  if (online) {
    const p = online[u.id] || online[String(u.id)];
    if (p) presence = u.presence === 'invisible' && !self ? 'offline' : u.presence;
  }
  const staffView = viewer && RANK[viewer.role] >= RANK.mod;
  return {
    id: u.id,
    name: u.display_name,
    username: u.username,
    avatar: avatarUrl(u, base),
    banner: u.banner_key ? `${base}/media/${u.banner_key}` : null,
    role: u.role,
    presence,
    my_presence: self ? u.presence : undefined,
    custom_status: u.custom_status || '',
    char_name: u.char_name || '',
    bio: u.bio || '',
    created_at: u.created_at,
    muted_until: u.muted_until > now() ? u.muted_until : 0,
    mute_reason: (self || staffView) && u.muted_until > now() ? u.mute_reason : undefined,
    banned: staffView ? !!u.banned : undefined,
    gallery_access: staffView ? !!u.gallery_access : undefined,
    discord_id: staffView || self ? u.discord_id : undefined
  };
}

export function isoWeekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((t - y) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(w).padStart(2, '0')}`;
}
export function monthKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export const REACTIONS = ['😀', '❤️', '😂', '😢', '😡', '👍', '✅', '🔥'];

// Links that the chat shows as pictures or videos (allowed even when auto-mod blocks links)
export const MEDIA_RE = /https?:\/\/[^\s]*?(?:\.(?:png|jpe?g|gif|webp|avif|mp4|webm|mov|m4v)(?:\?[^\s]*)?|(?:youtube\.com\/(?:watch\?[^\s]*v=|shorts\/)|youtu\.be\/)[\w-]{6,}[^\s]*)(?=\s|$)/gi;
export const PRESENCES = ['online', 'idle', 'dnd', 'invisible'];
export const IMAGE_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
export const UPLOAD_PURPOSES = ['avatar', 'banner', 'chat', 'gallery', 'staff', 'donate'];
