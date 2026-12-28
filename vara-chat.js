(() => {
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
    return me.toLowerCase() === "vrazhesk1y" ? "Do_doma" : "Vrazhesk1y";
  }

  function mk(tag, css, text) {
    const el = document.createElement(tag);
    if (css) el.style.cssText = css;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  let poll = null;
  let peer = "Do_doma";

  function mountModal() {
    if (!document.body || document.getElementById("varaChatModal")) return;
    const modal = mk(
      "div",
      "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.8);display:none;align-items:center;justify-content:center;padding:12px;"
    );
    modal.id = "varaChatModal";

    const box = mk(
      "div",
      "width:100%;max-width:440px;background:#14090c;border:1px solid #6b2434;color:#efe5e8;padding:12px;font:14px/1.4 system-ui,sans-serif;"
    );

    const head = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;");
    const title = mk("strong", "color:#ffccd5;", "Сообщения");
    const closeBtn = mk("button", "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:4px 9px;cursor:pointer;", "×");
    closeBtn.type = "button";
    head.append(title, closeBtn);

    const dialogsBar = mk("div", "display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:6px;");

    const peerRow = mk("form", "display:flex;gap:6px;margin-bottom:8px;");
    const peerInp = mk("input", "flex:1;background:#0d0508;color:#efe5e8;border:1px solid #3a1620;padding:5px 8px;font:inherit;");
    peerInp.placeholder = "Логин собеседника (без @)";
    const peerGo = mk("button", "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:5px 9px;cursor:pointer;", "Открыть");
    peerGo.type = "submit";
    peerRow.append(peerInp, peerGo);

    const list = mk(
      "div",
      "height:240px;overflow-y:auto;background:#090406;border:1px solid #3a1620;padding:8px;margin-bottom:8px;"
    );

    const form = mk("form", "display:flex;gap:6px;");
    const inp = mk("input", "flex:1;background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:6px 8px;font:inherit;");
    inp.placeholder = "Сообщение...";
    const sendBtn = mk("button", "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:6px 10px;cursor:pointer;", "Отправить");
    sendBtn.type = "submit";
    form.append(inp, sendBtn);

    dialogsBar.style.display = "none";
    peerRow.style.display = "none";
    box.append(head, dialogsBar, peerRow, list, form);
    modal.appendChild(box);
    document.body.appendChild(modal);
    async function drawDialogs(c, s, me) {
      const base = c.url.replace(/\/+$/, "");
      const myLow = me.toLowerCase();
      try {
        const q = base + "/rest/v1/messages?select=sender,recipient,id&order=id.desc&limit=200";
        const r = await fetch(q, { headers: hdr(c, s), cache: "no-store" });
        if (!r.ok) return;
        const rows = await r.json();
        const seen = new Map();
        rows.forEach((m) => {
          const a = clean(m.sender);
          const b = clean(m.recipient);
          let other = null;
          if (a.toLowerCase() === myLow && b) other = b;
          else if (b.toLowerCase() === myLow && a) other = a;
          if (other && other.toLowerCase() !== myLow && !seen.has(other.toLowerCase())) {
            seen.set(other.toLowerCase(), other);
          }
        });
        dialogsBar.textContent = "";
        seen.forEach((nick) => {
          const active = nick.toLowerCase() === peer.toLowerCase();
          const chip = mk(
            "button",
            "white-space:nowrap;padding:3px 8px;cursor:pointer;color:#efe5e8;background:" + (active ? "#3a1320" : "#18090e") + ";border:1px solid " + (active ? "#b8324a" : "#3a1620") + ";",
            "@" + nick
          );
          chip.type = "button";
          chip.onclick = () => {
            peer = nick;
            peerInp.value = nick;
            draw();
          };
          dialogsBar.appendChild(chip);
        });
      } catch (_) {}
    }

    async function draw() {
      const c = cfg();
      const s = ses(c);
      if (!c) return;
      const me = getMe(s);
      const rk = roomKey(me, peer);
      const base = c.url.replace(/\/+$/, "");
      drawDialogs(c, s, me);
      try {
        const q = base + "/rest/v1/messages?room=eq." + encodeURIComponent(rk) + "&order=id.asc&limit=200";
        const r = await fetch(q, { headers: hdr(c, s), cache: "no-store" });
        if (!r.ok) {
          title.textContent = "Чат: @" + peer + " [ERR " + r.status + "]";
          list.textContent = await r.text();
          return;
        }
        const rows = await r.json();
        title.textContent = "Чат: @" + peer + " (" + me + ") [" + rows.length + "]";
        list.textContent = "";
        if (!rows.length) {
          list.appendChild(mk("div", "font-size:12px;color:#9e828a;", "Сообщений пока нет"));
          return;
        }
        rows.forEach((m) => {
          const sender = clean(m.sender);
          const isMe = sender.toLowerCase() === me.toLowerCase();
          const row = mk("div", "margin-bottom:6px;text-align:" + (isMe ? "right" : "left") + ";");
          const bubble = mk(
            "div",
            "display:inline-block;max-width:84%;padding:5px 9px;background:#1e0c12;text-align:left;word-break:break-word;border:1px solid " + (isMe ? "#b8324a" : "#3a1620") + ";",
            m.body || ""
          );
          const dt = m.created_at ? new Date(m.created_at) : new Date();
          const meta = mk(
            "div",
            "font-size:11px;color:#9e828a;",
            "@" + sender + " · " + dt.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
          );
          row.append(bubble, meta);
          list.appendChild(row);
        });
        list.scrollTop = list.scrollHeight;
      } catch (err) {
        list.textContent = String(err);
      }
    }
    function close() {
      modal.style.display = "none";
      if (poll) { clearInterval(poll); poll = null; }
    }

    window.openVaraChat = (target, direct = false) => {
      peerRow.style.display = "none";
      dialogsBar.style.display = "none";
      const c = cfg();
      const s = ses(c);
      const me = getMe(s);
      peer = clean(target) || (me.toLowerCase() === "vrazhesk1y" ? "Do_doma" : "Vrazhesk1y");
      peerInp.value = peer;
      modal.style.display = "flex";
      draw();
      if (poll) clearInterval(poll);
      poll = setInterval(draw, 2500);
    };

    peerRow.onsubmit = (e) => {
      e.preventDefault();
      const next = clean(peerInp.value);
      if (!next) return;
      peer = next;
      draw();
    };

    closeBtn.onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };

    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = inp.value.trim();
      if (!text) return;
      const c = cfg();
      const s = ses(c);
      const me = getMe(s);
      const base = c.url.replace(/\/+$/, "");
      const r = await fetch(base + "/rest/v1/messages", {
        method: "POST",
        headers: hdr(c, s, { "Content-Type": "application/json", Prefer: "return=minimal" }),
        body: JSON.stringify({ room: roomKey(me, peer), sender: me, recipient: peer, body: text })
      });
      if (!r.ok) {
        list.textContent = "POST " + r.status + ": " + (await r.text());
        return;
      }
      inp.value = "";
      await draw();
    };
  }

  function wire() {
    if (!document.body) return;
    mountModal();
    const me = getMe(ses(cfg()));
    document.querySelectorAll("button, a").forEach((el) => {
      const t = el.textContent.trim();
      if (t === "Открыть профиль" && !el.dataset.vChatBtn) {
        el.dataset.vChatBtn = "1";
        const target = findPeerNear(el, me);
        const b = mk("button", "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:4px 8px;margin-left:6px;cursor:pointer;", "Написать");
        b.type = "button";
        b.onclick = () => window.openVaraChat(target, true);
        el.insertAdjacentElement("afterend", b);
      }
      if (t === "Люди и друзья" && !el.dataset.vChatNav) {
        el.dataset.vChatNav = "1";
        const nav = el.cloneNode(true);
        nav.textContent = "Сообщения";
        nav.onclick = (e) => {
          e.preventDefault();
          window.openVaraChat(me.toLowerCase() === "vrazhesk1y" ? "Do_doma" : "Vrazhesk1y", false);
        };
        el.insertAdjacentElement("afterend", nav);
      }
    });
  }

  new MutationObserver(wire).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }
})();
