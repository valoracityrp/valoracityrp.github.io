// Valora City Roleplay — backend API (Cloudflare Worker)
import { ChatHub } from './hub.js';
import {
  RANK, now, HttpError, fail, json, randomToken, body, str, int, getSetting, setSetting,
  apiBase, publicUser, isoWeekKey, monthKey, REACTIONS, PRESENCES, IMAGE_TYPES, UPLOAD_PURPOSES, MEDIA_RE
} from './lib.js';
import { adminRoutes } from './admin.js';

export { ChatHub };

const SESSION_DAYS = 30;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }), env, origin);
    try {
      if (url.pathname === '/ws') return await connectSocket(req, env, url);
      const res = await route(req, env, url, ctx);
      return withCors(res, env, origin);
    } catch (e) {
      if (e instanceof HttpError) return withCors(json({ error: e.message }, e.status), env, origin);
      console.error(e && e.stack || e);
      return withCors(json({ error: 'Something went wrong on our side. Try again.' }, 500), env, origin);
    }
  }
};

function allowedOrigins(env) {
  return [env.SITE_ORIGIN, ...(env.DEV_ORIGINS || '').split(',')].map(s => (s || '').trim()).filter(Boolean);
}
function withCors(res, env, origin) {
  const h = new Headers(res.headers);
  if (allowedOrigins(env).includes(origin)) {
    h.set('Access-Control-Allow-Origin', origin);
    h.set('Vary', 'Origin');
    h.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Purpose');
    h.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    h.set('Access-Control-Max-Age', '86400');
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

// ───────────────────────── auth ─────────────────────────
export async function currentUser(req, env, token) {
  const auth = req.headers.get('Authorization') || '';
  const t = token || (auth.startsWith('Bearer ') ? auth.slice(7) : '');
  if (!t) return null;
  const row = await env.DB.prepare(
    'SELECT u.* , s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'
  ).bind(t).first();
  if (!row || row.expires_at < now() || row.banned) return null;
  return row;
}
export async function need(req, env, minRole = 'user') {
  const u = await currentUser(req, env);
  if (!u) fail(401, 'Please sign in with Discord first.');
  if (RANK[u.role] < RANK[minRole]) fail(403, 'You do not have permission to do that.');
  return u;
}
const isGalleryManager = (u) => u && (u.role === 'owner' || (RANK[u.role] >= RANK.mod && u.gallery_access));

export function hub(env) {
  return env.HUB.get(env.HUB.idFromName('main'));
}
export async function hubPost(env, path, data) {
  try {
    await hub(env).fetch('https://hub' + path, { method: 'POST', body: JSON.stringify(data) });
  } catch (e) { console.error('hub', path, e); }
}
async function onlineMap(env) {
  try { return await (await hub(env).fetch('https://hub/online')).json(); } catch (e) { return {}; }
}

async function connectSocket(req, env, url) {
  const u = await currentUser(req, env, url.searchParams.get('token') || '');
  if (!u) return new Response('Unauthorized', { status: 401 });
  const headers = new Headers(req.headers);
  headers.set('X-UID', String(u.id));
  headers.set('X-Rank', String(RANK[u.role]));
  headers.set('X-Presence', u.presence);
  await env.DB.prepare('UPDATE users SET last_seen = ? WHERE id = ?').bind(now(), u.id).run();
  return hub(env).fetch(new Request('https://hub/connect', { headers }));
}

async function discordStart(req, env) {
  if (!env.DISCORD_CLIENT_ID) fail(500, 'Discord login is not configured yet.');
  const state = randomToken(16);
  await env.DB.prepare('DELETE FROM oauth_states WHERE created_at < ?').bind(now() - 600000).run();
  await env.DB.prepare('INSERT INTO oauth_states (state, created_at) VALUES (?, ?)').bind(state, now()).run();
  const p = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    redirect_uri: `${apiBase(req)}/auth/callback`,
    response_type: 'code',
    scope: 'identify',
    state,
    prompt: 'none'
  });
  return Response.redirect(`https://discord.com/oauth2/authorize?${p}`, 302);
}

async function discordCallback(req, env, url) {
  const site = env.SITE_ORIGIN;
  const back = (hash) => Response.redirect(`${site}/signin.html#${hash}`, 302);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) return back('error=cancelled');
  const st = await env.DB.prepare('SELECT * FROM oauth_states WHERE state = ?').bind(state).first();
  if (!st || st.created_at < now() - 600000) return back('error=expired');
  await env.DB.prepare('DELETE FROM oauth_states WHERE state = ?').bind(state).run();

  const tokRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${apiBase(req)}/auth/callback`
    })
  });
  if (!tokRes.ok) return back('error=discord');
  const tok = await tokRes.json();
  const meRes = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${tok.access_token}` } });
  if (!meRes.ok) return back('error=discord');
  const d = await meRes.json();

  let u = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?').bind(d.id).first();
  const isOwner = env.OWNER_DISCORD_ID && String(env.OWNER_DISCORD_ID).trim() === d.id;
  let isNew = false;
  if (!u) {
    isNew = true;
    const role = isOwner ? 'owner' : 'user';
    await env.DB.prepare(
      'INSERT INTO users (discord_id, username, display_name, discord_avatar, role, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(d.id, d.username, (d.global_name || d.username).slice(0, 32), d.avatar || null, role, now(), now()).run();
    u = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?').bind(d.id).first();
  } else {
    await env.DB.prepare('UPDATE users SET username = ?, discord_avatar = ?, role = CASE WHEN ? THEN \'owner\' ELSE role END WHERE id = ?')
      .bind(d.username, d.avatar || null, isOwner ? 1 : 0, u.id).run();
  }
  if (u.banned) return back('error=banned');
  const token = randomToken(32);
  await env.DB.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(token, u.id, now(), now() + SESSION_DAYS * 86400000).run();
  return back(`token=${token}${isNew || !u.agreed_rules ? '&setup=1' : ''}`);
}

// ───────────────────────── helpers ─────────────────────────
async function serverStatus(env) {
  const s = await getSetting(env, 'server', { ip: '', port: '30120', max: 64, state: 'auto' });
  const hb = await getSetting(env, 'heartbeat', null);
  const addr = s.ip ? `${s.ip}${s.port ? ':' + s.port : ''}` : '';
  let state = 'offline', players = 0, max = Number(s.max) || 64;
  if (s.state === 'maint') state = 'maintenance';
  else if (s.state === 'off') state = 'offline';
  else if (hb && now() - hb.at < 180000) { state = 'online'; players = hb.players || 0; max = hb.max || max; }
  return { state, players, max, address: addr, connect: addr ? `fivem://connect/${addr}` : '', command: addr ? `connect ${addr}` : '' };
}

async function usersByIds(env, ids) {
  const list = [...new Set(ids.filter(Boolean).map(Number))];
  if (!list.length) return {};
  const rows = await env.DB.prepare(`SELECT * FROM users WHERE id IN (${list.map(() => '?').join(',')})`).bind(...list).all();
  return Object.fromEntries(rows.results.map(r => [r.id, r]));
}

async function modLog(env, actor, action, target, detail) {
  await env.DB.prepare('INSERT INTO modlog (actor_id, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(actor ? actor.id : null, action, target || '', detail || '', now()).run();
  // mirror into the #mod-log channel if it exists
  const ch = await env.DB.prepare("SELECT id FROM channels WHERE name = 'mod-log' LIMIT 1").first();
  if (ch && actor) {
    const text = `${action}${target ? ' · ' + target : ''}${detail ? ' — ' + detail : ''}`;
    const r = await env.DB.prepare('INSERT INTO messages (room, user_id, text, created_at) VALUES (?, ?, ?, ?) RETURNING id')
      .bind(`c:${ch.id}`, actor.id, text, now()).first();
    await hubPost(env, '/broadcast', { minRank: RANK.mod, payload: { t: 'msg', room: `c:${ch.id}`, id: r.id } });
  }
}

async function canSeeRoom(env, u, room) {
  const [kind, idStr] = room.split(':');
  const id = Number(idStr);
  if (kind === 'c') {
    const ch = await env.DB.prepare('SELECT ch.*, c.staff_only FROM channels ch JOIN categories c ON c.id = ch.category_id WHERE ch.id = ?').bind(id).first();
    if (!ch) fail(404, 'Channel not found.');
    if (ch.staff_only && RANK[u.role] < RANK.mod) fail(403, 'Staff only.');
    return { kind, ch };
  }
  if (kind === 'd') {
    const dm = await env.DB.prepare('SELECT * FROM dms WHERE id = ?').bind(id).first();
    if (!dm || (dm.a !== u.id && dm.b !== u.id)) fail(404, 'Conversation not found.');
    return { kind, dm, other: dm.a === u.id ? dm.b : dm.a };
  }
  fail(400, 'Bad room.');
}

async function hydrateMessages(env, rows, base, viewer, online) {
  const userIds = rows.map(r => r.user_id);
  const replyIds = rows.map(r => r.reply_to).filter(Boolean);
  let replies = {};
  if (replyIds.length) {
    const rr = await env.DB.prepare(`SELECT id, user_id, text, deleted FROM messages WHERE id IN (${replyIds.map(() => '?').join(',')})`).bind(...replyIds).all();
    replies = Object.fromEntries(rr.results.map(r => [r.id, r]));
    rr.results.forEach(r => userIds.push(r.user_id));
  }
  const users = await usersByIds(env, userIds);
  const ids = rows.map(r => r.id);
  let reacts = {};
  if (ids.length) {
    const rr = await env.DB.prepare(`SELECT message_id, emoji, COUNT(*) n, SUM(CASE WHEN user_id = ? THEN 1 ELSE 0 END) me FROM reactions WHERE message_id IN (${ids.map(() => '?').join(',')}) GROUP BY message_id, emoji`)
      .bind(viewer.id, ...ids).all();
    for (const r of rr.results) (reacts[r.message_id] ||= []).push({ emoji: r.emoji, n: r.n, me: !!r.me });
  }
  return rows.map(r => {
    const rep = r.reply_to && replies[r.reply_to];
    return {
      id: r.id, room: r.room, text: r.deleted ? '' : r.text, deleted: !!r.deleted,
      image: r.image_key && !r.deleted ? `${base}/media/${r.image_key}` : null,
      created_at: r.created_at,
      user: publicUser(users[r.user_id], base, online, viewer),
      reply: rep && !rep.deleted ? { id: rep.id, user: users[rep.user_id] ? users[rep.user_id].display_name : 'Unknown', text: rep.text.replace(MEDIA_RE, '[media]').slice(0, 120) } : null,
      reactions: reacts[r.id] || []
    };
  });
}

function automodCheck(raw, am) {
  const text = raw.replace(MEDIA_RE, ' ');
  const t = text.toLowerCase();
  if (am.invites && /(discord\.gg\/|discord\.com\/invite|cfx\.re\/join|fivem:\/\/)/i.test(text)) return 'Server invites are not allowed.';
  if (am.links && /(https?:\/\/|www\.)/i.test(text)) return 'Links are not allowed here.';
  if ((am.words || []).some(w => w && t.includes(String(w).toLowerCase()))) return 'Your message has a blocked word.';
  if (am.caps) {
    const letters = text.replace(/[^a-z]/gi, '');
    if (letters.length > 10 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) return 'Too many capital letters.';
  }
  return null;
}

async function actOn(env, actor, targetId) {
  const t = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
  if (!t) fail(404, 'User not found.');
  if (t.id === actor.id) fail(400, 'You cannot do that to yourself.');
  if (RANK[t.role] >= RANK[actor.role]) fail(403, 'You can only act on people below your rank.');
  return t;
}

// ───────────────────────── router ─────────────────────────
async function route(req, env, url, ctx) {
  const p = url.pathname.replace(/\/+$/, '') || '/';
  const m = req.method;
  const base = apiBase(req);
  let r;

  if (p === '/' ) return json({ ok: true, name: 'Valora City API' });
  if (p === '/auth/discord') return discordStart(req, env);
  if (p === '/auth/callback') return discordCallback(req, env, url);

  if ((r = p.match(/^\/media\/(.+)$/)) && m === 'GET') {
    const { value, metadata } = await env.MEDIA.getWithMetadata(decodeURIComponent(r[1]), { type: 'stream' });
    if (!value) return new Response('Not found', { status: 404 });
    return new Response(value, { headers: { 'Content-Type': (metadata && metadata.type) || 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  }

  // ── public ──
  if (p === '/api/site' && m === 'GET') {
    const ann = await getSetting(env, 'announcement', { on: false });
    const showAnn = ann.on && ann.text && (!ann.until || ann.until > now());
    const links = await getSetting(env, 'links', { discord: '' });
    const d = await getSetting(env, 'donate', { on: false });
    const donate = d.on && d.qr_key ? { qr: `${base}/media/${d.qr_key}`, name: d.name || '', message: d.message || '', discord: d.discord == null ? 'bosskatzzz' : d.discord } : null;
    return json({ server: await serverStatus(env), announcement: showAnn ? ann : null, links, donate });
  }
  if (p === '/api/visit' && m === 'POST') {
    const b = await body(req);
    const vid = String(b.vid || '').replace(/[^a-f0-9]/g, '').slice(0, 32);
    if (vid.length < 16) fail(400, 'Bad visitor id.');
    const cc = String((req.cf && req.cf.country) || 'XX').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'XX';
    await env.DB.prepare('INSERT INTO visitors (vid, country, first_seen, last_seen) VALUES (?, ?, ?, ?) ON CONFLICT(vid) DO UPDATE SET last_seen = excluded.last_seen')
      .bind(vid, cc === 'T1' ? 'XX' : cc, now(), now()).run();
    return json({ ok: true });
  }
  if (p === '/api/stats' && m === 'GET') {
    const dayStart = new Date(); dayStart.setUTCHours(-8, 0, 0, 0); if (Date.now() - dayStart.getTime() >= 86400000) dayStart.setUTCDate(dayStart.getUTCDate() + 1);
    const q = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).first()).n;
    const countries = (await env.DB.prepare("SELECT country c, COUNT(*) n FROM visitors WHERE country != 'XX' GROUP BY country ORDER BY n DESC LIMIT 40").all()).results;
    return json({
      members: await q('SELECT COUNT(*) n FROM users WHERE banned = 0'),
      visitors: await q('SELECT COUNT(*) n FROM visitors'),
      today: await q('SELECT COUNT(*) n FROM visitors WHERE last_seen >= ?', dayStart.getTime()),
      countries
    }, 200, { 'Cache-Control': 'public, max-age=60' });
  }
  if (p === '/api/features' && m === 'GET') {
    return json((await env.DB.prepare('SELECT * FROM features ORDER BY sort, id').all()).results);
  }
  if (p === '/api/rules' && m === 'GET') {
    const secs = (await env.DB.prepare('SELECT * FROM rule_sections ORDER BY sort, id').all()).results;
    const rules = (await env.DB.prepare('SELECT * FROM rules ORDER BY sort, id').all()).results;
    return json(secs.map(s => ({ ...s, rules: rules.filter(x => x.section_id === s.id) })));
  }
  if (p === '/api/gallery' && m === 'GET') {
    const rows = (await env.DB.prepare("SELECT * FROM gallery WHERE status = 'live' ORDER BY id DESC LIMIT 300").all()).results;
    return json(rows.map(g => ({ id: g.id, caption: g.caption, category: g.category, image: `${base}/media/${g.image_key}` })));
  }
  if (p === '/api/staff' && m === 'GET') {
    const rows = (await env.DB.prepare('SELECT * FROM staff ORDER BY sort, id').all()).results;
    return json(rows.map(s => ({ ...s, avatar: s.avatar_key ? `${base}/media/${s.avatar_key}` : null })));
  }
  if (p === '/api/updates' && m === 'GET') {
    return json((await env.DB.prepare('SELECT * FROM updates ORDER BY pinned DESC, created_at DESC LIMIT 100').all()).results);
  }
  if (p === '/api/businesses' && m === 'GET') {
    return json((await env.DB.prepare("SELECT * FROM businesses WHERE status = 'live' ORDER BY hiring DESC, name").all()).results);
  }
  if (p === '/api/jobs' && m === 'GET') {
    return json((await env.DB.prepare('SELECT * FROM jobs ORDER BY sort, id').all()).results);
  }
  if (p === '/api/leaderboard' && m === 'GET') {
    const period = url.searchParams.get('period') || 'week';
    let q;
    if (period === 'month') q = env.DB.prepare('SELECT name, job, minutes_month m FROM playtime WHERE month_key = ? ORDER BY minutes_month DESC LIMIT 25').bind(monthKey());
    else if (period === 'all') q = env.DB.prepare('SELECT name, job, minutes_all m FROM playtime ORDER BY minutes_all DESC LIMIT 25');
    else q = env.DB.prepare('SELECT name, job, minutes_week m FROM playtime WHERE week_key = ? ORDER BY minutes_week DESC LIMIT 25').bind(isoWeekKey());
    const rows = (await q.all()).results;
    return json(rows.map((x, i) => ({ rank: i + 1, name: x.name, job: x.job, hours: Math.round(x.m / 6) / 10 })));
  }

  // ── FiveM server → website ──
  if (p === '/api/server/heartbeat' && m === 'POST') {
    if (!env.SERVER_KEY || req.headers.get('Authorization') !== `Bearer ${env.SERVER_KEY}`) fail(401, 'Bad server key.');
    const b = await body(req);
    const prev = await getSetting(env, 'heartbeat', null);
    const mins = prev ? Math.min(3, Math.max(0, Math.round((now() - prev.at) / 60000))) : 1;
    await setSetting(env, 'heartbeat', { at: now(), players: int(b.players, 0, 0, 2048), max: int(b.max, 64, 1, 2048) });
    const wk = isoWeekKey(), mo = monthKey();
    const list = Array.isArray(b.online) ? b.online.slice(0, 1024) : [];
    if (mins > 0 && list.length) {
      const stmt = env.DB.prepare(`INSERT INTO playtime (license, name, job, minutes_all, week_key, minutes_week, month_key, minutes_month, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?4, ?6, ?4, ?7)
        ON CONFLICT(license) DO UPDATE SET name = ?2, job = ?3, minutes_all = minutes_all + ?4,
          minutes_week = CASE WHEN week_key = ?5 THEN minutes_week + ?4 ELSE ?4 END, week_key = ?5,
          minutes_month = CASE WHEN month_key = ?6 THEN minutes_month + ?4 ELSE ?4 END, month_key = ?6, updated_at = ?7`);
      await env.DB.batch(list.filter(x => x && x.license).map(x => stmt.bind(str(x.license, 80), str(x.name, 40) || 'Unknown', str(x.job, 40), mins, wk, mo, now())));
    }
    return json({ ok: true });
  }

  // ── account ──
  if (p === '/api/me' && m === 'GET') {
    const u = await need(req, env);
    return json({ ...publicUser(u, base, { [u.id]: u.presence }, u), my_presence: u.presence, agreed_rules: !!u.agreed_rules,
      perms: { mod: RANK[u.role] >= RANK.mod, admin: RANK[u.role] >= RANK.admin, owner: u.role === 'owner', gallery: !!isGalleryManager(u) } });
  }
  if (p === '/api/me' && m === 'PATCH') {
    const u = await need(req, env);
    const b = await body(req);
    const f = {};
    if ('display_name' in b) { f.display_name = str(b.display_name, 32); if (f.display_name.length < 2) fail(400, 'Display name is too short.'); }
    if ('char_name' in b) f.char_name = str(b.char_name, 40);
    if ('bio' in b) f.bio = str(b.bio, 300);
    if ('custom_status' in b) f.custom_status = str(b.custom_status, 60);
    if ('presence' in b) { if (!PRESENCES.includes(b.presence)) fail(400, 'Bad status.'); f.presence = b.presence; }
    if ('agreed_rules' in b) f.agreed_rules = b.agreed_rules ? 1 : 0;
    if ('avatar_key' in b) { if (b.avatar_key && !String(b.avatar_key).startsWith('avatar/')) fail(400, 'Bad image.'); f.avatar_key = b.avatar_key || null; }
    if ('banner_key' in b) { if (b.banner_key && !String(b.banner_key).startsWith('banner/')) fail(400, 'Bad image.'); f.banner_key = b.banner_key || null; }
    const keys = Object.keys(f);
    if (keys.length) await env.DB.prepare(`UPDATE users SET ${keys.map(k => k + ' = ?').join(', ')} WHERE id = ?`).bind(...keys.map(k => f[k]), u.id).run();
    if (f.presence) await hubPost(env, '/update', { uid: u.id, presence: f.presence });
    if (f.custom_status != null || f.display_name || 'avatar_key' in f) await hubPost(env, '/broadcast', { payload: { t: 'user', uid: u.id } });
    return json({ ok: true });
  }
  if (p === '/api/logout' && m === 'POST') {
    const auth = req.headers.get('Authorization') || '';
    if (auth.startsWith('Bearer ')) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(auth.slice(7)).run();
    return json({ ok: true });
  }
  if (p === '/api/upload' && m === 'POST') {
    const u = await need(req, env);
    const purpose = req.headers.get('X-Purpose') || 'chat';
    if (!UPLOAD_PURPOSES.includes(purpose)) fail(400, 'Bad upload type.');
    if ((purpose === 'staff' || purpose === 'donate') && RANK[u.role] < RANK.admin) fail(403, 'Admins only.');
    if (u.muted_until > now() && purpose === 'chat') fail(403, 'You are muted.');
    const type = (req.headers.get('Content-Type') || '').split(';')[0];
    const ext = IMAGE_TYPES[type];
    if (!ext) fail(400, 'Only PNG, JPG, WebP or GIF images.');
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 3 * 1024 * 1024) fail(413, 'Image is too big (max 3 MB).');
    const key = `${purpose}/${u.id}-${randomToken(8)}.${ext}`;
    await env.MEDIA.put(key, buf, { metadata: { type, by: u.id } });
    return json({ key, url: `${base}/media/${key}` });
  }
  if ((r = p.match(/^\/api\/users\/(\d+)$/)) && m === 'GET') {
    const u = await need(req, env);
    const t = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(+r[1]).first();
    if (!t) fail(404, 'User not found.');
    const online = await onlineMap(env);
    const count = await env.DB.prepare("SELECT COUNT(*) n FROM messages WHERE user_id = ? AND deleted = 0 AND room LIKE 'c:%'").bind(t.id).first();
    const blocked = await env.DB.prepare('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(u.id, t.id).first();
    return json({ ...publicUser(t, base, online, u), messages: count.n, blocked: !!blocked });
  }
  if ((r = p.match(/^\/api\/users\/(\d+)\/block$/)) && m === 'POST') {
    const u = await need(req, env);
    const tid = +r[1];
    if (tid === u.id) fail(400, 'You cannot block yourself.');
    const ex = await env.DB.prepare('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(u.id, tid).first();
    if (ex) await env.DB.prepare('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(u.id, tid).run();
    else await env.DB.prepare('INSERT INTO blocks (user_id, blocked_id) VALUES (?, ?)').bind(u.id, tid).run();
    return json({ blocked: !ex });
  }

  // ── chat ──
  if (p === '/api/chat/bootstrap' && m === 'GET') {
    const u = await need(req, env);
    const staff = RANK[u.role] >= RANK.mod;
    const cats = (await env.DB.prepare('SELECT * FROM categories ORDER BY sort, id').all()).results.filter(c => staff || !c.staff_only);
    const chans = (await env.DB.prepare('SELECT * FROM channels ORDER BY sort, id').all()).results;
    const reads = Object.fromEntries((await env.DB.prepare('SELECT room, last_id FROM read_state WHERE user_id = ?').bind(u.id).all()).results.map(x => [x.room, x.last_id]));
    const lastIds = Object.fromEntries((await env.DB.prepare('SELECT room, MAX(id) last, COUNT(*) n FROM messages WHERE deleted = 0 GROUP BY room').all()).results.map(x => [x.room, x.last]));
    const meName = '%@' + String(u.display_name).toLowerCase() + '%', meUser = '%@' + String(u.username).toLowerCase() + '%';
    const counts = async (room) => {
      const last = lastIds[room] || 0, seen = reads[room] || 0;
      if (last <= seen) return { unread: 0, mentions: 0 };
      const c = await env.DB.prepare(`SELECT COUNT(*) n,
          SUM(CASE WHEN lower(m.text) LIKE ? OR lower(m.text) LIKE ? OR (lower(m.text) LIKE '%@everyone%' AND a.role IN ('mod','admin','owner')) THEN 1 ELSE 0 END) at
        FROM messages m JOIN users a ON a.id = m.user_id WHERE m.room = ? AND m.id > ? AND m.deleted = 0 AND m.user_id != ?`)
        .bind(meName, meUser, room, seen, u.id).first();
      return { unread: Math.min(c.n || 0, 99), mentions: Math.min(c.at || 0, 99) };
    };
    const unread = async (room) => (await counts(room)).unread;
    const categories = [];
    for (const c of cats) {
      const list = [];
      for (const ch of chans.filter(x => x.category_id === c.id)) { const k = await counts(`c:${ch.id}`); list.push({ ...ch, room: `c:${ch.id}`, unread: k.unread, mentions: k.mentions }); }
      categories.push({ ...c, channels: list });
    }
    const dmsRows = (await env.DB.prepare('SELECT * FROM dms WHERE a = ? OR b = ?').bind(u.id, u.id).all()).results;
    const online = await onlineMap(env);
    const others = await usersByIds(env, dmsRows.map(d => (d.a === u.id ? d.b : d.a)));
    const dms = [];
    for (const d of dmsRows) {
      const o = others[d.a === u.id ? d.b : d.a];
      if (!o) continue;
      { const n = await unread(`d:${d.id}`); dms.push({ id: d.id, room: `d:${d.id}`, user: publicUser(o, base, online, u), unread: n, mentions: n, last: lastIds[`d:${d.id}`] || 0 }); }
    }
    dms.sort((a, b) => b.last - a.last);
    const members = (await env.DB.prepare('SELECT * FROM users WHERE banned = 0 ORDER BY last_seen DESC LIMIT 500').all()).results
      .map(x => publicUser(x, base, online, u));
    const blocks = (await env.DB.prepare('SELECT blocked_id FROM blocks WHERE user_id = ?').bind(u.id).all()).results.map(x => x.blocked_id);
    return json({ categories, dms, members, blocks, reactions: REACTIONS });
  }
  if ((r = p.match(/^\/api\/rooms\/([cd]:\d+)\/messages$/)) && m === 'GET') {
    const u = await need(req, env);
    const room = r[1];
    await canSeeRoom(env, u, room);
    const before = int(url.searchParams.get('before'), 0);
    const after = int(url.searchParams.get('after'), 0);
    let rows;
    if (after) rows = (await env.DB.prepare('SELECT * FROM messages WHERE room = ? AND id > ? AND deleted = 0 ORDER BY id ASC LIMIT 50').bind(room, after).all()).results;
    else rows = (await env.DB.prepare(`SELECT * FROM messages WHERE room = ? AND deleted = 0 ${before ? 'AND id < ?' : ''} ORDER BY id DESC LIMIT 50`).bind(...(before ? [room, before] : [room])).all()).results.reverse();
    const online = await onlineMap(env);
    return json(await hydrateMessages(env, rows, base, u, online));
  }
  if ((r = p.match(/^\/api\/rooms\/([cd]:\d+)\/messages$/)) && m === 'POST') {
    const u = await need(req, env);
    const room = r[1];
    const info = await canSeeRoom(env, u, room);
    const staff = RANK[u.role] >= RANK.mod;
    const b = await body(req);
    const text = str(b.text, 2000);
    const image = b.image_key && String(b.image_key).startsWith('chat/') ? String(b.image_key) : null;
    if (!text && !image) fail(400, 'Message is empty.');
    if (u.muted_until > now()) fail(403, `You are muted until ${new Date(u.muted_until).toUTCString()}${u.mute_reason ? ' — ' + u.mute_reason : ''}.`);
    if (info.kind === 'c') {
      if (info.ch.read_only && !staff) fail(403, 'Only staff can post in this channel.');
      if (info.ch.slowmode && !staff) {
        const last = await env.DB.prepare('SELECT created_at FROM messages WHERE room = ? AND user_id = ? ORDER BY id DESC LIMIT 1').bind(room, u.id).first();
        if (last && now() - last.created_at < info.ch.slowmode * 1000) fail(429, `Slowmode is on — wait ${Math.ceil((info.ch.slowmode * 1000 - (now() - last.created_at)) / 1000)}s.`);
      }
    } else {
      const bl = await env.DB.prepare('SELECT 1 FROM blocks WHERE (user_id = ? AND blocked_id = ?) OR (user_id = ? AND blocked_id = ?)').bind(info.other, u.id, u.id, info.other).first();
      if (bl) fail(403, 'You cannot message this player.');
    }
    if (!staff) {
      const am = await getSetting(env, 'automod', {});
      const why = text && automodCheck(text, am);
      if (why) fail(422, `Auto-mod: ${why}`);
      if (am.spam) {
        const c = await env.DB.prepare('SELECT COUNT(*) n FROM messages WHERE user_id = ? AND created_at > ?').bind(u.id, now() - 5000).first();
        if (c.n >= 5) {
          await env.DB.prepare('UPDATE users SET muted_until = ?, mute_reason = ? WHERE id = ?').bind(now() + 300000, 'Auto-mod: spam', u.id).run();
          await modLog(env, null, 'Auto-mute 5m', u.display_name, 'spam');
          fail(429, 'Auto-mod: slow down — you are muted for 5 minutes for spam.');
        }
      }
    }
    const reply = int(b.reply_to, 0) || null;
    const row = await env.DB.prepare('INSERT INTO messages (room, user_id, text, image_key, reply_to, created_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
      .bind(room, u.id, text, image, reply, now()).first();
    await env.DB.prepare('INSERT INTO read_state (user_id, room, last_id) VALUES (?, ?, ?) ON CONFLICT(user_id, room) DO UPDATE SET last_id = excluded.last_id').bind(u.id, room, row.id).run();
    const aud = info.kind === 'd' ? { users: [u.id, info.other] } : (info.ch.staff_only ? { minRank: RANK.mod } : {});
    await hubPost(env, '/broadcast', { ...aud, payload: { t: 'msg', room, id: row.id } });
    if (info.kind === 'c' && text.includes('@')) {
      const tokens = [...new Set((text.match(/@([\w.\-]{2,32})/g) || []).map(t => t.slice(1).toLowerCase()))];
      const payload = { t: 'mention', room, id: row.id, from: u.display_name, channel: info.ch.name, text: text.slice(0, 140) };
      if (tokens.includes('everyone') && staff) {
        await hubPost(env, '/broadcast', { ...(info.ch.staff_only ? { minRank: RANK.mod } : {}), except: u.id, payload: { ...payload, everyone: true } });
      }
      const names = tokens.filter(t => t !== 'everyone' && t !== 'here').slice(0, 20);
      if (names.length) {
        const ph = names.map(() => '?').join(',');
        const rows = (await env.DB.prepare(`SELECT id, role FROM users WHERE banned = 0 AND (lower(display_name) IN (${ph}) OR lower(username) IN (${ph}))`).bind(...names, ...names).all()).results;
        const targets = rows.filter(x => x.id !== u.id && (!info.ch.staff_only || RANK[x.role] >= RANK.mod)).map(x => x.id);
        if (targets.length && !(tokens.includes('everyone') && staff)) await hubPost(env, '/broadcast', { users: targets, payload });
      }
    }
    const [msg] = await hydrateMessages(env, [{ id: row.id, room, user_id: u.id, text, image_key: image, reply_to: reply, deleted: 0, created_at: now() }], base, u, { [u.id]: u.presence });
    return json(msg);
  }
  if ((r = p.match(/^\/api\/messages\/(\d+)$/)) && m === 'GET') {
    const u = await need(req, env);
    const row = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(+r[1]).first();
    if (!row || row.deleted) fail(404, 'Message not found.');
    await canSeeRoom(env, u, row.room);
    const [msg] = await hydrateMessages(env, [row], base, u, await onlineMap(env));
    return json(msg);
  }
  if ((r = p.match(/^\/api\/messages\/(\d+)$/)) && m === 'DELETE') {
    const u = await need(req, env);
    const row = await env.DB.prepare('SELECT m.*, u.role author_role, u.display_name author FROM messages m JOIN users u ON u.id = m.user_id WHERE m.id = ?').bind(+r[1]).first();
    if (!row) fail(404, 'Message not found.');
    const own = row.user_id === u.id;
    if (!own && !(RANK[u.role] >= RANK.mod && RANK[u.role] > RANK[row.author_role])) fail(403, 'You cannot delete this message.');
    await env.DB.prepare('UPDATE messages SET deleted = 1 WHERE id = ?').bind(row.id).run();
    await hubPost(env, '/broadcast', { payload: { t: 'del', room: row.room, id: row.id } });
    if (!own) await modLog(env, u, 'Deleted message', row.author, row.text.slice(0, 80));
    return json({ ok: true });
  }
  if ((r = p.match(/^\/api\/messages\/(\d+)\/react$/)) && m === 'POST') {
    const u = await need(req, env);
    const b = await body(req);
    if (!REACTIONS.includes(b.emoji)) fail(400, 'Bad reaction.');
    const row = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(+r[1]).first();
    if (!row || row.deleted) fail(404, 'Message not found.');
    await canSeeRoom(env, u, row.room);
    const ex = await env.DB.prepare('SELECT 1 FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').bind(row.id, u.id, b.emoji).first();
    if (ex) await env.DB.prepare('DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').bind(row.id, u.id, b.emoji).run();
    else await env.DB.prepare('INSERT INTO reactions (message_id, user_id, emoji) VALUES (?, ?, ?)').bind(row.id, u.id, b.emoji).run();
    await hubPost(env, '/broadcast', { payload: { t: 'react', room: row.room, id: row.id } });
    return json({ ok: true });
  }
  if (p === '/api/typing' && m === 'POST') {
    const u = await need(req, env);
    const b = await body(req);
    if (!/^[cd]:\d+$/.test(b.room || '')) fail(400, 'Bad room.');
    const info = await canSeeRoom(env, u, b.room);
    if (u.muted_until > now()) return json({ ok: true });
    const aud = info.kind === 'd' ? { users: [info.other] } : (info.ch.staff_only ? { minRank: RANK.mod } : {});
    await hubPost(env, '/broadcast', { ...aud, except: u.id, payload: { t: 'typing', room: b.room, uid: u.id, name: u.display_name } });
    return json({ ok: true });
  }
  if (p === '/api/read' && m === 'POST') {
    const u = await need(req, env);
    const b = await body(req);
    if (!/^[cd]:\d+$/.test(b.room || '')) fail(400, 'Bad room.');
    await env.DB.prepare('INSERT INTO read_state (user_id, room, last_id) VALUES (?, ?, ?) ON CONFLICT(user_id, room) DO UPDATE SET last_id = MAX(last_id, excluded.last_id)')
      .bind(u.id, b.room, int(b.last_id, 0)).run();
    return json({ ok: true });
  }
  if (p === '/api/dms' && m === 'POST') {
    const u = await need(req, env);
    const b = await body(req);
    const other = int(b.user_id, 0);
    if (!other || other === u.id) fail(400, 'Pick another player.');
    const o = await env.DB.prepare('SELECT id FROM users WHERE id = ? AND banned = 0').bind(other).first();
    if (!o) fail(404, 'Player not found.');
    const [a, bb] = u.id < other ? [u.id, other] : [other, u.id];
    await env.DB.prepare('INSERT OR IGNORE INTO dms (a, b) VALUES (?, ?)').bind(a, bb).run();
    const dm = await env.DB.prepare('SELECT * FROM dms WHERE a = ? AND b = ?').bind(a, bb).first();
    return json({ id: dm.id, room: `d:${dm.id}` });
  }

  // ── gallery submissions ──
  if (p === '/api/gallery' && m === 'POST') {
    const u = await need(req, env);
    const b = await body(req);
    if (!String(b.image_key || '').startsWith('gallery/')) fail(400, 'Upload a picture first.');
    const status = isGalleryManager(u) ? 'live' : 'pending';
    await env.DB.prepare('INSERT INTO gallery (image_key, caption, category, status, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(b.image_key, str(b.caption, 120), str(b.category, 30) || 'City', status, u.id, now()).run();
    return json({ ok: true, status });
  }

  // ── applications + business listings ──
  if (p === '/api/applications' && m === 'POST') {
    const u = await need(req, env);
    const b = await body(req);
    const job = await env.DB.prepare('SELECT * FROM jobs WHERE id = ?').bind(int(b.job_id, 0)).first();
    if (!job) fail(404, 'Job not found.');
    if (!job.open) fail(400, 'Applications for this job are closed.');
    const ex = await env.DB.prepare("SELECT 1 FROM applications WHERE user_id = ? AND job_id = ? AND status = 'pending'").bind(u.id, job.id).first();
    if (ex) fail(400, 'You already have a pending application for this job.');
    const a = b.answers || {};
    const answers = { character: str(a.character, 40), hours: str(a.hours, 10), why: str(a.why, 1500), experience: str(a.experience, 1500) };
    if (!answers.why) fail(400, 'Tell us why you want this job.');
    await env.DB.prepare('INSERT INTO applications (job_id, user_id, answers, created_at) VALUES (?, ?, ?, ?)').bind(job.id, u.id, JSON.stringify(answers), now()).run();
    return json({ ok: true });
  }
  if (p === '/api/applications/mine' && m === 'GET') {
    const u = await need(req, env);
    return json((await env.DB.prepare('SELECT a.id, a.job_id, a.status, a.created_at, j.name job FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.user_id = ? ORDER BY a.id DESC').bind(u.id).all()).results);
  }
  if (p === '/api/businesses' && m === 'POST') {
    const u = await need(req, env);
    const b = await body(req);
    const name = str(b.name, 60), type = str(b.type, 30);
    if (!name || !type) fail(400, 'Add the business name and type.');
    await env.DB.prepare('INSERT INTO businesses (name, type, description, owner, location, hiring, roles, status, submitted_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(name, type, str(b.description, 300), str(b.owner, 60), str(b.location, 60), b.hiring ? 1 : 0, str(b.roles, 120), 'pending', u.id, now()).run();
    return json({ ok: true });
  }

  // ── moderation (moderators and up) ──
  if ((r = p.match(/^\/api\/mod\/users\/(\d+)\/(mute|unmute|kick|ban|unban)$/)) && m === 'POST') {
    const u = await need(req, env, 'mod');
    const t = await actOn(env, u, +r[1]);
    const b = await body(req);
    const act = r[2];
    if (act === 'mute') {
      const mins = int(b.minutes, 0, 1, 60 * 24 * 365);
      if (!mins) fail(400, 'Set how long to mute.');
      const reason = str(b.reason, 160);
      await env.DB.prepare('UPDATE users SET muted_until = ?, mute_reason = ? WHERE id = ?').bind(now() + mins * 60000, reason, t.id).run();
      await modLog(env, u, `Muted for ${fmtMins(mins)}`, t.display_name, reason);
      await hubPost(env, '/broadcast', { users: [t.id], payload: { t: 'notify', kind: 'mute', text: `You were muted for ${fmtMins(mins)}${reason ? ' — ' + reason : ''}.` } });
    } else if (act === 'unmute') {
      await env.DB.prepare('UPDATE users SET muted_until = 0, mute_reason = \'\' WHERE id = ?').bind(t.id).run();
      await modLog(env, u, 'Unmuted', t.display_name, '');
    } else if (act === 'kick') {
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(t.id).run();
      await hubPost(env, '/kick', { uid: t.id, reason: str(b.reason, 160) || 'Kicked by staff' });
      await modLog(env, u, 'Kicked', t.display_name, str(b.reason, 160));
    } else if (act === 'ban') {
      const reason = str(b.reason, 160);
      await env.DB.prepare('UPDATE users SET banned = 1, ban_reason = ? WHERE id = ?').bind(reason, t.id).run();
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(t.id).run();
      await hubPost(env, '/kick', { uid: t.id, reason: 'Banned' });
      await modLog(env, u, 'Banned', t.display_name, reason);
    } else if (act === 'unban') {
      await env.DB.prepare('UPDATE users SET banned = 0, ban_reason = \'\' WHERE id = ?').bind(t.id).run();
      await modLog(env, u, 'Unbanned', t.display_name, '');
    }
    await hubPost(env, '/broadcast', { payload: { t: 'user', uid: t.id } });
    return json({ ok: true });
  }

  const adm = await adminRoutes({ req, env, url, p, m, base, need, hubPost, modLog, actOn, isGalleryManager, onlineMap, serverStatus });
  if (adm) return adm;

  return json({ error: 'Not found' }, 404);
}

export function fmtMins(mins) {
  if (mins % 1440 === 0) return `${mins / 1440} day${mins === 1440 ? '' : 's'}`;
  if (mins % 60 === 0) return `${mins / 60} hour${mins === 60 ? '' : 's'}`;
  return `${mins} minute${mins === 1 ? '' : 's'}`;
}
