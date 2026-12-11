// Admin + staff tool routes.
import { RANK, now, fail, json, body, str, int, getSetting, setSetting, publicUser } from './lib.js';

// Content admins edit. Each field: [type, maxLength]
const RES = {
  features: { order: 'sort, id', fields: { title: ['s', 60], category: ['s', 30], description: ['s', 400], icon: ['s', 20], sort: ['i'] } },
  rule_sections: { order: 'sort, id', fields: { name: ['s', 40], sort: ['i'] } },
  rules: { order: 'section_id, sort, id', fields: { section_id: ['i'], title: ['s', 80], text: ['s', 800], keywords: ['s', 200], sort: ['i'] } },
  staff: { order: 'sort, id', fields: { name: ['s', 40], rank: ['s', 30], avatar_key: ['k', 'staff/'], sort: ['i'] } },
  updates: { order: 'pinned DESC, created_at DESC', fields: { type: ['s', 30], title: ['s', 120], body: ['s', 6000], pinned: ['b'], author: ['s', 40] }, stamp: true },
  categories: { order: 'sort, id', fields: { name: ['s', 30], staff_only: ['b'], sort: ['i'] }, chat: true },
  channels: { order: 'category_id, sort, id', fields: { category_id: ['i'], name: ['c', 30], topic: ['s', 120], read_only: ['b'], slowmode: ['i'], sort: ['i'] }, chat: true },
  jobs: { order: 'sort, id', fields: { name: ['s', 40], description: ['s', 300], open: ['b'], sort: ['i'] } },
  businesses: { order: "status = 'pending' DESC, name", fields: { name: ['s', 60], type: ['s', 30], description: ['s', 300], owner: ['s', 60], location: ['s', 60], hiring: ['b'], roles: ['s', 120], status: ['s', 10] }, stamp: true }
};

function clean(res, b, partial) {
  const out = {};
  for (const [k, [t, x]] of Object.entries(RES[res].fields)) {
    if (!(k in b)) continue;
    const v = b[k];
    if (t === 's') out[k] = str(v, x);
    else if (t === 'i') out[k] = int(v, 0, -1e9, 1e9);
    else if (t === 'b') out[k] = v ? 1 : 0;
    else if (t === 'c') out[k] = str(v, x).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    else if (t === 'k') { if (v && !String(v).startsWith(x)) fail(400, 'Bad image.'); out[k] = v || null; }
  }
  if (!partial) {
    const req = { features: 'title', rule_sections: 'name', rules: 'title', staff: 'name', updates: 'title', categories: 'name', channels: 'name', jobs: 'name', businesses: 'name' }[res];
    if (!out[req]) fail(400, `Add a ${req} first.`);
  }
  return out;
}

export async function adminRoutes({ req, env, url, p, m, base, need, hubPost, modLog, actOn, isGalleryManager, onlineMap, serverStatus }) {
  let r;

  // ── generic content CRUD (admins) ──
  if ((r = p.match(/^\/api\/admin\/(features|rule_sections|rules|staff|updates|categories|channels|jobs|businesses)(?:\/(\d+))?$/))) {
    const u = await need(req, env, 'admin');
    const res = r[1], id = r[2] ? +r[2] : null, def = RES[res];
    if (m === 'GET' && !id) {
      const rows = (await env.DB.prepare(`SELECT * FROM ${res} ORDER BY ${def.order}`).all()).results;
      return json(res === 'staff' ? rows.map(s => ({ ...s, avatar: s.avatar_key ? `${base}/media/${s.avatar_key}` : null })) : rows);
    }
    if (m === 'POST' && !id) {
      const b = await body(req);
      const f = clean(res, b, false);
      if (res === 'updates') f.author = f.author || u.display_name;
      if (def.stamp) f.created_at = now();
      if (res === 'businesses' && !f.status) f.status = 'live';
      const keys = Object.keys(f);
      const row = await env.DB.prepare(`INSERT INTO ${res} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')}) RETURNING id`).bind(...keys.map(k => f[k])).first();
      if (def.chat) await hubPost(env, '/broadcast', { payload: { t: 'channels' } });
      await modLog(env, u, `Added ${res.replace('_', ' ').replace(/s$/, '')}`, f.title || f.name || '', '');
      return json({ id: row.id });
    }
    if (m === 'PATCH' && id) {
      const b = await body(req);
      const f = clean(res, b, true);
      const keys = Object.keys(f);
      if (keys.length) await env.DB.prepare(`UPDATE ${res} SET ${keys.map(k => k + ' = ?').join(', ')} WHERE id = ?`).bind(...keys.map(k => f[k]), id).run();
      if (def.chat) await hubPost(env, '/broadcast', { payload: { t: 'channels' } });
      return json({ ok: true });
    }
    if (m === 'DELETE' && id) {
      const row = await env.DB.prepare(`SELECT * FROM ${res} WHERE id = ?`).bind(id).first();
      if (!row) fail(404, 'Not found.');
      if (res === 'channels' && row.name === 'general') fail(400, 'Keep #general — every community needs one.');
      await env.DB.prepare(`DELETE FROM ${res} WHERE id = ?`).bind(id).run();
      if (res === 'rule_sections') await env.DB.prepare('DELETE FROM rules WHERE section_id = ?').bind(id).run();
      if (res === 'categories') await env.DB.prepare("DELETE FROM channels WHERE category_id = ? AND name != 'general'").bind(id).run();
      if (def.chat) await hubPost(env, '/broadcast', { payload: { t: 'channels' } });
      await modLog(env, u, `Removed ${res.replace('_', ' ').replace(/s$/, '')}`, row.title || row.name || '', '');
      return json({ ok: true });
    }
  }

  // ── clear every message in a channel (admins) ──
  if ((r = p.match(/^\/api\/admin\/channels\/(\d+)\/clear$/)) && m === 'POST') {
    const u = await need(req, env, 'admin');
    const ch = await env.DB.prepare('SELECT * FROM channels WHERE id = ?').bind(+r[1]).first();
    if (!ch) fail(404, 'Channel not found.');
    const room = `c:${ch.id}`;
    const res = await env.DB.prepare('UPDATE messages SET deleted = 1 WHERE room = ? AND deleted = 0').bind(room).run();
    await env.DB.prepare('DELETE FROM reactions WHERE message_id IN (SELECT id FROM messages WHERE room = ?)').bind(room).run();
    await hubPost(env, '/broadcast', { payload: { t: 'cleared', room } });
    await modLog(env, u, 'Cleared channel', '#' + ch.name, `${res.meta.changes || 0} messages`);
    return json({ ok: true, cleared: res.meta.changes || 0 });
  }

  // ── settings (admins) ──
  if (p === '/api/admin/settings' && m === 'GET') {
    await need(req, env, 'admin');
    return json({
      server: await getSetting(env, 'server', { ip: '', port: '30120', max: 64, state: 'auto' }),
      announcement: await getSetting(env, 'announcement', { on: false }),
      automod: await getSetting(env, 'automod', {}),
      links: await getSetting(env, 'links', { discord: '' }),
      donate: await getSetting(env, 'donate', { on: false, qr_key: '', name: '', message: '' }),
      status: await serverStatus(env)
    });
  }
  if ((r = p.match(/^\/api\/admin\/settings\/(server|announcement|automod|links|donate)$/)) && m === 'PUT') {
    const u = await need(req, env, 'admin');
    const b = await body(req);
    let v;
    if (r[1] === 'server') {
      v = { ip: str(b.ip, 120).replace(/^https?:\/\//, '').replace(/\/.*$/, ''), port: str(b.port, 6).replace(/\D/g, ''), max: int(b.max, 64, 1, 2048), state: ['auto', 'maint', 'off'].includes(b.state) ? b.state : 'auto' };
    } else if (r[1] === 'announcement') {
      const old = await getSetting(env, 'announcement', { version: 0 });
      v = {
        on: !!b.on && !!str(b.text, 200), text: str(b.text, 200), kind: ['info', 'warning', 'event'].includes(b.kind) ? b.kind : 'info',
        anim: ['slide', 'pop', 'ticker'].includes(b.anim) ? b.anim : 'slide', link_label: str(b.link_label, 30), link: str(b.link, 300),
        closable: !!b.closable, until: int(b.until, 0, 0), version: (old.version || 0) + (b.republish ? 1 : 0)
      };
    } else if (r[1] === 'donate') {
      if (b.qr_key && !String(b.qr_key).startsWith('donate/')) fail(400, 'Bad image.');
      v = { on: !!b.on && !!b.qr_key, qr_key: b.qr_key || '', name: str(b.name, 60), message: str(b.message, 300), discord: str(b.discord, 40).replace(/^@/, '') };
    } else if (r[1] === 'links') {
      const d = str(b.discord, 200);
      if (d && !/^https:\/\/(discord\.gg|discord\.com\/invite)\//i.test(d)) fail(400, 'Use a Discord invite link like https://discord.gg/yourcode');
      v = { discord: d };
    } else {
      v = { links: !!b.links, spam: !!b.spam, caps: !!b.caps, invites: !!b.invites, words: (Array.isArray(b.words) ? b.words : []).map(w => str(w, 40).toLowerCase()).filter(Boolean).slice(0, 200) };
    }
    await setSetting(env, r[1], v);
    if (r[1] === 'announcement' || r[1] === 'donate') await hubPost(env, '/broadcast', { payload: { t: 'announcement' } });
    await modLog(env, u, `Updated ${r[1]} settings`, '', '');
    return json(v);
  }

  // ── staff tools: users, stats, modlog (moderators and up) ──
  if (p === '/api/mod/users' && m === 'GET') {
    const u = await need(req, env, 'mod');
    const q = str(url.searchParams.get('q'), 40);
    const filter = url.searchParams.get('filter') || '';
    let sql = 'SELECT * FROM users';
    const where = [], args = [];
    if (q) { where.push('(display_name LIKE ? OR username LIKE ? OR discord_id = ?)'); args.push(`%${q}%`, `%${q}%`, q); }
    if (filter === 'muted') { where.push('muted_until > ?'); args.push(now()); }
    if (filter === 'banned') where.push('banned = 1');
    if (filter === 'staff') where.push("role != 'user'");
    if (where.length) sql += ' WHERE ' + where.join(' AND ');
    sql += " ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'mod' THEN 2 ELSE 3 END, last_seen DESC LIMIT 200";
    const online = await onlineMap(env);
    return json((await env.DB.prepare(sql).bind(...args).all()).results.map(x => publicUser(x, base, online, u)));
  }
  if (p === '/api/mod/stats' && m === 'GET') {
    await need(req, env, 'mod');
    const q = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).first()).n;
    const online = await onlineMap(env);
    return json({
      members: await q('SELECT COUNT(*) n FROM users WHERE banned = 0'),
      online: Object.keys(online).length,
      muted: await q('SELECT COUNT(*) n FROM users WHERE muted_until > ?', now()),
      banned: await q('SELECT COUNT(*) n FROM users WHERE banned = 1'),
      gallery: await q("SELECT COUNT(*) n FROM gallery WHERE status = 'pending'"),
      applications: await q("SELECT COUNT(*) n FROM applications WHERE status = 'pending'"),
      businesses: await q("SELECT COUNT(*) n FROM businesses WHERE status = 'pending'"),
      server: await serverStatus(env)
    });
  }
  if (p === '/api/mod/modlog' && m === 'GET') {
    await need(req, env, 'mod');
    return json((await env.DB.prepare('SELECT l.*, u.display_name actor FROM modlog l LEFT JOIN users u ON u.id = l.actor_id ORDER BY l.id DESC LIMIT 100').all()).results);
  }
  // ── admin-only user management ──
  if ((r = p.match(/^\/api\/admin\/users\/(\d+)\/role$/)) && m === 'POST') {
    const u = await need(req, env, 'admin');
    const t = await actOn(env, u, +r[1]);
    const b = await body(req);
    const role = b.role;
    if (!['admin', 'mod', 'user'].includes(role)) fail(400, 'Bad role.');
    if (RANK[role] >= RANK[u.role]) fail(403, 'You can only give roles below your own.');
    await env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(role, t.id).run();
    await hubPost(env, '/update', { uid: t.id, rank: RANK[role] });
    await hubPost(env, '/broadcast', { payload: { t: 'user', uid: t.id } });
    await modLog(env, u, `Role → ${role}`, t.display_name, '');
    return json({ ok: true });
  }
  if ((r = p.match(/^\/api\/admin\/users\/(\d+)$/)) && m === 'DELETE') {
    const u = await need(req, env, 'admin');
    const t = await actOn(env, u, +r[1]);
    await env.DB.batch([
      env.DB.prepare('UPDATE messages SET deleted = 1 WHERE user_id = ?').bind(t.id),
      env.DB.prepare('DELETE FROM reactions WHERE user_id = ?').bind(t.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(t.id),
      env.DB.prepare('DELETE FROM read_state WHERE user_id = ?').bind(t.id),
      env.DB.prepare('DELETE FROM blocks WHERE user_id = ? OR blocked_id = ?').bind(t.id, t.id),
      env.DB.prepare('DELETE FROM users WHERE id = ?').bind(t.id)
    ]);
    await hubPost(env, '/kick', { uid: t.id, reason: 'Account removed' });
    await hubPost(env, '/broadcast', { payload: { t: 'refresh' } });
    await modLog(env, u, 'Removed account', t.display_name, '');
    return json({ ok: true });
  }
  if ((r = p.match(/^\/api\/owner\/gallery-access\/(\d+)$/)) && m === 'POST') {
    const u = await need(req, env, 'owner');
    const b = await body(req);
    const t = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(+r[1]).first();
    if (!t || RANK[t.role] < RANK.mod) fail(400, 'Only staff can get gallery access.');
    await env.DB.prepare('UPDATE users SET gallery_access = ? WHERE id = ?').bind(b.on ? 1 : 0, t.id).run();
    await hubPost(env, '/broadcast', { users: [t.id], payload: { t: 'refresh' } });
    await modLog(env, u, b.on ? 'Gave gallery access' : 'Removed gallery access', t.display_name, '');
    return json({ ok: true });
  }

  // ── gallery management (owner + staff with gallery access) ──
  if (p === '/api/gallery/manage' && m === 'GET') {
    const u = await need(req, env, 'mod');
    if (!isGalleryManager(u)) fail(403, 'You do not have gallery access.');
    const rows = (await env.DB.prepare('SELECT g.*, u.display_name by_name FROM gallery g LEFT JOIN users u ON u.id = g.uploaded_by ORDER BY g.status = \'pending\' DESC, g.id DESC LIMIT 400').all()).results;
    return json(rows.map(g => ({ ...g, image: `${base}/media/${g.image_key}` })));
  }
  if ((r = p.match(/^\/api\/gallery\/(\d+)$/)) && (m === 'PATCH' || m === 'DELETE')) {
    const u = await need(req, env, 'mod');
    if (!isGalleryManager(u)) fail(403, 'You do not have gallery access.');
    const g = await env.DB.prepare('SELECT * FROM gallery WHERE id = ?').bind(+r[1]).first();
    if (!g) fail(404, 'Picture not found.');
    if (m === 'DELETE') {
      await env.DB.prepare('DELETE FROM gallery WHERE id = ?').bind(g.id).run();
      try { await env.MEDIA.delete(g.image_key); } catch (e) { /* ignore */ }
      await modLog(env, u, 'Removed gallery picture', g.caption, '');
    } else {
      const b = await body(req);
      const f = {};
      if (b.status && ['live', 'pending'].includes(b.status)) f.status = b.status;
      if ('caption' in b) f.caption = str(b.caption, 120);
      if ('category' in b) f.category = str(b.category, 30);
      const keys = Object.keys(f);
      if (keys.length) await env.DB.prepare(`UPDATE gallery SET ${keys.map(k => k + ' = ?').join(', ')} WHERE id = ?`).bind(...keys.map(k => f[k]), g.id).run();
      if (f.status === 'live' && g.uploaded_by) await hubPost(env, '/broadcast', { users: [g.uploaded_by], payload: { t: 'notify', kind: 'gallery', text: 'Your screenshot was approved for the gallery!' } });
    }
    return json({ ok: true });
  }

  // ── applications review (admins) ──
  if (p === '/api/admin/applications' && m === 'GET') {
    await need(req, env, 'admin');
    const rows = (await env.DB.prepare(`SELECT a.*, j.name job, u.display_name who FROM applications a JOIN jobs j ON j.id = a.job_id
      JOIN users u ON u.id = a.user_id ORDER BY a.status = 'pending' DESC, a.id DESC LIMIT 200`).all()).results;
    return json(rows.map(a => ({ ...a, answers: JSON.parse(a.answers || '{}') })));
  }
  if ((r = p.match(/^\/api\/admin\/applications\/(\d+)$/)) && m === 'POST') {
    const u = await need(req, env, 'admin');
    const b = await body(req);
    if (!['accepted', 'declined'].includes(b.status)) fail(400, 'Bad decision.');
    const a = await env.DB.prepare('SELECT a.*, j.name job, us.display_name who FROM applications a JOIN jobs j ON j.id = a.job_id JOIN users us ON us.id = a.user_id WHERE a.id = ?').bind(+r[1]).first();
    if (!a) fail(404, 'Application not found.');
    await env.DB.prepare('UPDATE applications SET status = ?, reviewed_by = ? WHERE id = ?').bind(b.status, u.id, a.id).run();
    await hubPost(env, '/broadcast', { users: [a.user_id], payload: { t: 'notify', kind: 'application', text: `Your ${a.job} application was ${b.status}.` } });
    await modLog(env, u, `Application ${b.status}`, a.who, a.job);
    return json({ ok: true });
  }

  return null;
}
