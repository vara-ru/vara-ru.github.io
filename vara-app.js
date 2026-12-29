(function (global) {
  "use strict";

  var state = {
    tab: "photo",
    mode: "single",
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
    var raw = "";
    if (typeof item === "string") {
      raw = item;
    } else if (item && typeof item === "object") {
      raw = item.url || item.src || item.publicUrl || item.signedUrl || item.href || item.path || item.data || "";
    }
    var s = String(raw || "").trim();
    if (!s) return "";
    if (/^javascript:/i.test(s) || /^data:text\/html/i.test(s)) return "";
    return s;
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
      "#vCardShowcase{margin-top:10px;padding:10px;border:1px solid #3a1616;background:#100607;color:#e8d8da;}" +
      "#vCardShowcase .va-top{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;}" +
      "#vCardShowcase .va-heading{font-size:13px;color:#f3e6e8;font-weight:700;letter-spacing:.2px;}" +
      "#vCardShowcase .va-tabs{display:flex;gap:6px;}" +
      "#vCardShowcase .va-btn{background:#180a0c;border:1px solid #3a1616;color:#9d7b80;font-size:11px;padding:3px 8px;cursor:pointer;}" +
      "#vCardShowcase .va-btn.active{background:#2d1015;border-color:#7c2f3b;color:#f5e8ea;font-weight:700;}" +
      "#vCardShowcase .va-strip{display:flex;flex-wrap:nowrap;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding:4px 2px 6px;border-bottom:1px solid #2b1215;margin-bottom:8px;}" +
      "#vCardShowcase button.va-num{display:inline-block!important;visibility:visible!important;opacity:1!important;background:#180a0c!important;border:1px solid #4a1f24!important;border-bottom:2px solid transparent!important;padding:4px 8px!important;min-width:38px!important;color:#c9a3a8!important;font-size:12px!important;line-height:1.2!important;cursor:pointer!important;flex:0 0 auto!important;font-family:monospace!important;}" +
      "#vCardShowcase button.va-num.active{background:#2d1015!important;border-color:#9e3c4a!important;border-bottom-color:#d4af37!important;color:#fff!important;font-weight:700!important;}" +
      "#vCardShowcase .va-caption{font-size:12px;color:#f0e3e5;margin:0 0 8px;line-height:1.35;}" +
      "#vCardShowcase .va-player{border:1px solid #2b1215;background:#070304;overflow:hidden;}" +
      "#vCardShowcase .va-player video{width:100%;max-height:240px;min-height:180px;display:block;background:#070304;object-fit:contain;}" +
      "#vCardShowcase .va-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin-top:6px;}" +
      "#vCardShowcase .va-grid img{width:100%;aspect-ratio:9/16;max-height:150px;object-fit:cover;display:block;background:#090405;border:1px solid #2b1215;}";
    doc.head.appendChild(st);
  }

  function renderShowcase(right, photos, videos) {
    var __hero = global.document && global.document.querySelector("#varaRetroCard .v-user-hero div, #varaRetroCard .vr-right h3");
    var __nick = __hero ? (__hero.textContent || "").trim().toLowerCase() : "";
    var __ext = (__nick && global.__varaOpenedShowcase && global.__varaOpenedShowcase[__nick]) || null;
    if (__ext) {
      if ((!Array.isArray(photos) || !photos.length) && Array.isArray(__ext.photos) && __ext.photos.length) photos = __ext.photos;
      if ((!Array.isArray(videos) || !videos.length) && Array.isArray(__ext.videos) && __ext.videos.length) videos = __ext.videos;
    }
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
      } else {
        var ordered = vList.slice().reverse();
        if (state.videoIdx < 0) state.videoIdx = ordered.length - 1;
        if (state.videoIdx >= ordered.length) state.videoIdx = 0;
        var cur = ordered[state.videoIdx];
        var cap = mediaTitle(cur);
        var strip =
          '<div class="va-strip">' +
          ordered.map(function (_, idx) {
            var label = "[" + String(idx + 1).padStart(2, "0") + "]";
            return '<button type="button" class="va-num' + (idx === state.videoIdx ? " active" : "") + '" data-va-idx="' + idx + '">' + label + "</button>";
          }).join("") +
          "</div>";
        bodyHtml =
          strip +
          (cap ? '<div class="va-caption">' + esc(cap) + "</div>" : "") +
          '<div class="va-player">' +
          '<video controls playsinline preload="metadata" src="' + esc(safeMediaUrl(cur)) + '"></video>' +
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
      '<div class="va-tabs">' +
      '<button type="button" class="va-btn' + (state.tab === "photo" ? " active" : "") + '" data-va-tab="photo">Фото (' + pList.length + ")</button>" +
      '<button type="button" class="va-btn' + (state.tab === "video" ? " active" : "") + '" data-va-tab="video">Видео (' + vList.length + ")</button>" +
      "</div>" +
      "</div>" +
      bodyHtml;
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

    var prevProf = Object.assign({}, readCache() || {}, global.cachedProfile || {});
    var cleanProf = {};
    Object.keys(prof).forEach(function (k) { if (prof[k] !== undefined && prof[k] !== null && prof[k] !== "") cleanProf[k] = prof[k]; });
    var nextPhotos = (Array.isArray(prof.showcase_photos) && prof.showcase_photos.length) ? prof.showcase_photos : (Array.isArray(prevProf.showcase_photos) ? prevProf.showcase_photos : []);
    var nextVideos = (Array.isArray(prof.showcase_videos) && prof.showcase_videos.length) ? prof.showcase_videos : (Array.isArray(prevProf.showcase_videos) ? prevProf.showcase_videos : []);
    global.cachedProfile = Object.assign({}, prevProf, cleanProf, { showcase_photos: nextPhotos, showcase_videos: nextVideos });
    saveCache(global.cachedProfile);
    if (typeof global.__varaSaveFastProfile === "function") global.__varaSaveFastProfile(global.cachedProfile);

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
        "/rest/v1/profiles?select=username,avatar_url,banner_url,bio,display_name,birth_date,city,occupation,links,banner_name,showcase_photos,showcase_videos&id=eq." +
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
      if (!prof || (!prof.bio && !prof.display_name && !prof.city && !prof.occupation && !prof.links)) {
        var fbNick = (prof && prof.username) || (ses.user && ses.user.user_metadata && ses.user.user_metadata.username) || "Vrazhesk1y";
        var r2 = await global.fetch(cfg.url + "/rest/v1/profiles?select=username,avatar_url,banner_url,bio,display_name,birth_date,city,occupation,links,banner_name,showcase_photos,showcase_videos&username=ilike." + encodeURIComponent(fbNick) + "&limit=1", { headers: { "apikey": cfg.key, "Authorization": "Bearer " + (ses.access_token || cfg.key) } });
        if (r2 && r2.ok) { var rows2 = await r2.json(); if (Array.isArray(rows2) && rows2[0]) prof = Object.assign({}, prof || {}, rows2[0]); }
      }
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
    if (!state.bootLoaded) { state.bootLoaded = true; loadMyProfile(null); }
    if (!prof || !Object.keys(prof).length) return;
    var hasLive = Boolean(doc.getElementById("vProfileLive"));
    var hasSc = Boolean(doc.getElementById("vCardShowcase"));
    var sig = JSON.stringify(prof) + "|" + hasLive + "|" + hasSc;
    if (hasLive && hasSc && sig === state.lastSig) return;
    state.lastSig = sig;
    applyProfileToCard(prof);
  }


  if (global.document && global.document.addEventListener && !global.__varaModeCaptureBound) {
    global.__varaModeCaptureBound = true;
    global.document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var sc = global.document.getElementById("vCardShowcase");
      if (!sc || !sc.contains(t)) return;

      var modeBtn = t.closest("[data-va-mode]");
      var tabBtn = t.closest("[data-va-tab]");
      var idxBtn = t.closest("[data-va-idx]");
      var navBtn = t.closest("[data-va-nav]");
      if (!modeBtn && !tabBtn && !idxBtn && !navBtn) return;

      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();

      var prof = global.cachedProfile || readCache() || {};
      var pList = Array.isArray(prof.showcase_photos) ? prof.showcase_photos : [];
      var vList = Array.isArray(prof.showcase_videos) ? prof.showcase_videos : [];

      if (modeBtn) {
        state.mode = modeBtn.getAttribute("data-va-mode") === "single" ? "single" : "grid";
        if (state.mode === "single") { state.tab = "video"; state.videoIdx = 0; }
      } else if (tabBtn) {
        state.tab = tabBtn.getAttribute("data-va-tab") === "video" ? "video" : "photo";
      } else if (idxBtn) {
        state.videoIdx = Number(idxBtn.getAttribute("data-va-idx")) || 0;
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
