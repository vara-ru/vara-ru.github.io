(function (global) {
  "use strict";

  var state = {
    tab: "photo",
    mode: "grid",
    videoIdx: 0,
    lastSig: "",
    loading: false
  };

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeMediaUrl(item) {
    var raw = typeof item === "string" ? item : (item && (item.url || item.src)) || "";
    var s = String(raw || "").trim();
    if (!s) return "";
    if (typeof global.varaSafeUrl === "function") return global.varaSafeUrl(s);
    if (s[0] === "/" || /^https?:\/\//i.test(s)) return s;
    return "";
  }

  function mediaTitle(item) {
    return item && typeof item === "object" && item.title ? String(item.title).trim() : "";
  }

  function readCache() {
    try {
      var raw = global.localStorage && global.localStorage.getItem("vara_cached_profile_v1");
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveCache(prof) {
    try {
      if (prof && typeof prof === "object" && global.localStorage) {
        global.localStorage.setItem("vara_cached_profile_v1", JSON.stringify(prof));
      }
    } catch (_) {}
  }

  function isForeignVrazheStatic(prof) {
    var doc = global.document;
    var bodyTxt = (doc && doc.body && doc.body.innerText) || "";
    if (bodyTxt.indexOf("VRAZHE_TAPE") === -1) return false;
    var p = prof || global.cachedProfile || readCache() || {};
    var names = [p.username, p.display_name, p.nick]
      .filter(Boolean)
      .map(function (x) { return String(x).trim().replace(/^@+/, "").toLowerCase(); });
    return names.indexOf("vrazhesk1y") === -1 && names.indexOf("vrazhe") === -1;
  }

  function injectStyle() {
    var doc = global.document;
    if (!doc || !doc.head || doc.getElementById("vara-app-style")) return;
    var st = doc.createElement("style");
    st.id = "vara-app-style";
    st.textContent =
      "#vCardShowcase{margin-top:10px;padding:8px;border:1px solid #3a1616;background:#120608;color:#e8d8da;}" +
      "#vCardShowcase .va-top{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;}" +
      "#vCardShowcase .va-heading{font-size:12px;color:#d4af37;font-weight:700;}" +
      "#vCardShowcase .va-modes,#vCardShowcase .va-tabs{display:flex;gap:4px;}" +
      "#vCardShowcase .va-btn{background:#1b0a0d;border:1px solid #4a1f24;color:#c9a3a8;font-size:11px;padding:3px 7px;cursor:pointer;}" +
      "#vCardShowcase .va-btn.active{background:#3a1319;border-color:#9e3c4a;color:#fff;font-weight:700;}" +
      "#vCardShowcase .va-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:6px;}" +
      "#vCardShowcase .va-grid img,#vCardShowcase .va-grid video{width:100%;height:84px;object-fit:cover;display:block;background:#090405;border:1px solid #2b1215;}" +
      "#vCardShowcase .va-single{margin-top:6px;}" +
      "#vCardShowcase .va-single video{width:100%;max-height:260px;display:block;background:#090405;border:1px solid #2b1215;}" +
      "#vCardShowcase .va-nav{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11px;color:#d4af37;}";
    doc.head.appendChild(st);
  }

  function renderShowcase(right, photos, videos) {
    var doc = global.document;
    if (!doc) return;
    if (isForeignVrazheStatic()) {
      var oldSc = doc.getElementById("vCardShowcase");
      if (oldSc) oldSc.remove();
      return;
    }

    var cardNow = doc.getElementById("varaRetroCard");
    var host = (cardNow && cardNow.querySelector && cardNow.querySelector(".vr-right")) || right;
    if (!host) return;

    injectStyle();
    var pList = Array.isArray(photos) ? photos.filter(function (x) { return Boolean(safeMediaUrl(x)); }) : [];
    var vList = Array.isArray(videos) ? videos.filter(function (x) { return Boolean(safeMediaUrl(x)); }) : [];

    var sc = doc.getElementById("vCardShowcase");
    if (!sc) {
      sc = doc.createElement("div");
      sc.id = "vCardShowcase";
      host.appendChild(sc);
    } else if (sc.parentNode !== host) {
      host.appendChild(sc);
    }

    var bodyHtml = "";
    if (state.tab === "video") {
      if (!vList.length) {
        bodyHtml = '<div style="font-size:12px;color:#b8a0a0;padding:6px 0;">Пусто</div>';
      } else if (state.mode === "single") {
        if (state.videoIdx < 0) state.videoIdx = vList.length - 1;
        if (state.videoIdx >= vList.length) state.videoIdx = 0;
        var cur = vList[state.videoIdx];
        var cap = mediaTitle(cur);
        var nav = "";
        if (vList.length > 1) {
          var num = String(state.videoIdx + 1).padStart(2, "0");
          var tot = String(vList.length).padStart(2, "0");
          nav =
            '<div class="va-nav">' +
            '<button type="button" class="va-btn" data-va-nav="-1">‹</button>' +
            "<span>[" + num + " / " + tot + "]</span>" +
            '<button type="button" class="va-btn" data-va-nav="1">›</button>' +
            "</div>";
        }
        bodyHtml =
          '<div class="va-single">' +
          (cap ? '<div style="font-size:12px;color:#f0e3e5;margin-bottom:4px;">' + esc(cap) + "</div>" : "") +
          '<video controls playsinline preload="metadata" src="' + esc(safeMediaUrl(cur)) + '"></video>' +
          nav +
          "</div>";
      } else {
        bodyHtml =
          '<div class="va-grid">' +
          vList.map(function (item) {
            return '<video controls playsinline preload="none" src="' + esc(safeMediaUrl(item)) + '"></video>';
          }).join("") +
          "</div>";
      }
    } else if (!pList.length) {
      bodyHtml = '<div style="font-size:12px;color:#b8a0a0;padding:6px 0;">Пусто</div>';
    } else {
      bodyHtml =
        '<div class="va-grid">' +
        pList.map(function (item) {
          return '<img src="' + esc(safeMediaUrl(item)) + '" alt="photo">';
        }).join("") +
        "</div>";
    }

    sc.innerHTML =
      '<div class="va-top">' +
      '<span class="va-heading">:: Витрина ::</span>' +
      '<div class="va-modes">' +
      '<button type="button" class="va-btn' + (state.mode === "grid" ? " active" : "") + '" data-va-mode="grid">3х2</button>' +
      '<button type="button" class="va-btn' + (state.mode === "single" ? " active" : "") + '" data-va-mode="single">1 видео</button>' +
      "</div>" +
      "</div>" +
      '<div class="va-tabs">' +
      '<button type="button" class="va-btn' + (state.tab === "photo" ? " active" : "") + '" data-va-tab="photo">Фото (' + pList.length + ")</button>" +
      '<button type="button" class="va-btn' + (state.tab === "video" ? " active" : "") + '" data-va-tab="video">Видео (' + vList.length + ")</button>" +
      "</div>" +
      bodyHtml;

    if (!sc.querySelectorAll) return;
    sc.querySelectorAll("[data-va-tab]").forEach(function (btn) {
      btn.onclick = function () {
        state.tab = btn.getAttribute("data-va-tab") === "video" ? "video" : "photo";
        renderShowcase(host, pList, vList);
      };
    });
    sc.querySelectorAll("[data-va-mode]").forEach(function (btn) {
      btn.onclick = function () {
        var nextMode = btn.getAttribute("data-va-mode") === "single" ? "single" : "grid";
        state.mode = nextMode;
        if (nextMode === "single") state.tab = "video";
        renderShowcase(host, pList, vList);
      };
    });
    sc.querySelectorAll("[data-va-nav]").forEach(function (btn) {
      btn.onclick = function () {
        state.videoIdx += Number(btn.getAttribute("data-va-nav")) || 0;
        renderShowcase(host, pList, vList);
      };
    });
  }

  function applyProfileToCard(p) {
    var doc = global.document;
    if (!doc) return;
    var prof = p && Object.keys(p).length ? p : readCache();
    if (!prof || typeof prof !== "object") return;

    if (isForeignVrazheStatic(prof)) {
      var foreignSc = doc.getElementById("vCardShowcase");
      if (foreignSc) foreignSc.remove();
      return;
    }

    global.cachedProfile = Object.assign({}, prof, {
      showcase_photos: Array.isArray(prof.showcase_photos) ? prof.showcase_photos : [],
      showcase_videos: Array.isArray(prof.showcase_videos) ? prof.showcase_videos : []
    });
    saveCache(global.cachedProfile);

    var card = doc.getElementById("varaRetroCard");
    if (!card || !card.querySelector) return;

    var left = card.querySelector(".vr-left");
    if (left && global.cachedProfile.bio) {
      var bp = left.querySelector(".vr-v") || left.querySelector("p");
      if (bp) bp.textContent = global.cachedProfile.bio;
    }

    var right = card.querySelector(".vr-right");
    if (!right) return;

    var live = doc.getElementById("vProfileLive");
    if (!live) {
      live = doc.createElement("div");
      live.id = "vProfileLive";
      live.style.cssText = "margin-top:8px;padding:8px;border:1px solid #3a1616;background:#120608;font-size:13px;line-height:1.5;";
      right.insertBefore(live, (right.children && right.children[1]) || null);
    }

    var fmt = function (v) {
      var s = String(v == null ? "" : v).trim();
      return s ? esc(s) : '<span style="opacity:.5;">не указано</span>';
    };
    var titleNick = global.cachedProfile.username || global.cachedProfile.display_name || "пользователь";
    live.innerHTML =
      '<table class="infobox">' +
      '<tr><th colspan="2" class="infobox-title">Анкета :: ' + esc(titleNick) + "</th></tr>" +
      '<tr><td class="label">Имя</td><td>' + fmt(global.cachedProfile.display_name) + "</td></tr>" +
      '<tr><td class="label">Дата рожд</td><td class="tnums">' + fmt(global.cachedProfile.birth_date) + "</td></tr>" +
      '<tr><td class="label">Город</td><td>' + fmt(global.cachedProfile.city) + "</td></tr>" +
      '<tr><td class="label">Деятельность</td><td>' + fmt(global.cachedProfile.occupation) + "</td></tr>" +
      '<tr><td class="label">Контакты</td><td>' + fmt(global.cachedProfile.links) + "</td></tr>" +
      "</table>";
    live.style.display = "block";

    renderShowcase(right, global.cachedProfile.showcase_photos, global.cachedProfile.showcase_videos);
  }

  async function loadMyProfile(box) {
    if (state.loading) return;
    if (typeof global.getCfg !== "function" || typeof global.getSession !== "function") return;
    var cfg = global.getCfg();
    var ses = cfg && global.getSession(cfg);
    var uid = ses && ses.user && ses.user.id;
    if (!cfg || !uid) return;

    state.loading = true;
    try {
      var url =
        cfg.url +
        "/rest/v1/profiles?select=bio,display_name,birth_date,city,occupation,links,banner_name,showcase_photos,showcase_videos&id=eq." +
        encodeURIComponent(uid) +
        "&limit=1";
      var r = await global.fetch(url, {
        headers: {
          "apikey": cfg.key,
          "Authorization": "Bearer " + (ses.access_token || cfg.key)
        }
      });
      if (!r || !r.ok) return;
      var rows = await r.json();
      var prof = Array.isArray(rows) ? rows[0] : null;
      if (!prof) return;

      if (box && box.querySelector) {
        var map = {
          "#vUniBio": prof.bio,
          "#vUniName": prof.display_name,
          "#vUniBirth": prof.birth_date,
          "#vUniCity": prof.city,
          "#vUniOcc": prof.occupation,
          "#vUniLinks": prof.links
        };
        Object.keys(map).forEach(function (sel) {
          var el = box.querySelector(sel);
          if (el) el.value = map[sel] || "";
        });
        var ban = box.querySelector("#vBanFileName");
        if (ban) ban.textContent = prof.banner_name || "";
      }

      applyProfileToCard(prof);
    } finally {
      state.loading = false;
    }
  }

  function ensureMounted() {
    var doc = global.document;
    if (!doc || isForeignVrazheStatic()) return;
    var prof = (global.cachedProfile && Object.keys(global.cachedProfile).length) ? global.cachedProfile : readCache();
    if (!prof || !Object.keys(prof).length) return;
    var hasLive = Boolean(doc.getElementById("vProfileLive"));
    var hasSc = Boolean(doc.getElementById("vCardShowcase"));
    var sig = JSON.stringify(prof) + "|" + hasLive + "|" + hasSc;
    if (hasLive && hasSc && sig === state.lastSig) return;
    state.lastSig = sig;
    applyProfileToCard(prof);
  }


  function releaseVideos(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("video").forEach(function (v) {
      try {
        v.pause();
        v.removeAttribute("src");
        v.load();
      } catch (_) {}
    });
  }

  function clearBlockingOverlays() {
    var doc = global.document;
    if (!doc || !doc.querySelectorAll) return;
    doc.querySelectorAll("body > div").forEach(function (el) {
      if (el.id === "varaRetroCard" || el.id === "vCardShowcase") return;
      var st = global.getComputedStyle ? global.getComputedStyle(el) : el.style;
      if (st && st.position === "fixed" && Number(st.zIndex || 0) >= 900) {
        el.style.display = "none";
        el.style.pointerEvents = "none";
      }
    });
  }

  if (global.document && global.document.addEventListener && !global.__varaModeCaptureBound) {
    global.__varaModeCaptureBound = true;
    ["pointerdown", "touchstart", "mousedown"].forEach(function (evtName) {
      global.document.addEventListener(evtName, function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var sc = global.document.getElementById("vCardShowcase");
        if (sc && sc.contains(t) && t.closest("[data-va-mode], [data-va-tab], [data-va-nav]")) {
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        }
      }, true);
    });

    global.document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var sc = global.document.getElementById("vCardShowcase");
      if (!sc || !sc.contains(t)) return;

      var modeBtn = t.closest("[data-va-mode]");
      var tabBtn = t.closest("[data-va-tab]");
      var navBtn = t.closest("[data-va-nav]");
      if (!modeBtn && !tabBtn && !navBtn) return;

      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();

      clearBlockingOverlays();
      releaseVideos(sc);

      var prof = global.cachedProfile || readCache() || {};
      var pList = Array.isArray(prof.showcase_photos) ? prof.showcase_photos : [];
      var vList = Array.isArray(prof.showcase_videos) ? prof.showcase_videos : [];

      if (modeBtn) {
        state.mode = modeBtn.getAttribute("data-va-mode") === "single" ? "single" : "grid";
        if (state.mode === "single") state.tab = "video";
      } else if (tabBtn) {
        state.tab = tabBtn.getAttribute("data-va-tab") === "video" ? "video" : "photo";
      } else if (navBtn) {
        state.videoIdx += Number(navBtn.getAttribute("data-va-nav")) || 0;
      }

      renderShowcase(sc.parentNode, pList, vList);
    }, true);
  }

  global.renderShowcase = renderShowcase;
  global.applyProfileToCard = applyProfileToCard;
  global.loadMyProfile = loadMyProfile;
  global.varaApp = {
    state: state,
    renderShowcase: renderShowcase,
    applyProfileToCard: applyProfileToCard,
    loadMyProfile: loadMyProfile,
    ensureMounted: ensureMounted
  };

  if (global.document && global.addEventListener) {
    var start = function () {
      ensureMounted();
      loadMyProfile(null);
      setInterval(ensureMounted, 1200);
    };
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
