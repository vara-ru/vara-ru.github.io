(() => {
  function getSes() {
    let c = window.__VARA_SB_CFG;
    if (!c || !c.url) {
      const sc = document.getElementById("vauthFix");
      const m = sc && sc.textContent.match(/var CFG = (\{[^\n]+\});/);
      if (m) { try { c = JSON.parse(m[1]); } catch (_) {} }
    }
    if (!c || !c.url) return null;
    const ref = c.ref || (c.url.match(/https:\/\/([a-z0-9-]+)\./i) || [])[1];
    if (!ref) return null;
    try {
      return JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token") || "null");
    } catch (_) {
      return null;
    }
  }

  function isOwner() {
    const s = getSes();
    if (!s || !s.user) return false;
    const m = s.user.user_metadata || {};
    const mail = String(s.user.email || "").split("@")[0];
    return [m.username, m.login, m.nick, mail]
      .map((x) => String(x || "").replace(/^@/, "").trim().toLowerCase())
      .includes("vrazhesk1y");
  }

  function snapshot() {
    const out = [];
    const scripts = Array.from(document.querySelectorAll('script[src*="vara-"]'))
      .map((s) => (s.getAttribute("src") || "").trim());
    out.push("SCRIPTS: " + scripts.join(", "));

    const ids = ["pb", "fb", "cb", "varaFeedBox", "varaEditBox", "varaEditToggle", "varaDrawer", "varaDrawerBackdrop"];
    out.push("IDS: " + ids.map((id) => {
      const el = document.getElementById(id);
      if (!el) return id + "=NO";
      return id + "=" + el.tagName + "(" + getComputedStyle(el).display + ")";
    }).join(" "));

    const btns = Array.from(document.querySelectorAll("button, a"))
      .filter((el) => /Редактировать|Сохранить|Сообщения|Кланы|Друзья|Лента/.test(el.textContent || ""))
      .slice(0, 14)
      .map((el) => (el.id || el.tagName) + ":" + (el.textContent || "").trim().slice(0, 22));
    out.push("BTNS: " + btns.join(" | "));
    return out.join("\n");
  }

  function mount() {
    if (!document.body || document.getElementById("varaSnapBtn") || !isOwner()) return;
    const b = document.createElement("button");
    b.id = "varaSnapBtn";
    b.type = "button";
    b.textContent = "Снимок";
    b.style.cssText = "position:fixed;right:92px;bottom:10px;z-index:9998;background:#1a0a0f;color:#efe5e8;border:1px solid #6b2434;padding:6px 10px;font:12px/1 system-ui,sans-serif;cursor:pointer;";
    b.onclick = async () => {
      const txt = snapshot();
      try { await navigator.clipboard.writeText(txt); } catch (_) {}
      b.textContent = "Скопировано";
      setTimeout(() => { b.textContent = "Снимок"; }, 1200);
    };
    document.body.appendChild(b);
  }

  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
