// ChatHub — one Durable Object that holds every live WebSocket and fans out events.
// Uses the WebSocket Hibernation API so idle connections cost nothing.
export class ChatHub {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  sockets() {
    return this.ctx.getWebSockets().map(ws => ({ ws, a: ws.deserializeAttachment() || {} }));
  }

  onlineMap() {
    const m = new Map();
    for (const { a } of this.sockets()) if (a.uid) m.set(a.uid, a.presence || 'online');
    return m;
  }

  send(ws, data) {
    try { ws.send(typeof data === 'string' ? data : JSON.stringify(data)); } catch (e) { /* closed */ }
  }

  broadcast(payload, { users, minRank, except } = {}) {
    const data = JSON.stringify(payload);
    const set = users ? new Set(users.map(Number)) : null;
    for (const { ws, a } of this.sockets()) {
      if (set && !set.has(a.uid)) continue;
      if (minRank != null && (a.rank || 0) < minRank) continue;
      if (except && a.uid === except) continue;
      this.send(ws, data);
    }
  }

  presenceEvent(uid, presence, online) {
    const visible = online && presence !== 'invisible';
    return { t: 'presence', uid, presence: visible ? presence : 'offline', online: visible };
  }

  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === '/connect') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
      const uid = Number(req.headers.get('X-UID'));
      const rank = Number(req.headers.get('X-Rank') || 0);
      const presence = req.headers.get('X-Presence') || 'online';
      const wasOnline = this.onlineMap().has(uid);
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ['u' + uid]);
      server.serializeAttachment({ uid, rank, presence });
      if (!wasOnline) this.broadcast(this.presenceEvent(uid, presence, true), { except: uid });
      return new Response(null, { status: 101, webSocket: client });
    }

    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};

    if (url.pathname === '/broadcast') {
      this.broadcast(body.payload, body);
      return new Response('ok');
    }
    if (url.pathname === '/online') {
      return Response.json(Object.fromEntries(this.onlineMap()));
    }
    if (url.pathname === '/kick') {
      for (const ws of this.ctx.getWebSockets('u' + body.uid)) {
        this.send(ws, { t: 'kicked', reason: body.reason || '' });
        try { ws.close(4001, 'kicked'); } catch (e) { /* ignore */ }
      }
      this.broadcast(this.presenceEvent(Number(body.uid), 'offline', false));
      return new Response('ok');
    }
    if (url.pathname === '/update') {
      // role or presence changed for a user: update their sockets and tell everyone
      for (const ws of this.ctx.getWebSockets('u' + body.uid)) {
        const a = ws.deserializeAttachment() || {};
        if (body.rank != null) a.rank = body.rank;
        if (body.presence) a.presence = body.presence;
        ws.serializeAttachment(a);
      }
      if (body.presence) this.broadcast(this.presenceEvent(Number(body.uid), body.presence, this.onlineMap().has(Number(body.uid))));
      if (body.rank != null) this.broadcast({ t: 'refresh' }, { users: [body.uid] });
      return new Response('ok');
    }
    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws, msg) {
    if (msg === 'ping') return this.send(ws, 'pong');
  }

  async webSocketClose(ws) {
    const a = ws.deserializeAttachment() || {};
    try { ws.close(1000, 'bye'); } catch (e) { /* already closed */ }
    const still = this.ctx.getWebSockets('u' + a.uid).some(s => s !== ws && s.readyState === 1);
    if (!still && a.uid) {
      this.broadcast(this.presenceEvent(a.uid, 'offline', false));
      try { await this.env.DB.prepare('UPDATE users SET last_seen = ? WHERE id = ?').bind(Date.now(), a.uid).run(); } catch (e) { /* ignore */ }
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}
