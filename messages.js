(() => {
  const STORE = 'vara_dm_v1';
  const read = () => {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; }
    catch { return {}; }
  };
  const write = (v) => localStorage.setItem(STORE, JSON.stringify(v));
  const clean = (s) => (s || '').replace(/^@/, '').trim();
  const room = (a, b) => [clean(a).toLowerCase(), clean(b).toLowerCase()].sort().join('__');

  function getMe() {
    const txt = document.body.textContent || '';
    const m1 = txt.match(/Логин\s*@?([A-Za-z0-9_]+)/);
    if (m1) return m1[1];
    const m2 = txt.match(/Ник:\s*@?([A-Za-z0-9_]+)/);
    if (m2) return m2[1];
    for (const h of document.querySelectorAll('h1, h2, h3')) {
      const t = (h.textContent || '').trim();
      if (/^@?[A-Za-z0-9_]{3,24}$/.test(t)) return clean(t);
    }
    return 'Vrazhesk1y';
  }

  function findPeerNear(el) {
    let cur = el;
    for (let i = 0; i < 4 && cur; i++) {
      const m = (cur.textContent || '').match(/@([A-Za-z0-9_]+)/);
      if (m) return m[1];
      cur = cur.parentElement;
    }
    return getMe() === 'Vrazhesk1y' ? 'Do_doma' : 'Vrazhesk1y';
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
      height: 260px; overflow-y: auto;
      background: #090406; border: 1px solid #3a1620;
      padding: 8px; margin-bottom: 8px;
    }
    .vara-dm-msg { margin-bottom: 6px; }
    .vara-dm-msg.me { text-align: right; }
    .vara-dm-bubble {
      display: inline-block; max-width: 84%;
      padding: 5px 9px; background: #1e0c12;
      border: 1px solid #3a1620; text-align: left;
    }
    .vara-dm-msg.me .vara-dm-bubble { border-color: #b8324a; }
    .vara-dm-meta { font-size: 11px; color: #9e828a; }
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

  let activePeer = 'Vrazhesk1y';
  let netStatus = '...';
  const listEl = modal.querySelector('#vara-dm-list');
  const titleEl = modal.querySelector('#vara-dm-title');
  const inputEl = modal.querySelector('#vara-dm-input');

  function draw() {
    const me = getMe();
    titleEl.textContent = `Чат: @${clean(activePeer)} (${me}) [${netStatus}]`;
    const rows = read()[room(me, activePeer)] || [];
    listEl.innerHTML = '';
    if (!rows.length) {
      listEl.innerHTML = '<div class="vara-dm-meta">Сообщений пока нет</div>';
      return;
    }
    rows.forEach((m) => {
      const wrap = document.createElement('div');
      wrap.className = 'vara-dm-msg' + (clean(m.from) === me ? ' me' : '');
      const b = document.createElement('div');
      b.className = 'vara-dm-bubble';
      b.textContent = m.text;
      const meta = document.createElement('div');
      meta.className = 'vara-dm-meta';
      meta.textContent = `${m.from} · ${m.time}`;
      wrap.append(b, meta);
      listEl.appendChild(wrap);
    });
    listEl.scrollTop = listEl.scrollHeight;
  }

  function openChat(peer) {
    activePeer = clean(peer);
    modal.classList.add('open');
    draw();
  }

  modal.querySelector('#vara-dm-close').onclick = () => modal.classList.remove('open');
  modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };
  modal.querySelector('#vara-dm-form').onsubmit = (e) => {
    e.preventDefault();
    const text = inputEl.value.trim();
    if (!text) return;
    const me = getMe();
    const all = read();
    const key = room(me, activePeer);
    all[key] = all[key] || [];
    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    all[key].push({ from: me, text, time });
    write(all);
    inputEl.value = '';
    draw();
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
          const fallback = getMe() === 'Vrazhesk1y' ? 'Do_doma' : 'Vrazhesk1y';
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
