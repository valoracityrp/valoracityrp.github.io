// Valora City Roleplay — public pages, sign in, profile, applications
(function () {
  const { esc, $, $$ } = VC;
  const app = $('#app');
  const page = document.body.dataset.page;
  const ICONS = {
    briefcase: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', shop: 'M4 9l1.5-5h13L20 9M4 9h16v11H4zM9 20v-6h6v6', receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z', tool: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
    vault: 'M3 4h18v16H3zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 12h4', flag: 'M5 21V4M5 4h11l-2 4 2 4H5', badge: 'M12 2l2.4 4.8 5.3.8-3.8 3.7.9 5.3L12 14l-4.8 2.6.9-5.3L4.3 7.6l5.3-.8z',
    car: 'M5 16l1.5-5h11L19 16M4 16h16v3H4zM7 19v1M17 19v1', wrench: 'M4 20l7-7M15 4a5 5 0 0 0-3 7l-1 1 1 1 1-1a5 5 0 0 0 7-3l-3 1-2-2z',
    shirt: 'M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0', gauge: 'M12 13l4-4M4 18a9 9 0 1 1 16 0', chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    tv: 'M3 6h18v12H3zM8 21h8', star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z'
  };
  VC.ICONS = ICONS;
  const svg = (d, c = '#22D3EE', s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const head = (kicker, title, text, extra = '') => `<section class="wrap page-head"><div class="row between"><p class="k">// ${esc(kicker)}</p>${extra}</div><h1 class="h">${esc(title)}</h1>${text ? `<p class="p">${text}</p>` : ''}</section>`;
  const tabs = (list, cur, attr = 'data-tab') => `<div class="row" role="tablist" style="gap:8px">${list.map(([k, t]) => `<button type="button" role="tab" class="tab${k === cur ? ' on' : ''}" ${attr}="${esc(k)}" aria-selected="${k === cur}">${esc(t)}</button>`).join('')}</div>`;
  const err = (e) => `<div class="wrap mt24"><div class="empty">${esc(e.message || e)}</div></div>`;
  const updChip = (t) => ({ Announcement: 'c-mag', 'Patch notes': 'c-cyan', Event: 'c-green' }[t] || 'c-cyan');

  const P = {};

  // ───────── HOME ─────────
  P.index = async ({ site }) => {
    const s = site.server;
    const stateLbl = { online: ['ONLINE', 'var(--green)'], maintenance: ['MAINTENANCE', 'var(--amber)'], offline: ['OFFLINE', 'var(--red)'] }[s.state] || ['OFFLINE', 'var(--red)'];
    app.innerHTML = `
    <section class="gbg" style="border-bottom:1px solid var(--line)"><div class="wrap row" style="padding-top:64px;padding-bottom:56px;gap:48px;align-items:center">
      <div class="stack" style="flex:1 1 480px;gap:22px;min-width:0">
        <p class="k">// ESX Legacy · FiveM roleplay server</p>
        <h1 class="h up" style="font-size:clamp(40px,7vw,64px);line-height:1;font-weight:700">Your story starts in <span style="color:var(--cyan)">Valora City</span></h1>
        <p class="p" style="font-size:18px;max-width:560px">A new roleplay city built on custom systems — jobs and businesses, heists, a real police force, garages, crafting and more.</p>
        <div class="row">
          ${s.connect ? `<a class="btn bp" href="${esc(s.connect)}">${svg('M5 12h14M13 6l6 6-6 6', 'currentColor', 16)}Connect to server</a>` : `<button class="btn bp" disabled>Server address coming soon</button>`}
          <a class="btn bg" href="rules.html">Read the rules</a>
          <a class="btn bm" href="community.html">Join the community</a>
        </div>
      </div>
      <div style="flex:0 1 400px;display:flex;justify-content:center;position:relative;margin:0 auto">
        <div style="position:absolute;inset:6%;border:1px solid var(--line);border-radius:50%"></div>
        <div style="position:absolute;inset:-2%;border:1px dashed rgba(34,211,238,.35);border-radius:50%"></div>
        <img src="assets/img/emblem.webp" alt="Valora City Roleplay emblem" width="400" height="400" style="position:relative;width:400px;max-width:100%;height:auto">
      </div></div></section>
    <section class="wrap"><div class="hud srv">
      <div class="srv-stats">
        <div class="stack" style="gap:4px"><span class="k c-muted">Status</span><span class="row" style="gap:10px;font:700 24px Oxanium,sans-serif;color:${stateLbl[1]};flex-wrap:nowrap"><span class="srv-dot" style="background:${stateLbl[1]};box-shadow:0 0 12px ${stateLbl[1]}"></span>${stateLbl[0]}</span></div>
        <div class="srv-sep"></div>
        <div class="stack" style="gap:4px"><span class="k c-muted">Players</span><span style="font:700 24px Oxanium,sans-serif;color:#fff">${s.players}<span class="c-muted" style="font-size:18px"> / ${s.max}</span></span></div>
      </div>
      <div class="srv-connect">
        <div class="row between" style="gap:8px"><span class="k c-muted">Manual connect</span><span class="small c-muted">Open FiveM → press <kbd>F8</kbd> → paste → Enter</span></div>
        ${s.command ? `<div class="srv-cmd"><span class="mono" aria-hidden="true" style="color:var(--cyan)">&gt;</span><code id="cmd">${esc(s.command)}</code><button class="btn bp sm" type="button" id="copy">${svg('M9 9h11v11H9zM5 15H4V4h11v1', 'currentColor', 15)}Copy</button></div>`
          : `<div class="srv-cmd"><span class="small c-muted">The server address will show here soon.</span></div>`}
      </div>
    </div></section>
    <section class="wrap mt32" style="padding-top:40px"><p class="k">// 01 — Explore</p><h2 class="h up" style="font-size:36px;margin-top:10px">Everything about the city</h2>
      <div class="grid mt24" style="--min:250px">
        ${[['features', 'Features', 'Custom HUD, appearance, garages, heists, police, multi-job and more.', 'var(--cyan)'], ['rules', 'City rules', 'Know the rules before you load in. Searchable and always current.', 'var(--mag)'], ['gallery', 'Gallery', 'Shots from the streets, events, car meets and late-night chases.', 'var(--amber)'], ['community', 'Community', 'Log in with Discord and talk with the whole city.', 'var(--green)']]
          .map(([h, t, d, c], i) => `<a class="hud pad stack" href="${h}.html" style="text-decoration:none;gap:10px"><span class="mono" style="font-size:12px;color:${c}">[0${i + 1}]</span><span class="h up" style="font-size:22px">${t}</span><span class="p" style="font-size:15px">${d}</span></a>`).join('')}
      </div></section>
    <section class="wrap" style="padding-top:72px"><div class="row between" style="align-items:flex-end"><div><p class="k">// 02 — Updates</p><h2 class="h up" style="font-size:36px;margin-top:10px">Latest from the city</h2></div><a href="updates.html" class="mono" style="font-size:12px;letter-spacing:.1em">ALL UPDATES →</a></div>
      <div class="grid mt24" style="--min:320px" id="latest"><div class="spinner"></div></div></section>
    <section class="wrap" style="padding-top:72px"><p class="k c-green">// 03 — Community</p><h2 class="h up" style="font-size:36px;margin-top:10px">The city in numbers</h2>
      <div class="grid mt24" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))" id="nums">${['Registered members', 'Site visitors', 'Visitors today'].map(l => `<div class="hud pad stack" style="gap:6px"><span class="k c-muted">${l}</span><span class="h" style="font-size:40px;line-height:1">—</span></div>`).join('')}</div>
      <div class="hud pad mt16 stack" style="gap:14px"><div class="row between"><span class="k">Visitors by country</span><span class="small c-muted" id="ccount"></span></div><div class="flags" id="flags"><div class="spinner"></div></div></div>
    </section>
    <section class="wrap" style="padding-top:72px"><div class="hud gbg row between" style="padding:36px;gap:28px">
      <div class="stack" style="flex:1 1 420px;gap:10px"><p class="k c-amber">// 04 — The team</p><h2 class="h up" style="font-size:30px">Meet the people running the city</h2><p class="p">Owner, admins, moderators and general staff — know who to reach when you need help.</p></div>
      <a class="btn bp" href="staff.html">View staff team</a></div></section>`;
    if ($('#copy')) $('#copy').onclick = async () => { const b = $('#copy'); try { await navigator.clipboard.writeText(s.command); } catch (e) { const r = document.createRange(); r.selectNodeContents($('#cmd')); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('copy'); } b.lastChild.textContent = 'Copied!'; VC.toast('Copied — now paste it in F8', 'ok'); setTimeout(() => (b.lastChild.textContent = 'Copy'), 2000); };
    (async () => {
      try {
        const st = await VC.api('/api/stats');
        const fmt = (n) => Number(n || 0).toLocaleString();
        const tiles = [[st.members, 'var(--cyan)'], [st.visitors, 'var(--mag)'], [st.today, 'var(--green)']];
        $$('#nums .h').forEach((el, i) => { el.style.color = tiles[i][1]; countUp(el, tiles[i][0]); });
        const names = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { return null; } })();
        $('#ccount').textContent = st.countries.length ? `${st.countries.length} ${st.countries.length === 1 ? 'country' : 'countries'}` : '';
        $('#flags').innerHTML = st.countries.length ? st.countries.map(c => { const nm = names ? names.of(c.c) : c.c; return `<div class="flag" title="${esc(nm)}"><img src="https://flagcdn.com/w40/${esc(c.c.toLowerCase())}.png" srcset="https://flagcdn.com/w80/${esc(c.c.toLowerCase())}.png 2x" width="32" height="24" alt="${esc(nm)}" loading="lazy"><span class="cc">${esc(c.c)}</span><span class="n">${fmt(c.n)}</span></div>`; }).join('') : '<p class="p small">Visitor flags will appear here soon.</p>';
      } catch (e) { $('#flags').innerHTML = '<p class="p small">Stats are loading — check back in a moment.</p>'; }
    })();
    function countUp(el, to) {
      const n = Number(to || 0), t0 = performance.now(), dur = 900;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || n < 5) { el.textContent = n.toLocaleString(); return; }
      const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    try {
      const ups = (await VC.api('/api/updates')).slice(0, 3);
      $('#latest').innerHTML = ups.length ? ups.map(u => `<article class="hud pad stack"><span class="chip ${updChip(u.type)}" style="align-self:flex-start">${esc(u.type)}</span><h3 class="h" style="font-size:21px">${esc(u.title)}</h3><p class="p" style="font-size:15px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(u.body)}</p><span class="mono c-muted" style="font-size:12px">${VC.date(u.created_at).toUpperCase()} · ${esc(u.author).toUpperCase()}</span></article>`).join('') : '<div class="empty">No updates yet.</div>';
    } catch (e) { $('#latest').innerHTML = '<div class="empty">Updates will show here.</div>'; }
  };

  // ───────── FEATURES ─────────
  P.features = async () => {
    const list = await VC.api('/api/features');
    const cats = ['All', ...new Set(list.map(f => f.category))];
    let cur = 'All';
    app.innerHTML = head('Built for Valora City', 'City features', 'Most of what you see in the city is custom-made for this server. Here is what is waiting for you when you load in.') +
      `<section class="wrap mt32"><div id="tabs"></div><div class="grid mt24" style="--min:330px" id="list"></div></section>`;
    const draw = () => {
      $('#tabs').innerHTML = tabs(cats.map(c => [c, c]), cur);
      $('#list').innerHTML = list.filter(f => cur === 'All' || f.category === cur).map(f => `<article class="hud pad stack"><div class="row between"><span style="width:48px;height:48px;background:#08181C;border:1px solid #164E57;display:flex;align-items:center;justify-content:center">${svg(ICONS[f.icon] || ICONS.star, '#22D3EE')}</span><span class="chip c-muted">${esc(f.category)}</span></div><h2 class="h" style="font-size:22px">${esc(f.title)}</h2><p class="p" style="font-size:15px">${esc(f.description)}</p></article>`).join('') || '<div class="empty">No features here yet.</div>';
      $$('[data-tab]').forEach(b => (b.onclick = () => { cur = b.dataset.tab; draw(); }));
    };
    draw();
  };

  // ───────── RULES ─────────
  P.rules = async () => {
    const secs = await VC.api('/api/rules');
    const all = [];
    secs.forEach((s, si) => s.rules.forEach((r, i) => all.push({ ...r, no: `${si + 1}.${i + 1}`, sec: s.name, sid: s.id })));
    let cur = secs[0] ? secs[0].id : null, hl = null;
    app.innerHTML = head('Read before you play', 'City rules', 'Breaking these can get you warned, kicked or banned. Not knowing a rule is not an excuse.') + `
    <section class="wrap mt32"><div style="position:relative;max-width:760px">
      <label for="rs" class="k" style="display:block;margin-bottom:8px">Search all rules</label>
      <div class="row" style="gap:10px;background:var(--panel2);border:1px solid var(--cyan);padding:0 14px;flex-wrap:nowrap">${svg('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', '#22D3EE', 20)}
        <input id="rs" type="search" autocomplete="off" placeholder="Type a word — RDM, hostage, NLR, combat log, heist…" style="flex:1;min-width:0;background:transparent;border:0;outline:none;padding:14px 0;color:#fff;font-size:16px;min-height:52px"></div>
      <div id="sug" role="listbox" style="position:absolute;left:0;right:0;top:100%;z-index:20;background:var(--panel);border:1px solid var(--cyan);border-top:0;box-shadow:0 18px 40px rgba(0,0,0,.6)" hidden></div>
      <div class="row mt8" style="gap:8px"><span class="mono c-muted" style="font-size:11px;letter-spacing:.1em">POPULAR:</span>${['RDM', 'VDM', 'NLR', 'Combat log', 'Hostage', 'Heist', 'Appeal'].map(p => `<button class="tab" style="min-height:34px;padding:5px 10px" data-pop="${p}">${p}</button>`).join('')}</div>
    </div>
    <div class="row mt32" style="align-items:flex-start;gap:28px">
      <nav aria-label="Rule sections" class="stack" style="flex:1 1 240px;gap:6px" id="secs"></nav>
      <section style="flex:999 1 560px;min-width:0" class="stack" id="rlist"></section>
    </div></section>`;
    const input = $('#rs'), sug = $('#sug');
    const drawList = () => {
      $('#secs').innerHTML = secs.map(s => `<button type="button" data-sec="${s.id}" class="row between" style="cursor:pointer;min-height:44px;padding:10px 14px;font:500 15px Inter,sans-serif;text-align:left;${s.id === cur ? 'background:#08181C;border:1px solid var(--cyan);color:#fff' : 'background:transparent;border:1px solid var(--line);color:var(--muted)'}">${esc(s.name)}<span class="c-muted">${s.rules.length}</span></button>`).join('');
      const s = secs.find(x => x.id === cur);
      $('#rlist').innerHTML = s ? `<h2 class="h up" style="font-size:22px;color:var(--mag)">${esc(s.name)}</h2>` + all.filter(r => r.sid === cur).map(r => `<article class="hud row" id="rule-${r.id}" style="padding:20px 22px;gap:18px;align-items:flex-start;flex-wrap:nowrap;${r.id === hl ? 'background:#06161A;border-color:var(--cyan);box-shadow:0 0 0 1px var(--cyan),0 0 24px rgba(34,211,238,.25)' : ''}"><span style="flex:none;min-width:46px;height:34px;padding:0 8px;background:#08181C;border:1px solid #164E57;color:var(--cyan);font:700 15px Oxanium,sans-serif;display:flex;align-items:center;justify-content:center">${r.no}</span><div class="stack" style="gap:6px;min-width:0"><h3 class="h" style="font-size:19px">${esc(r.title)}</h3><p class="p" style="font-size:15px">${esc(r.text)}</p>${r.keywords ? `<span class="mono c-muted" style="font-size:11px">KEYWORDS: ${esc(r.keywords)}</span>` : ''}</div></article>`).join('') : '<div class="empty">No rules yet.</div>';
      $$('[data-sec]').forEach(b => (b.onclick = () => { cur = +b.dataset.sec; hl = null; drawList(); }));
    };
    const search = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { sug.hidden = true; return; }
      const res = all.map(r => { const kw = r.keywords.split(',').map(x => x.trim()).find(k => k && k.toLowerCase().includes(q)); const sc = r.title.toLowerCase().includes(q) ? 3 : kw ? 2 : r.text.toLowerCase().includes(q) ? 1 : 0; return { r, sc, kw }; })
        .filter(x => x.sc).sort((a, b) => b.sc - a.sc).slice(0, 6);
      sug.hidden = false;
      sug.innerHTML = res.length ? res.map(x => `<button type="button" role="option" data-go="${x.r.id}" class="row" style="width:100%;gap:14px;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);padding:12px 14px;cursor:pointer;min-height:52px;flex-wrap:nowrap"><span style="font:700 13px Oxanium,sans-serif;color:var(--cyan);min-width:36px">${x.r.no}</span><span class="stack" style="gap:2px;flex:1;min-width:0"><span style="font:600 15px Oxanium,sans-serif;color:#fff">${esc(x.r.title)}</span><span style="font-size:13px;color:var(--muted)">Found in <span class="c-mag">${esc(x.r.sec)}</span>${x.sc === 2 ? ` · matches “${esc(x.kw)}”` : ''}</span></span><span class="mono c-muted" style="font-size:11px">GO →</span></button>`).join('')
        : `<div style="padding:14px;color:var(--muted);font-size:14px">No rule matches “${esc(input.value)}”. Try another word.</div>`;
      $$('[data-go]', sug).forEach(b => (b.onclick = () => { const r = all.find(x => x.id === +b.dataset.go); cur = r.sid; hl = r.id; input.value = ''; sug.hidden = true; drawList(); const el = $('#rule-' + r.id); el && el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
    };
    input.oninput = search;
    input.onkeydown = (e) => { if (e.key === 'Escape') { input.value = ''; sug.hidden = true; } if (e.key === 'Enter') { const f = $('[data-go]', sug); f && f.click(); } };
    $$('[data-pop]').forEach(b => (b.onclick = () => { input.value = b.dataset.pop; search(); input.focus(); }));
    drawList();
  };

  // ───────── GALLERY ─────────
  P.gallery = async ({ me }) => {
    const list = await VC.api('/api/gallery');
    const cats = ['All', ...new Set(list.map(g => g.category))];
    let cur = 'All';
    app.innerHTML = head('Life in the city', 'Gallery', 'Moments captured by players and staff. Click any shot to view it full screen.', `<button class="btn bp" id="submit" type="button">Submit a screenshot</button>`) +
      `<section class="wrap mt32"><div id="tabs"></div><div class="grid mt24" style="--min:320px" id="list"></div><p class="p small mt24">Screenshots sent by players wait for staff approval before they show here.</p></section>`;
    const draw = () => {
      $('#tabs').innerHTML = tabs(cats.map(c => [c, c]), cur);
      const shown = list.filter(g => cur === 'All' || g.category === cur);
      $('#list').innerHTML = shown.map(g => `<figure style="margin:0" class="stack"><img class="thumb" src="${esc(g.image)}" alt="${esc(g.caption)}" loading="lazy" data-full="${esc(g.image)}"><figcaption class="row between small"><span>${esc(g.caption)}</span><span class="c-muted">${esc(g.category)}</span></figcaption></figure>`).join('') || '<div class="empty">No pictures yet — be the first to submit one!</div>';
      $$('[data-tab]').forEach(b => (b.onclick = () => { cur = b.dataset.tab; draw(); }));
      $$('[data-full]').forEach(i => (i.onclick = () => VC.lightbox(i.dataset.full, i.alt)));
    };
    draw();
    $('#submit').onclick = () => {
      if (!me) return VC.signIn();
      const m = VC.modal(`<form class="pad stack"><h2 class="h up" style="font-size:20px">Submit a screenshot</h2>
        <button type="button" class="btn bg" id="pick">Choose image</button><img id="prev" alt="" style="display:none;width:100%;border:1px solid var(--line2)">
        <label class="lbl">Caption<input class="in" name="caption" maxlength="120" required></label>
        <label class="lbl">Category<select class="in" name="category">${['City', 'Cars', 'Events', 'Police', 'Crime', 'Businesses'].map(c => `<option>${c}</option>`).join('')}</select></label>
        <div class="row"><button class="btn bp" type="submit">Send for approval</button><button class="btn bg" type="button" data-close>Cancel</button></div></form>`, { label: 'Submit a screenshot' });
      let key = null;
      $('#pick', m.el).onclick = async () => {
        const f = await VC.pickImage(); if (!f) return;
        try { $('#pick', m.el).textContent = 'Uploading…'; const up = await VC.uploadImage(f, 'gallery', 1920); key = up.key; const p = $('#prev', m.el); p.src = up.url; p.style.display = 'block'; $('#pick', m.el).textContent = 'Change image'; }
        catch (e) { VC.toast(e.message, 'err'); $('#pick', m.el).textContent = 'Choose image'; }
      };
      $('form', m.el).onsubmit = async (e) => {
        e.preventDefault();
        if (!key) return VC.toast('Choose an image first.', 'err');
        const fd = new FormData(e.target);
        try { const r = await VC.api('/api/gallery', { body: { image_key: key, caption: fd.get('caption'), category: fd.get('category') } }); m.close(); VC.toast(r.status === 'live' ? 'Added to the gallery.' : 'Sent! Staff will review it soon.', 'ok'); if (r.status === 'live') location.reload(); }
        catch (x) { VC.toast(x.message, 'err'); }
      };
    };
  };

  // ───────── STAFF ─────────
  P.staff = async () => {
    const list = await VC.api('/api/staff');
    const order = ['Owner', 'Admin', 'Moderator', 'GS'];
    const color = { Owner: '#FBBF24', Admin: '#E879F9', Moderator: '#22D3EE', GS: '#4ADE80' };
    const label = { Owner: 'Owner', Admin: 'Admins', Moderator: 'Moderators', GS: 'General Staff' };
    const ranks = [...new Set([...order.filter(r => list.some(s => s.rank === r)), ...list.map(s => s.rank)])];
    app.innerHTML = head('The team', 'Staff team', 'The people keeping Valora City fair and fun. Need help in the city? Use /report. Outside the city? Open a ticket on our Discord.') +
      `<section class="wrap">${ranks.map(r => `<div class="mt32"><h2 class="h up" style="font-size:24px">${esc(label[r] || r)}</h2><div class="grid mt16" style="--min:260px">${list.filter(s => s.rank === r).map(s => {
        const c = color[r] || '#9AA3B8';
        return `<article class="hud row" style="padding:20px;gap:16px;flex-wrap:nowrap">${s.avatar ? `<img src="${esc(s.avatar)}" alt="" width="60" height="60" style="width:60px;height:60px;object-fit:cover;border:1px solid ${c};clip-path:var(--cut)">` : `<span style="flex:none;width:60px;height:60px;background:#0E1119;border:1px solid ${c};color:${c};display:flex;align-items:center;justify-content:center;font:700 20px Oxanium,sans-serif;clip-path:var(--cut)">${esc(VC.initials(s.name))}</span>`}<div class="stack" style="gap:6px;min-width:0"><span class="h" style="font-size:19px">${esc(s.name)}</span><span class="chip" style="align-self:flex-start;color:${c}">${esc(r)}</span></div></article>`;
      }).join('')}</div></div>`).join('') || '<div class="empty mt32">The staff list is coming soon.</div>'}</section>`;
  };

  // ───────── UPDATES ─────────
  P.updates = async () => {
    const list = await VC.api('/api/updates');
    let cur = 'All';
    app.innerHTML = head("What's new", 'Updates', 'Announcements, patch notes and events from the Valora City team.') + `<section class="wrap mt32"><div id="tabs"></div><div class="stack mt24" id="list"></div></section>`;
    const draw = () => {
      $('#tabs').innerHTML = tabs([['All', 'All posts'], ['Announcement', 'Announcements'], ['Patch notes', 'Patch notes'], ['Event', 'Events']], cur);
      $('#list').innerHTML = list.filter(u => cur === 'All' || u.type === cur).map(u => `<article class="hud pad stack ${u.pinned ? 'gbg' : ''}"><div class="row" style="gap:10px">${u.pinned ? '<span class="chip c-amber">Pinned</span>' : ''}<span class="chip ${updChip(u.type)}">${esc(u.type)}</span><span class="mono c-muted" style="font-size:12px">${VC.date(u.created_at).toUpperCase()} · ${esc(u.author).toUpperCase()}</span></div><h2 class="h" style="font-size:${u.pinned ? 30 : 22}px">${esc(u.title)}</h2><p class="p" style="white-space:pre-line">${esc(u.body)}</p></article>`).join('') || '<div class="empty">Nothing here yet.</div>';
      $$('[data-tab]').forEach(b => (b.onclick = () => { cur = b.dataset.tab; draw(); }));
    };
    draw();
  };

  // ───────── CITY LIFE ─────────
  P.city = async ({ me }) => {
    let tab = VC.qs('tab') || 'biz', period = 'week', filter = 'All';
    const biz = await VC.api('/api/businesses');
    app.innerHTML = head('Around the city', 'City life', "Find player-owned businesses, see who's hiring, and check who has put in the most hours.") + `<section class="wrap mt32"><div id="tabs"></div><div id="body" class="mt16"></div></section>`;
    const drawBiz = () => {
      const types = ['All', 'Hiring', ...new Set(biz.map(b => b.type))];
      $('#body').innerHTML = `<div class="row" style="gap:8px">${types.map(t => `<button class="tab${t === filter ? ' on' : ''}" data-f="${esc(t)}" style="min-height:36px;padding:6px 12px">${esc(t)}</button>`).join('')}<button class="btn bg sm" id="list-biz" style="margin-left:auto">List your business</button></div>
        <div class="grid mt16" style="--min:330px">${biz.filter(b => filter === 'All' || (filter === 'Hiring' ? b.hiring : b.type === filter)).map(b => `<article class="hud pad stack" style="gap:10px"><div class="row between"><span class="chip c-cyan">${esc(b.type)}</span><span class="chip ${b.hiring ? 'c-green' : 'c-muted'}">${b.hiring ? 'Now hiring' : 'Not hiring'}</span></div><h2 class="h up" style="font-size:22px">${esc(b.name)}</h2>${b.description ? `<p class="p" style="font-size:14px">${esc(b.description)}</p>` : ''}<div class="row mono c-muted" style="font-size:12px;gap:16px">${b.owner ? `<span>OWNER · ${esc(b.owner)}</span>` : ''}${b.location ? `<span>LOCATION · ${esc(b.location)}</span>` : ''}</div>${b.hiring && b.roles ? `<div style="border:1px dashed #14532D;padding:10px 12px;font-size:14px;color:#BBF7D0">Hiring: ${esc(b.roles)}. Visit in the city or message the owner.</div>` : ''}</article>`).join('') || '<div class="empty">No businesses listed yet.</div>'}</div>`;
      $$('[data-f]').forEach(b => (b.onclick = () => { filter = b.dataset.f; drawBiz(); }));
      $('#list-biz').onclick = () => {
        if (!me) return VC.signIn();
        const m = VC.modal(`<form class="pad form2"><h2 class="h up full" style="font-size:20px">List your business</h2>
          <label class="lbl">Business name<input class="in" name="name" required maxlength="60"></label><label class="lbl">Type<select class="in" name="type">${['Mechanic', 'Food', 'Clothing', 'Entertainment', 'Real estate', 'Retail', 'Services', 'Other'].map(t => `<option>${t}</option>`).join('')}</select></label>
          <label class="lbl">Owner (in-city name)<input class="in" name="owner" maxlength="60"></label><label class="lbl">Location<input class="in" name="location" maxlength="60"></label>
          <label class="lbl full">Short description<input class="in" name="description" maxlength="300"></label>
          <label class="check full"><input type="checkbox" name="hiring">We are hiring</label><label class="lbl full">Open roles<input class="in" name="roles" maxlength="120" placeholder="e.g. Mechanic, Tow driver"></label>
          <div class="row full"><button class="btn bp" type="submit">Send for approval</button><button class="btn bg" type="button" data-close>Cancel</button></div></form>`, { label: 'List your business', width: 620 });
        $('form', m.el).onsubmit = async (e) => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)); fd.hiring = !!fd.hiring; try { await VC.api('/api/businesses', { body: fd }); m.close(); VC.toast('Sent! Admins will approve it soon.', 'ok'); } catch (x) { VC.toast(x.message, 'err'); } };
      };
    };
    const drawBoard = async () => {
      $('#body').innerHTML = `<div class="row" style="gap:8px">${[['week', 'This week'], ['month', 'This month'], ['all', 'All time']].map(([k, t]) => `<button class="tab${k === period ? ' on' : ''}" data-p="${k}" style="min-height:36px;padding:6px 12px">${t}</button>`).join('')}<span class="mono c-muted" style="margin-left:auto;font-size:12px">HOURS PLAYED IN THE CITY</span></div><div id="board" class="mt16"><div class="spinner"></div></div>`;
      $$('[data-p]').forEach(b => (b.onclick = () => { period = b.dataset.p; drawBoard(); }));
      const rows = await VC.api('/api/leaderboard?period=' + period);
      const medal = ['#FBBF24', '#C0C7D4', '#D97757'];
      $('#board').innerHTML = rows.length ? `<div class="grid" style="--min:240px">${rows.slice(0, 3).map((r, i) => `<div class="hud row" style="padding:20px;gap:16px;flex-wrap:nowrap"><span style="flex:none;width:56px;height:56px;display:flex;align-items:center;justify-content:center;font:700 22px Oxanium,sans-serif;color:${medal[i]};border:1px solid ${medal[i]};clip-path:var(--cut)">#${r.rank}</span><div class="stack" style="gap:4px"><span class="h" style="font-size:20px">${esc(r.name)}</span><span class="mono c-cyan" style="font-size:14px">${r.hours} HRS</span></div></div>`).join('')}</div>
        ${rows.length > 3 ? `<div class="hud mt16 scroll-x" style="padding:8px 16px"><table class="t" style="min-width:520px"><thead><tr><th scope="col" style="width:12%">Rank</th><th scope="col" style="width:44%">Player</th><th scope="col" style="width:26%">Job</th><th scope="col" style="width:18%">Hours</th></tr></thead><tbody>${rows.slice(3).map(r => `<tr><td style="font:700 15px Oxanium,sans-serif;color:var(--muted)">${r.rank}</td><td style="font:600 15px Oxanium,sans-serif;color:#fff">${esc(r.name)}</td><td>${esc(r.job)}</td><td class="mono c-cyan">${r.hours}</td></tr>`).join('')}</tbody></table></div>` : ''}`
        : '<div class="empty">No playtime yet for this period. Hop in the city!</div>';
    };
    const draw = () => { $('#tabs').innerHTML = tabs([['biz', 'Business directory'], ['board', 'Playtime leaderboard']], tab); $$('[data-tab]').forEach(b => (b.onclick = () => { tab = b.dataset.tab; draw(); })); tab === 'biz' ? drawBiz() : drawBoard(); };
    draw();
  };

  // ───────── APPLY ─────────
  P.apply = async ({ me, site }) => {
    const jobs = await VC.api('/api/jobs');
    const mine = me ? await VC.api('/api/applications/mine') : [];
    const discord = site.links && site.links.discord;
    app.innerHTML = head('Join a department', 'Job applications', 'Apply for whitelisted jobs and the staff team. You get a notification here when staff decide.') + `
    <section class="wrap mt24">${discord ? `<div class="hud row between" style="padding:18px 22px;gap:16px"><div class="stack" style="gap:4px"><span class="h up" style="font-size:18px">Need help, want to report someone or appeal a ban?</span><span class="p small">Open a ticket on our Discord — staff answer tickets there.</span></div><a class="btn bdc" href="${esc(discord)}" target="_blank" rel="noopener">${VC.ICON_DISCORD}Open a ticket on Discord</a></div>` : ''}
    <div class="grid mt24" style="--min:260px">${jobs.map(j => { const my = mine.find(a => a.job_id === j.id && a.status === 'pending'); const last = mine.find(a => a.job_id === j.id);
      return `<article class="hud pad stack" style="gap:10px"><div class="row between"><span class="chip ${j.open ? 'c-green' : 'c-muted'}">${j.open ? 'Hiring' : 'Closed'}</span>${last ? `<span class="mono small ${last.status === 'accepted' ? 'c-green' : last.status === 'declined' ? 'c-red' : 'c-amber'}">${last.status.toUpperCase()}</span>` : ''}</div><h2 class="h up" style="font-size:22px">${esc(j.name)}</h2><p class="p" style="font-size:14px;flex:1">${esc(j.description)}</p><button class="btn ${j.open && !my ? 'bp' : 'bg'}" data-apply="${j.id}" ${j.open && !my ? '' : 'disabled'}>${my ? 'Application sent' : j.open ? 'Apply' : 'Applications closed'}</button></article>`; }).join('') || '<div class="empty">No departments are listed yet.</div>'}</div></section>`;
    $$('[data-apply]').forEach(b => (b.onclick = () => {
      if (!me) return VC.signIn();
      const j = jobs.find(x => x.id === +b.dataset.apply);
      const m = VC.modal(`<form class="pad form2"><h2 class="h up full" style="font-size:22px">Apply: ${esc(j.name)}</h2>
        <label class="lbl">In-city character name<input class="in" name="character" value="${esc(me.char_name)}" maxlength="40"></label><label class="lbl">Hours played in the city<input class="in" name="hours" type="number" min="0"></label>
        <label class="lbl full">Why do you want this job?<textarea class="in" name="why" rows="3" required maxlength="1500"></textarea></label>
        <label class="lbl full">Roleplay experience<textarea class="in" name="experience" rows="3" maxlength="1500" placeholder="Other servers, roles you played…"></textarea></label>
        <label class="check full"><input type="checkbox" required>I have read the city rules and the department rules.</label>
        <div class="row full"><button class="btn bp" type="submit">Submit application</button><button class="btn bg" type="button" data-close>Cancel</button></div></form>`, { label: 'Application', width: 640 });
      $('form', m.el).onsubmit = async (e) => { e.preventDefault(); const a = Object.fromEntries(new FormData(e.target)); try { await VC.api('/api/applications', { body: { job_id: j.id, answers: a } }); m.close(); VC.toast('Application sent. Good luck!', 'ok'); P.apply({ me, site }); } catch (x) { VC.toast(x.message, 'err'); } };
    }));
  };

  // ───────── SIGN IN ─────────
  P.signin = async ({ me }) => {
    const h = new URLSearchParams(location.hash.slice(1));
    const next = VC.qs('next') || sessionStorage.getItem('vc_next') || 'community.html';
    if (VC.qs('next')) sessionStorage.setItem('vc_next', VC.qs('next'));
    if (h.get('token')) {
      VC.setToken(h.get('token'));
      history.replaceState(null, '', 'signin.html');
      if (h.get('setup')) { location.href = 'signin.html?setup=1'; return; }
      sessionStorage.removeItem('vc_next');
      location.href = next; return;
    }
    const errors = { banned: 'This Discord account is banned from the Valora City website.', expired: 'The sign-in took too long. Try again.', cancelled: 'Sign-in was cancelled.', discord: 'Discord did not respond. Try again in a moment.' };
    if (me && VC.qs('setup')) {
      app.innerHTML = `<section class="gbg" style="border-bottom:1px solid var(--line)"><div class="wrap row" style="padding-top:56px;padding-bottom:56px;justify-content:center">
        <form class="hud pad stack" style="max-width:520px;width:100%;gap:16px" id="setup"><p class="k">// Step 2 of 2</p><h1 class="h up" style="font-size:26px">Set up your profile</h1>
        <div class="row" style="gap:16px"><span id="avbox">${VC.avatar(me, 72)}</span><div class="stack" style="gap:8px"><span class="p small">${me.avatar ? 'Using your Discord avatar' : 'No avatar yet'}</span><button type="button" class="btn bg sm" id="up">Upload a different one</button></div></div>
        <label class="lbl">Display name<input class="in" name="display_name" value="${esc(me.name)}" required minlength="2" maxlength="32"></label>
        <label class="lbl">In-city character name (optional)<input class="in" name="char_name" value="${esc(me.char_name)}" maxlength="40" placeholder="e.g. Marco Dela Cruz"></label>
        <label class="check"><input type="checkbox" name="agree" required>I have read and agree to the <a href="rules.html" target="_blank">city rules</a>.</label>
        <button class="btn bp" type="submit">Enter the community</button></form></div></section>`;
      let avatarKey;
      $('#up').onclick = async () => { const f = await VC.pickImage(); if (!f) return; try { const u = await VC.uploadImage(f, 'avatar', 256); avatarKey = u.key; $('#avbox').innerHTML = VC.avatar({ ...me, avatar: u.url }, 72); } catch (e) { VC.toast(e.message, 'err'); } };
      $('#setup').onsubmit = async (e) => {
        e.preventDefault(); const fd = new FormData(e.target);
        const b = { display_name: fd.get('display_name'), char_name: fd.get('char_name'), agreed_rules: true };
        if (avatarKey) b.avatar_key = avatarKey;
        try { await VC.api('/api/me', { method: 'PATCH', body: b }); sessionStorage.removeItem('vc_next'); location.href = next; } catch (x) { VC.toast(x.message, 'err'); }
      };
      return;
    }
    if (me) { location.href = next; return; }
    app.innerHTML = `<section class="gbg" style="border-bottom:1px solid var(--line)"><div class="wrap row" style="padding-top:56px;padding-bottom:56px;gap:48px;align-items:center">
      <div class="stack" style="flex:1 1 420px;gap:18px;align-items:flex-start;min-width:0"><img src="assets/img/emblem.webp" alt="" width="220" height="220" style="width:220px;height:220px"><p class="k">// Community access</p><h1 class="h up" style="font-size:clamp(30px,5vw,44px);line-height:1.05">Log in with Discord to join the community</h1><p class="p" style="max-width:480px">Home, Features, Rules, Gallery, Staff and Updates are open to everyone. The community chat and player profiles need a Discord login so staff can keep the city safe.</p></div>
      <section class="hud pad stack" style="flex:1 1 400px;max-width:500px;gap:18px"><p class="k">// Step 1 of 2</p><h2 class="h up" style="font-size:26px">Sign in</h2>
        ${h.get('error') ? `<div class="toast err" style="animation:none;box-shadow:none">${esc(errors[h.get('error')] || 'Sign-in failed.')}</div>` : ''}
        <p class="p" style="font-size:15px">We only read your Discord username, avatar and ID. We never see your password, and we never post for you.</p>
        <button class="btn bdc" type="button" data-signin style="width:100%;min-height:52px;font-size:14px">${VC.ICON_DISCORD}Continue with Discord</button>
        <p class="p small">Banned Discord accounts can't sign in again until staff lift the ban.</p></section></div></section>`;
    VC.signinButtons();
  };

  // ───────── PROFILE ─────────
  P.profile = async () => {
    const me = await VC.requireMe();
    const id = +VC.qs('id') || me.id;
    const own = id === me.id;
    const u = await VC.api('/api/users/' + id);
    app.innerHTML = `<section class="wrap" style="padding-top:40px"><div class="hud" style="overflow:hidden">
      <div class="gbg" style="height:170px;border-bottom:1px solid var(--line);${u.banner ? `background:url('${esc(u.banner)}') center/cover` : ''}"></div>
      <div class="row" style="padding:0 28px 26px;gap:22px;align-items:flex-end;margin-top:-56px;position:relative">
        ${VC.avatar(u, 112, { dot: true })}
        <div class="stack" style="gap:6px;flex:1 1 280px;padding-bottom:4px"><h1 class="h up" style="font-size:32px">${esc(u.name)}</h1>
          <div class="row mono c-muted" style="gap:14px;font-size:13px"><span>@${esc(u.username)}</span>${u.char_name ? `<span>IN CITY AS <strong style="color:var(--text)">${esc(u.char_name)}</strong></span>` : ''}<span>JOINED ${VC.date(u.created_at).toUpperCase()}</span></div>
          <div class="row" style="gap:8px">${VC.roleChip(u.role)}<span class="chip c-muted">${VC.presenceName[own ? u.my_presence || u.presence : u.presence]}</span>${u.muted_until ? '<span class="chip c-amber">Muted</span>' : ''}</div></div>
        <div class="row" style="padding-bottom:4px">${own ? '<button class="btn bd sm" id="logout">Sign out</button>' : `<a class="btn bp sm" href="community.html?dm=${u.id}">Send message</a><button class="btn bg sm" id="block">${u.blocked ? 'Unblock' : 'Block'}</button>`}</div>
      </div></div>
      <div class="row mt16" style="align-items:flex-start;gap:16px">
        <section class="hud pad stack" style="flex:1 1 320px"><h2 class="h up c-cyan" style="font-size:16px">About</h2>${u.custom_status ? `<div style="border-left:2px solid var(--cyan);padding:4px 12px">“${esc(u.custom_status)}”</div>` : ''}<p class="p" style="font-size:15px;white-space:pre-line">${esc(u.bio) || '<span class="c-muted">No bio yet.</span>'}</p>
          <div class="box"><div class="k c-muted" style="font-size:10px">Chat messages</div><div class="h" style="font-size:22px">${u.messages}</div></div></section>
        ${own ? `<form class="hud pad stack" id="edit" style="flex:2 1 520px"><h2 class="h up c-cyan" style="font-size:16px">Edit profile</h2>
          <div class="row"><button type="button" class="btn bg sm" id="av">Change avatar</button><button type="button" class="btn bg sm" id="bn">Change banner</button>${me.avatar && u.avatar ? '<button type="button" class="btn bg sm" id="avreset">Use Discord avatar</button>' : ''}</div>
          <div class="form2"><label class="lbl">Display name<input class="in" name="display_name" value="${esc(u.name)}" maxlength="32" required></label><label class="lbl">In-city character name<input class="in" name="char_name" value="${esc(u.char_name)}" maxlength="40"></label>
          <label class="lbl">Status<select class="in" name="presence">${['online', 'idle', 'dnd', 'invisible'].map(p => `<option value="${p}" ${(u.my_presence || 'online') === p ? 'selected' : ''}>${VC.presenceName[p]}</option>`).join('')}</select></label><label class="lbl">Custom status<input class="in" name="custom_status" value="${esc(u.custom_status)}" maxlength="60"></label>
          <label class="lbl full">Bio<textarea class="in" name="bio" rows="3" maxlength="300">${esc(u.bio)}</textarea></label></div>
          <button class="btn bp" type="submit" style="align-self:flex-start">Save changes</button></form>` : ''}
      </div></section>`;
    if (own) {
      $('#logout').onclick = VC.signOut;
      const up = async (purpose, field, size) => { const f = await VC.pickImage(); if (!f) return; try { const r = await VC.uploadImage(f, purpose, size); await VC.api('/api/me', { method: 'PATCH', body: { [field]: r.key } }); VC._me = undefined; VC.toast('Saved.', 'ok'); P.profile(); } catch (e) { VC.toast(e.message, 'err'); } };
      $('#av').onclick = () => up('avatar', 'avatar_key', 256);
      $('#bn').onclick = () => up('banner', 'banner_key', 1600);
      if ($('#avreset')) $('#avreset').onclick = async () => { await VC.api('/api/me', { method: 'PATCH', body: { avatar_key: null } }); P.profile(); };
      $('#edit').onsubmit = async (e) => { e.preventDefault(); try { await VC.api('/api/me', { method: 'PATCH', body: Object.fromEntries(new FormData(e.target)) }); VC._me = undefined; VC.toast('Profile saved.', 'ok'); } catch (x) { VC.toast(x.message, 'err'); } };
    } else {
      $('#block').onclick = async () => { const r = await VC.api(`/api/users/${u.id}/block`, { method: 'POST' }); VC.toast(r.blocked ? `${u.name} is blocked. They can't message you.` : `${u.name} is unblocked.`); P.profile(); };
    }
  };

  // ── boot ──
  (async () => {
    const active = { profile: '', signin: '' }[page] ?? page;
    const ctx = await VC.layout(active);
    try { await (P[page] || (() => {}))(ctx); }
    catch (e) { console.error(e); app.innerHTML = err(e.status === 401 ? 'Please sign in first.' : e.message); }
  })();
})();
