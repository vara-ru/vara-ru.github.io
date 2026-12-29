(function () {
  if (window.__varaShowcaseTimer) {
    clearInterval(window.__varaShowcaseTimer);
  }
  if (window.__varaShowcaseObserver) {
    window.__varaShowcaseObserver.disconnect();
  }

  const STORAGE_KEY = "vara_showcase_cache_v1";
  let cache = {};
  try {
    cache = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
  } catch (err) {
    cache = {};
  }
  window.__varaOpenedShowcase = cache;

  const inFlight = {};
  let busy = false;

  function saveCache() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    } catch (err) {
      // игнорируем переполнение localStorage
    }
  }

  function injectCss() {
    if (!document.head || document.getElementById("varaShowcaseCleanCss")) return;
    const st = document.createElement("style");
    st.id = "varaShowcaseCleanCss";
    st.textContent = "#vUserShowcaseBox { display: none !important; }";
    document.head.appendChild(st);
  }

  function getOpenedNick() {
    const heroNick = document.querySelector("#varaRetroCard .v-user-hero div");
    if (heroNick && heroNick.textContent.trim()) return heroNick.textContent.trim();
    const h3 = document.querySelector("#varaRetroCard .vr-right h3");
    if (h3 && h3.textContent.trim()) return h3.textContent.trim();
    const card = document.getElementById("varaRetroCard");
    const m = card && (card.textContent || "").match(/Ник:\s*([^\s\n]+)/i);
    return m ? m[1].trim() : "";
  }

  function isOwnerNick(nick) {
    return /^(vrazhesk1y|vrazheskiy)$/i.test(String(nick || "").trim());
  }

  function safeUrl(raw) {
    const val = String(raw || "").trim();
    if (!val) return "";
    if (/^(https?:\/\/|data:image\/|data:video\/|blob:|\/|\.\/)/i.test(val)) {
      return val;
    }
    return "";
  }

  function normalizeList(val) {
    if (!val) return [];
    let arr = [];
    if (Array.isArray(val)) {
      arr = val;
    } else if (typeof val === "string") {
      const s = val.trim();
      if (!s) return [];
      if (s.startsWith("[")) {
        try {
          const parsed = JSON.parse(s);
          if (Array.isArray(parsed)) arr = parsed;
        } catch (err) {
          arr = [s];
        }
      } else if (s.startsWith("data:")) {
        arr = [s];
      } else {
        arr = s.split(/[\n,;]+/);
      }
    }
    const out = [];
    arr.forEach(function (entry) {
      const raw = typeof entry === "string" ? entry : (entry && (entry.url || entry.src));
      const url = safeUrl(raw);
      if (url && out.indexOf(url) === -1) out.push(url);
    });
    return out;
  }

  function getRestAuth() {
    const cfg = window.__VARA_SB_CFG || (typeof window.getCfg === "function" ? window.getCfg() : null);
    if (!cfg || !cfg.url || !cfg.key) return null;
    let bearer = cfg.key;
    try {
      const keys = Object.keys(localStorage);
      for (let i = 0; i < keys.length; i += 1) {
        if (/^sb-.*-auth-token$/i.test(keys[i])) {
          const ses = JSON.parse(localStorage.getItem(keys[i]) || "null");
          if (ses && ses.access_token) {
            bearer = ses.access_token;
            break;
          }
        }
      }
    } catch (err) {
      // используем публичный ключ cfg.key
    }
    return { url: cfg.url.replace(/\/+$/, ""), key: cfg.key, bearer: bearer };
  }

  async function loadUserShowcase(nick) {
    const key = nick.toLowerCase();
    if (inFlight[key]) return;
    const auth = getRestAuth();
    if (!auth) return;
    inFlight[key] = true;
    try {
      const endpoint =
        auth.url +
        "/rest/v1/profiles?username=ilike." +
        encodeURIComponent(nick) +
        "&select=showcase_photos,showcase_videos&limit=1";
      const res = await fetch(endpoint, {
        headers: {
          apikey: auth.key,
          Authorization: "Bearer " + auth.bearer
        }
      });
      if (!res.ok) return;
      const rows = await res.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      cache[key] = {
        photos: normalizeList(row && row.showcase_photos),
        videos: normalizeList(row && row.showcase_videos)
      };
      saveCache();
      syncShowcase();
    } catch (err) {
      // повторим при следующем тике
    } finally {
      inFlight[key] = false;
    }
  }

  function detectActiveTab(tabsEl) {
    const active = tabsEl.querySelector("button.active");
    const txt = active ? (active.textContent || "").trim() : "";
    return /^Видео/i.test(txt) ? "video" : "photo";
  }

  function syncShowcase() {
    if (busy) return;
    busy = true;
    try {
      injectCss();
      const box = document.getElementById("vCardShowcase");
      const nick = getOpenedNick();

      if (isOwnerNick(nick)) {
        document.querySelectorAll("#varaRetroCard .vr-id-nick, #varaRetroCard .v-user-hero div, #varaRetroCard .vr-right h3").forEach(function (el) {
          if (el.querySelector && !el.querySelector(".vara-admin-badge") && /^(vrazhesk1y|vrazheskiy)$/i.test((el.textContent || "").trim())) {
            const b = document.createElement("span");
            b.className = "vara-admin-badge";
            b.textContent = "ADMIN";
            el.appendChild(b);
          }
        });
      }

      if (box) box.style.removeProperty("display");
      if (!box || !nick) return;

      const key = nick.toLowerCase();
      if (!(key in cache)) {
        loadUserShowcase(nick);
        return;
      }

      const photos = cache[key].photos || [];
      const videos = cache[key].videos || [];
      const tabsEl = box.querySelector(".v-sc-tabs");
      if (tabsEl) {
        tabsEl.querySelectorAll("button").forEach(function (btn) {
          const t = (btn.textContent || "").trim();
          const wantPhoto = "Фото (" + photos.length + ")";
          const wantVideo = "Видео (" + videos.length + ")";
          if (/^Фото\s*\(\d+\)$/.test(t) && t !== wantPhoto) btn.textContent = wantPhoto;
          if (/^Видео\s*\(\d+\)$/.test(t) && t !== wantVideo) btn.textContent = wantVideo;
        });
      }

      const kind = tabsEl ? detectActiveTab(tabsEl) : "photo";
      const items = kind === "video" ? videos : photos;
      if (items.length === 0) return;

      box.querySelectorAll(".va-grid").forEach(function (dup) {
        dup.remove();
      });

      box.querySelectorAll("div, p, span").forEach(function (el) {
        if (el.children.length === 0 && (el.textContent || "").trim() === "Пусто") {
          el.remove();
        }
      });

      const grids = Array.from(box.querySelectorAll(".v-sc-grid"));
      let grid = grids[0];
      for (let i = 1; i < grids.length; i += 1) {
        grids[i].remove();
      }
      if (!grid) {
        grid = document.createElement("div");
        grid.className = "v-sc-grid";
        box.appendChild(grid);
      }

      const sig = key + ":" + kind + ":" + items.join("|");
      if (grid.dataset.varaSig === sig && grid.children.length === items.length) {
        return;
      }

      grid.dataset.varaSig = sig;
      grid.innerHTML = "";

      items.forEach(function (url) {
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener";
        if (kind === "video") {
          const v = document.createElement("video");
          v.src = url;
          v.controls = true;
          v.playsInline = true;
          a.appendChild(v);
        } else {
          const img = document.createElement("img");
          img.src = url;
          img.alt = "photo";
          a.appendChild(img);
        }
        grid.appendChild(a);
      });
    } finally {
      busy = false;
    }
  }

  injectCss();
  window.__varaShowcaseTimer = setInterval(syncShowcase, 400);
  if (document.body) {
    window.__varaShowcaseObserver = new MutationObserver(syncShowcase);
    window.__varaShowcaseObserver.observe(document.body, { childList: true, subtree: true });
  }
})();
