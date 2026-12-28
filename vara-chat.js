(() => {

  window.__VARA_KILL_DIM = function () {
    const keep = new Set(["varaTabStage", "varaChatsPage", "varaDiagBtn", "varaDiagBox"]);
    document.querySelectorAll("*").forEach((el) => {
      if (keep.has(el.id)) return;
      const cs = getComputedStyle(el);
      if (cs.position !== "fixed") return;
      const z = parseInt(cs.zIndex, 10) || 0;
      if (z < 100) return;
      if (el.id === "varaDrawer") {
        el.classList.remove("open");
        return;
      }
      el.classList.remove("open", "show", "active");
      el.style.setProperty("display", "none", "important");
      el.style.setProperty("pointer-events", "none", "important");
      el.style.setProperty("opacity", "0", "important");
    });
  };
  const clean = (s) => String(s || "").replace(/^@/, "").trim();
  const roomKey = (a, b) => [clean(a).toLowerCase(), clean(b).toLowerCase()].sort().join("__");

  function cfg() {
    if (window.__VARA_SB_CFG && window.__VARA_SB_CFG.url) return window.__VARA_SB_CFG;
    const sc = document.getElementById("vauthFix");
    const m = sc && sc.textContent.match(/var CFG = (\{[^\n]+\});/);
    if (m) {
      try { return JSON.parse(m[1]); } catch (_) {}
    }
    return null;
  }

  function ses(c) {
    if (!c || !c.url) return null;
    const ref = c.ref || (c.url.match(/https:\/\/([a-z0-9-]+)\./i) || [])[1];
    if (!ref) return null;
    try {
      return JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token") || "null");
    } catch (_) {
      return null;
    }
  }

  function hdr(c, s, extra) {
    const tok = (s && s.access_token) || (c.key.startsWith("eyJ") ? c.key : "");
    const h = Object.assign({ apikey: c.key }, extra || {});
    if (tok) h.Authorization = "Bearer " + tok;
    return h;
  }

  function getMe(s) {
    const meta = (s && s.user && s.user.user_metadata) || {};
    const fromMeta = meta.username || meta.login || meta.nick;
    if (fromMeta) return clean(fromMeta);
    try {
      const cached = JSON.parse(localStorage.getItem("vara_cached_profile_v1") || "null");
      if (cached) {
        const nick = cached.username || cached.login || cached.nick || cached.handle;
        if (nick) return clean(nick);
      }
    } catch (_) {}
    const txt = (document.body && document.body.textContent) || "";
    if (txt.indexOf("vrazhe | vrazhesk1y") !== -1) return "Vrazhesk1y";
    const m = txt.match(/Ник:\s*@?([A-Za-z0-9_]+)/);
    return m ? m[1] : "Vrazhesk1y";
  }

  function findPeerNear(el, me) {
    let cur = el;
    for (let i = 0; i < 4 && cur; i++) {
      const m = (cur.textContent || "").match(/@([A-Za-z0-9_]+)/);
      if (m && m[1].toLowerCase() !== me.toLowerCase()) return m[1];
      cur = cur.parentElement;
    }
    return "";
  }

  function mk(tag, css, text) {
    const el = document.createElement(tag);
    if (css) el.style.cssText = css;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function clearOverlays() {
    const d = document.getElementById("varaDrawer");
    const b = document.getElementById("varaDrawerBackdrop");
    const st = document.getElementById("varaTabStage");
    if (d) { d.classList.remove("open"); d.style.transform = ""; }
    if (b) {
      b.classList.remove("open");
      b.style.setProperty("display", "none", "important");
      b.style.setProperty("pointer-events", "none", "important");
      b.style.setProperty("opacity", "0", "important");
    }
    if (st) st.style.display = "none";
    if (document.body) {
      document.body.classList.remove("drawer-open", "menu-open", "no-scroll");
      document.body.style.overflow = "";
    }
    document.documentElement.style.overflow = "";
    document.querySelectorAll("[class*=backdrop], [id*=Backdrop]").forEach((el) => {
      el.classList.remove("open", "show", "active");
      el.style.setProperty("display", "none", "important");
    });
  }
  let poll = null;
  let activePeer = "";

  function ensurePage() {
    let page = document.getElementById("varaChatsPage");
    if (page) return page;
    page = mk("div", "position:fixed;inset:0;z-index:9100;background:#0c0608;color:#efe5e8;overflow-y:auto;padding:12px;display:none;font:14px/1.4 system-ui,sans-serif;");
    page.id = "varaChatsPage";

    const inner = mk("div", "max-width:920px;margin:0 auto;");
    const bar = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;margin-bottom:12px;background:#14090c;border:1px solid #3a1620;");
    const backBtn = mk("button", "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:5px 10px;cursor:pointer;font:inherit;", "← Мой профиль");
    backBtn.type = "button";
    const title = mk("strong", "color:#ffccd5;font-size:14px;", "Сообщения");
    bar.append(backBtn, title);

    const dialogsBox = mk("div", "display:flex;flex-direction:column;gap:8px;");
    const threadBox = mk("div", "display:none;");
    const msgs = mk("div", "min-height:280px;max-height:60vh;overflow-y:auto;background:#090406;border:1px solid #3a1620;padding:10px;margin-bottom:10px;");
    const form = mk("form", "display:flex;gap:8px;");
    const inp = mk("input", "flex:1;background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:8px 10px;font:inherit;");
    inp.placeholder = "Сообщение...";
    const sendBtn = mk("button", "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:8px 12px;cursor:pointer;font:inherit;", "Отправить");
    sendBtn.type = "submit";
    form.append(inp, sendBtn);
    threadBox.append(msgs, form);
    inner.append(bar, dialogsBox, threadBox);
    page.appendChild(inner);
    document.body.appendChild(page);

    const stopPoll = () => { if (poll) { clearInterval(poll); poll = null; } };
    const closeAll = () => {
      stopPoll();
      activePeer = "";
      page.style.display = "none";
      clearOverlays(); if (window.__VARA_KILL_DIM) window.__VARA_KILL_DIM();
      if (window.__VARA_NAV_RESET) window.__VARA_NAV_RESET();
    };

    async function drawDialogs() {
      const c = cfg();
      const s = ses(c);
      if (!c) return;
      const me = getMe(s);
      const myLow = me.toLowerCase();
      const base = c.url.replace(/\/+$/, "");
      activePeer = "";
      title.textContent = "Сообщения";
      backBtn.textContent = "← Мой профиль";
      backBtn.onclick = closeAll;
      dialogsBox.style.display = "flex";
      threadBox.style.display = "none";
      dialogsBox.textContent = "";
      const r = await fetch(base + "/rest/v1/messages?select=sender,recipient,body,id&order=id.desc&limit=200", {
        headers: hdr(c, s),
        cache: "no-store"
      });
      if (!r.ok) return;
      const rows = await r.json();
      const seen = new Map();
      rows.forEach((m) => {
        const a = clean(m.sender);
        const b = clean(m.recipient);
        const other = a.toLowerCase() === myLow ? b : (b.toLowerCase() === myLow ? a : "");
        if (other && other.toLowerCase() !== myLow && !seen.has(other.toLowerCase())) {
          seen.set(other.toLowerCase(), { nick: other, last: m.body || "" });
        }
      });
      if (!seen.size) {
        dialogsBox.appendChild(mk("div", "color:#9e828a;padding:8px;", "Личных чатов пока нет"));
        return;
      }
      seen.forEach((info) => {
        const card = mk("button", "display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;padding:10px 12px;background:#14090c;border:1px solid #3a1620;color:#efe5e8;cursor:pointer;font:inherit;");
        card.type = "button";
        card.append(mk("strong", "color:#ffccd5;", "@" + info.nick), mk("span", "color:#9e828a;font-size:12px;", info.last));
        card.onclick = () => openThread(info.nick);
        dialogsBox.appendChild(card);
      });
    }

    async function drawThread() {
      if (!activePeer) return;
      const c = cfg();
      const s = ses(c);
      if (!c) return;
      const me = getMe(s);
      const base = c.url.replace(/\/+$/, "");
      const q = base + "/rest/v1/messages?room=eq." + encodeURIComponent(roomKey(me, activePeer)) + "&order=id.asc&limit=200";
      const r = await fetch(q, { headers: hdr(c, s), cache: "no-store" });
      if (!r.ok) return;
      const rows = await r.json();
      msgs.textContent = "";
      if (!rows.length) {
        msgs.appendChild(mk("div", "font-size:12px;color:#9e828a;", "Сообщений пока нет"));
        return;
      }
      rows.forEach((m) => {
        const sender = clean(m.sender);
        const isMe = sender.toLowerCase() === me.toLowerCase();
        const row = mk("div", "margin-bottom:8px;text-align:" + (isMe ? "right" : "left") + ";");
        const bubble = mk("div", "display:inline-block;max-width:84%;padding:6px 10px;background:#1e0c12;text-align:left;word-break:break-word;border:1px solid " + (isMe ? "#b8324a" : "#3a1620") + ";", m.body || "");
        const dt = m.created_at ? new Date(m.created_at) : new Date();
        row.append(bubble, mk("div", "font-size:11px;color:#9e828a;margin-top:2px;", "@" + sender + " · " + dt.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })));
        msgs.appendChild(row);
      });
      msgs.scrollTop = msgs.scrollHeight;
    }

    function openThread(target) {
      const nick = clean(target);
      if (!nick) return;
      stopPoll();
      clearOverlays(); if (window.__VARA_KILL_DIM) window.__VARA_KILL_DIM();
      activePeer = nick;
      title.textContent = "@" + nick;
      backBtn.textContent = "← Чаты";
      backBtn.onclick = () => { stopPoll(); drawDialogs(); };
      dialogsBox.style.display = "none";
      threadBox.style.display = "block";
      page.style.display = "block";
      drawThread();
      poll = setInterval(drawThread, 2500);
    }

    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = inp.value.trim();
      if (!text || !activePeer) return;
      const c = cfg();
      const s = ses(c);
      const me = getMe(s);
      const base = c.url.replace(/\/+$/, "");
      const r = await fetch(base + "/rest/v1/messages", {
        method: "POST",
        headers: hdr(c, s, { "Content-Type": "application/json", Prefer: "return=minimal" }),
        body: JSON.stringify({ room: roomKey(me, activePeer), sender: me, recipient: activePeer, body: text })
      });
      if (!r.ok) return;
      inp.value = "";
      await drawThread();
    };

    window.openVaraChatsList = () => { stopPoll(); clearOverlays(); if (window.__VARA_KILL_DIM) window.__VARA_KILL_DIM(); page.style.display = "block"; drawDialogs(); };
    window.openVaraChat = (target) => openThread(target);
    window.__VARA_CLOSE_CHATS = () => { stopPoll(); activePeer = ""; page.style.display = "none"; };
  }


  function removeDuplicateMessages() {
    document.querySelectorAll("#vdMessages").forEach((el) => {
      if (!el.closest || !el.closest("#varaDrawer")) el.remove();
    });
  }

  function wire() {
    removeDuplicateMessages();
    if (!document.body) return;
    ensurePage();
    const me = getMe(ses(cfg()));
    document.querySelectorAll("button, a").forEach((el) => {
      const t = el.textContent.trim();
      if (t === "Открыть профиль" && !el.dataset.vChatBtn) {
        el.dataset.vChatBtn = "1";
        const target = findPeerNear(el, me);
        if (!target) return;
        const b = mk("button", "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:4px 8px;margin-left:6px;cursor:pointer;", "Написать");
        b.type = "button";
        b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); window.openVaraChat(target); };
        el.insertAdjacentElement("afterend", b);
      }
      if (t === "Люди и друзья" && !el.dataset.vChatNav && el.closest && el.closest("#varaDrawer")) {
        el.dataset.vChatNav = "1";
        const nav = el.cloneNode(true);
        nav.id = "vdMessages";
        nav.textContent = "Сообщения";
        nav.onclick = (e) => { e.preventDefault(); e.stopPropagation(); window.openVaraChatsList(); };
        el.insertAdjacentElement("afterend", nav);
      }
    });
  }

  new MutationObserver(wire).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
