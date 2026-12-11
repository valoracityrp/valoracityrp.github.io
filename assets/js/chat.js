// Valora City Roleplay — community chat (Discord-style)
(function () {
  const { esc, $, $$ } = VC;
  const app = $('#app');
  const RANK = { user: 0, mod: 1, admin: 2, owner: 3 };
  const S = { at: {}, me: null, boot: null, room: null, msgs: {}, full: {}, reply: null, picker: null, closedCats: JSON.parse(localStorage.getItem('vc_closed_cats') || '{}'), closedGroups: { offline: true }, q: '' };

  const css = document.createElement('style');
  css.textContent = `
  .chat{display:flex;gap:12px;align-items:stretch;height:calc(100vh - 150px);min-height:560px;padding-top:18px;padding-bottom:18px}
  .chat .col{display:flex;flex-direction:column;min-height:0}
  .side{flex:0 0 250px}.mem{flex:0 0 260px}.mid{flex:1;min-width:0}
  .scroll{flex:1;overflow-y:auto;min-height:0}
  .chan{display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%;text-align:left;cursor:pointer;min-height:36px;padding:5px 10px;font:500 14px Inter,sans-serif;background:transparent;border:1px solid transparent;color:var(--muted)}
  .chan:hover{color:#fff;background:#0E1119}.chan.on{background:#08181C;border-color:var(--cyan);color:#fff}.chan.unread{color:#fff;font-weight:600}
  .badge{min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#E8467C;color:#fff;font:700 11px Inter,sans-serif;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px var(--panel)}
  .udot{width:7px;height:7px;border-radius:50%;background:#fff;flex:none;margin-left:-14px;margin-right:7px}
  .cat{display:flex;align-items:center;gap:4px;margin-top:12px}
  .cat > button:first-child{flex:1;display:flex;gap:6px;align-items:center;background:none;border:0;cursor:pointer;min-height:30px;padding:2px 4px;font:600 11px 'JetBrains Mono',monospace;letter-spacing:.1em;color:var(--muted);text-align:left}
  .iconbtn{flex:none;width:28px;height:28px;background:none;border:0;color:var(--muted);cursor:pointer;font:600 15px Inter}.iconbtn:hover{color:#fff}.iconbtn.del:hover{color:var(--red)}
  .msg{display:flex;align-items:flex-start;gap:12px;padding:6px 10px;margin:0 -10px;border-left:2px solid transparent;position:relative}
  .msg:hover{background:#0A0C12}.msg.mention{background:#140F03;border-left-color:var(--amber)}
  .msg .ma{position:absolute;right:8px;top:-10px;display:flex;gap:4px;opacity:0;transition:opacity .12s}
  .msg:hover .ma,.msg:focus-within .ma{opacity:1}
  .msg .name{background:none;border:0;padding:0;cursor:pointer;font:600 15px Oxanium,sans-serif;color:var(--rc,#fff)}
  .msg .name:hover{text-decoration:underline}
  .msg .body{font:400 15px/1.55 Inter;color:var(--text);white-space:pre-wrap;word-break:break-word;margin:0}
  .msg .del{font-style:italic;color:var(--muted)}
  .msg .shot{max-width:min(360px,100%);max-height:280px;margin-top:6px;border:1px solid var(--line2);cursor:zoom-in;display:block}
  .rx{cursor:pointer;min-height:28px;padding:2px 9px;font:600 12px Inter,sans-serif;background:#0E1119;border:1px solid var(--line2);color:var(--text)}.rx.me{background:#08181C;border-color:var(--cyan);color:var(--cyan)}
  .member{width:100%;display:flex;align-items:center;gap:12px;background:none;border:1px solid transparent;cursor:pointer;min-height:44px;padding:4px 6px;text-align:left}
  .member:hover{background:#0E1119}
  .member .nm{font:600 13px Inter,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--rc,#E6E9F0)}
  .member .st{font:400 11px Inter,sans-serif;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .grp{width:100%;display:flex;justify-content:space-between;background:none;border:0;cursor:pointer;min-height:32px;padding:4px 6px;font:600 11px 'JetBrains Mono',monospace;letter-spacing:.1em;color:var(--muted)}
  .chat-mobile{display:none}
  .msg > .linkbtn{flex:none;align-self:flex-start;display:block;line-height:0;margin-top:2px}
  .mtag{color:var(--cyan);font-weight:600}.mtag.me{color:var(--amber);background:rgba(251,191,36,.12);padding:0 3px}
  .badge.at{background:var(--amber);color:#1A1203}
  .mention-pop{position:absolute;left:18px;right:18px;bottom:100%;margin-bottom:6px;z-index:25;background:var(--panel);border:1px solid var(--cyan);box-shadow:0 12px 30px rgba(0,0,0,.6);max-height:260px;overflow-y:auto}
  .mention-pop button{width:100%;display:flex;align-items:center;gap:10px;background:none;border:0;border-bottom:1px solid var(--line);padding:8px 12px;cursor:pointer;text-align:left;color:var(--text);font:500 14px Inter,sans-serif}
  .mention-pop button.on,.mention-pop button:hover{background:#08181C}
  .msg.new{animation:vcIn .25s ease-out}.msg.pending{opacity:.55}
  .media{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
  .media img.shot{margin-top:0}
  .vthumb{position:relative;display:block;width:min(360px,100%);aspect-ratio:16/9;background:#000;border:1px solid var(--line2);cursor:pointer;padding:0;overflow:hidden}
  .vthumb video,.vthumb img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
  .vthumb .play{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
  .vthumb .play span{width:58px;height:58px;border-radius:50%;background:rgba(5,6,10,.75);border:2px solid var(--cyan);display:flex;align-items:center;justify-content:center;color:var(--cyan);font-size:22px;padding-left:4px}
  .vthumb:hover .play span{background:var(--cyan);color:#031014}
  .rx{font-size:13px}
  .typing{height:22px;padding:0 18px;font:500 12px Inter,sans-serif;color:var(--muted);display:flex;align-items:center;gap:6px}
  .typing i{width:5px;height:5px;border-radius:50%;background:var(--cyan);animation:vcPulse 1s infinite}.typing i:nth-child(2){animation-delay:.2s}.typing i:nth-child(3){animation-delay:.4s}
  .live{display:inline-flex;align-items:center;gap:6px;font:600 10px 'JetBrains Mono',monospace;letter-spacing:.12em;white-space:nowrap}
  .live b{width:7px;height:7px;border-radius:50%}
  @media (max-width:980px){.chat .mem{display:none}.chat .mem.show{display:flex;position:fixed;right:0;top:0;bottom:0;z-index:60;width:290px;background:var(--panel)}.chat-mobile{display:flex}}
  @media (max-width:720px){.chat .side{display:none}.chat .side.show{display:flex;position:fixed;left:0;top:0;bottom:0;z-index:60;width:280px;background:var(--panel)}.chat{height:calc(100vh - 120px)}}
  `;
  document.head.appendChild(css);

  const canSee = (role) => RANK[S.me.role] >= RANK[role];
  const allChannels = () => S.boot.categories.flatMap(c => c.channels.map(ch => ({ ...ch, staff_only: c.staff_only })));
  const roomInfo = (room) => {
    if (!room) return null;
    if (room.startsWith('d:')) { const d = S.boot.dms.find(x => x.room === room); return d ? { dm: d, label: '@' + d.user.name, topic: 'Private conversation' } : null; }
    const ch = allChannels().find(x => x.room === room);
    return ch ? { ch, label: '# ' + ch.name, topic: ch.topic } : null;
  };
  const memberById = (id) => S.boot.members.find(m => m.id === id);

  const MEDIA_RE = /https?:\/\/[^\s]*?(?:\.(?:png|jpe?g|gif|webp|avif|mp4|webm|mov|m4v)(?:\?[^\s]*)?|(?:youtube\.com\/(?:watch\?[^\s]*v=|shorts\/)|youtu\.be\/)[\w-]{6,}[^\s]*)(?=\s|$)/gi;
  function splitMedia(text) {
    const media = [];
    const rest = (text || '').replace(MEDIA_RE, (url) => {
      const yt = url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{6,})/);
      if (/youtu/.test(url) && yt) media.push({ kind: 'youtube', id: yt[1], url });
      else if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url)) media.push({ kind: 'video', url });
      else media.push({ kind: 'image', url });
      return '';
    }).replace(/[ \t]+\n/g, '\n').trim();
    return { rest, media };
  }
  function mediaHtml(list, who) {
    if (!list.length) return '';
    return `<div class="media">${list.map(m => m.kind === 'image'
      ? `<img class="shot" src="${esc(m.url)}" alt="Image from ${esc(who)}" loading="lazy" data-full="${esc(m.url)}" onerror="this.replaceWith(Object.assign(document.createElement('a'),{href:this.src,target:'_blank',rel:'noopener',textContent:this.src}))">`
      : m.kind === 'video'
      ? `<button type="button" class="vthumb" data-video="${esc(m.url)}" aria-label="Play video from ${esc(who)}"><video src="${esc(m.url)}#t=0.5" preload="metadata" muted playsinline></video><span class="play"><span>▶</span></span></button>`
      : `<button type="button" class="vthumb" data-yt="${esc(m.id)}" aria-label="Play YouTube video from ${esc(who)}"><img src="https://i.ytimg.com/vi/${esc(m.id)}/hqdefault.jpg" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span class="play"><span>▶</span></span></button>`).join('')}</div>`;
  }
  const isMe = (t) => { t = t.toLowerCase(); return t === 'everyone' || t === 'here' || t === String(S.me.name).toLowerCase() || t === String(S.me.username).toLowerCase(); };
  const mentionsMe = (text) => ((text || '').match(/@([\w.\-]{2,32})/g) || []).some(t => isMe(t.slice(1)));
  function linkify(s) {
    return esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener nofollow ugc">$1</a>')
      .replace(/(^|[\s(])@([\w.\-]{2,32})/g, (m, pre, name) => `${pre}<span class="mtag${isMe(name) ? ' me' : ''}">@${name}</span>`);
  }

  // ── layout ──
  function shell() {
    app.innerHTML = `<div class="wrap chat" style="max-width:1400px">
      <aside class="hud col side" id="side" aria-label="Channels">
        <div class="row" style="gap:10px;padding:14px 16px;border-bottom:1px solid var(--line);flex-wrap:nowrap"><img src="assets/img/emblem-128.png" alt="" width="30" height="30"><span class="h up" style="font-size:15px;flex:1">Valora community</span>${canSee('admin') ? '<button class="iconbtn" id="addcat" title="Add category" aria-label="Add category">+</button>' : ''}</div>
        <div class="scroll" style="padding:8px 10px" id="chans"></div>
        <div style="position:relative;border-top:1px solid var(--line);background:var(--panel2)" id="mebar"></div>
      </aside>
      <section class="hud col mid" aria-label="Messages">
        <header class="row" style="padding:12px 18px;border-bottom:1px solid var(--line);gap:12px;flex-wrap:nowrap" id="roomhead"></header>
        <div class="scroll" style="padding:14px 18px" id="msgs" aria-live="polite"></div>
        <div class="typing" id="typing" aria-live="polite"></div>
        <div id="replybar"></div>
        <div id="notice"></div>
        <form class="row" id="composer" style="padding:12px 18px;border-top:1px solid var(--line);gap:8px;flex-wrap:nowrap">
          <label for="msg" class="sr">Message</label>
          <input id="msg" class="in" autocomplete="off" maxlength="2000" style="flex:1;min-width:0">
          <button type="button" class="btn bg" id="attach" aria-label="Attach image" style="padding:10px 12px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg></button>
          <button type="submit" class="btn bp">Send</button>
        </form>
      </section>
      <aside class="hud col mem" id="mem" aria-label="Members">
        <div class="stack" style="padding:14px 14px 10px;border-bottom:1px solid var(--line);gap:10px">
          <div class="row between"><span class="k">Members</span><span class="mono c-green" style="font-size:12px" id="oncount"></span></div>
          <label for="msearch" class="sr">Search members</label><input id="msearch" class="in" type="search" placeholder="Search members…" style="min-height:38px;font-size:14px">
        </div>
        <div class="scroll" style="padding:6px 8px" id="members"></div>
      </aside>
    </div>`;
    $('#composer').onsubmit = send;
    $('#msg').addEventListener('input', () => { if ($('#msg').value.trim()) sendTyping(); mentionPop(); });
    $('#msg').addEventListener('keydown', mentionKeys);
    $('#msg').addEventListener('blur', () => setTimeout(() => closePop(), 150));
    $('#composer').style.position = 'relative';
    $('#attach').onclick = attach;
    $('#msearch').oninput = (e) => { S.q = e.target.value.toLowerCase(); drawMembers(); };
    if ($('#addcat')) $('#addcat').onclick = addCategory;
  }

  // ── sidebar ──
  function drawChannels() {
    const admin = canSee('admin');
    let h = `<div class="cat"><button type="button" data-cat="__dm"><span>${S.closedCats.__dm ? '▸' : '▾'}</span>DIRECT MESSAGES</button></div>`;
    if (!S.closedCats.__dm) h += S.boot.dms.map(d => `<button class="chan ${d.room === S.room ? 'on' : ''} ${d.unread && d.room !== S.room ? 'unread' : ''}" data-room="${d.room}" style="margin-left:6px;width:calc(100% - 6px)"><span class="row" style="gap:8px;flex-wrap:nowrap;min-width:0">${VC.avatar(d.user, 24, { dot: true })}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.user.name)}</span></span>${d.mentions && d.room !== S.room ? `<span class="badge" aria-label="${d.mentions} new">${d.mentions}</span>` : ''}</button>`).join('') || '<p class="p small" style="padding:4px 10px">Click someone\'s name to message them.</p>';
    for (const c of S.boot.categories) {
      const closed = S.closedCats[c.id];
      const catAt = c.channels.reduce((n, x) => n + (x.room !== S.room ? (x.mentions || 0) : 0), 0);
      h += `<div class="cat"><button type="button" data-cat="${c.id}"><span>${closed ? '▸' : '▾'}</span>${esc(c.name)}${closed && catAt ? `<span class="badge" style="margin-left:6px">${catAt}</span>` : ''}${c.staff_only ? '<span class="c-mag" style="margin-left:auto">◆ STAFF</span>' : ''}</button>
        ${admin ? `<button class="iconbtn" data-addch="${c.id}" title="Add channel" aria-label="Add channel to ${esc(c.name)}">+</button><button class="iconbtn del" data-delcat="${c.id}" title="Remove category" aria-label="Remove category ${esc(c.name)}">×</button>` : ''}</div>`;
      for (const ch of c.channels) {
        if (closed && ch.room !== S.room) continue;
        const unr = ch.unread && ch.room !== S.room;
        h += `<div class="row" style="gap:2px;padding-left:6px;flex-wrap:nowrap"><button class="chan ${ch.room === S.room ? 'on' : ''} ${unr ? 'unread' : ''}" data-room="${ch.room}" aria-label="${esc(ch.name)}${ch.mentions ? ', ' + ch.mentions + ' mentions' : unr ? ', new messages' : ''}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:flex;align-items:center">${unr ? '<span class="udot"></span>' : ''}${c.staff_only ? '◆' : '#'} ${esc(ch.name)}</span><span class="row" style="gap:4px;flex-wrap:nowrap">${ch.read_only ? '<span class="chip c-amber" style="font-size:9px;padding:1px 5px">Read-only</span>' : ''}${ch.mentions && ch.room !== S.room ? `<span class="badge">${ch.mentions}</span>` : ''}</span></button>
          ${admin && ch.name !== 'general' ? `<button class="iconbtn del" data-delch="${ch.id}" title="Remove channel" aria-label="Remove channel ${esc(ch.name)}">×</button>` : ''}</div>`;
      }
    }
    $('#chans').innerHTML = h;
    const total = S.boot.dms.reduce((n, d) => n + (d.room !== S.room ? d.mentions || 0 : 0), 0) + allChannels().reduce((n, x) => n + (x.room !== S.room ? x.mentions || 0 : 0), 0);
    document.title = (total ? `(${total}) ` : '') + 'Community Chat — Valora City Roleplay';
    $$('[data-room]', $('#chans')).forEach(b => (b.onclick = () => { openRoom(b.dataset.room); $('#side').classList.remove('show'); }));
    $$('[data-cat]').forEach(b => (b.onclick = () => { const k = b.dataset.cat; S.closedCats[k] = !S.closedCats[k]; localStorage.setItem('vc_closed_cats', JSON.stringify(S.closedCats)); drawChannels(); }));
    $$('[data-addch]').forEach(b => (b.onclick = () => addChannel(+b.dataset.addch)));
    $$('[data-delch]').forEach(b => (b.onclick = async () => { const ch = allChannels().find(x => x.id === +b.dataset.delch); if (!(await VC.confirm(`Remove #${ch.name}? Its messages will no longer be visible.`, 'Remove channel'))) return; try { await VC.api('/api/admin/channels/' + ch.id, { method: 'DELETE' }); } catch (e) { VC.toast(e.message, 'err'); } }));
    $$('[data-delcat]').forEach(b => (b.onclick = async () => { const c = S.boot.categories.find(x => x.id === +b.dataset.delcat); if (!(await VC.confirm(`Remove the ${c.name} category and all its channels?`, 'Remove category'))) return; try { await VC.api('/api/admin/categories/' + c.id, { method: 'DELETE' }); } catch (e) { VC.toast(e.message, 'err'); } }));
  }
  function addChannel(catId) {
    const m = VC.modal(`<form class="pad stack"><h2 class="h up" style="font-size:20px">New channel</h2><label class="lbl">Name<input class="in" name="name" required maxlength="30" placeholder="car-meets"></label><label class="lbl">Topic<input class="in" name="topic" maxlength="120"></label>
      <label class="check"><input type="checkbox" name="read_only">Read-only (only staff can post)</label><label class="lbl">Slowmode<select class="in" name="slowmode"><option value="0">Off</option><option value="5">5 seconds</option><option value="10">10 seconds</option><option value="30">30 seconds</option><option value="60">1 minute</option></select></label>
      <div class="row"><button class="btn bp" type="submit">Create channel</button><button class="btn bg" type="button" data-close>Cancel</button></div></form>`, { label: 'New channel', width: 440 });
    $('form', m.el).onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { await VC.api('/api/admin/channels', { body: { category_id: catId, name: f.name, topic: f.topic, read_only: !!f.read_only, slowmode: +f.slowmode, sort: 99 } }); m.close(); VC.toast('Channel created.', 'ok'); } catch (x) { VC.toast(x.message, 'err'); } };
  }
  function addCategory() {
    const m = VC.modal(`<form class="pad stack"><h2 class="h up" style="font-size:20px">New category</h2><label class="lbl">Name<input class="in" name="name" required maxlength="30" placeholder="EVENTS"></label><label class="check"><input type="checkbox" name="staff_only">Staff only (hidden from players)</label>
      <div class="row"><button class="btn bp" type="submit">Create category</button><button class="btn bg" type="button" data-close>Cancel</button></div></form>`, { label: 'New category', width: 440 });
    $('form', m.el).onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { await VC.api('/api/admin/categories', { body: { name: f.name.toUpperCase(), staff_only: !!f.staff_only, sort: 99 } }); m.close(); VC.toast('Category created. Add channels with the + button.', 'ok'); } catch (x) { VC.toast(x.message, 'err'); } };
  }

  function drawMe() {
    const me = memberById(S.me.id) || S.me;
    const pres = S.me.my_presence || 'online';
    const line = (pres !== 'online' ? VC.presenceName[pres] + (me.custom_status ? ' · ' : '') : '') + (me.custom_status || (pres === 'online' ? 'Set a custom status' : ''));
    $('#mebar').innerHTML = `${S.picker ? `<div role="dialog" aria-label="Set your status" style="position:absolute;left:8px;right:8px;bottom:100%;margin-bottom:6px;z-index:30;background:var(--panel);border:1px solid var(--cyan);padding:8px;box-shadow:0 12px 30px rgba(0,0,0,.6)" class="stack">
        ${[['online', ''], ['idle', 'Shows you are away'], ['dnd', 'Mutes chat notifications'], ['invisible', 'You will appear offline']].map(([p, d]) => `<button type="button" data-pres="${p}" class="row" style="gap:10px;cursor:pointer;min-height:40px;padding:6px 8px;text-align:left;flex-wrap:nowrap;background:${pres === p ? '#08181C' : 'none'};border:1px solid ${pres === p ? '#164E57' : 'transparent'}"><span class="p-${p}" style="width:10px;height:10px;border-radius:50%;flex:none"></span><span class="stack" style="gap:0"><span style="font:600 13px Inter,sans-serif;color:#fff">${VC.presenceName[p]}</span>${d ? `<span style="font-size:11px;color:var(--muted)">${d}</span>` : ''}</span></button>`).join('')}
        <label class="lbl" style="margin-top:6px">Custom status<input class="in" id="cstatus" maxlength="60" value="${esc(me.custom_status || '')}" placeholder="What are you up to?" style="min-height:36px;font-size:13px;text-transform:none;letter-spacing:0"></label>
        ${'Notification' in window && Notification.permission !== 'granted' ? `<button class="btn bg sm" type="button" id="notifon" style="margin-top:4px">${Notification.permission === 'denied' ? 'Notifications blocked in browser' : 'Turn on desktop notifications'}</button>` : ''}
        <div class="row" style="gap:6px"><button class="btn bg sm" type="button" id="cclear" style="flex:1">Clear</button><button class="btn bp sm" type="button" id="cdone" style="flex:1">Done</button></div></div>` : ''}
      <button type="button" id="mebtn" aria-label="Set your status" class="row" style="width:100%;gap:10px;background:none;border:0;cursor:pointer;padding:10px 12px;text-align:left;flex-wrap:nowrap">${VC.avatar({ ...me, presence: pres }, 34, { dot: true })}<span class="stack" style="gap:0;min-width:0;flex:1"><span style="font:600 14px Oxanium,sans-serif;color:#fff">${esc(me.name)}</span><span style="font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(line)}</span></span><span class="mono c-muted" style="font-size:11px">▴</span></button>`;
    $('#mebtn').onclick = () => { S.picker = !S.picker; drawMe(); };
    $$('[data-pres]').forEach(b => (b.onclick = async () => { await VC.api('/api/me', { method: 'PATCH', body: { presence: b.dataset.pres } }); S.me.my_presence = b.dataset.pres; const mm = memberById(S.me.id); if (mm) mm.presence = b.dataset.pres === 'invisible' ? 'offline' : b.dataset.pres; drawMe(); drawMembers(); }));
    if (S.picker) {
      const save = async (v) => { await VC.api('/api/me', { method: 'PATCH', body: { custom_status: v } }); const mm = memberById(S.me.id); if (mm) mm.custom_status = v; S.picker = false; drawMe(); drawMembers(); };
      $('#cdone').onclick = () => save($('#cstatus').value);
      if ($('#notifon')) $('#notifon').onclick = async () => { if (Notification.permission === 'denied') return VC.toast('Allow notifications for this site in your browser settings.', 'err'); const p = await Notification.requestPermission(); VC.toast(p === 'granted' ? 'Desktop notifications are on.' : 'Notifications not allowed.', p === 'granted' ? 'ok' : 'err'); drawMe(); };
      $('#cclear').onclick = () => save('');
      $('#cstatus').onkeydown = (e) => { if (e.key === 'Enter') save(e.target.value); };
    }
  }

  // ── members ──
  function drawMembers() {
    const list = S.boot.members.filter(m => !S.q || m.name.toLowerCase().includes(S.q) || (m.char_name || '').toLowerCase().includes(S.q));
    const on = (m) => m.presence && m.presence !== 'offline';
    const groups = [['staff', 'STAFF', list.filter(m => m.role !== 'user' && on(m))], ['players', 'PLAYERS', list.filter(m => m.role === 'user' && on(m))], ['offline', 'OFFLINE', list.filter(m => !on(m))]];
    $('#oncount').textContent = S.boot.members.filter(on).length + ' ONLINE';
    $('#members').innerHTML = groups.map(([k, t, rows]) => `<button type="button" class="grp" data-grp="${k}"><span>${S.closedGroups[k] ? '▸' : '▾'} ${t} — ${rows.length}</span></button>` +
      (S.closedGroups[k] ? '' : rows.slice(0, 300).map(m => `<button type="button" class="member r-${m.role}" data-user="${m.id}">${VC.avatar(m, 32, { dot: true, dim: !on(m) })}<span class="stack" style="gap:0;min-width:0;flex:1"><span class="nm" style="${on(m) ? '' : 'color:#6B7280'}">${esc(m.name)}${m.id === S.me.id ? ' (you)' : ''}</span><span class="st">${m.muted_until ? 'MUTED' : esc(m.custom_status || '')}</span></span></button>`).join(''))).join('');
    $$('[data-grp]').forEach(b => (b.onclick = () => { S.closedGroups[b.dataset.grp] = !S.closedGroups[b.dataset.grp]; drawMembers(); }));
    $$('[data-user]', $('#members')).forEach(b => (b.onclick = () => openProfile(+b.dataset.user)));
  }

  // ── messages ──
  function drawHead() {
    const info = roomInfo(S.room);
    if (!info) { $('#roomhead').innerHTML = ''; return; }
    const ch = info.ch;
    $('#roomhead').innerHTML = `<button class="btn bg sm chat-mobile" type="button" id="showside">☰</button><span class="h" style="font-size:19px;white-space:nowrap">${esc(info.label)}</span><span class="p small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0">${esc(info.topic)}</span>
      ${ch && ch.slowmode ? `<span class="chip c-amber">Slowmode ${ch.slowmode}s</span>` : ''}${ch && ch.read_only ? '<span class="chip c-amber">Read-only</span>' : ''}
      ${ch && canSee('admin') ? '<button class="btn bd sm" type="button" id="clearch" title="Delete every message in this channel">Clear</button>' : ''}
      ${info.dm ? `<button class="btn bg sm" type="button" id="dmblock">${S.boot.blocks.includes(info.dm.user.id) ? 'Unblock' : 'Block'}</button>` : ''}
      <span class="live" id="live"></span>
      <button class="btn bg sm chat-mobile" type="button" id="showmem">Members</button>`;
    drawLive();
    $('#showside').onclick = () => $('#side').classList.toggle('show');
    $('#showmem').onclick = () => $('#mem').classList.toggle('show');
    if ($('#clearch')) $('#clearch').onclick = async () => { if (!(await VC.confirm(`Delete EVERY message in #${ch.name}? This clears it for everyone and cannot be undone.`, 'Clear channel'))) return; try { const r = await VC.api(`/api/admin/channels/${ch.id}/clear`, { method: 'POST' }); VC.toast(`#${ch.name} cleared (${r.cleared} messages).`, 'ok'); } catch (e) { VC.toast(e.message, 'err'); } };
    if ($('#dmblock')) $('#dmblock').onclick = async () => { const r = await VC.api(`/api/users/${info.dm.user.id}/block`, { method: 'POST' }); S.boot.blocks = r.blocked ? [...S.boot.blocks, info.dm.user.id] : S.boot.blocks.filter(x => x !== info.dm.user.id); VC.toast(r.blocked ? `${info.dm.user.name} is blocked.` : `${info.dm.user.name} is unblocked.`); drawHead(); };
    const ro = ch && ch.read_only && !canSee('mod');
    const muted = S.me.muted_until && S.me.muted_until > Date.now();
    const inp = $('#msg');
    inp.disabled = ro || muted;
    inp.placeholder = muted ? 'You are muted' : ro ? 'Only staff can post here' : `Message ${info.label.replace('# ', '#')}`;
  }

  function msgHtml(m, prev) {
    const u = m.user || { name: 'Deleted user', role: 'user' };
    const grouped = prev && prev.user && m.user && prev.user.id === m.user.id && m.created_at - prev.created_at < 5 * 60000 && !m.reply;
    const mention = m.user && m.user.id !== S.me.id && mentionsMe(m.text);
    const canDelOwn = m.user && m.user.id === S.me.id && !m.deleted;
    return `<div class="msg ${mention ? 'mention' : ''} ${m.pending ? 'pending' : ''} ${m.fresh ? 'new' : ''}" data-mid="${m.id}" style="${grouped ? 'padding-top:1px' : 'margin-top:10px'}">
      ${grouped ? '<span style="width:40px;flex:none"></span>' : `<button type="button" class="linkbtn" data-prof="${u.id || ''}" data-fm="${m.id}" aria-label="Open profile of ${esc(u.name)}">${VC.avatar(u, 40)}</button>`}
      <div class="stack" style="gap:3px;min-width:0;flex:1">
        ${m.reply ? `<div class="small c-muted" style="border-left:2px solid var(--line2);padding-left:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">↳ <strong style="color:var(--text)">${esc(m.reply.user)}</strong> ${esc(m.reply.text)}</div>` : ''}
        ${grouped ? '' : `<div class="row" style="gap:10px"><button type="button" class="name r-${u.role}" data-prof="${u.id || ''}" data-fm="${m.id}">${esc(u.name)}</button>${VC.roleChip(u.role)}<span class="mono c-muted" style="font-size:11px">${VC.time(m.created_at)}</span></div>`}
        ${(() => { const sm = splitMedia(m.text); const list = sm.media.slice(); if (m.image) list.unshift({ kind: 'image', url: m.image }); return `${sm.rest ? `<p class="body">${linkify(sm.rest)}</p>` : ''}${mediaHtml(list, u.name)}`; })()}
        ${m.reactions && m.reactions.length ? `<div class="row" style="gap:4px">${m.reactions.map(r => `<button type="button" class="rx ${r.me ? 'me' : ''}" data-react="${esc(r.emoji)}" data-rid="${m.id}" title="${r.me ? 'Click to remove your reaction' : 'Click to react with ' + esc(r.emoji)}" aria-pressed="${r.me}" aria-label="${esc(r.emoji)} reaction, ${r.n}${r.me ? ', yours — click to remove' : ''}">${esc(r.emoji)} ${r.n}</button>`).join('')}</div>` : ''}
      </div>
      ${m.pending ? '' : `<span class="ma"><button type="button" class="btn bg xs" data-reply="${m.id}">Reply</button><button type="button" class="btn bg xs" data-rpick="${m.id}">React</button>${canDelOwn ? `<button type="button" class="btn bd xs" data-delown="${m.id}">Delete</button>` : ''}</span>`}
    </div>`;
  }
  function drawMsgs(keepScroll) {
    const box = $('#msgs');
    const list = (S.msgs[S.room] = (S.msgs[S.room] || []).filter(m => !m.deleted));
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const prevH = box.scrollHeight;
    box.innerHTML = (S.full[S.room] ? `<p class="p small" style="text-align:center;padding:10px">This is the start of ${esc((roomInfo(S.room) || {}).label || 'the conversation')}.</p>` : (list.length ? '<div style="text-align:center"><button class="btn bg sm" type="button" id="older">Load older messages</button></div>' : '')) +
      (list.length ? list.map((m, i) => msgHtml(m, list[i - 1])).join('') : '<div class="empty" style="margin-top:20px">No messages yet. Say hi!</div>');
    if (keepScroll === 'top') box.scrollTop = box.scrollHeight - prevH;
    else if (keepScroll !== false || atBottom) box.scrollTop = box.scrollHeight;
    const older = $('#older'); if (older) older.onclick = loadOlder;
    $$('[data-prof]', box).forEach(b => (b.onclick = () => b.dataset.prof && openProfile(+b.dataset.prof, +b.dataset.fm)));
    $$('[data-full]', box).forEach(i => (i.onclick = () => VC.lightbox(i.dataset.full, i.alt)));
    $$('[data-video]', box).forEach(b => (b.onclick = () => VC.lightbox(b.dataset.video, 'Video', 'video')));
    $$('[data-yt]', box).forEach(b => (b.onclick = () => VC.lightbox(b.dataset.yt, 'YouTube video', 'youtube')));
    $$('img.shot', box).forEach(i => { if (!i.complete) i.addEventListener('load', () => { if (box.scrollHeight - box.scrollTop - box.clientHeight < 400) box.scrollTop = box.scrollHeight; }, { once: true }); });
    list.forEach(m => { delete m.fresh; });
    $$('[data-reply]', box).forEach(b => (b.onclick = () => { S.reply = list.find(m => m.id === +b.dataset.reply); drawReply(); $('#msg').focus(); }));
    $$('[data-rpick]', box).forEach(b => (b.onclick = () => reactPicker(b, +b.dataset.rpick)));
    $$('[data-react]', box).forEach(b => (b.onclick = () => react(+b.dataset.rid, b.dataset.react)));
    $$('[data-delown]', box).forEach(b => (b.onclick = async () => { if (await VC.confirm('Delete your message?', 'Delete')) { const id = +b.dataset.delown; VC.api('/api/messages/' + id, { method: 'DELETE' }).then(() => { S.msgs[S.room] = (S.msgs[S.room] || []).filter(m => m.id !== id); drawMsgs(false); }).catch(e => VC.toast(e.message, 'err')); } }));
  }
  function reactPicker(btn, id) {
    const old = $('#rpk'); if (old) old.remove();
    const d = document.createElement('div');
    d.id = 'rpk';
    d.className = 'row';
    d.style.cssText = 'position:absolute;right:8px;top:20px;z-index:10;gap:4px;background:var(--panel);border:1px solid var(--cyan);padding:6px';
    const mine = new Set(((S.msgs[S.room] || []).find(x => x.id === id) || { reactions: [] }).reactions.filter(r => r.me).map(r => r.emoji));
    d.innerHTML = S.boot.reactions.map(r => `<button type="button" class="tab${mine.has(r) ? ' on' : ''}" style="min-height:32px;padding:3px 10px;font-size:16px" data-r="${esc(r)}" title="${mine.has(r) ? 'Remove your reaction' : 'React'}">${esc(r)}</button>`).join('');
    btn.closest('.msg').appendChild(d);
    $$('[data-r]', d).forEach(b => (b.onclick = () => { d.remove(); react(id, b.dataset.r); }));
    setTimeout(() => document.addEventListener('click', function off(e) { if (!d.contains(e.target)) { d.remove(); document.removeEventListener('click', off); } }), 0);
  }
  async function react(id, emoji) { try { await VC.api(`/api/messages/${id}/react`, { body: { emoji } }); } catch (e) { VC.toast(e.message, 'err'); } }
  function drawReply() {
    $('#replybar').innerHTML = S.reply ? `<div class="row between small" style="padding:8px 18px;border-top:1px solid var(--line);background:var(--panel2);color:var(--muted);flex-wrap:nowrap"><span>Replying to <strong style="color:#fff">${esc(S.reply.user.name)}</strong></span><button type="button" class="btn bg xs" id="cancelreply">Cancel</button></div>` : '';
    if (S.reply) $('#cancelreply').onclick = () => { S.reply = null; drawReply(); };
  }
  function notice(text) {
    $('#notice').innerHTML = text ? `<div role="alert" class="mono" style="padding:8px 18px;border-top:1px solid #7F1D1D;background:#1F0A0E;font-size:13px;color:#FCA5A5">${esc(text)}</div>` : '';
    if (text) setTimeout(() => notice(''), 6000);
  }

  async function openRoom(room) {
    if (!roomInfo(room)) room = allChannels().find(c => c.name === 'general')?.room || allChannels()[0]?.room;
    if (!room) return;
    S.room = room; S.reply = null;
    history.replaceState(null, '', '#' + room.replace(':', '-'));
    drawChannels(); drawHead(); drawReply(); notice('');
    if (!S.msgs[room]) { $('#msgs').innerHTML = '<div class="spinner"></div>'; try { const list = await VC.api(`/api/rooms/${room}/messages`); S.msgs[room] = list; S.full[room] = list.length < 50; } catch (e) { $('#msgs').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; } }
    if (S.room !== room) return;
    drawMsgs(true);
    markRead();
  }
  async function loadOlder() {
    const list = S.msgs[S.room]; if (!list || !list.length) return;
    const older = await VC.api(`/api/rooms/${S.room}/messages?before=${list[0].id}`);
    S.msgs[S.room] = older.concat(list); if (older.length < 50) S.full[S.room] = true;
    drawMsgs('top');
  }
  function markRead() {
    const list = S.msgs[S.room] || [];
    const last = list.length ? list[list.length - 1].id : 0;
    const info = roomInfo(S.room);
    if (info) setUnread(S.room, 0, 0);
    if (last) VC.api('/api/read', { body: { room: S.room, last_id: last } }).catch(() => {});
  }
  function setUnread(room, n, mentions) {
    for (const c of S.boot.categories) for (const ch of c.channels) if (ch.room === room) { ch.unread = n; if (mentions != null) ch.mentions = mentions; else if (!n) ch.mentions = 0; }
    for (const d of S.boot.dms) if (d.room === room) { d.unread = n; d.mentions = mentions != null ? mentions : n; }
    drawChannels();
  }
  function addMention(room) {
    for (const c of S.boot.categories) for (const ch of c.channels) if (ch.room === room) ch.mentions = Math.min(99, (ch.mentions || 0) + 1);
    drawChannels();
  }

  async function send(e) {
    e.preventDefault();
    const inp = $('#msg');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const room = S.room, reply = S.reply;
    const me = memberById(S.me.id) || S.me;
    const temp = { id: 'tmp' + Date.now(), room, text, created_at: Date.now(), user: me, reactions: [], pending: true, fresh: true, reply: reply ? { user: reply.user.name, text: reply.text.slice(0, 120) } : null };
    (S.msgs[room] ||= []).push(temp);
    S.reply = null; drawReply(); drawMsgs();
    try {
      const m = await VC.api(`/api/rooms/${room}/messages`, { body: { text, reply_to: reply ? reply.id : null } });
      const list = S.msgs[room] || [];
      const i = list.indexOf(temp);
      if (list.some(x => x.id === m.id)) { if (i >= 0) list.splice(i, 1); }
      else if (i >= 0) list[i] = m; else list.push(m);
      if (room === S.room) { drawMsgs(); markRead(); }
    } catch (x) {
      const list = S.msgs[room] || []; const i = list.indexOf(temp); if (i >= 0) list.splice(i, 1);
      if (room === S.room) { drawMsgs(); inp.value = text; S.reply = reply; drawReply(); }
      notice(x.message);
    }
  }
  async function attach() {
    const f = await VC.pickImage(); if (!f) return;
    try {
      notice('');
      const up = await VC.uploadImage(f, 'chat', 1600);
      const m = await VC.api(`/api/rooms/${S.room}/messages`, { body: { text: $('#msg').value.trim(), image_key: up.key, reply_to: S.reply ? S.reply.id : null } });
      $('#msg').value = ''; S.reply = null; drawReply(); addMessage(m);
    } catch (x) { notice(x.message); }
  }
  function addMessage(m, fresh) {
    const list = (S.msgs[m.room] ||= []);
    if (list.some(x => x.id === m.id)) return;
    if (fresh) m.fresh = true;
    // replace my own pending copy if the live event arrives first
    const pi = list.findIndex(x => x.pending && x.user && m.user && x.user.id === m.user.id && x.text === m.text);
    if (pi >= 0) list.splice(pi, 1, m); else list.push(m);
    clearTyping(m.user && m.user.id);
    if (m.room === S.room) { drawMsgs(); markRead(); }
  }

  // ── @mention autocomplete ──
  let pop = null, popSel = 0, popItems = [];
  const handleOf = (m) => (/\s/.test(m.name) ? m.username : m.name);
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function mentionPop() {
    const inp = $('#msg'); const upto = inp.value.slice(0, inp.selectionStart);
    const mm = upto.match(/(^|\s)@([\w.\-]{0,32})$/);
    if (!mm) return closePop();
    const q = mm[2].toLowerCase();
    const info = roomInfo(S.room);
    const staffRoom = info && info.ch && info.ch.staff_only;
    popItems = [];
    if (canSee('mod') && info && info.ch && 'everyone'.startsWith(q)) popItems.push({ special: 'everyone' });
    S.boot.members.filter(m => m.id !== S.me.id && (!staffRoom || m.role !== 'user') && (m.name.toLowerCase().includes(q) || (m.username || '').toLowerCase().includes(q)))
      .sort((a, b) => (b.presence !== 'offline') - (a.presence !== 'offline')).slice(0, 7).forEach(m => popItems.push(m));
    if (!popItems.length) return closePop();
    popSel = Math.min(popSel, popItems.length - 1);
    if (!pop) { pop = document.createElement('div'); pop.className = 'mention-pop'; pop.setAttribute('role', 'listbox'); $('#composer').appendChild(pop); }
    pop.innerHTML = popItems.map((m, i) => m.special
      ? `<button type="button" role="option" class="${i === popSel ? 'on' : ''}" data-i="${i}"><span class="mtag me">@everyone</span><span class="small c-muted">Notify everyone in this channel</span></button>`
      : `<button type="button" role="option" class="${i === popSel ? 'on' : ''}" data-i="${i}">${VC.avatar(m, 24, { dot: true })}<span>${esc(m.name)}</span><span class="small c-muted">@${esc(handleOf(m))}</span></button>`).join('');
    $$('[data-i]', pop).forEach(b => b.onmousedown = (e) => { e.preventDefault(); pickMention(+b.dataset.i); });
  }
  function pickMention(i) {
    const it = popItems[i]; if (!it) return;
    const inp = $('#msg'); const pos = inp.selectionStart; const upto = inp.value.slice(0, pos);
    const handle = it.special ? 'everyone' : handleOf(it);
    const start = upto.lastIndexOf('@');
    inp.value = inp.value.slice(0, start) + '@' + handle + ' ' + inp.value.slice(pos);
    const np = start + handle.length + 2; inp.setSelectionRange(np, np); inp.focus(); closePop();
  }
  function mentionKeys(e) {
    if (!pop) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); popSel = (popSel + (e.key === 'ArrowDown' ? 1 : -1) + popItems.length) % popItems.length; mentionPop(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pickMention(popSel); }
    else if (e.key === 'Escape') closePop();
  }

  // ── typing + live status ──
  const typers = {};
  let lastTyping = 0;
  function sendTyping() {
    if (Date.now() - lastTyping < 3000 || !S.room) return;
    lastTyping = Date.now();
    VC.api('/api/typing', { body: { room: S.room } }).catch(() => {});
  }
  function drawTyping() {
    const now = Date.now();
    const names = Object.values(typers).filter(t => t.room === S.room && t.until > now).map(t => t.name);
    const el = $('#typing'); if (!el) return;
    el.innerHTML = names.length ? `<i></i><i></i><i></i><span><strong style="color:var(--text)">${esc(names.slice(0, 3).join(', '))}</strong> ${names.length > 1 ? 'are' : 'is'} typing…</span>` : '';
  }
  function clearTyping(uid) { if (uid && typers[uid]) { delete typers[uid]; drawTyping(); } }
  setInterval(drawTyping, 1500);
  let liveOn = false;
  function drawLive() { liveOn = liveOn || !!VC.live; const el = $('#live'); if (el) el.innerHTML = liveOn ? '<b style="background:var(--green);box-shadow:0 0 8px var(--green)"></b><span class="c-green">LIVE</span>' : '<b style="background:var(--amber)"></b><span class="c-amber">RECONNECTING</span>'; }

  // ── profile popup ──
  async function openProfile(uid, fromMsgId) {
    let u;
    try { u = await VC.api('/api/users/' + uid); } catch (e) { return VC.toast(e.message, 'err'); }
    const meRank = RANK[S.me.role];
    const canAct = meRank >= RANK.mod && u.id !== S.me.id && RANK[u.role] < meRank;
    const msg = fromMsgId && (S.msgs[S.room] || []).find(m => m.id === fromMsgId);
    const stColor = u.banned ? 'c-red' : u.muted_until ? 'c-amber' : 'c-green';
    const m = VC.modal(`<div class="gbg" style="height:84px;border-bottom:1px solid var(--line);position:relative;${u.banner ? `background:url('${esc(u.banner)}') center/cover` : ''}"><button type="button" class="btn bg sm" data-close style="position:absolute;top:12px;right:12px">Close</button></div>
      <div class="stack" style="padding:0 24px 24px;gap:16px;position:relative">
        <div class="row" style="gap:16px;align-items:flex-end;margin-top:-36px;flex-wrap:nowrap">${VC.avatar(u, 84, { dot: true })}<div class="stack" style="gap:6px;min-width:0"><span class="h up" style="font-size:24px">${esc(u.name)}</span><div class="row" style="gap:8px">${VC.roleChip(u.role) || '<span class="chip c-muted">Member</span>'}${canAct || u.id === S.me.id ? `<span class="chip ${stColor}">${u.banned ? 'Banned' : u.muted_until ? 'Muted' : 'Active'}</span>` : ''}<span class="small c-muted row" style="gap:6px"><span class="p-${u.presence}" style="width:9px;height:9px;border-radius:50%"></span>${VC.presenceName[u.presence]}</span></div></div></div>
        ${u.custom_status ? `<div style="border-left:2px solid var(--cyan);padding:4px 12px">“${esc(u.custom_status)}”</div>` : ''}
        ${u.bio ? `<p class="p" style="font-size:15px;white-space:pre-line">${esc(u.bio)}</p>` : ''}
        <div class="grid" style="--min:200px;gap:8px">
          <div class="box"><div class="k c-muted" style="font-size:10px">In city as</div><div class="h" style="font-size:15px;margin-top:4px">${esc(u.char_name || '—')}</div></div>
          <div class="box"><div class="k c-muted" style="font-size:10px">Discord</div><div class="mono" style="font-size:14px;color:#A5B4FC;margin-top:4px">@${esc(u.username)}</div></div>
          <div class="box"><div class="k c-muted" style="font-size:10px">Joined</div><div class="h" style="font-size:15px;margin-top:4px">${VC.date(u.created_at)}</div></div>
          <div class="box"><div class="k c-muted" style="font-size:10px">Messages</div><div class="h" style="font-size:15px;margin-top:4px">${u.messages}</div></div>
        </div>
        ${u.muted_until && canAct ? `<p class="small c-amber">Muted until ${new Date(u.muted_until).toLocaleString()}${u.mute_reason ? ' — ' + esc(u.mute_reason) : ''}</p>` : ''}
        <div class="row">${u.id !== S.me.id ? `<button type="button" class="btn bp sm" id="pdm">Send message</button>` : ''}<a class="btn bg sm" href="profile.html?id=${u.id}">Full profile</a></div>
        ${canAct ? `<div class="stack" style="border-top:1px solid var(--line);padding-top:16px;gap:12px"><p class="k c-amber">// Staff actions</p>
          <div class="row" style="gap:8px">${msg && !msg.deleted && msg.user.id === u.id ? '<button type="button" class="btn bg sm" id="pdel">Delete message</button>' : ''}
            ${u.muted_until ? '<button type="button" class="btn bg sm" id="punmute">Unmute</button>' : '<button type="button" class="btn bg sm" id="pmute">Mute…</button>'}
            <button type="button" class="btn bg sm" id="pkick">Kick</button><button type="button" class="btn bd sm" id="pban">${u.banned ? 'Unban' : 'Ban'}</button>
            ${canSee('admin') ? `<label class="sr" for="prole">Role</label><select class="in" id="prole" style="width:auto;min-height:36px;padding:5px 8px;font-size:13px">${['user', 'mod', 'admin'].filter(r => RANK[r] < meRank).map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${VC.roleName[r]}</option>`).join('')}</select>` : ''}</div>
          <form id="mutebox" class="box stack" hidden style="gap:10px"><div class="row" style="gap:6px">${[[10, '10m'], [30, '30m'], [60, '1h'], [1440, '1d'], [10080, '7d']].map(([v, l]) => `<button type="button" class="tab" data-preset="${v}" style="min-height:34px;padding:5px 10px">${l}</button>`).join('')}</div>
            <div class="form2"><label class="lbl">Length<input class="in" name="amt" type="number" min="1" value="30" required></label><label class="lbl">Unit<select class="in" name="unit"><option value="1">Minutes</option><option value="60">Hours</option><option value="1440">Days</option></select></label></div>
            <label class="lbl">Reason (shown to the player)<input class="in" name="reason" maxlength="160" placeholder="e.g. Spam in #general"></label><button type="submit" class="btn bp">Mute</button></form></div>` : ''}
      </div>`, { label: 'Player profile' });
    const el = m.el;
    const act = async (path, b, okMsg) => { try { await VC.api(path, { body: b || {} }); VC.toast(okMsg, 'ok'); m.close(); } catch (x) { VC.toast(x.message, 'err'); } };
    if ($('#pdm', el)) $('#pdm', el).onclick = () => { m.close(); openDm(u.id); };
    if (!canAct) return;
    if ($('#pdel', el)) $('#pdel', el).onclick = async () => { try { await VC.api('/api/messages/' + msg.id, { method: 'DELETE' }); S.msgs[S.room] = (S.msgs[S.room] || []).filter(x => x.id !== msg.id); drawMsgs(false); VC.toast('Message deleted.', 'ok'); m.close(); } catch (x) { VC.toast(x.message, 'err'); } };
    if ($('#pmute', el)) $('#pmute', el).onclick = () => { $('#mutebox', el).hidden = !$('#mutebox', el).hidden; };
    if ($('#punmute', el)) $('#punmute', el).onclick = () => act(`/api/mod/users/${u.id}/unmute`, null, `${u.name} was unmuted.`);
    $$('[data-preset]', el).forEach(b => (b.onclick = () => { const v = +b.dataset.preset; const f = $('#mutebox', el); const unit = v % 1440 === 0 ? 1440 : v % 60 === 0 ? 60 : 1; f.amt.value = v / unit; f.unit.value = unit; }));
    if ($('#mutebox', el)) $('#mutebox', el).onsubmit = (e) => { e.preventDefault(); const f = e.target; act(`/api/mod/users/${u.id}/mute`, { minutes: +f.amt.value * +f.unit.value, reason: f.reason.value }, `${u.name} was muted.`); };
    $('#pkick', el).onclick = async () => { if (await VC.confirm(`Kick ${u.name}? They will be signed out but can log in again.`, 'Kick')) act(`/api/mod/users/${u.id}/kick`, null, `${u.name} was kicked.`); };
    $('#pban', el).onclick = async () => {
      if (u.banned) return act(`/api/mod/users/${u.id}/unban`, null, `${u.name} was unbanned.`);
      const reason = prompt(`Ban ${u.name}? Their Discord account will be blocked from the website.\n\nReason (optional):`, '');
      if (reason !== null) act(`/api/mod/users/${u.id}/ban`, { reason }, `${u.name} was banned.`);
    };
    if ($('#prole', el)) $('#prole', el).onchange = (e) => act(`/api/admin/users/${u.id}/role`, { role: e.target.value }, `${u.name} is now ${VC.roleName[e.target.value]}.`);
  }
  async function openDm(uid) {
    try {
      const r = await VC.api('/api/dms', { body: { user_id: uid } });
      if (!S.boot.dms.some(d => d.room === r.room)) await reload(false);
      openRoom(r.room);
    } catch (e) { VC.toast(e.message, 'err'); }
  }

  // ── realtime ──
  async function reload(redraw = true) {
    S.boot = await VC.api('/api/chat/bootstrap');
    if (redraw) { drawChannels(); drawMembers(); drawMe(); drawHead(); }
  }
  function wire() {
    VC.on('msg', async (d) => {
      if (S.msgs[d.room] && d.room === S.room) {
        try { addMessage(await VC.api('/api/messages/' + d.id), true); } catch (e) { /* ignore */ }
      } else {
        delete S.msgs[d.room];
        const info = roomInfo(d.room);
        if (!info && d.room.startsWith('d:')) { await reload(); }
        const cur = d.room.startsWith('d:') ? (S.boot.dms.find(x => x.room === d.room) || {}).unread : (allChannels().find(x => x.room === d.room) || {}).unread;
        setUnread(d.room, Math.min(99, (cur || 0) + 1));
        if (d.room.startsWith('d:') && S.me.my_presence !== 'dnd') VC.toast('New direct message');
      }
    });
    const refetch = async (d) => {
      const list = S.msgs[d.room]; if (!list) return;
      const i = list.findIndex(m => m.id === d.id); if (i < 0) return;
      try { list[i] = await VC.api('/api/messages/' + d.id); } catch (e) { list.splice(i, 1); }
      if (d.room === S.room) drawMsgs(false);
    };
    VC.on('del', refetch);
    VC.on('react', refetch);
    VC.on('cleared', (d) => { S.msgs[d.room] = []; S.full[d.room] = true; setUnread(d.room, 0); if (d.room === S.room) drawMsgs(); });
    VC.on('mention', (d) => { if (d.room !== S.room) addMention(d.room); });
    VC.on('typing', (d) => { typers[d.uid] = { room: d.room, name: d.name, until: Date.now() + 5000 }; drawTyping(); });
    VC.on('close', () => { liveOn = false; drawLive(); });
    VC.on('presence', (d) => { const m = memberById(d.uid); if (m) { m.presence = d.presence; drawMembers(); } else reload(); });
    VC.on('user', async (d) => { try { const u = await VC.api('/api/users/' + d.uid); const i = S.boot.members.findIndex(m => m.id === d.uid); if (i >= 0) S.boot.members[i] = u; else S.boot.members.push(u); if (d.uid === S.me.id) { S.me = await VC.me(true); drawHead(); drawMe(); } drawMembers(); } catch (e) { /* ignore */ } });
    VC.on('channels', () => reload().then(() => { if (!roomInfo(S.room)) openRoom(null); }));
    VC.on('refresh', async () => { S.me = await VC.me(true); await reload(); });
    VC.on('open', () => { liveOn = true; drawLive(); if (S.room && S.msgs[S.room]) { const list = S.msgs[S.room]; const last = list.length ? list[list.length - 1].id : 0; VC.api(`/api/rooms/${S.room}/messages?after=${last}`).then(n => n.forEach(addMessage)).catch(() => {}); } });
  }

  // ── boot ──
  (async () => {
    await VC.layout('community');
    S.me = await VC.requireMe();
    try { S.boot = await VC.api('/api/chat/bootstrap'); } catch (e) { app.innerHTML = `<div class="wrap mt32"><div class="empty">${esc(e.message)}</div></div>`; return; }
    shell(); drawMembers(); drawMe(); wire();
    const dmTo = +VC.qs('dm');
    if (dmTo) return openDm(dmTo);
    const hash = location.hash.slice(1).replace('-', ':');
    openRoom(/^[cd]:\d+$/.test(hash) ? hash : null);
  })();
})();
