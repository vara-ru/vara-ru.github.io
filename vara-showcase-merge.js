(function () {
  if (window.__varaShowcaseTimer) {
    clearInterval(window.__varaShowcaseTimer);
  }

  const profileMediaCache = {};
  const loadingUsers = {};

  function injectShowcaseCss() {
    if (!document.head || document.getElementById("varaShowcaseCleanCss")) return;
    const st = document.createElement("style");
    st.id = "varaShowcaseCleanCss";
    st.textContent = "#vUserShowcaseBox { display: none !important; }";
    document.head.appendChild(st);
  }

  function getOpenedNick() {
    const heroNick = document.querySelector("#varaRetroCard .v-user-hero div");
    if (heroNick && heroNick.textContent.trim()) {
      return heroNick.textContent.trim();
    }
    const h3 = document.querySelector("#varaRetroCard .vr-right h3");
    if (h3 && h3.textContent.trim()) {
      return h3.textContent.trim();
    }
    return "";
  }

  function isOwnerProfileOpen() {
    const nick = getOpenedNick();
    return /^(vrazhesk1y|vrazheskiy)$/i.test(nick);
  }

  function safeMediaUrl(raw) {
    const val = String(raw || "").trim();
    if (!val) return "";
    if (/^(https?:\/\/|data:image\/|data:video\/|blob:|\/|\.\/)/i.test(val)) {
      return val;
    }
    return "";
  }

  function getSupabaseClient() {
    if (window.sb && typeof window.sb.from === "function") return window.sb;
    const keys = Object.keys(window);
    for (let i = 0; i < keys.length; i += 1) {
      try {
        const v = window[keys[i]];
        if (v && typeof v.from === "function" && v.auth && typeof v.auth.getUser === "function") {
          return v;
        }
      } catch (err) {
        // пропускаем защищённые свойства window
      }
    }
    return null;
  }

  function extractItemsFromRow(row) {
    const out = [];
    if (!row) return out;
    Object.keys(row).forEach(function (k) {
      if (!/showcase|gallery|media|photo|video|vitrina/i.test(k)) return;
      const val = row[k];
      if (!val) return;
      let list = [];
      if (Array.isArray(val)) {
        list = val;
      } else if (typeof val === "string" && val.trim().startsWith("[")) {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) list = parsed;
        } catch (err) {
          list = [val];
        }
      } else if (typeof val === "string" && val.trim().startsWith("data:")) {
        list = [val.trim()];
      } else {
        list = String(val).split(/[\n,;]+/);
      }

      list.forEach(function (entry) {
        const raw = typeof entry === "string" ? entry : (entry && entry.url);
        const url = safeMediaUrl(raw);
        if (!url || out.some(function (m) { return m.url === url; })) return;
        const isVideo =
          /video/i.test(k) ||
          /^data:video\//i.test(url) ||
          /\.(mp4|webm|mov)(\?|$)/i.test(url);
        out.push({ url: url, isVideo: isVideo });
      });
    });
    return out;
  }

  async function fetchMediaForNick(nick) {
    const key = nick.toLowerCase();
    if (loadingUsers[key]) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    loadingUsers[key] = true;
    try {
      const res = await sb.from("profiles").select("*").ilike("username", nick).limit(1);
      const row = res && res.data && res.data[0];
      profileMediaCache[key] = extractItemsFromRow(row);
    } catch (err) {
      // повторим при следующем открытии
    } finally {
      loadingUsers[key] = false;
    }
  }

  function collectMedia(nick) {
    const items = [];
    const oldBox = document.getElementById("vUserShowcaseBox");
    if (oldBox) {
      oldBox.querySelectorAll("a[href], img[src], video[src]").forEach(function (el) {
        const url = safeMediaUrl(el.getAttribute("href") || el.getAttribute("src") || "");
        if (!url || items.some(function (m) { return m.url === url; })) return;
        const isVideo =
          el.tagName === "VIDEO" ||
          /^data:video\//i.test(url) ||
          /\.(mp4|webm|mov)(\?|$)/i.test(url);
        items.push({ url: url, isVideo: isVideo });
      });
    }
    if (items.length > 0) return items;

    const key = nick.toLowerCase();
    if (key in profileMediaCache) {
      return profileMediaCache[key];
    }
    fetchMediaForNick(nick);
    return [];
  }

  function detectActiveTab(tabsEl) {
    const active = tabsEl.querySelector("button.active");
    const txt = active ? (active.textContent || "").trim() : "";
    return /^Видео/i.test(txt) ? "video" : "photo";
  }

  function syncShowcase() {
    injectShowcaseCss();

    const newBox = document.getElementById("vCardShowcase");
    if (isOwnerProfileOpen()) {
      if (newBox) newBox.style.setProperty("display", "none", "important");
      return;
    }

    if (newBox) {
      newBox.style.removeProperty("display");
    }

    const nick = getOpenedNick();
    if (!nick || !newBox) return;

    const items = collectMedia(nick);
    const photos = items.filter(function (m) { return !m.isVideo; });
    const videos = items.filter(function (m) { return m.isVideo; });

    const tabsEl = newBox.querySelector(".v-sc-tabs");
    if (tabsEl) {
      tabsEl.querySelectorAll("button").forEach(function (btn) {
        const t = (btn.textContent || "").trim();
        if (/^Фото\s*\(\d+\)$/.test(t)) btn.textContent = "Фото (" + photos.length + ")";
        if (/^Видео\s*\(\d+\)$/.test(t)) btn.textContent = "Видео (" + videos.length + ")";
      });
    }

    const kind = tabsEl ? detectActiveTab(tabsEl) : "photo";
    const visible = kind === "video" ? videos : photos;
    if (visible.length === 0) return;

    let grid = newBox.querySelector(".v-sc-grid");
    if (!grid) {
      grid = document.createElement("div");
      grid.className = "v-sc-grid";
      newBox.appendChild(grid);
    }

    const sig = nick.toLowerCase() + ":" + kind + ":" + visible.map(function (m) { return m.url; }).join("|");
    if (grid.dataset.varaSig === sig && grid.querySelector("img, video")) {
      return;
    }

    grid.dataset.varaSig = sig;
    grid.innerHTML = "";

    visible.forEach(function (item) {
      const a = document.createElement("a");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener";
      if (item.isVideo) {
        const v = document.createElement("video");
        v.src = item.url;
        v.controls = true;
        v.playsInline = true;
        a.appendChild(v);
      } else {
        const img = document.createElement("img");
        img.src = item.url;
        img.alt = "photo";
        a.appendChild(img);
      }
      grid.appendChild(a);
    });
  }

  injectShowcaseCss();
  window.__varaShowcaseTimer = setInterval(syncShowcase, 400);
})();
