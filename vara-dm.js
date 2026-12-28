(() => {
  const SB_URL = "https://hysonxcuylcjbwlmnjyt.supabase.co";
  const SB_KEY = "sb_publishable_WGqugrZoLoJPi6KwZO8hAg_VgPyXLZr";
  let pollTimer = null;
  let activePeer = 'Vrazhesk1y';

  const clean = (s) => String(s || '').replace(/^@/, '').trim();
  const roomKey = (a, b) => [clean(a).toLowerCase(), clean(b).toLowerCase()].sort().join('__');

  function headers(extra = {}) {
    const h = Object.assign({ apikey: SB_KEY }, extra);
    if (SB_KEY.startsWith('eyJ')) h.Authorization = `Bearer ${SB_KEY}`;
    return h;
  }

  function getMe() {
    try {
      const cached = JSON.parse(localStorage.getItem('vara_cached_profile_v1') || 'null');
      if (cached) {
        const nick = cached.username || cached.login || cached.nick || cached.handle;
        if (nick) return clean(nick);
      }
    } catch (_) {}
    const txt = document.body.textContent || '';
    const m1 = txt.match(/Логин\s*@?([A-Za-z0-9_]+)/);
    if (m1) return m1[1];
    const m2 = txt.match(/Ник:\s*@?([A-Za-z0-9_]+)/);
    if (m2) return m2[1];
    return 'Vrazhesk1y';
  }

  function findPeerNear(el) {
    let cur = el;
    for (let i = 0; i < 4 && cur; i++) {
      const m = (cur.textContent || '').match(/@([A-Za-z0-9_]+)/);
      if (m) return m[1];
      cur = cur.parentElement;
    }
    return getMe().toLowerCase() === 'vrazhesk1y' ? 'Do_doma' : 'Vrazhesk1y';
  }

  const style = document.createElement('style');
  style.textContent = `
    #vara-dm-modal {
      position: fixed; inset: 0; z-index: 9999;
      background: rgba(0, 0, 0, .78);
      display: none; align-items: center; justify-content: center;
      padding: 12px;
    }
    #vara-dm-modal.open { display: flex; }
    .vara-dm-box {
      width: 100%; max-width: 440px;
      background: #14090c; border: 1px solid #3a1620;
      color: #efe5e8; padding: 12px;
      font: 14px/1.4 system-ui, sans-serif;
    }
    .vara-dm-head {
      display: flex; justify-content: space-between; align-items: center;
      gap: 8px; margin-bottom: 8px;
    }
    .vara-dm-list {
      height: 270px; overflow-y: auto;
      background: #090406; border: 1px solid #3a1620;
      padding: 8px; margin-bottom: 8px;
    }
    .vara-dm-msg { margin-bottom: 6px; }
    .vara-dm-msg.me { text-align: right; }
    .vara-dm-bubble {
      display: inline-block; max-width: 84%;
      padding: 5px 9px; background: #1e0c12;
      border: 1px solid #3a1620; text-align: left;
      word-break: break-word;
    }
    .vara-dm-msg.me .vara-dm-bubble { border-color: #b8324a; }
    .vara-dm-meta { font-size: 11px; color: #9e828a; }
    .vara-dm-err { font-size: 12px; color: #ff7b8e; white-space: pre-wrap; }
    .vara-dm-form { display: flex; gap: 6px; }
    .vara-dm-form input {
      flex: 1; background: #210d13; color: #efe5e8;
      border: 1px solid #3a1620; padding: 6px 8px;
    }
    .vara-dm-btn {
      background: #210d13; color: #efe5e8;
      border: 1px solid #3a1620; padding: 5px 9px; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const modal = document.createElement('div');
  modal.id = 'vara-dm-modal';
  modal.innerHTML = `
    <div class="vara-dm-box">
      <div class="vara-dm-head">
        <strong id="vara-dm-title">Сообщения</strong>
        <button type="button" class="vara-dm-btn" id="vara-dm-close">×</button>
      </div>
      <div class="vara-dm-list" id="vara-dm-list"></div>
      <form class="vara-dm-form" id="vara-dm-form">
        <input id="vara-dm-input" placeholder="Сообщение..." autocomplete="off">
        <button type="submit" class="vara-dm-btn">Отправить</button>
      </form>
    </div>
  `;
  document.body.appendChild(modal);

  const listEl = modal.querySelector('#vara-dm-list');
  const titleEl = modal.querySelector('#vara-dm-title');
  const inputEl = modal.querySelector('#vara-dm-input');

  function showErr(text) {
    const d = document.createElement('div');
    d.className = 'vara-dm-err';
    d.textContent = text;
    listEl.innerHTML = '';
    listEl.appendChild(d);
  }

  async function draw() {
    const me = getMe();
    const rk = roomKey(me, activePeer);
    try {
      const q = `${SB_URL}/rest/v1/messages?room=eq.${encodeURIComponent(rk)}&order=id.asc&limit=200&_=${Date.now()}`;
      const r = await fetch(q, { headers: headers(), cache: 'no-store' });
      if (!r.ok) {
        const errText = await r.text();
        titleEl.textContent = `Чат: @${clean(activePeer)} (${me}) [ERR ${r.status}]`;
        showErr(`GET ${r.status}: ${errText}`);
        return;
      }
      const rows = await r.json();
      titleEl.textContent = `Чат: @${clean(activePeer)} (${me}) [DB OK: ${rows.length}]`;
      listEl.innerHTML = '';
      if (!rows.length) {
        listEl.innerHTML = '<div class="vara-dm-meta">Сообщений в базе пока нет</div>';
        return;
      }
      rows.forEach((m) => {
        const sender = clean(m.sender);
        const wrap = document.createElement('div');
        wrap.className = 'vara-dm-msg' + (sender.toLowerCase() === me.toLowerCase() ? ' me' : '');
        const b = document.createElement('div');
        b.className = 'vara-dm-bubble';
        b.textContent = m.body || '';
        const dt = m.created_at ? new Date(m.created_at) : new Date();
        const t = dt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        const meta = document.createElement('div');
        meta.className = 'vara-dm-meta';
        meta.textContent = `@${sender} · ${t}`;
        wrap.append(b, meta);
        listEl.appendChild(wrap);
      });
      listEl.scrollTop = listEl.scrollHeight;
    } catch (err) {
      titleEl.textContent = `Чат: @${clean(activePeer)} (${me}) [NET ERR]`;
      showErr(String(err));
    }
  }

  function closeChat() {
    modal.classList.remove('open');
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function openChat(peer) {
    activePeer = clean(peer);
    modal.classList.add('open');
    draw();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(draw, 2500);
  }

  modal.querySelector('#vara-dm-close').onclick = closeChat;
  modal.onclick = (e) => { if (e.target === modal) closeChat(); };
  modal.querySelector('#vara-dm-form').onsubmit = async (e) => {
    e.preventDefault();
    const text = inputEl.value.trim();
    if (!text) return;
    const me = getMe();
    const payload = {
      room: roomKey(me, activePeer),
      sender: me,
      recipient: clean(activePeer),
      body: text
    };
    try {
      const r = await fetch(`${SB_URL}/rest/v1/messages`, {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify(payload)
      });
      if (!r.ok) {
        const errText = await r.text();
        titleEl.textContent = `Чат: @${clean(activePeer)} (${me}) [POST ${r.status}]`;
        showErr(`POST ${r.status}: ${errText}`);
        return;
      }
      inputEl.value = '';
      await draw();
    } catch (err) {
      titleEl.textContent = `Чат: @${clean(activePeer)} (${me}) [NET ERR]`;
      showErr(String(err));
    }
  };

  function enhanceUI() {
    document.querySelectorAll('button, a').forEach((el) => {
      if (el.textContent.trim() === 'Открыть профиль' && !el.dataset.dmBound) {
        el.dataset.dmBound = '1';
        const peer = findPeerNear(el);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vara-dm-btn';
        btn.textContent = 'Написать';
        btn.style.marginLeft = '6px';
        btn.onclick = () => openChat(peer);
        el.insertAdjacentElement('afterend', btn);
      }
      if (el.textContent.trim() === 'Люди и друзья' && !el.dataset.dmNav) {
        el.dataset.dmNav = '1';
        const navBtn = el.cloneNode(true);
        navBtn.textContent = 'Сообщения';
        navBtn.onclick = (e) => {
          e.preventDefault();
          const fallback = getMe().toLowerCase() === 'vrazhesk1y' ? 'Do_doma' : 'Vrazhesk1y';
          openChat(fallback);
        };
        el.insertAdjacentElement('afterend', navBtn);
      }
    });
  }

  new MutationObserver(enhanceUI).observe(document.body, { childList: true, subtree: true });
  enhanceUI();
  window.openVaraChat = openChat;
})();
