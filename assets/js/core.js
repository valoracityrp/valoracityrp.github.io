// Valora City Roleplay — shared site code (layout, API, auth, realtime, helpers)
(function () {
  const CFG = window.VC_CONFIG || {};
  const API = (CFG.API || '').replace(/\/$/, '');
  const TOKEN_KEY = 'vc_token';
  const VC = (window.VC = {});

  // ── helpers ──
  VC.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  VC.$ = (sel, root = document) => root.querySelector(sel);
  VC.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  VC.qs = (k) => new URLSearchParams(location.search).get(k);
  VC.time = (ts) => {
    if (!ts) return '';
    const d = new Date(ts), n = new Date();
    const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (d.toDateString() === n.toDateString()) return 'Today ' + t;
    const y = new Date(n); y.setDate(n.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Yesterday ' + t;
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }) + ' ' + t;
  };
  VC.date = (ts) => (ts ? new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '');
  VC.initials = (name) => (String(name || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2) || String(name || '?').slice(0, 2)).toUpperCase();
  VC.roleName = { owner: 'Owner', admin: 'Admin', mod: 'Moderator', user: 'Member' };
  VC.presenceName = { online: 'Online', idle: 'Idle', dnd: 'Do Not Disturb', invisible: 'Invisible', offline: 'Offline' };

  VC.avatar = (u, size = 36, opts = {}) => {
    if (!u) u = { name: '?', role: 'user' };
    const fs = Math.round(size / 2.7);
    const face = u.avatar
      ? `<img class="face" src="${VC.esc(u.avatar)}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px" loading="lazy">`
      : `<span class="face" style="width:${size}px;height:${size}px;font-size:${fs}px">${VC.esc(VC.initials(u.name))}</span>`;
    const dot = opts.dot ? `<span class="dot p-${VC.esc(u.presence || 'offline')}" style="width:${Math.max(9, Math.round(size / 3.6))}px;height:${Math.max(9, Math.round(size / 3.6))}px"></span>` : '';
    return `<span class="av r-${VC.esc(u.role || 'user')}" ${opts.dim ? 'style="opacity:.45"' : ''}>${face}${dot}</span>`;
  };
  VC.roleChip = (role) => (role && role !== 'user' ? `<span class="chip role-chip r-${role}">${VC.roleName[role]}</span>` : '');

  // ── toasts + modals ──
  VC.toast = (msg, kind = '', onClick) => {
    let box = VC.$('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + kind;
    t.textContent = msg;
    if (onClick) { t.style.cursor = 'pointer'; t.onclick = () => { t.remove(); onClick(); }; }
    box.appendChild(t);
    setTimeout(() => t.remove(), kind === 'err' ? 6000 : kind === 'mention' ? 8000 : 4000);
  };
  VC.modal = (html, opts = {}) => {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal hud" role="dialog" aria-modal="true" aria-label="${VC.esc(opts.label || 'Dialog')}" style="max-width:${opts.width || 540}px">${html}</div>`;
    const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); opts.onClose && opts.onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(bg);
    const f = bg.querySelector('input,textarea,select,button');
    if (f) setTimeout(() => f.focus(), 30);
    return { el: bg.firstElementChild, close };
  };
  VC.confirm = (text, yes = 'Yes') => new Promise((res) => {
    const m = VC.modal(`<div class="pad stack"><p class="p" style="color:var(--text)">${VC.esc(text)}</p><div class="row"><button class="btn bd" data-yes>${VC.esc(yes)}</button><button class="btn bg" data-close>Cancel</button></div></div>`, { label: 'Confirm', width: 420, onClose: () => res(false) });
    m.el.querySelector('[data-yes]').onclick = () => { res(true); m.close(); };
  });
  // Full-screen viewer for pictures and videos. kind: 'image' | 'video' | 'youtube'
  VC.lightbox = (src, alt, kind = 'image') => {
    const d = document.createElement('div');
    d.className = 'lightbox';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    const inner = kind === 'youtube'
      ? `<div class="lb-frame"><iframe src="https://www.youtube-nocookie.com/embed/${VC.esc(src)}?autoplay=1&rel=0" title="${VC.esc(alt || 'Video')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
      : kind === 'video' ? `<video src="${VC.esc(src)}" controls autoplay playsinline></video>`
      : `<img src="${VC.esc(src)}" alt="${VC.esc(alt || '')}">`;
    d.innerHTML = `${inner}<button class="lb-x" type="button" aria-label="Close">×</button>${kind === 'image' ? `<a class="lb-open mono" href="${VC.esc(src)}" target="_blank" rel="noopener">OPEN ORIGINAL ↗</a>` : ''}`;
    const close = () => { d.remove(); document.removeEventListener('keydown', key); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    d.addEventListener('click', (e) => { if (e.target === d || e.target.classList.contains('lb-x') || (kind === 'image' && e.target.tagName === 'IMG')) close(); });
    document.addEventListener('keydown', key);
    document.body.appendChild(d);
  };


  // ── API + auth ──
  VC.token = () => localStorage.getItem(TOKEN_KEY) || '';
  VC.setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));
  VC.apiBase = API;
  VC.api = async (path, opts = {}) => {
    if (!API) throw new Error('The website is not connected to the backend yet (assets/js/config.js).');
    const headers = Object.assign({}, opts.headers || {});
    const t = VC.token();
    if (t) headers.Authorization = 'Bearer ' + t;
    let body = opts.body;
    if (body && !(body instanceof Blob) && !(body instanceof ArrayBuffer) && typeof body !== 'string') { body = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
    const res = await fetch(API + path, { method: opts.method || (body ? 'POST' : 'GET'), headers, body });
    let data = null;
    try { data = await res.json(); } catch (e) { /* empty */ }
    if (res.status === 401 && t) { VC.setToken(''); VC._me = null; }
    if (!res.ok) { const err = new Error((data && data.error) || 'Request failed'); err.status = res.status; throw err; }
    return data;
  };
  VC._me = undefined;
  VC.me = async (fresh) => {
    if (!VC.token()) return null;
    if (VC._me !== undefined && !fresh) return VC._me;
    try { VC._me = await VC.api('/api/me'); } catch (e) { VC._me = null; }
    return VC._me;
  };
  VC.requireMe = async () => {
    const me = await VC.me();
    if (!me) { location.href = 'signin.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); return new Promise(() => {}); }
    return me;
  };
  VC.signIn = () => { if (!API) return VC.toast('Backend not connected yet.', 'err'); location.href = API + '/auth/discord'; };
  VC.signOut = async () => { try { await VC.api('/api/logout', { method: 'POST' }); } catch (e) { /* ignore */ } VC.setToken(''); location.href = 'index.html'; };
  VC._site = null;
  VC.site = async (fresh) => {
    if (VC._site && !fresh) return VC._site;
    try { VC._site = await VC.api('/api/site'); } catch (e) { VC._site = { server: { state: 'offline', players: 0, max: 0 }, announcement: null, links: {} }; }
    return VC._site;
  };

  // Resize an image in the browser (keeps uploads small), then upload it.
  VC.uploadImage = async (file, purpose, maxSide = 1280) => {
    if (!file || !/^image\//.test(file.type)) throw new Error('Pick an image file.');
    let blob = file;
    if (!(file.type === 'image/gif' && file.size < 1.5e6)) {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read that image.')); i.src = URL.createObjectURL(file); });
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      blob = await new Promise((res) => c.toBlob(res, 'image/webp', 0.85));
      if (!blob || blob.type !== 'image/webp') blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
    }
    if (blob.size > 3 * 1024 * 1024) throw new Error('That image is too big even after shrinking (max 3 MB).');
    return VC.api('/api/upload', { method: 'POST', body: blob, headers: { 'Content-Type': blob.type, 'X-Purpose': purpose } });
  };
  VC.pickImage = () => new Promise((res) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'image/png,image/jpeg,image/webp,image/gif';
    i.onchange = () => res(i.files[0] || null);
    i.click();
  });

  // ── realtime ──
  const handlers = {};
  VC.on = (type, fn) => { (handlers[type] ||= []).push(fn); };
  const emit = (type, data) => (handlers[type] || []).concat(handlers['*'] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });
  let ws, wsTries = 0, pingT;
  VC.connect = () => {
    if (!API || !VC.token() || (ws && ws.readyState <= 1)) return;
    ws = new WebSocket(API.replace(/^http/, 'ws') + '/ws?token=' + encodeURIComponent(VC.token()));
    ws.onopen = () => { wsTries = 0; VC.live = true; emit('open', {}); clearInterval(pingT); pingT = setInterval(() => ws.readyState === 1 && ws.send('ping'), 30000); };
    ws.onmessage = (e) => { if (e.data === 'pong') return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } emit(d.t, d); };
    ws.onclose = (e) => {
      clearInterval(pingT); VC.live = false; emit('close', {});
      if (e.code === 4001) return;
      if (!VC.token()) return;
      setTimeout(VC.connect, Math.min(30000, 1000 * 2 ** wsTries++));
    };
  };
  VC.on('kicked', (d) => { VC.setToken(''); alert(d.reason === 'Banned' ? 'You have been banned from the Valora City website.' : 'You were signed out by staff' + (d.reason ? ': ' + d.reason : '.')); location.href = 'index.html'; });
  VC.on('notify', (d) => VC.toast(d.text));
  VC.ping = () => {
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)();
      [[880, 0], [1320, 0.12]].forEach(([f, t]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.18, a.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.25); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.3); });
    } catch (e) { /* no sound */ }
  };
  VC.on('mention', (d) => {
    const me = VC._me;
    if (me && me.my_presence === 'dnd') return;
    const here = document.body.dataset.page === 'community' && location.hash.slice(1) === d.room.replace(':', '-') && !document.hidden;
    if (here) return;
    const go = () => { location.href = 'community.html#' + d.room.replace(':', '-'); if (document.body.dataset.page === 'community') location.reload(); };
    const line = `${d.from} ${d.everyone ? 'pinged @everyone' : 'mentioned you'} in #${d.channel}: ${d.text}`;
    VC.toast(line, 'mention', go);
    VC.ping();
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      try { const n = new Notification(`Valora City · #${d.channel}`, { body: `${d.from}: ${d.text}`, icon: 'assets/img/icon-192.png', tag: 'vc-' + d.room }); n.onclick = () => { window.focus(); go(); n.close(); }; } catch (e) { /* ignore */ }
    }
  });
  VC.on('announcement', () => VC.site(true).then(renderBanner));

  // ── layout ──
  const LINKS = [['index', 'Home'], ['features', 'Features'], ['rules', 'Rules'], ['gallery', 'Gallery'], ['staff', 'Staff'], ['updates', 'Updates'], ['city', 'City Life'], ['apply', 'Apply'], ['community', 'Community']];
  const ICON_DISCORD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.6 5.3A16 16 0 0 0 15.6 4l-.5 1a15 15 0 0 0-4.2 0l-.5-1a16 16 0 0 0-4 1.3C3.9 9 3.3 12.7 3.6 16.3a16 16 0 0 0 4.9 2.5l1-1.6-1.6-.8.4-.3a11.5 11.5 0 0 0 9.4 0l.4.3-1.6.8 1 1.6a16 16 0 0 0 4.9-2.5c.4-4.2-.6-7.8-2.8-11zM9.5 14.2c-.9 0-1.7-.9-1.7-2s.7-2 1.7-2 1.7.9 1.7 2-.8 2-1.7 2zm5 0c-.9 0-1.7-.9-1.7-2s.7-2 1.7-2 1.7.9 1.7 2-.7 2-1.7 2z"/></svg>';
  VC.ICON_DISCORD = ICON_DISCORD;

  function renderBanner(site) {
    const old = VC.$('#vc-ann'); if (old) old.remove();
    const a = site && site.announcement;
    if (!a) return;
    if (localStorage.getItem('vc_ann_closed') === String(a.version) && a.closable) return;
    const label = { info: 'Announcement', warning: 'Heads up', event: 'Event' }[a.kind] || 'Announcement';
    const div = document.createElement('div');
    div.id = 'vc-ann';
    div.className = `ann ${VC.esc(a.kind)} ${VC.esc(a.anim)}`;
    div.setAttribute('role', 'region');
    div.setAttribute('aria-label', 'Site announcement');
    div.innerHTML = `<div class="wrap in-bar"><span class="tag"><i></i>${label}</span><div class="msg"><span>${VC.esc(a.text)}</span></div>
      ${a.link_label && a.link ? `<a class="go" href="${VC.esc(a.link)}">${VC.esc(a.link_label)} →</a>` : ''}
      ${a.closable ? '<button class="x" type="button" aria-label="Close announcement">×</button>' : ''}</div>`;
    const x = div.querySelector('.x');
    if (x) x.onclick = () => { localStorage.setItem('vc_ann_closed', String(a.version)); div.remove(); };
    document.body.prepend(div);
  }

  VC.layout = async (active) => {
    const me = await VC.me();
    const site = await VC.site();
    const discord = site.links && site.links.discord;
    const header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML = `<div class="wrap bar">
      <a class="logo" href="index.html" aria-label="Valora City Roleplay home"><img src="assets/img/wordmark.webp" alt="Valora City Roleplay" width="131" height="44"></a>
      <button class="btn bg sm menu-btn" type="button" aria-expanded="false" aria-controls="vc-nav">Menu</button>
      <nav id="vc-nav" class="nav" aria-label="Main">${LINKS.map(([k, t]) => `<a class="nl${k === active ? ' on' : ''}" href="${k}.html">${t}</a>`).join('')}</nav>
      <div class="nav-right">
        ${site.donate ? '<button class="btn bm sm" type="button" data-donate>Donate</button>' : ''}
        ${discord ? `<a class="btn bg sm" href="${VC.esc(discord)}" target="_blank" rel="noopener" aria-label="Join our Discord" title="Discord — roles &amp; tickets">${ICON_DISCORD}</a>` : ''}
        ${me && me.perms.mod ? `<a class="nl${active === 'admin' ? ' on' : ''}" href="admin.html" style="color:var(--amber)">Admin</a>` : ''}
        ${me ? `<a href="profile.html" aria-label="Your profile" class="row" style="gap:10px;text-decoration:none;color:var(--text);font:600 13px Oxanium,sans-serif">${VC.avatar(me, 36)}<span class="who-name">${VC.esc(me.name)}</span></a>`
             : `<button class="btn bp" type="button" data-signin>${ICON_DISCORD}Sign in</button>`}
      </div></div>`;
    document.body.prepend(header);
    renderBanner(site);
    const btn = header.querySelector('.menu-btn');
    btn.onclick = () => { const n = header.querySelector('.nav'); n.classList.toggle('open'); btn.setAttribute('aria-expanded', n.classList.contains('open')); };
    VC.$$('[data-signin]').forEach((b) => (b.onclick = VC.signIn));

    const footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = `<div class="wrap"><div class="row" style="gap:12px"><img src="assets/img/emblem-128.png" alt="" width="36" height="36">© ${new Date().getFullYear()} VALORA CITY ROLEPLAY · NOT AFFILIATED WITH ROCKSTAR GAMES OR CFX.RE</div>
      <div class="row" style="gap:18px"><button class="btn bg sm" type="button" id="vc-install" hidden>Install app</button>${site.donate ? '<button class="linkbtn mono" type="button" data-donate style="color:var(--mag)">DONATE</button>' : ''}${discord ? `<a href="${VC.esc(discord)}" target="_blank" rel="noopener">DISCORD</a>` : ''}<a href="rules.html">RULES</a><a href="community.html">COMMUNITY</a></div></div>`;
    document.body.appendChild(footer);
    setupInstall();
    VC.$$('[data-donate]').forEach((b) => (b.onclick = () => VC.donate(site.donate)));
    if (me) VC.connect();
    return { me, site };
  };
  VC.donate = (d) => {
    if (!d) return;
    VC.modal(`<div class="pad stack" style="gap:16px;text-align:center;align-items:center">
      <p class="k c-mag">// Support the city</p>
      <h2 class="h up" style="font-size:24px">Donate to Valora City</h2>
      <p class="p" style="font-size:15px;max-width:420px">${VC.esc(d.message || 'Donations help keep the server online — hosting, scripts and upkeep. Thank you for supporting the city!')}</p>
      <div style="background:#fff;padding:12px;border:1px solid var(--line2)"><img src="${VC.esc(d.qr)}" alt="Donation QR code" style="display:block;width:min(240px,34vh,70vw);height:auto"></div>
      ${d.name ? `<div class="stack" style="gap:2px"><span class="k c-muted" style="font-size:10px">Account name</span><span class="h" style="font-size:17px">${VC.esc(d.name)}</span></div>` : ''}
      <p class="small c-muted" style="margin:0">Scan with GCash, Maya, MariBank, GoTyme or any bank app that supports QR Ph.</p>
      ${d.discord ? `<div class="row" style="gap:12px;flex-wrap:nowrap;text-align:left;border:1px solid #3B3F8F;background:#10122A;padding:12px 14px;width:100%"><span style="flex:none;color:#A5B4FC">${VC.ICON_DISCORD}</span><span style="font-size:14px;line-height:1.45;color:var(--text)">After donating, send a <strong>screenshot of your successful transfer</strong> to <strong style="color:#A5B4FC">@${VC.esc(d.discord)}</strong> on Discord.</span><button type="button" class="btn bg sm" data-copydc="${VC.esc(d.discord)}" style="flex:none">Copy</button></div>` : ''}
      <p class="small" style="margin:0;border:1px dashed #78530F;padding:8px 12px;color:var(--amber)">Donations are voluntary and only help pay for Hosting, FiveM Server Key and Monthly Server Needs.</p>
      <div class="row" style="justify-content:center"><a class="btn bg sm" href="${VC.esc(d.qr)}" download="valora-donate-qr" target="_blank" rel="noopener">Save QR</a><button class="btn bp sm" type="button" data-close>Close</button></div>
    </div>`, { label: 'Donate', width: 480 });
    const cb = document.querySelector('[data-copydc]');
    if (cb) cb.onclick = async () => { try { await navigator.clipboard.writeText(cb.dataset.copydc); cb.textContent = 'Copied!'; setTimeout(() => (cb.textContent = 'Copy'), 1800); } catch (e) { VC.toast(cb.dataset.copydc); } };
  };
  VC.signinButtons = () => VC.$$('[data-signin]').forEach((b) => (b.onclick = VC.signIn));

  // ── install as app (PWA) ──
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; const b = VC.$('#vc-install'); if (b) b.hidden = false; });
  function setupInstall() {
    const b = VC.$('#vc-install');
    if (!b) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone;
    if (deferred || ios) b.hidden = false;
    b.onclick = async () => {
      if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; b.hidden = true; }
      else VC.modal('<div class="pad stack"><h2 class="h up" style="font-size:20px">Install on iPhone</h2><p class="p">Tap the <strong>Share</strong> button in Safari, then <strong>Add to Home Screen</strong>.</p><button class="btn bp" data-close>Got it</button></div>', { label: 'Install app', width: 420 });
    };
  }
  // count this browser once a day for the Home page visitor counter (country only, no personal data)
  (function visit() {
    if (!API) return;
    try {
      let vid = localStorage.getItem('vc_vid');
      if (!vid) { const a = new Uint8Array(16); crypto.getRandomValues(a); vid = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('vc_vid', vid); }
      const day = new Date().toDateString();
      if (localStorage.getItem('vc_vday') === day) return;
      fetch(API + '/api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vid }) }).then(r => { if (r.ok) localStorage.setItem('vc_vday', day); }).catch(() => {});
    } catch (e) { /* storage blocked */ }
  })();
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
