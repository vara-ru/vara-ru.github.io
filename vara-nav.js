(function () {
  function trimHeavyStorage() {
    try {
      const keep = ["vara_active_build", "vara_avatar_url", "avatar_url"];
      Object.keys(localStorage).forEach(function (key) {
        if (keep.indexOf(key) !== -1) return;
        const val = localStorage.getItem(key) || "";
        if (val.length > 200000) localStorage.removeItem(key);
      });
    } catch (err) {}
  }

  function cfg() {
    if (window.__VARA_SB_CFG && window.__VARA_SB_CFG.url) return window.__VARA_SB_CFG;
    const sc = document.getElementById("vauthFix");
    const m = sc && sc.textContent.match(/var CFG = (\{[^\n]+\});/);
    if (m) { try { return JSON.parse(m[1]); } catch (_) {} }
    return null;
  }
  function ses(c) {
    if (!c || !c.url) return null;
    const ref = c.ref || (c.url.match(/https:\/\/([a-z0-9-]+)\./i) || [])[1];
    if (!ref) return null;
    try { return JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token") || "null"); }
    catch (_) { return null; }
  }
  function hdr(c, s, extra) {
    const tok = (s && s.access_token) || (c.key && c.key.startsWith("eyJ") ? c.key : "");
    const h = Object.assign({ apikey: c.key }, extra || {});
    if (tok) h.Authorization = "Bearer " + tok;
    return h;
  }

  const ITEMS = [
    ["vdMyProf", "Мой профиль", "profile"],
    ["vdFeed", "Лента новостей", "feed"],
    ["vdFriends", "Люди и друзья", "friends"],
    ["vdClans", "Кланы", "clans"],
    ["vdMessages", "Сообщения", "messages"],
    ["vdEdit", "Редактировать профиль", "edit"],
    ["vdLogout", "Выйти", "logout"]
  ];

  function injectCss() {
    if (document.getElementById("varaNavCssV2")) return;
    const st = document.createElement("style");
    st.id = "varaNavCssV2";
    st.textContent = [
      "#varaBackdrop{display:none;position:fixed;inset:0;z-index:950;background:rgba(0,0,0,.62)}",
      "#varaBackdrop.open{display:block}",
      "#varaDrawer{position:fixed;top:0;left:0;bottom:0;z-index:960;width:290px;max-width:84vw;padding:16px;background:#140608;border-right:1px solid #591d1d;transform:translateX(-105%);transition:transform .2s ease;display:flex;flex-direction:column;gap:10px;overflow-y:auto}",
      "#varaDrawer.open{transform:translateX(0)}",
      "#varaDrawer button{width:100%!important;min-height:48px!important;padding:12px 14px!important;text-align:left!important;font-size:16px!important;border:1px solid #4a1c1c!important;background:#220a0e!important;color:#f5e6e6!important;border-radius:6px!important}",
      "#varaDrawerHead{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}",
      "#varaDrawerClose{width:auto!important;min-width:46px!important;min-height:46px!important;text-align:center!important}",
      "#varaFeedBox{display:none;max-width:1040px;margin:12px auto;padding:14px;border:1px solid #4a1c1c;background:#140608;border-radius:6px}",
      ".vf-item{padding:12px;margin-bottom:10px;border:1px solid #3a1616;background:#1b080b;border-radius:6px}",
      ".vf-meta{font-size:14px;color:#c99696;margin-bottom:6px}",
      ".vf-text{font-size:17px;color:#f7e8e8;white-space:pre-wrap;word-break:break-word}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureTopBar() {
    if (!document.body) return;
    let top = document.getElementById("varaTopBar");
    if (!top) {
      top = document.createElement("div");
      top.id = "varaTopBar";
      top.innerHTML = '<button type="button" id="varaMenuBtn">☰ Меню</button><span id="varaBrandTitle">VARA</span>';
      document.body.prepend(top);
    }
  }

  function authed() {
    return !!ses(cfg());
  }

  function syncMenu() {
    const btn = document.getElementById("varaMenuBtn");
    if (!authed()) {
      if (btn) btn.style.setProperty("display", "none", "important");
      setMenu(false);
    } else if (btn) {
      btn.style.setProperty("display", "block", "important");
    }
  }

  function ensureDrawer() {
    if (!document.body) return;
    let drawer = document.getElementById("varaDrawer");
    let backdrop = document.getElementById("varaBackdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "varaBackdrop";
      document.body.appendChild(backdrop);
    }
    if (!drawer) {
      drawer = document.createElement("aside");
      drawer.id = "varaDrawer";
      document.body.appendChild(drawer);
    }
    if (!drawer.querySelector("#vdFeed")) {
      drawer.textContent = "";
      const head = document.createElement("div");
      head.id = "varaDrawerHead";
      head.innerHTML = "<strong>Навигация</strong>";
      const close = document.createElement("button");
      close.id = "varaDrawerClose";
      close.type = "button";
      close.textContent = "✕";
      head.appendChild(close);
      drawer.appendChild(head);
      ITEMS.forEach(function (it) {
        const b = document.createElement("button");
        b.id = it[0];
        b.type = "button";
        b.textContent = it[1];
        b.dataset.tab = it[2];
        drawer.appendChild(b);
      });
    }
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
  }

  function setMenu(v) {
    const d = document.getElementById("varaDrawer");
    const b = document.getElementById("varaBackdrop");
    if (d) d.classList.toggle("open", v);
    if (b) b.classList.toggle("open", v);
  }

  function show(id, on, how) {
    const el = document.getElementById(id);
    if (el) el.style.setProperty("display", on ? (how || "block") : "none", "important");
  }

  async function loadFeed() {
    const list = document.getElementById("varaFeedList");
    if (!list) return;
    if (list.dataset.loaded === "1" && list.children.length) return;
    list.textContent = "Загрузка...";
    const c = cfg(); const s = ses(c);
    if (!c) { list.textContent = "Нет конфига Supabase"; return; }
    const base = c.url.replace(/\/+$/, "");
    let rows = null;
    const tables = ["posts", "wall_posts", "wall"];
    for (let i = 0; i < tables.length; i++) {
      try {
        const r = await fetch(base + "/rest/v1/" + tables[i] + "?select=*&order=created_at.desc&limit=30", { headers: hdr(c, s), cache: "no-store" });
        if (r.ok) {
          const d = await r.json();
          if (Array.isArray(d)) { rows = d; break; }
        }
      } catch (_) {}
    }
    if (!rows || !rows.length) { list.textContent = "Пока записей нет."; list.dataset.loaded = "1"; return; }
    const names = new Map();
    try {
      const r = await fetch(base + "/rest/v1/profiles?select=id,username", { headers: hdr(c, s), cache: "no-store" });
      if (r.ok) (await r.json()).forEach(function (p) { names.set(p.id, p.username); });
    } catch (_) {}
    list.textContent = "";
    rows.forEach(function (r) {
      const item = document.createElement("div");
      item.className = "vf-item";
      const authorId = r.author_id || r.user_id || r.profile_id || r.owner_id;
      const author = names.get(authorId) || "пользователь";
      const meta = document.createElement("div");
      meta.className = "vf-meta";
      meta.textContent = "@" + author + (r.created_at ? " · " + new Date(r.created_at).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
      const text = document.createElement("div");
      text.className = "vf-text";
      text.textContent = r.body || r.text || r.content || "";
      item.appendChild(meta);
      item.appendChild(text);
      list.appendChild(item);
    });
    list.dataset.loaded = "1";
  }

  function switchTab(tab) {
    setMenu(false);
    if (tab === "messages") {
      show("pb", false); show("varaFeedBox", false); show("fb", false); show("cb", false);
      const e = document.getElementById("vEditBox"); if (e) { e.classList.remove("open"); show("vEditBox", false, "flex"); }
      if (window.openVaraChatsList) window.openVaraChatsList();
      return;
    }
    if (window.__VARA_CLOSE_CHATS) window.__VARA_CLOSE_CHATS();
    const isProfile = (tab === "profile" || tab === "edit");
    show("pb", isProfile);
    show("varaFeedBox", tab === "feed");
    show("fb", tab === "friends");
    show("cb", tab === "clans");
    const eb = document.getElementById("vEditBox");
    if (eb) {
      if (tab === "edit") eb.classList.add("open"); else eb.classList.remove("open");
      show("vEditBox", tab === "edit", "flex");
    }
    if (tab === "feed") loadFeed();
  }

  function tidyButtons() {
    document.querySelectorAll("button").forEach(function (b) {
      const t = (b.textContent || "").trim().toLowerCase();
      const id = b.id || "";
      if (t === "изменить" && !b.closest("#varaDrawer") && !b.closest("#varaTopBar")) {
        b.style.setProperty("display", "none", "important");
      }
    });
    ["Профиль", "Люди и друзья", "Кланы", "Выйти"].forEach(function (txt) {
      document.querySelectorAll("button").forEach(function (b) {
        if (b.closest("#varaDrawer") || b.closest("#varaTopBar")) return;
        if ((b.textContent || "").trim().toLowerCase() === txt.toLowerCase()) {
          b.style.setProperty("display", "none", "important");
        }
      });
    });
  }

  function wire() {
    document.addEventListener("click", function (e) {
      if (e.target.closest("#varaMenuBtn")) {
        const d = document.getElementById("varaDrawer");
        setMenu(!(d && d.classList.contains("open")));
        return;
      }
      if (e.target.closest("#varaDrawerClose") || e.target.closest("#varaBackdrop")) {
        setMenu(false);
        return;
      }
      const item = e.target.closest("#varaDrawer button[data-tab]");
      if (item) {
        const tab = item.dataset.tab;
        if (tab === "logout") {
          setMenu(false);
          const c = cfg();
          const s = ses(c);
          if (c) {
            try {
              fetch(c.url.replace(/\/+$/, "") + "/auth/v1/logout", { method: "POST", headers: hdr(c, s), cache: "no-store" });
            } catch (_) {}
          }
          try {
            const ref = c && (c.ref || (c.url.match(/https:\/\/([a-z0-9-]+)\./i) || [])[1]);
            if (ref) localStorage.removeItem("sb-" + ref + "-auth-token");
            ["vara_cached_profile_v1", "vara_avatar_url", "avatar_url"].forEach(function (k) { localStorage.removeItem(k); });
          } catch (_) {}
          location.reload();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        switchTab(tab);
        return;
      }
    }, true);
  }

  function start() {
    trimHeavyStorage();
    injectCss();
    ensureTopBar();
    ensureDrawer();
    syncMenu();
    setInterval(syncMenu, 500);
    wire();
    tidyButtons();
    new MutationObserver(tidyButtons).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  window.switchVaraSection = switchTab;
})();
