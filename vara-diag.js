(() => {
  const ADMINS = ["vrazhesk1y"];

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
    var meta = (ses && ses.user && ses.user.user_metadata) || {};
    var mail = (ses && ses.user && ses.user.email) || "";
    var who = [meta.username, meta.login, meta.nick, mail].join(" ").toLowerCase();
    if (who.indexOf("vrazhesk1y") !== -1 || who.indexOf("vrazhe") !== -1) return true;
    var h = document.querySelector("h1, h2");
    if (h && h.textContent.toLowerCase().indexOf("vrazhesk1y") !== -1) return true;
    return (document.body && document.body.textContent.indexOf("vrazhe | vrazhesk1y") !== -1);
  }

  function hdr(c, s) {
    const tok = (s && s.access_token) || (c.key.startsWith("eyJ") ? c.key : "");
    const h = { apikey: c.key };
    if (tok) h.Authorization = "Bearer " + tok;
    return h;
  }

  async function ping(url, headers) {
    try {
      const r = await fetch(url, { headers, cache: "no-store" });
      return { ok: r.ok, code: r.status };
    } catch (_) {
      return { ok: false, code: "NET" };
    }
  }

  const errors = [];
  window.addEventListener("error", (e) => {
    const t = e && e.target;
    if (t && (t.tagName === "IMG" || t.tagName === "VIDEO")) {
      errors.push("MEDIA " + t.tagName + " " + String(t.currentSrc || t.src || "").slice(0, 48));
    }
  }, true);
  let lastClick = "";
  window.addEventListener("click", (e) => {
    const el = e.target && e.target.closest && e.target.closest("button, a");
    if (el) lastClick = (el.id || el.textContent || "").trim().slice(0, 28);
  }, true);
  const _origFetch = window.fetch.bind(window);
  window.fetch = async (u, init) => {
    try {
      const r = await _origFetch(u, init);
      if (!r.ok && String(u).includes("supabase.co")) {
        errors.push("HTTP " + r.status + " " + String(u).split("?")[0].split("/").slice(-2).join("/"));
      }
      return r;
    } catch (err) {
      errors.push("NET " + String(u).split("?")[0].split("/").slice(-2).join("/"));
      throw err;
    }
  };
  window.addEventListener("error", (e) => {
    if (e && e.message) errors.push(((e.filename || "").split("/").pop() + ":" + (e.lineno || 0) + " " + e.message).slice(0, 90));
  });
  window.addEventListener("unhandledrejection", (e) => {
    if (e && e.reason) errors.push(String(e.reason.message || e.reason).slice(0, 70));
  });

  function mk(tag, css, text) {
    const el = document.createElement(tag);
    if (css) el.style.cssText = css;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function mount() {
    if (!document.body) return;
    if (!document.body || document.getElementById("varaDiagBtn")) return;
    const c = getCfg();
    const s = getSes(c);
    if (!isAdmin(s)) return;

    const btn = mk(
      "button",
      "position:fixed;right:10px;bottom:10px;z-index:9998;background:#1a0a0f;color:#efe5e8;border:1px solid #6b2434;padding:6px 10px;font:12px/1 system-ui,sans-serif;cursor:pointer;",
      "● Статус"
    );
    btn.id = "varaDiagBtn";
    btn.type = "button";

    const box = mk(
      "div",
      "position:fixed;right:10px;bottom:42px;z-index:9998;width:270px;background:#12070b;color:#efe5e8;border:1px solid #6b2434;padding:10px;font:12px/1.45 system-ui,sans-serif;display:none;"
    );
    box.id = "varaDiagBox";

    const head = mk("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;");
    head.appendChild(mk("strong", "color:#ff9aa8;", "VARA :: Состояние"));
    const copyBtn = mk(
      "button",
      "background:#230d14;color:#efe5e8;border:1px solid #6b2434;padding:2px 6px;font:11px system-ui,sans-serif;cursor:pointer;",
      "Копировать"
    );
    copyBtn.type = "button";
    head.appendChild(copyBtn);

    const list = mk("div");
    box.append(head, list);
    document.body.append(btn, box);

    let lastReport = "";

    async function refresh() {
      const cfg = getCfg();
      const ses = getSes(cfg);
      const base = cfg ? cfg.url.replace(/\/+$/, "") : "";
      const h = cfg ? hdr(cfg, ses) : {};

      const checks = [
        ["Конфиг Supabase", !!(cfg && cfg.url && cfg.key), cfg ? "ok" : "нет"],
        ["Сессия юзера", !!(ses && ses.user && ses.user.id), ses ? "ok" : "вышел"],
        ["Модуль аватарок", !!document.querySelector('script[src*="vara-media.js"]'), "vara-media"],
        ["Модуль чатов", !!document.querySelector('script[src*="vara-chat.js"]'), "vara-chat"],
        ["Баннер", !!(document.getElementById("top-banner") && getComputedStyle(document.getElementById("top-banner")).backgroundImage !== "none"), lastClick || "фон"],
        ["Ошибки JS", errors.length === 0, errors.length ? errors[errors.length - 1] : "0"]
      ];

      if (base) {
        const pProf = await ping(base + "/rest/v1/profiles?select=id&limit=1", h);
        const pMsg = await ping(base + "/rest/v1/messages?select=id&limit=1", h);
        let pAva = { ok: false, code: "NET" }; try { const ar = await fetch(base + "/storage/v1/object/list/avatars", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, h), body: JSON.stringify({ prefix: "", limit: 1 }) }); pAva = { ok: ar.ok, code: ar.status }; } catch (_) {}
        checks.push(["Таблица profiles", pProf.ok, String(pProf.code)]);
        checks.push(["Таблица messages", pMsg.ok, String(pMsg.code)]);
        checks.push(["Бакет avatars", pAva.ok, String(pAva.code)]);
      }

      list.textContent = "";
      const lines = [];
      checks.forEach(([name, ok, detail]) => {
        const row = mk("div", "display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px solid #240e15;");
        const left = mk("span");
        const dot = mk("span", "margin-right:6px;color:" + (ok ? "#3ddc84" : "#ff5c77") + ";", "●");
        left.append(dot, document.createTextNode(name));
        const right = mk("span", "color:#9e828a;", detail);
        row.append(left, right);
        list.appendChild(row);
        lines.push((ok ? "OK " : "ERR ") + name + ": " + detail);
      });
      lastReport = lines.join("\n");
    }

    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(lastReport);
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
