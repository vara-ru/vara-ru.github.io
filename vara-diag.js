(() => {
  const errors = [];
  let lastClick = "";

  function pushErr(msg) {
    const clean = String(msg || "").replace(/\s+/g, " ").trim().slice(0, 90);
    if (!clean) return;
    if (errors[errors.length - 1] !== clean) errors.push(clean);
    if (errors.length > 5) errors.shift();
  }

  window.addEventListener("error", (e) => {
    const t = e && e.target;
    if (t && (t.tagName === "IMG" || t.tagName === "VIDEO")) {
      pushErr("Не грузится " + t.tagName + ": " + String(t.currentSrc || t.src || "пусто").slice(0, 48));
      return;
    }
    if (e && e.message) {
      const f = (e.filename || "").split("/").pop();
      pushErr("JS " + (f ? f + ":" + (e.lineno || 0) + " " : "") + e.message);
    }
  }, true);

  window.addEventListener("unhandledrejection", (e) => {
    if (e && e.reason) pushErr("Promise: " + (e.reason.message || e.reason));
  });

  window.addEventListener("click", (e) => {
    const el = e.target && e.target.closest && e.target.closest("button, a");
    if (el) lastClick = (el.textContent || el.id || "").trim().replace(/\s+/g, " ").slice(0, 26);
  }, true);

  const origFetch = window.fetch.bind(window);
  window.fetch = async (u, init) => {
    const url = typeof u === "string" ? u : (u && u.url) || "";
    try {
      const r = await origFetch(u, init);
      if (!r.ok && url.includes("supabase.co") && !url.includes("diag_probe=1")) {
        const tail = url.split("?")[0].split("/").slice(-2).join("/");
        pushErr("HTTP " + r.status + " на " + tail);
      }
      return r;
    } catch (err) {
      if (url.includes("supabase.co") && !url.includes("diag_probe=1")) {
        pushErr("Нет сети до " + url.split("?")[0].split("/").slice(-2).join("/"));
      }
      throw err;
    }
  };

  function getCfg() {
    if (window.__VARA_SB_CFG && window.__VARA_SB_CFG.url) return window.__VARA_SB_CFG;
    const sc = document.getElementById("vauthFix");
    const m = sc && sc.textContent.match(/var CFG = (\{[^\n]+\});/);
    if (m) {
      try { return JSON.parse(m[1]); } catch (_) {}
    }
    return null;
  }

  function getSes(c) {
    if (!c || !c.url) return null;
    const ref = c.ref || (c.url.match(/https:\/\/([a-z0-9-]+)\./i) || [])[1];
    if (!ref) return null;
    try {
      return JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token") || "null");
    } catch (_) {
      return null;
    }
  }

  function isAdmin(ses) {
    const meta = (ses && ses.user && ses.user.user_metadata) || {};
    const mail = (ses && ses.user && ses.user.email) || "";
    const who = [meta.username, meta.login, meta.nick, mail].join(" ").toLowerCase();
    if (who.indexOf("vrazhesk1y") !== -1 || who.indexOf("vrazhe") !== -1) return true;
    return !!(document.body && document.body.textContent.indexOf("vrazhe | vrazhesk1y") !== -1);
  }

  function hdr(c, s, extra) {
    const tok = (s && s.access_token) || (c.key.startsWith("eyJ") ? c.key : "");
    const h = Object.assign({ apikey: c.key }, extra || {});
    if (tok) h.Authorization = "Bearer " + tok;
    return h;
  }

  function storageKb() {
    let bytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const v = localStorage.getItem(k) || "";
        bytes += (k.length + v.length) * 2;
      }
    } catch (_) {
      return -1;
    }
    return Math.round(bytes / 1024);
  }

  function mk(tag, css, text) {
    const el = document.createElement(tag);
    if (css) el.style.cssText = css;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  async function runAudit() {
    const items = [];
    const problems = [];
    const add = (name, ok, val, hint) => {
      items.push([name, ok, val]);
      if (!ok && hint) problems.push(hint);
    };

    const cfg = getCfg();
    const ses = getSes(cfg);
    add("Интернет", navigator.onLine, navigator.onLine ? "онлайн" : "офлайн", "Нет интернета на устройстве");
    add("Конфиг Supabase", !!(cfg && cfg.url && cfg.key), cfg ? "ok" : "нет", "Не найден URL или ключ Supabase в index.html");

    const exp = ses && ses.expires_at ? ses.expires_at * 1000 : 0;
    const sesOk = !!(ses && ses.user && ses.user.id && (!exp || exp > Date.now()));
    const sesTxt = !ses ? "вышел" : (exp && exp <= Date.now() ? "истёк" : "ok");
    add("Сессия", sesOk, sesTxt, sesTxt === "истёк" ? "Токен входа устарел — выйди и зайди заново" : "Нет входа в аккаунт");

    const kb = storageKb();
    add("Память сайта", kb >= 0 && kb < 4000, kb >= 0 ? kb + " КБ" : "блок", "localStorage почти заполнен (" + kb + " КБ) — почисти данные сайта");

    const hasMedia = !!document.querySelector('script[src*="vara-media.js"]');
    const hasChat = !!document.querySelector('script[src*="vara-chat.js"]');
    const hasLive = !!document.querySelector('script[src*="vara-live.js"]');
    add("Скрипты VARA", hasMedia && hasChat && hasLive, [hasMedia ? "media" : "-", hasChat ? "chat" : "-", hasLive ? "live" : "-"].join("/"), "Не подключён один из модулей vara-*.js");

    const brokenImgs = Array.from(document.querySelectorAll("img")).filter((im) => {
      const s = im.getAttribute("src") || "";
      return s && im.complete && im.naturalWidth === 0;
    }).length;
    add("Картинки на экране", brokenImgs === 0, brokenImgs ? "битых: " + brokenImgs : "ok", "На странице " + brokenImgs + " битых картинок (проверь ссылки или бакет)");

    const bannerEl = document.getElementById("top-banner");
    const hasBanner = !!(bannerEl && getComputedStyle(bannerEl).backgroundImage !== "none");
    add("Баннер", hasBanner, hasBanner ? "ok" : "пусто", "Не задан или не загрузился фон #top-banner");

    if (cfg && cfg.url && cfg.key) {
      const base = cfg.url.replace(/\/+$/, "");
      const h = hdr(cfg, ses);
      const pingTable = async (name, hint) => {
        try {
          const r = await origFetch(base + "/rest/v1/" + name + "?select=*&limit=1", { headers: h, cache: "no-store" });
          if (r.ok) {
            add("Таблица " + name, true, "200", "");
            return;
          }
          const raw = await r.text();
          let num = "199";
          if (raw.includes("PGRST100")) num = "101";
          else if (raw.includes("42703") || raw.includes("42P01") || raw.includes("PGRST204") || raw.includes("PGRST205")) num = "102";
          else if (r.status === 401) num = "103";
          else if (r.status === 403 || raw.includes("42501")) num = "104";
          const tag = "#" + num + " (" + r.status + ")";
          add("Таблица " + name, false, tag, hint + ": " + tag);
        } catch (_) {
          add("Таблица " + name, false, "#105", hint + ": #105");
        }
      };
      await pingTable("profiles", "Профили");
      await pingTable("messages", "Чаты");

      try {
        const ar = await origFetch(base + "/storage/v1/object/list/avatars?diag_probe=1", {
          method: "POST",
          headers: Object.assign({ "Content-Type": "application/json" }, h),
          body: JSON.stringify({ prefix: "", limit: 1 })
        });
        add("Бакет avatars", ar.ok, String(ar.status), "Хранилище аватарок/баннеров ответило " + ar.status);
      } catch (_) {
        add("Бакет avatars", false, "NET", "Нет связи со Storage (avatars)");
      }
    }

    const nav = window.__VARA_NAV_STATE;
    const navItems = (nav && Array.isArray(nav.items)) ? nav.items : [];
    const missingTabs = navItems.filter((x) => !x.hasSection).map((x) => x.label);
    const openTabs = navItems.filter((x) => x.visible).map((x) => x.label);
    const navOk = navItems.length > 0 && missingTabs.length === 0 && openTabs.length <= 1;
    let navDetail = "ok";
    let navHint = "";
    if (!navItems.length) {
      navDetail = "#106 (нет меню)";
      navHint = "Навигация: #106 кнопки меню не найдены";
    } else if (missingTabs.length) {
      navDetail = "#106 (" + missingTabs.join(", ") + ")";
      navHint = "Навигация: #106 нет блока для " + missingTabs.join(", ");
    } else if (openTabs.length > 1) {
      navDetail = "#106 (открыто " + openTabs.length + ")";
      navHint = "Навигация: #106 открыты сразу " + openTabs.join(" + ");
    }
    add("Навигация", navOk, navDetail, navHint);
    add("Ошибки (последние)", errors.length === 0, String(errors.length), errors.length ? "Последний сбой: " + errors[errors.length - 1] : "");
    return { items, problems };
  }

  function mount() {
    if (!document.body || document.getElementById("varaDiagBtn")) return;
    if (!isAdmin(getSes(getCfg()))) return;

    const btn = mk("button", "position:fixed;right:10px;bottom:10px;z-index:9998;background:#1a0a0f;color:#efe5e8;border:1px solid #6b2434;padding:6px 10px;font:12px/1 system-ui,sans-serif;cursor:pointer;", "● Статус");
    btn.id = "varaDiagBtn";
    btn.type = "button";

    const box = mk("div", "position:fixed;right:10px;bottom:42px;z-index:9998;width:300px;max-height:70vh;overflow-y:auto;background:#12070b;color:#efe5e8;border:1px solid #6b2434;padding:10px;font:12px/1.4 system-ui,sans-serif;display:none;");
    box.id = "varaDiagBox";

    const head = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;");
    head.appendChild(mk("strong", "color:#ff9aa8;", "VARA :: Проверка"));
    const btns = mk("div", "display:flex;gap:4px;");
    const scanBtn = mk("button", "background:#230d14;color:#efe5e8;border:1px solid #6b2434;padding:2px 6px;font:11px system-ui,sans-serif;cursor:pointer;", "Проверить");
    const copyBtn = mk("button", "background:#230d14;color:#efe5e8;border:1px solid #6b2434;padding:2px 6px;font:11px system-ui,sans-serif;cursor:pointer;", "Копировать");
    scanBtn.type = "button";
    copyBtn.type = "button";
    const fixBtn = mk("button", "background:#230d14;color:#efe5e8;border:1px solid #6b2434;padding:2px 6px;font:11px system-ui,sans-serif;cursor:pointer;", "Фикс");
    fixBtn.type = "button";
    fixBtn.onclick = async () => {
      errors.length = 0;
      const c = getCfg();
      if (c && !window.sb && window.supabase && window.supabase.createClient) {
        try { window.sb = window.supabase.createClient(c.url, c.key); } catch (_) {}
      }
      if (window.sb && window.sb.auth && window.sb.auth.refreshSession) {
        try { await window.sb.auth.refreshSession(); } catch (_) {}
      }
      if (storageKb() > 3000) {
        ["vara_ava_memo_v1", "vara_cached_profile_v1", "vara_dm_v1", "vara_dm_v2"].forEach((k) => {
          try { localStorage.removeItem(k); } catch (_) {}
        });
      }
      document.querySelectorAll("img").forEach((im) => {
        const s = im.getAttribute("src") || "";
        if (s && im.complete && im.naturalWidth === 0 && !s.startsWith("data:")) {
          im.src = s.split("?")[0] + "?t=" + Date.now();
        }
      });
      if (window.__VARA_NAV_RESET) window.__VARA_NAV_RESET();
      await refresh();
    };
    btns.append(fixBtn, scanBtn, copyBtn);
    head.appendChild(btns);

    const verdict = mk("div", "padding:6px 8px;margin-bottom:6px;background:#1c0b11;border:1px solid #3a1620;font-size:11px;");
    const list = mk("div");
    box.append(head, verdict, list);
    document.body.append(btn, box);

    let report = "";

    async function refresh() {
      verdict.textContent = "Проверяю сайт с нуля...";
      list.textContent = "";
      const res = await runAudit();
      verdict.textContent = res.problems.length ? "Найдено проблем: " + res.problems.length + "\n- " + res.problems.join("\n- ") : "Проблем не найдено — все узлы в норме.";
      verdict.style.whiteSpace = "pre-wrap";
      verdict.style.color = res.problems.length ? "#ff9aa8" : "#7ce8a6";

      const lines = [];
      if (res.problems.length) lines.push("ПРОБЛЕМЫ: " + res.problems.join(" | "));
      if (lastClick) lines.push("Клик: " + lastClick);
      const broken = res.items.filter((x) => !x[1]);
      broken.forEach(([name, , val]) => {
        const row = mk("div", "display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px solid #240e15;");
        const left = mk("span");
        left.append(mk("span", "margin-right:6px;color:#ff5c77;", "●"), document.createTextNode(name));
        row.append(left, mk("span", "color:#9e828a;", val));
        list.appendChild(row);
        lines.push("ERR " + name + ": " + val);
      });
      if (!broken.length && !errors.length) {
        lines.length = 0;
        lines.push("OK: всё работает");
      }
      errors.forEach((e) => lines.push("LOG: " + e));
      report = lines.join("\n");
    }

    scanBtn.onclick = refresh;
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(report);
        copyBtn.textContent = "Скопировано";
        setTimeout(() => { copyBtn.textContent = "Копировать"; }, 1200);
      } catch (_) {}
    };
    btn.onclick = () => {
      const open = box.style.display === "none";
      box.style.display = open ? "block" : "none";
      if (open) refresh();
    };
  }

  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
