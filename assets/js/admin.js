// Valora City Roleplay — Admin Panel
(function () {
  const { esc, $, $$ } = VC;
  const app = $('#app');
  const RANK = { user: 0, mod: 1, admin: 2, owner: 3 };
  let me, tab = (location.hash || '#overview').slice(1);
  const api = (p, o) => VC.api(p, o).catch((e) => { VC.toast(e.message, 'err'); throw e; });
  const ok = (t) => VC.toast(t, 'ok');

  // ── tiny form builder ──
  function field(f, v) {
    const val = v == null ? (f.def ?? '') : v;
    const full = f.full ? ' full' : '';
    if (f.type === 'textarea') return `<label class="lbl${full}">${esc(f.label)}<textarea class="in" name="${f.k}" rows="${f.rows || 3}" maxlength="${f.max || 2000}">${esc(val)}</textarea></label>`;
    if (f.type === 'select') return `<label class="lbl${full}">${esc(f.label)}<select class="in" name="${f.k}">${f.options.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(val) ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select></label>`;
    if (f.type === 'check') return `<label class="check${full}"><input type="checkbox" name="${f.k}" ${val ? 'checked' : ''}>${esc(f.label)}</label>`;
    return `<label class="lbl${full}">${esc(f.label)}<input class="in" name="${f.k}" type="${f.type || 'text'}" value="${esc(val)}" maxlength="${f.max || 200}" ${f.req ? 'required' : ''} ${f.ph ? `placeholder="${esc(f.ph)}"` : ''}></label>`;
  }
  function readForm(form, fields) {
    const o = {};
    for (const f of fields) {
      const el = form.elements[f.k];
      if (!el) continue;
      o[f.k] = f.type === 'check' ? el.checked : f.type === 'number' ? Number(el.value) : el.value;
    }
    return o;
  }
  function editModal(title, fields, row, onSave) {
    const m = VC.modal(`<form class="pad form2"><h2 class="h up full" style="font-size:20px">${esc(title)}</h2>${fields.map(f => field(f, row ? row[f.k] : undefined)).join('')}
      <div class="row full"><button class="btn bp" type="submit">Save</button><button class="btn bg" type="button" data-close>Cancel</button></div></form>`, { label: title, width: 640 });
    $('form', m.el).onsubmit = async (e) => { e.preventDefault(); try { await onSave(readForm(e.target, fields)); m.close(); } catch (x) { /* toast shown */ } };
  }
  const del = async (what, path, after) => { if (!(await VC.confirm(`Delete ${what}? This cannot be undone.`, 'Delete'))) return; await api(path, { method: 'DELETE' }); ok('Deleted.'); after(); };

  // ── tabs ──
  const TABS = () => [
    ['overview', 'Overview', true], ['users', 'Users & moderation', true],
    ['gallery', 'Gallery', me.perms.gallery],
    ['rules', 'City rules', me.perms.admin], ['features', 'Features', me.perms.admin], ['staff', 'Staff page', me.perms.admin], ['updates', 'Updates', me.perms.admin],
    ['channels', 'Channels', me.perms.admin], ['applications', 'Applications', me.perms.admin], ['businesses', 'Businesses', me.perms.admin],
    ['automod', 'Auto-mod', me.perms.admin], ['announcement', 'Announcement', me.perms.admin], ['donations', 'Donations', me.perms.admin], ['site', 'Site & server', me.perms.admin],
    ['permissions', 'Permissions', me.perms.owner]
  ].filter(t => t[2]);

  function shell() {
    const tabs = TABS();
    if (!tabs.some(t => t[0] === tab)) tab = 'overview';
    app.innerHTML = `<div class="wrap" style="max-width:1320px;padding-top:24px">
      <div class="row between"><div><p class="k c-amber">// Restricted · staff only</p><h1 class="h up" style="font-size:34px;margin-top:6px">Admin panel</h1></div><span class="chip role-chip r-${me.role}">${VC.roleName[me.role]}</span></div>
      <div class="row mt16" style="align-items:flex-start;gap:16px">
        <nav class="hud stack" aria-label="Admin sections" style="flex:1 1 220px;padding:10px;gap:4px">${tabs.map(([k, t]) => `<button type="button" data-t="${k}" style="display:flex;justify-content:space-between;text-align:left;cursor:pointer;min-height:42px;padding:8px 12px;font:600 13px Oxanium,sans-serif;letter-spacing:.04em;text-transform:uppercase;${k === tab ? 'background:#08181C;border:1px solid var(--cyan);color:var(--cyan)' : 'background:transparent;border:1px solid transparent;color:var(--text)'}">${t}<span class="mono c-muted" style="font-size:11px" id="cnt-${k}"></span></button>`).join('')}</nav>
        <section id="pane" class="stack" style="flex:999 1 640px;min-width:0;gap:16px"><div class="spinner"></div></section>
      </div></div>`;
    $$('[data-t]').forEach(b => (b.onclick = () => { tab = b.dataset.t; history.replaceState(null, '', '#' + tab); shell(); }));
    const fn = PANES[tab];
    fn().catch(e => { $('#pane').innerHTML = `<div class="empty">${esc(e.message)}</div>`; });
    counts();
  }
  async function counts() {
    try {
      const s = await VC.api('/api/mod/stats');
      const set = (k, n) => { const el = $('#cnt-' + k); if (el && n) el.textContent = n; };
      set('gallery', s.gallery); set('applications', s.applications); set('businesses', s.businesses);
    } catch (e) { /* ignore */ }
  }
  const P = (html) => { $('#pane').innerHTML = html; };
  const panel = (title, body, right = '') => `<div class="hud pad stack"><div class="row between"><h2 class="h up" style="font-size:18px">${title}</h2>${right}</div>${body}</div>`;

  const PANES = {};

  // ── overview ──
  PANES.overview = async () => {
    const [s, log] = await Promise.all([VC.api('/api/mod/stats'), VC.api('/api/mod/modlog')]);
    const st = { online: 'c-green', maintenance: 'c-amber', offline: 'c-red' }[s.server.state];
    const Y = '<td class="c-green">Yes</td>', N = '<td class="c-red">No</td>', G = '<td class="c-amber">If granted</td>';
    P(`<div class="grid" style="--min:160px;gap:12px">${[['Members', s.members, '#fff'], ['Online on site', s.online, 'var(--green)'], ['Muted', s.muted, 'var(--amber)'], ['Banned', s.banned, 'var(--red)'], ['Pending photos', s.gallery, 'var(--cyan)'], ['Pending applications', s.applications, 'var(--mag)']].map(([l, v, c]) => `<div class="hud" style="padding:18px"><div class="k c-muted">${l}</div><div style="font:700 30px Oxanium,sans-serif;color:${c}">${v}</div></div>`).join('')}</div>
      <div class="hud row between" style="padding:16px 20px"><span class="row" style="gap:10px"><span class="k c-muted">FiveM server</span><span class="chip ${st}">${s.server.state}</span><span class="mono small">${s.server.players}/${s.server.max} players</span></span>${s.server.address ? `<span class="mono small c-muted">${esc(s.server.address)}</span>` : '<span class="small c-amber">Set the server address in Site &amp; server</span>'}</div>
      ${panel('Who can do what', `<div class="scroll-x"><table class="t" style="min-width:600px"><thead><tr><th scope="col" style="width:44%">Action</th><th scope="col" style="width:14%">Owner</th><th scope="col" style="width:14%">Admin</th><th scope="col" style="width:14%">Moderator</th><th scope="col" style="width:14%">Member</th></tr></thead><tbody>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">Edit rules, features, staff, updates, channels</th>${Y}${Y}${N}${N}</tr>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">Manage gallery</th>${Y}${G}${G}${N}</tr>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">Delete messages, mute, kick</th>${Y}${Y}${Y}${N}</tr>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">Ban and unban</th>${Y}${Y}${Y}${N}</tr>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">Change roles, remove accounts</th>${Y}${Y}${N}${N}</tr>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">Applications, auto-mod, announcement, server</th>${Y}${Y}${N}${N}</tr>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">See staff-only channels</th>${Y}${Y}${Y}${N}</tr>
        <tr><th scope="row" style="text-align:left;font:500 14px Inter,sans-serif;color:var(--text)">Give gallery access</th>${Y}${N}${N}${N}</tr></tbody></table></div>`)}
      ${panel('Moderation log', log.length ? log.map(l => `<div class="mono small" style="padding:7px 0;border-bottom:1px solid var(--line);color:var(--muted)">${VC.time(l.created_at)} · <span style="color:var(--text)">${esc(l.actor || 'Auto-mod')}</span> · ${esc(l.action)}${l.target ? ' · ' + esc(l.target) : ''}${l.detail ? ' — ' + esc(l.detail) : ''}</div>`).join('') : '<p class="p small">Nothing yet.</p>')}`);
  };

  // ── users ──
  let uq = '', uf = '';
  PANES.users = async () => {
    P(panel('Users', `<div class="row"><label class="sr" for="uq">Search</label><input id="uq" class="in" type="search" placeholder="Search name, username or Discord ID…" value="${esc(uq)}" style="flex:1;min-width:220px">
      ${[['', 'All'], ['staff', 'Staff'], ['muted', 'Muted'], ['banned', 'Banned']].map(([k, t]) => `<button class="tab${uf === k ? ' on' : ''}" data-uf="${k}">${t}</button>`).join('')}</div>
      <div class="scroll-x"><table class="t" style="min-width:820px"><thead><tr><th scope="col" style="width:30%">User</th><th scope="col" style="width:16%">Role</th><th scope="col" style="width:14%">Status</th><th scope="col" style="width:40%">Actions</th></tr></thead><tbody id="urows"><tr><td><div class="spinner"></div></td><td></td><td></td><td></td></tr></tbody></table></div>
      <p class="p small">Mute: can read but not post. Kick: signed out, can log in again. Ban: Discord account blocked from the site. Remove account: deletes the profile and hides their messages.</p>`));
    let t;
    $('#uq').oninput = (e) => { uq = e.target.value; clearTimeout(t); t = setTimeout(rows, 250); };
    $$('[data-uf]').forEach(b => (b.onclick = () => { uf = b.dataset.uf; PANES.users(); }));
    rows();
  };
  async function rows() {
    const list = await api(`/api/mod/users?q=${encodeURIComponent(uq)}&filter=${uf}`);
    const myR = RANK[me.role];
    $('#urows').innerHTML = list.map(u => {
      const can = u.id !== me.id && RANK[u.role] < myR;
      const status = u.banned ? ['Banned', 'c-red'] : u.muted_until ? ['Muted', 'c-amber'] : ['Active', 'c-green'];
      return `<tr><td><div class="row" style="gap:10px;flex-wrap:nowrap">${VC.avatar(u, 34, { dot: true })}<div class="stack" style="gap:0;min-width:0"><a href="profile.html?id=${u.id}" style="font:600 14px Oxanium,sans-serif;color:#fff;text-decoration:none">${esc(u.name)}</a><span class="mono c-muted" style="font-size:11px">@${esc(u.username)} · ${esc(u.discord_id || '')}</span></div></div></td>
        <td><div>${can && me.perms.admin ? `<label class="sr" for="r${u.id}">Role</label><select class="in" id="r${u.id}" data-role="${u.id}" style="min-height:36px;padding:5px 8px;font-size:13px">${['user', 'mod', 'admin'].filter(r => RANK[r] < myR).map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${VC.roleName[r]}</option>`).join('')}</select>` : `<span class="chip role-chip r-${u.role}">${VC.roleName[u.role]}</span>`}</div></td>
        <td><div><span class="chip ${status[1]}" ${u.muted_until ? `title="Until ${new Date(u.muted_until).toLocaleString()}${u.mute_reason ? ' — ' + esc(u.mute_reason) : ''}"` : ''}>${status[0]}</span></div></td>
        <td><div class="row" style="gap:6px">${can ? `${u.banned ? '' : (u.muted_until ? `<button class="btn bg sm" data-a="unmute" data-u="${u.id}">Unmute</button>` : `<button class="btn bg sm" data-mute="${u.id}" data-n="${esc(u.name)}">Mute…</button>`) + `<button class="btn bg sm" data-a="kick" data-u="${u.id}">Kick</button>`}
          <button class="btn bd sm" data-a="${u.banned ? 'unban' : 'ban'}" data-u="${u.id}" data-n="${esc(u.name)}">${u.banned ? 'Unban' : 'Ban'}</button>${me.perms.admin ? `<button class="btn bd sm" data-rm="${u.id}" data-n="${esc(u.name)}">Remove account</button>` : ''}` : '<span class="mono c-muted small">No actions</span>'}</div></td></tr>`;
    }).join('') || '<tr><td><span class="p small">No users found.</span></td><td></td><td></td><td></td></tr>';
    $$('[data-role]').forEach(s => (s.onchange = async () => { await api(`/api/admin/users/${s.dataset.role}/role`, { body: { role: s.value } }); ok('Role updated.'); }));
    $$('[data-a]').forEach(b => (b.onclick = async () => {
      const a = b.dataset.a; let body = {};
      if (a === 'ban') { const r = prompt(`Ban ${b.dataset.n}? Reason (optional):`, ''); if (r === null) return; body.reason = r; }
      if (a === 'kick' && !(await VC.confirm('Kick this player? They will be signed out but can log in again.', 'Kick'))) return;
      await api(`/api/mod/users/${b.dataset.u}/${a}`, { body }); ok('Done.'); rows();
    }));
    $$('[data-mute]').forEach(b => (b.onclick = () => muteModal(+b.dataset.mute, b.dataset.n, rows)));
    $$('[data-rm]').forEach(b => (b.onclick = async () => { if (!(await VC.confirm(`Remove ${b.dataset.n}'s account? Their profile is deleted and their messages are hidden.`, 'Remove account'))) return; await api('/api/admin/users/' + b.dataset.rm, { method: 'DELETE' }); ok('Account removed.'); rows(); }));
  }
  function muteModal(id, name, after) {
    const m = VC.modal(`<form class="pad stack"><h2 class="h up" style="font-size:20px">Mute ${esc(name)}</h2><div class="row" style="gap:6px">${[[10, '10m'], [30, '30m'], [60, '1h'], [1440, '1d'], [10080, '7d']].map(([v, l]) => `<button type="button" class="tab" data-p="${v}" style="min-height:34px;padding:5px 10px">${l}</button>`).join('')}</div>
      <div class="form2"><label class="lbl">Length<input class="in" name="amt" type="number" min="1" value="30" required></label><label class="lbl">Unit<select class="in" name="unit"><option value="1">Minutes</option><option value="60">Hours</option><option value="1440">Days</option></select></label></div>
      <label class="lbl">Reason (shown to the player)<input class="in" name="reason" maxlength="160"></label><div class="row"><button class="btn bp" type="submit">Mute</button><button class="btn bg" type="button" data-close>Cancel</button></div></form>`, { label: 'Mute', width: 460 });
    const f = $('form', m.el);
    $$('[data-p]', m.el).forEach(b => (b.onclick = () => { const v = +b.dataset.p; const u = v % 1440 === 0 ? 1440 : v % 60 === 0 ? 60 : 1; f.amt.value = v / u; f.unit.value = u; }));
    f.onsubmit = async (e) => { e.preventDefault(); await api(`/api/mod/users/${id}/mute`, { body: { minutes: +f.amt.value * +f.unit.value, reason: f.reason.value } }); m.close(); ok(`${name} was muted.`); after(); };
  }

  // ── gallery ──
  PANES.gallery = async () => {
    const list = await api('/api/gallery/manage');
    const card = (g) => `<div class="box stack" style="padding:0;gap:0"><img src="${esc(g.image)}" alt="" class="thumb" style="border:0" data-full="${esc(g.image)}"><div class="stack" style="padding:10px;gap:6px"><span style="font:600 14px Oxanium,sans-serif;color:#fff">${esc(g.caption || '(no caption)')}</span><span class="small c-muted">${esc(g.category)} · by ${esc(g.by_name || 'staff')}</span>
      <div class="row" style="gap:6px">${g.status === 'pending' ? `<button class="btn bp sm" data-ok="${g.id}">Approve</button>` : ''}<button class="btn bg sm" data-ed="${g.id}">Edit</button><button class="btn bd sm" data-del="${g.id}">${g.status === 'pending' ? 'Reject' : 'Remove'}</button></div></div></div>`;
    const pend = list.filter(g => g.status === 'pending'), live = list.filter(g => g.status === 'live');
    P(panel('Waiting for approval', pend.length ? `<div class="grid" style="--min:220px">${pend.map(card).join('')}</div>` : '<p class="p small">Nothing waiting.</p>', '<button class="btn bp sm" id="gup">Upload photos</button>') + panel('Published', live.length ? `<div class="grid" style="--min:200px">${live.map(card).join('')}</div>` : '<p class="p small">No pictures yet.</p>'));
    $$('[data-full]').forEach(i => (i.onclick = () => VC.lightbox(i.dataset.full)));
    $$('[data-ok]').forEach(b => (b.onclick = async () => { await api('/api/gallery/' + b.dataset.ok, { method: 'PATCH', body: { status: 'live' } }); ok('Approved.'); PANES.gallery(); }));
    $$('[data-del]').forEach(b => (b.onclick = () => del('this picture', '/api/gallery/' + b.dataset.del, PANES.gallery)));
    $$('[data-ed]').forEach(b => (b.onclick = () => { const g = list.find(x => x.id === +b.dataset.ed); editModal('Edit picture', [{ k: 'caption', label: 'Caption', max: 120, full: true }, { k: 'category', label: 'Category', type: 'select', options: ['City', 'Cars', 'Events', 'Police', 'Crime', 'Businesses'] }], g, async (v) => { await api('/api/gallery/' + g.id, { method: 'PATCH', body: v }); ok('Saved.'); PANES.gallery(); }); }));
    $('#gup').onclick = async () => { const f = await VC.pickImage(); if (!f) return; const up = await VC.uploadImage(f, 'gallery', 1920).catch(e => VC.toast(e.message, 'err')); if (!up) return; const caption = prompt('Caption for this picture:', '') || ''; await api('/api/gallery', { body: { image_key: up.key, caption, category: 'City' } }); ok('Added to the gallery.'); PANES.gallery(); };
  };

  // ── rules ──
  let secSel = null;
  PANES.rules = async () => {
    const secs = await api('/api/rules');
    if (!secs.some(s => s.id === secSel)) secSel = secs[0] ? secs[0].id : null;
    const s = secs.find(x => x.id === secSel);
    const RF = [{ k: 'title', label: 'Rule title', req: true, max: 80, full: true }, { k: 'text', label: 'Rule text', type: 'textarea', max: 800, full: true }, { k: 'keywords', label: 'Search keywords (comma separated)', max: 200, full: true, ph: 'rdm, kill, shoot' }, { k: 'sort', label: 'Order', type: 'number', def: 0 }];
    P(`<div class="row" style="align-items:flex-start;gap:16px">
      <div class="hud pad stack" style="flex:1 1 260px"><h2 class="h up" style="font-size:18px">Sections</h2>${secs.map(x => `<div class="row" style="gap:6px;flex-wrap:nowrap"><button type="button" data-s="${x.id}" class="row between" style="flex:1;cursor:pointer;min-height:40px;padding:8px 10px;font:500 14px Inter,sans-serif;text-align:left;${x.id === secSel ? 'background:#08181C;border:1px solid var(--cyan);color:#fff' : 'background:transparent;border:1px solid var(--line);color:var(--muted)'}">${esc(x.name)}<span>${x.rules.length}</span></button><button class="btn bg sm" data-rs="${x.id}" aria-label="Rename">✎</button><button class="btn bd sm" data-ds="${x.id}" aria-label="Remove section">×</button></div>`).join('')}
        <form id="addsec" class="row" style="gap:6px;flex-wrap:nowrap"><label class="sr" for="ns">New section</label><input id="ns" class="in" placeholder="New section, e.g. Gangs" maxlength="40" required><button class="btn bp sm" type="submit">Add</button></form></div>
      <div class="hud pad stack" style="flex:2 1 420px"><div class="row between"><h2 class="h up" style="font-size:18px">${s ? esc(s.name) + ' rules' : 'Rules'}</h2>${s ? '<button class="btn bp sm" id="addrule">Add rule</button>' : ''}</div>
        ${s ? (s.rules.map((r, i) => `<div class="row" style="gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap"><span style="font:700 13px Oxanium,sans-serif;color:var(--cyan);min-width:34px">${secs.indexOf(s) + 1}.${i + 1}</span><div class="stack" style="gap:2px;flex:1;min-width:0"><span style="font:600 15px Oxanium,sans-serif;color:#fff">${esc(r.title)}</span><span class="p small">${esc(r.text)}</span>${r.keywords ? `<span class="mono c-muted" style="font-size:11px">${esc(r.keywords)}</span>` : ''}</div><button class="btn bg sm" data-er="${r.id}">Edit</button><button class="btn bd sm" data-dr="${r.id}">Remove</button></div>`).join('') || '<p class="p small">No rules in this section yet.</p>') : '<p class="p small">Add a section first.</p>'}
      </div></div>`);
    $$('[data-s]').forEach(b => (b.onclick = () => { secSel = +b.dataset.s; PANES.rules(); }));
    $$('[data-ds]').forEach(b => (b.onclick = () => del('this section and all its rules', '/api/admin/rule_sections/' + b.dataset.ds, PANES.rules)));
    $$('[data-rs]').forEach(b => (b.onclick = () => { const x = secs.find(y => y.id === +b.dataset.rs); editModal('Edit section', [{ k: 'name', label: 'Name', req: true, max: 40, full: true }, { k: 'sort', label: 'Order', type: 'number' }], x, async (v) => { await api('/api/admin/rule_sections/' + x.id, { method: 'PATCH', body: v }); PANES.rules(); }); }));
    $('#addsec').onsubmit = async (e) => { e.preventDefault(); const r = await api('/api/admin/rule_sections', { body: { name: $('#ns').value, sort: secs.length } }); secSel = r.id; ok('Section added.'); PANES.rules(); };
    if ($('#addrule')) $('#addrule').onclick = () => editModal('Add rule', RF, { sort: s.rules.length }, async (v) => { await api('/api/admin/rules', { body: { ...v, section_id: s.id } }); ok('Rule added.'); PANES.rules(); });
    $$('[data-er]').forEach(b => (b.onclick = () => { const r = s.rules.find(x => x.id === +b.dataset.er); editModal('Edit rule', RF, r, async (v) => { await api('/api/admin/rules/' + r.id, { method: 'PATCH', body: v }); ok('Saved.'); PANES.rules(); }); }));
    $$('[data-dr]').forEach(b => (b.onclick = () => del('this rule', '/api/admin/rules/' + b.dataset.dr, PANES.rules)));
  };

  // ── simple list editors ──
  function listPane(cfg) {
    return async () => {
      const list = await api('/api/admin/' + cfg.res);
      P(panel(cfg.title, (list.map(r => `<div class="row" style="gap:12px;padding:9px 0;border-bottom:1px solid var(--line)">${cfg.left ? cfg.left(r) : ''}<span style="flex:1;min-width:180px;font:600 15px Oxanium,sans-serif;color:#fff">${esc(r[cfg.titleKey || 'title'] || r.name)}${cfg.sub ? `<span class="p small" style="display:block;font-family:Inter;font-weight:400">${cfg.sub(r)}</span>` : ''}</span>${cfg.chips ? cfg.chips(r) : ''}${cfg.extra ? cfg.extra(r) : ''}<button class="btn bg sm" data-e="${r.id}">Edit</button><button class="btn bd sm" data-d="${r.id}">Delete</button></div>`).join('') || `<p class="p small">${cfg.empty || 'Nothing yet.'}</p>`) + (cfg.after || ''), `<button class="btn bp sm" id="addit">${cfg.addLabel}</button>`));
      $('#addit').onclick = () => editModal(cfg.addLabel, cfg.fields, cfg.defaults || {}, async (v) => { await api('/api/admin/' + cfg.res, { body: v }); ok('Added.'); PANES[cfg.pane](); });
      $$('[data-e]').forEach(b => (b.onclick = () => { const r = list.find(x => x.id === +b.dataset.e); editModal('Edit', cfg.fields, r, async (v) => { await api(`/api/admin/${cfg.res}/${r.id}`, { method: 'PATCH', body: v }); ok('Saved.'); PANES[cfg.pane](); }); }));
      $$('[data-d]').forEach(b => (b.onclick = () => del('this item', `/api/admin/${cfg.res}/${b.dataset.d}`, PANES[cfg.pane])));
      if (cfg.wire) cfg.wire(list);
    };
  }
  PANES.features = listPane({ pane: 'features', res: 'features', title: 'Feature cards', addLabel: 'Add feature', chips: r => `<span class="chip c-cyan">${esc(r.category)}</span>`,
    fields: [{ k: 'title', label: 'Title', req: true, max: 60 }, { k: 'category', label: 'Category', type: 'select', options: ['Jobs & Economy', 'Crime', 'Police', 'Vehicles', 'Player & City'] }, { k: 'description', label: 'Description', type: 'textarea', max: 400, full: true }, { k: 'icon', label: 'Icon', type: 'select', options: ['star', 'briefcase', 'shop', 'receipt', 'tool', 'shield', 'vault', 'flag', 'badge', 'car', 'wrench', 'shirt', 'gauge', 'chat', 'tv'] }, { k: 'sort', label: 'Order', type: 'number', def: 0 }] });
  PANES.updates = listPane({ pane: 'updates', res: 'updates', title: 'Updates', addLabel: 'Post an update', sub: r => `${VC.date(r.created_at)} · ${esc(r.author)}`, chips: r => `${r.pinned ? '<span class="chip c-amber">Pinned</span>' : ''}<span class="chip c-mag">${esc(r.type)}</span>`,
    fields: [{ k: 'type', label: 'Type', type: 'select', options: ['Announcement', 'Patch notes', 'Event'] }, { k: 'title', label: 'Title', req: true, max: 120 }, { k: 'body', label: 'Text', type: 'textarea', rows: 8, max: 6000, full: true }, { k: 'pinned', label: 'Pin to top', type: 'check', full: true }] });
  PANES.businesses = listPane({ pane: 'businesses', res: 'businesses', title: 'Business directory', addLabel: 'Add business', titleKey: 'name', sub: r => `${esc(r.type)}${r.owner ? ' · ' + esc(r.owner) : ''}${r.location ? ' · ' + esc(r.location) : ''}`,
    chips: r => `<span class="chip ${r.status === 'live' ? 'c-green' : 'c-amber'}">${r.status}</span><span class="chip ${r.hiring ? 'c-green' : 'c-muted'}">${r.hiring ? 'Hiring' : 'Not hiring'}</span>`,
    extra: r => r.status === 'pending' ? `<button class="btn bp sm" data-approve="${r.id}">Approve</button>` : '',
    wire: () => $$('[data-approve]').forEach(b => (b.onclick = async () => { await api('/api/admin/businesses/' + b.dataset.approve, { method: 'PATCH', body: { status: 'live' } }); ok('Approved.'); PANES.businesses(); })),
    defaults: { status: 'live' },
    fields: [{ k: 'name', label: 'Name', req: true, max: 60 }, { k: 'type', label: 'Type', type: 'select', options: ['Mechanic', 'Food', 'Clothing', 'Entertainment', 'Real estate', 'Retail', 'Services', 'Other'] }, { k: 'owner', label: 'Owner', max: 60 }, { k: 'location', label: 'Location', max: 60 }, { k: 'description', label: 'Description', max: 300, full: true }, { k: 'hiring', label: 'Hiring', type: 'check' }, { k: 'roles', label: 'Open roles', max: 120 }, { k: 'status', label: 'Status', type: 'select', options: [['live', 'Live'], ['pending', 'Pending']] }] });

  // ── staff page ──
  PANES.staff = async () => {
    const list = await api('/api/admin/staff');
    const F = [{ k: 'name', label: 'Name', req: true, max: 40 }, { k: 'rank', label: 'Rank', type: 'select', options: ['Owner', 'Admin', 'Moderator', 'GS'] }, { k: 'sort', label: 'Order', type: 'number', def: 0 }];
    P(panel('Staff team page', list.map(s => `<div class="row" style="gap:12px;padding:9px 0;border-bottom:1px solid var(--line)">${s.avatar ? `<img src="${esc(s.avatar)}" alt="" width="40" height="40" style="width:40px;height:40px;object-fit:cover;clip-path:var(--cut)">` : `<span style="width:40px;height:40px;background:#0E1119;border:1px solid var(--line2);display:flex;align-items:center;justify-content:center;font:700 14px Oxanium,sans-serif;color:var(--muted);clip-path:var(--cut)">${esc(VC.initials(s.name))}</span>`}
      <span style="flex:1;min-width:160px;font:600 15px Oxanium,sans-serif;color:#fff">${esc(s.name)}</span><span class="chip c-cyan">${esc(s.rank)}</span><button class="btn bg sm" data-av="${s.id}">Avatar</button><button class="btn bg sm" data-e="${s.id}">Edit</button><button class="btn bd sm" data-d="${s.id}">Remove</button></div>`).join('') || '<p class="p small">Add your staff so players know who to ask.</p>', '<button class="btn bp sm" id="addit">Add staff</button>'));
    $('#addit').onclick = () => editModal('Add staff member', F, { rank: 'Moderator', sort: list.length }, async (v) => { await api('/api/admin/staff', { body: v }); ok('Added.'); PANES.staff(); });
    $$('[data-e]').forEach(b => (b.onclick = () => { const s = list.find(x => x.id === +b.dataset.e); editModal('Edit staff member', F, s, async (v) => { await api('/api/admin/staff/' + s.id, { method: 'PATCH', body: v }); ok('Saved.'); PANES.staff(); }); }));
    $$('[data-d]').forEach(b => (b.onclick = () => del('this staff member', '/api/admin/staff/' + b.dataset.d, PANES.staff)));
    $$('[data-av]').forEach(b => (b.onclick = async () => { const f = await VC.pickImage(); if (!f) return; try { const up = await VC.uploadImage(f, 'staff', 256); await api('/api/admin/staff/' + b.dataset.av, { method: 'PATCH', body: { avatar_key: up.key } }); ok('Avatar updated.'); PANES.staff(); } catch (e) { VC.toast(e.message, 'err'); } }));
  };

  // ── channels ──
  PANES.channels = async () => {
    const [cats, chans] = await Promise.all([api('/api/admin/categories'), api('/api/admin/channels')]);
    const CF = [{ k: 'name', label: 'Channel name', req: true, max: 30 }, { k: 'category_id', label: 'Category', type: 'select', options: cats.map(c => [c.id, c.name]) }, { k: 'topic', label: 'Topic', max: 120, full: true }, { k: 'slowmode', label: 'Slowmode', type: 'select', options: [[0, 'Off'], [5, '5 seconds'], [10, '10 seconds'], [30, '30 seconds'], [60, '1 minute'], [300, '5 minutes']] }, { k: 'sort', label: 'Order', type: 'number', def: 0 }, { k: 'read_only', label: 'Read-only (only staff can post)', type: 'check', full: true }];
    const GF = [{ k: 'name', label: 'Category name', req: true, max: 30 }, { k: 'sort', label: 'Order', type: 'number', def: 0 }, { k: 'staff_only', label: 'Staff only (hidden from players)', type: 'check', full: true }];
    P(panel('Categories & channels', cats.map(c => `<div class="box stack" style="padding:0;gap:0"><div class="row" style="gap:10px;padding:10px 12px;border-bottom:1px solid var(--line)"><span class="mono" style="flex:1;font-size:13px;letter-spacing:.1em;color:#fff">▾ ${esc(c.name)}</span>${c.staff_only ? '<span class="chip c-mag">Staff only</span>' : '<span class="chip c-muted">Everyone</span>'}<button class="btn bg sm" data-ec="${c.id}">Edit</button><button class="btn bd sm" data-dc="${c.id}">Remove</button><button class="btn bp sm" data-ach="${c.id}">+ Channel</button></div>
      ${chans.filter(x => x.category_id === c.id).map(ch => `<div class="row" style="gap:10px;padding:8px 12px 8px 28px;border-bottom:1px solid #12151D"><span class="mono" style="flex:1;min-width:140px;color:#fff;font-size:14px">${c.staff_only ? '◆' : '#'} ${esc(ch.name)}</span>${ch.read_only ? '<span class="chip c-amber">Read-only</span>' : ''}${ch.slowmode ? `<span class="chip c-amber">Slow ${ch.slowmode}s</span>` : ''}<button class="btn bg sm" data-ech="${ch.id}">Edit</button><button class="btn bd sm" data-clr="${ch.id}" data-n="${esc(ch.name)}">Clear messages</button>${ch.name !== 'general' ? `<button class="btn bd sm" data-dch="${ch.id}">Remove</button>` : ''}</div>`).join('') || '<p class="p small" style="padding:8px 28px">No channels yet.</p>'}</div>`).join('') + '<p class="p small">Staff-only categories never show for normal players. Slowmode does not apply to staff.</p>', '<button class="btn bp sm" id="addcat">+ Category</button>'));
    $('#addcat').onclick = () => editModal('New category', GF, { sort: cats.length }, async (v) => { v.name = v.name.toUpperCase(); await api('/api/admin/categories', { body: v }); ok('Category added.'); PANES.channels(); });
    $$('[data-ec]').forEach(b => (b.onclick = () => { const c = cats.find(x => x.id === +b.dataset.ec); editModal('Edit category', GF, c, async (v) => { v.name = v.name.toUpperCase(); await api('/api/admin/categories/' + c.id, { method: 'PATCH', body: v }); PANES.channels(); }); }));
    $$('[data-dc]').forEach(b => (b.onclick = () => del('this category and its channels', '/api/admin/categories/' + b.dataset.dc, PANES.channels)));
    $$('[data-ach]').forEach(b => (b.onclick = () => editModal('New channel', CF, { category_id: +b.dataset.ach, sort: 99 }, async (v) => { v.category_id = +v.category_id; v.slowmode = +v.slowmode; await api('/api/admin/channels', { body: v }); ok('Channel added.'); PANES.channels(); })));
    $$('[data-ech]').forEach(b => (b.onclick = () => { const ch = chans.find(x => x.id === +b.dataset.ech); editModal('Edit channel', CF, ch, async (v) => { v.category_id = +v.category_id; v.slowmode = +v.slowmode; await api('/api/admin/channels/' + ch.id, { method: 'PATCH', body: v }); PANES.channels(); }); }));
    $$('[data-dch]').forEach(b => (b.onclick = () => del('this channel', '/api/admin/channels/' + b.dataset.dch, PANES.channels)));
    $$('[data-clr]').forEach(b => (b.onclick = async () => { if (!(await VC.confirm(`Delete EVERY message in #${b.dataset.n}? This clears it for everyone and cannot be undone.`, 'Clear messages'))) return; const r = await api(`/api/admin/channels/${b.dataset.clr}/clear`, { method: 'POST' }); ok(`#${b.dataset.n} cleared (${r.cleared} messages).`); }));
  };

  // ── applications ──
  PANES.applications = async () => {
    const [jobs, apps] = await Promise.all([api('/api/admin/jobs'), api('/api/admin/applications')]);
    const JF = [{ k: 'name', label: 'Department / job', req: true, max: 40 }, { k: 'description', label: 'Description', max: 300, full: true }, { k: 'sort', label: 'Order', type: 'number', def: 0 }, { k: 'open', label: 'Accepting applications', type: 'check', def: true }];
    const sc = { pending: 'c-amber', accepted: 'c-green', declined: 'c-red' };
    P(panel('Departments', jobs.map(j => `<div class="row" style="gap:10px;padding:8px 0;border-bottom:1px solid var(--line)"><span style="flex:1;min-width:160px;font:600 15px Oxanium,sans-serif;color:#fff">${esc(j.name)}</span><button class="tab${j.open ? ' on' : ''}" data-tg="${j.id}">${j.open ? 'Open' : 'Closed'}</button><button class="btn bg sm" data-ej="${j.id}">Edit</button><button class="btn bd sm" data-dj="${j.id}">Delete</button></div>`).join('') || '<p class="p small">Add a department.</p>', '<button class="btn bp sm" id="addjob">Add department</button>') +
      panel('Applications', apps.map(a => `<div class="box stack" style="gap:8px"><div class="row" style="gap:10px"><span style="flex:1;min-width:180px;font:600 15px Oxanium,sans-serif;color:#fff">${esc(a.who)} <span class="c-muted" style="font-weight:500">→ ${esc(a.job)}</span></span><span class="mono small c-muted">${VC.date(a.created_at)}</span><span class="chip ${sc[a.status]}">${a.status}</span><button class="btn bg sm" data-v="${a.id}">Answers</button>${a.status === 'pending' ? `<button class="btn bp sm" data-dec="accepted" data-id="${a.id}">Accept</button><button class="btn bd sm" data-dec="declined" data-id="${a.id}">Decline</button>` : ''}</div>
        <div class="small" id="ans-${a.id}" hidden style="border-left:2px solid var(--cyan);padding-left:12px;color:var(--muted);white-space:pre-line">Character: ${esc(a.answers.character || '—')}\nHours played: ${esc(a.answers.hours || '—')}\n\nWhy: ${esc(a.answers.why || '—')}\n\nExperience: ${esc(a.answers.experience || '—')}</div></div>`).join('') || '<p class="p small">No applications yet.</p>'));
    $('#addjob').onclick = () => editModal('Add department', JF, { open: true, sort: jobs.length }, async (v) => { await api('/api/admin/jobs', { body: v }); PANES.applications(); });
    $$('[data-tg]').forEach(b => (b.onclick = async () => { const j = jobs.find(x => x.id === +b.dataset.tg); await api('/api/admin/jobs/' + j.id, { method: 'PATCH', body: { open: !j.open } }); PANES.applications(); }));
    $$('[data-ej]').forEach(b => (b.onclick = () => { const j = jobs.find(x => x.id === +b.dataset.ej); editModal('Edit department', JF, j, async (v) => { await api('/api/admin/jobs/' + j.id, { method: 'PATCH', body: v }); PANES.applications(); }); }));
    $$('[data-dj]').forEach(b => (b.onclick = () => del('this department', '/api/admin/jobs/' + b.dataset.dj, PANES.applications)));
    $$('[data-v]').forEach(b => (b.onclick = () => { const el = $('#ans-' + b.dataset.v); el.hidden = !el.hidden; }));
    $$('[data-dec]').forEach(b => (b.onclick = async () => { await api('/api/admin/applications/' + b.dataset.id, { body: { status: b.dataset.dec } }); ok('Done — the player was notified.'); PANES.applications(); }));
  };

  // ── settings-based panes ──
  async function settings() { return api('/api/admin/settings'); }
  PANES.automod = async () => {
    const s = (await settings()).automod;
    const R = [['links', 'Block links', 'Players cannot post links (staff can).'], ['spam', 'Anti-spam', 'Auto-mute for 5 minutes after 5 messages in 5 seconds.'], ['caps', 'Caps filter', 'Blocks messages that are mostly CAPITAL LETTERS.'], ['invites', 'Block server invites', 'Stops Discord and FiveM invite links from players.']];
    let words = s.words || [];
    const draw = () => {
      P(panel('Auto-mod', R.map(([k, t, d]) => `<div class="row" style="gap:12px;padding:8px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap"><div class="stack" style="flex:1;gap:0"><span style="font:600 15px Oxanium,sans-serif;color:#fff">${t}</span><span class="p small">${d}</span></div><button class="btn ${s[k] ? 'bp' : 'bg'} sm" data-k="${k}" style="min-width:80px">${s[k] ? 'On' : 'Off'}</button></div>`).join('') +
        `<div class="lbl">Blocked words<div class="row mt8" style="gap:6px">${words.map((w, i) => `<button type="button" class="chip c-red" data-w="${i}" style="background:none;cursor:pointer;min-height:30px;text-transform:none" aria-label="Remove ${esc(w)}">${esc(w)} ×</button>`).join('') || '<span class="p small">None.</span>'}</div></div>
        <form id="aw" class="row" style="gap:8px;flex-wrap:nowrap"><label class="sr" for="nw">New word</label><input id="nw" class="in" placeholder="Add a word or phrase" maxlength="40"><button class="btn bp" type="submit">Add</button></form><p class="p small">Slowmode is set per channel in the Channels tab. Staff are never blocked by auto-mod.</p>`));
      $$('[data-k]').forEach(b => (b.onclick = async () => { s[b.dataset.k] = !s[b.dataset.k]; await save(); }));
      $$('[data-w]').forEach(b => (b.onclick = async () => { words.splice(+b.dataset.w, 1); await save(); }));
      $('#aw').onsubmit = async (e) => { e.preventDefault(); const w = $('#nw').value.trim().toLowerCase(); if (w && !words.includes(w)) { words.push(w); await save(); } };
    };
    const save = async () => { s.words = words; await api('/api/admin/settings/automod', { method: 'PUT', body: s }); ok('Saved.'); draw(); };
    draw();
  };

  PANES.announcement = async () => {
    const a = Object.assign({ on: false, text: '', kind: 'info', anim: 'slide', link_label: 'Read more', link: 'updates.html', closable: true, until: 0 }, (await settings()).announcement);
    const label = { info: 'Announcement', warning: 'Heads up', event: 'Event' };
    const preview = () => { const el = $('#prev'); if (!el) return; el.innerHTML = a.text ? `<div class="ann ${a.kind} ${a.anim}" style="border:1px solid var(--line)"><div class="in-bar" style="padding:6px 14px;display:flex"><span class="tag"><i></i>${label[a.kind]}</span><div class="msg"><span>${esc(a.text)}</span></div>${a.link_label ? `<span class="go">${esc(a.link_label)} →</span>` : ''}${a.closable ? '<span class="x" style="display:flex;align-items:center;justify-content:center" aria-hidden="true">×</span>' : ''}</div></div>` : '<div class="empty">No announcement. Write a message to preview it.</div>'; };
    const opt = (k, list) => `<div class="row" style="gap:6px">${list.map(([v, t]) => `<button type="button" class="tab${a[k] === v ? ' on' : ''}" data-${k}="${v}">${t}</button>`).join('')}</div>`;
    P(panel('Site-wide announcement', `<p class="p small">Shows at the very top of every page for everyone, signed in or not.</p>
      <div class="box stack" style="padding:0;gap:0"><div class="row between" style="padding:6px 10px;border-bottom:1px solid var(--line)"><span class="k c-muted" style="font-size:10px">Live preview · ${a.on ? '<span class="c-green">SHOWING ON SITE</span>' : '<span class="c-amber">NOT SHOWING</span>'}</span><button class="btn bg xs" id="replay" type="button">Replay animation</button></div><div id="prev"></div></div>
      <form id="af" class="form2"><label class="lbl full">Message<input class="in" name="text" maxlength="200" value="${esc(a.text)}"></label>
        <div class="lbl full">Style${opt('kind', [['info', 'Info · cyan'], ['warning', 'Warning · amber'], ['event', 'Event · magenta']])}</div>
        <div class="lbl full">Animation${opt('anim', [['slide', 'Slide down'], ['pop', 'Pop up'], ['ticker', 'Scrolling ticker']])}</div>
        <label class="lbl">Button text (optional)<input class="in" name="link_label" maxlength="30" value="${esc(a.link_label)}"></label>
        <label class="lbl">Button opens<input class="in" name="link" maxlength="300" value="${esc(a.link)}" placeholder="updates.html or https://…"></label>
        <label class="lbl">Show until (optional)<input class="in" name="until" type="datetime-local" value="${a.until ? new Date(a.until - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''}"></label>
        <label class="check" style="align-self:end;min-height:44px"><input type="checkbox" name="closable" ${a.closable ? 'checked' : ''}>Visitors can close it</label>
        <div class="row full"><button class="btn bp" type="submit">Publish announcement</button>${a.on ? '<button class="btn bg" type="button" id="hide">Hide</button>' : ''}<button class="btn bd" type="button" id="adel">Delete announcement</button></div></form>`));
    preview();
    const f = $('#af');
    const sync = () => { a.text = f.text.value; a.link_label = f.link_label.value; a.link = f.link.value; a.closable = f.closable.checked; a.until = f.until.value ? new Date(f.until.value).getTime() : 0; preview(); };
    f.oninput = sync;
    ['kind', 'anim'].forEach(k => $$(`[data-${k}]`).forEach(b => (b.onclick = () => { a[k] = b.dataset[k]; $$(`[data-${k}]`).forEach(x => x.classList.toggle('on', x === b)); preview(); })));
    $('#replay').onclick = () => { const el = $('#prev'); const h = el.innerHTML; el.innerHTML = ''; setTimeout(() => (el.innerHTML = h), 40); };
    const put = async (b, msg) => { await api('/api/admin/settings/announcement', { method: 'PUT', body: b }); ok(msg); VC.site(true); PANES.announcement(); };
    f.onsubmit = (e) => { e.preventDefault(); sync(); if (!a.text.trim()) return VC.toast('Write a message first.', 'err'); put({ ...a, on: true, republish: true }, 'Published to every page.'); };
    if ($('#hide')) $('#hide').onclick = () => put({ ...a, on: false }, 'Hidden from the site.');
    $('#adel').onclick = async () => { if (await VC.confirm('Delete the announcement? It disappears from every page right away.', 'Delete')) put({ on: false, text: '', kind: 'info', anim: 'slide', link_label: '', link: '', closable: true, until: 0 }, 'Announcement deleted.'); };
  };

  PANES.donations = async () => {
    const d = Object.assign({ on: false, qr_key: '', name: '', message: '', discord: 'bosskatzzz' }, (await settings()).donate);
    if (d.discord == null) d.discord = 'bosskatzzz';
    let qrUrl = d.qr_key ? `${VC.apiBase}/media/${d.qr_key}` : '';
    const draw = () => {
      P(panel('Donations', `<p class="p small">Adds a <strong class="c-mag">Donate</strong> button to the menu and footer. It opens a popup with your QR code. No amounts or goals are shown.</p>
        <div class="row" style="align-items:flex-start;gap:20px">
          <div class="stack" style="align-items:center;gap:10px">${qrUrl ? `<div style="background:#fff;padding:10px"><img src="${esc(qrUrl)}" alt="Donation QR" style="display:block;width:200px;height:auto"></div>` : '<div class="empty" style="width:220px">No QR yet</div>'}<button class="btn bg sm" type="button" id="qrup">${qrUrl ? 'Change QR image' : 'Upload QR image'}</button></div>
          <form id="dfm" class="stack" style="flex:1 1 300px">
            <label class="lbl">Account name shown (optional)<input class="in" name="name" maxlength="60" value="${esc(d.name)}" placeholder="e.g. Valora City RP"></label>
            <label class="lbl">Message<textarea class="in" name="message" rows="3" maxlength="300" placeholder="Donations help keep the server online…">${esc(d.message)}</textarea></label>
            <label class="lbl">Discord username for donation screenshots<input class="in" name="discord" maxlength="40" value="${esc(d.discord)}" placeholder="bosskatzzz"></label>
            <label class="check"><input type="checkbox" name="on" ${d.on ? 'checked' : ''}>Show the Donate button on the website</label>
            <div class="row"><button class="btn bp" type="submit">Save</button>${qrUrl ? '<button class="btn bg" type="button" id="dprev">Preview popup</button>' : ''}</div>
          </form></div>
        <p class="p small">Tip: in GCash, Maya, MariBank or GoTyme, open <em>Receive</em> / <em>QR Ph</em>, save your QR and upload it here. Keep donations perk-free — selling in-game items must go through Tebex.</p>`));
      $('#qrup').onclick = async () => { const f = await VC.pickImage(); if (!f) return; try { const up = await VC.uploadImage(f, 'donate', 900); d.qr_key = up.key; qrUrl = up.url; draw(); ok('QR uploaded — press Save.'); } catch (e) { VC.toast(e.message, 'err'); } };
      if ($('#dprev')) $('#dprev').onclick = () => { const f = $('#dfm'); VC.donate({ qr: qrUrl, name: f.name.value, message: f.message.value, discord: f.discord.value.trim().replace(/^@/, '') }); };
      $('#dfm').onsubmit = async (e) => { e.preventDefault(); const f = e.target; if (f.on.checked && !d.qr_key) return VC.toast('Upload your QR image first.', 'err'); Object.assign(d, { name: f.name.value, message: f.message.value, discord: f.discord.value.trim().replace(/^@/, ''), on: f.on.checked }); await api('/api/admin/settings/donate', { method: 'PUT', body: d }); ok(d.on ? 'Donate button is live.' : 'Saved (button hidden).'); VC.site(true); };
    };
    draw();
  };

  PANES.site = async () => {
    const s = await settings();
    const st = s.status;
    P(panel('Server connect', `<p class="p small">These drive the Connect button and the copy command on the Home page. Change them here if the server IP or port changes.</p>
      <form id="sf" class="form2"><label class="lbl">Server IP or domain<input class="in" name="ip" value="${esc(s.server.ip)}" placeholder="e.g. 123.45.67.89" maxlength="120"></label><label class="lbl">Port<input class="in" name="port" value="${esc(s.server.port)}" placeholder="30120" maxlength="6"></label>
        <label class="lbl">Max players shown<input class="in" name="max" type="number" min="1" value="${esc(s.server.max)}"></label><label class="lbl">Server status<select class="in" name="state">${[['auto', 'Automatic (from the FiveM resource)'], ['maint', 'Maintenance'], ['off', 'Offline']].map(([v, t]) => `<option value="${v}" ${s.server.state === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <div class="row full"><button class="btn bp" type="submit">Save</button></div></form>
      <div class="grid" style="--min:260px;gap:10px"><div class="box"><div class="k c-muted" style="font-size:10px">Connect button opens</div><div class="mono c-cyan mt8" style="font-size:14px;word-break:break-all">${esc(st.connect || '—')}</div></div><div class="box"><div class="k c-muted" style="font-size:10px">Copy button copies (for F8)</div><div class="mono c-amber mt8" style="font-size:14px;word-break:break-all">${esc(st.command || '—')}</div></div>
      <div class="box"><div class="k c-muted" style="font-size:10px">Live status</div><div class="mt8"><span class="chip ${{ online: 'c-green', maintenance: 'c-amber', offline: 'c-red' }[st.state]}">${st.state}</span> <span class="mono small">${st.players}/${st.max}</span></div></div></div>`) +
      panel('Discord', `<p class="p small">Your Discord server handles roles and the ticket system. This link shows in the menu, the footer and on the Apply page.</p><form id="df" class="row" style="gap:8px;flex-wrap:nowrap"><label class="sr" for="dl">Discord invite</label><input id="dl" class="in" value="${esc(s.links.discord || '')}" placeholder="https://discord.gg/yourcode" maxlength="200"><button class="btn bp" type="submit">Save</button></form>`));
    $('#sf').onsubmit = async (e) => { e.preventDefault(); await api('/api/admin/settings/server', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) }); ok('Saved.'); PANES.site(); };
    $('#df').onsubmit = async (e) => { e.preventDefault(); await api('/api/admin/settings/links', { method: 'PUT', body: { discord: $('#dl').value.trim() } }); ok('Saved.'); };
  };

  PANES.permissions = async () => {
    const staff = await api('/api/mod/users?filter=staff');
    P(panel('Gallery access', `<p class="p small">Only you (the owner) can let admins or moderators manage the gallery. Everything else on the site stays admin-only.</p>` +
      staff.filter(u => u.role !== 'owner').map(u => `<div class="row" style="gap:12px;padding:10px 0;border-bottom:1px solid var(--line)">${VC.avatar(u, 34)}<span style="flex:1;font:600 15px Oxanium,sans-serif;color:#fff">${esc(u.name)}</span><span class="chip role-chip r-${u.role}">${VC.roleName[u.role]}</span><button class="btn ${u.gallery_access ? 'bp' : 'bg'} sm" data-g="${u.id}" data-on="${u.gallery_access ? 1 : 0}" style="min-width:150px">${u.gallery_access ? 'Gallery: allowed' : 'Gallery: no access'}</button></div>`).join('') || '<p class="p small">Make someone a moderator or admin first (Users tab).</p>'));
    $$('[data-g]').forEach(b => (b.onclick = async () => { await api('/api/owner/gallery-access/' + b.dataset.g, { body: { on: b.dataset.on !== '1' } }); ok('Updated.'); PANES.permissions(); }));
  };

  // ── boot ──
  (async () => {
    await VC.layout('admin');
    me = await VC.requireMe();
    if (!me.perms.mod) { app.innerHTML = '<div class="wrap mt32"><div class="empty">The Admin Panel is for Valora City staff only.</div></div>'; return; }
    shell();
    VC.on('refresh', async () => { me = await VC.me(true); shell(); });
  })();
})();
