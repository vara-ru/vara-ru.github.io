(function (global) {
  "use strict";

  var ESC_MAP = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };

  function varaEsc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return ESC_MAP[ch];
    });
  }

  function varaSafeUrl(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (s[0] === "/" || s[0] === "#" || s[0] === "?") return s;
    try {
      var u = new URL(s, (global.location && global.location.origin) || "https://github.io");
      if (u.protocol === "https:" || u.protocol === "http:" || u.protocol === "mailto:") {
        return s;
      }
      return "";
    } catch (_) {
      return "";
    }
  }

  function syncOwnerFromUrl() {
    try {
      if (!global.location || !global.document || !global.document.documentElement) return "";
      var params = new URLSearchParams(global.location.search || "");
      var raw = params.get("u") || params.get("user") || params.get("nick") || "";
      var clean = String(raw).trim().replace(/^@+/, "").toLowerCase();
      if (clean && /^[a-z0-9_.-]{1,40}$/.test(clean)) {
        global.document.documentElement.dataset.profileOwner = clean;
        return clean;
      }
      return "";
    } catch (_) {
      return "";
    }
  }

  function sanitizeNode(root) {
    if (!root || root.nodeType !== 1) return;
    var badTags = root.querySelectorAll ? root.querySelectorAll("script, object, embed") : [];
    for (var i = 0; i < badTags.length; i++) {
      if (!badTags[i].dataset || !badTags[i].dataset.varaTrusted) {
        badTags[i].remove();
      }
    }
    var all = root.querySelectorAll ? root.querySelectorAll("*") : [];
    for (var j = 0; j < all.length; j++) {
      var el = all[j];
      if (!el.attributes) continue;
      for (var k = el.attributes.length - 1; k >= 0; k--) {
        var attr = el.attributes[k];
        var name = String(attr.name || "").toLowerCase();
        if (name.indexOf("on") === 0) {
          el.removeAttribute(attr.name);
        } else if ((name === "href" || name === "src") && /^\s*javascript:/i.test(String(attr.value || ""))) {
          el.removeAttribute(attr.name);
        }
      }
    }
  }

  // Дедупликация одинаковых setInterval и пауза в фоновой вкладке
  if (typeof global.setInterval === "function" && !global.__varaIntervalPatched) {
    var nativeSetInterval = global.setInterval.bind(global);
    var activeIntervals = Object.create(null);
    global.__varaIntervalPatched = true;
    global.setInterval = function (fn, delay) {
      var args = Array.prototype.slice.call(arguments, 2);
      var key = String(delay || 0) + "::" + String(fn);
      if (activeIntervals[key]) {
        return activeIntervals[key];
      }
      var id = nativeSetInterval(function () {
        if (global.document && global.document.hidden) return;
        if (typeof fn === "function") fn.apply(null, args);
      }, delay);
      activeIntervals[key] = id;
      return id;
    };
  }

  global.varaEsc = varaEsc;
  global.varaSafeUrl = varaSafeUrl;
  global.varaSyncOwnerFromUrl = syncOwnerFromUrl;
  global.varaSanitizeNode = sanitizeNode;

  syncOwnerFromUrl();
  if (global.addEventListener) {
    global.addEventListener("popstate", syncOwnerFromUrl);
    global.addEventListener("hashchange", syncOwnerFromUrl);
  }
  if (global.MutationObserver && global.document) {
    var startObserver = function () {
      if (!global.document.body) return;
      var mo = new global.MutationObserver(function (mutations) {
        for (var m = 0; m < mutations.length; m++) {
          var added = mutations[m].addedNodes || [];
          for (var a = 0; a < added.length; a++) {
            sanitizeNode(added[a]);
          }
        }
      });
      mo.observe(global.document.body, { childList: true, subtree: true });
    };
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", startObserver, { once: true });
    } else {
      startObserver();
    }
  }

  function ensureStandardProfileBlocks() {
    try {
      if (!global.document || !global.document.body) return;
      var bodyTxt = String(global.document.body.innerText || "");
      if (bodyTxt.indexOf("VRAZHE_TAPE") !== -1) return;
      if (bodyTxt.indexOf("Ник:") === -1) return;
      if (global.document.getElementById("vCardShowcase")) return;
      if (global.document.getElementById("varaAutoUserPanel")) return;

      var prof = null;
      try {
        var raw = global.localStorage && global.localStorage.getItem("vara_cached_profile_v1");
        prof = raw ? JSON.parse(raw) : null;
      } catch (_) {}
      prof = prof || (typeof global.cachedProfile === "object" && global.cachedProfile) || {};

      var photos = Array.isArray(prof.showcase_photos) ? prof.showcase_photos : [];
      var videos = Array.isArray(prof.showcase_videos) ? prof.showcase_videos : [];

      var panel = global.document.createElement("section");
      panel.id = "varaAutoUserPanel";
      panel.style.cssText = "margin:12px 0;padding:10px;border:1px solid #3a2323;background:#120b0b;color:#e6d8d8;font-size:13px;width:100%;box-sizing:border-box;";

      var val = function (x) {
        var s = String(x == null ? "" : x).trim();
        return s ? varaEsc(s) : "не указано";
      };

      var mediaHtml = "";
      if (!photos.length && !videos.length) {
        mediaHtml = '<div style="opacity:.75;padding:6px 0;">Пусто</div>';
      } else {
        photos.forEach(function (src) {
          var safe = varaSafeUrl(src);
          if (safe) {
            mediaHtml += '<img src="' + varaEsc(safe) + '" alt="" style="max-width:140px;max-height:140px;margin:4px;border:1px solid #3a2323;object-fit:cover;">';
          }
        });
        videos.forEach(function (src) {
          var safe = varaSafeUrl(src);
          if (safe) {
            mediaHtml += '<video src="' + varaEsc(safe) + '" controls playsinline style="max-width:220px;max-height:180px;margin:4px;border:1px solid #3a2323;"></video>';
          }
        });
      }

      panel.innerHTML =
        '<div style="font-weight:bold;margin-bottom:6px;">:: Анкета ::</div>' +
        '<table style="width:100%;border-collapse:collapse;margin-bottom:10px;">' +
        '<tr><td style="padding:3px 6px;opacity:.75;width:36%;">Имя</td><td style="padding:3px 6px;">' + val(prof.display_name) + '</td></tr>' +
        '<tr><td style="padding:3px 6px;opacity:.75;">Дата рожд</td><td style="padding:3px 6px;">' + val(prof.birth_date) + '</td></tr>' +
        '<tr><td style="padding:3px 6px;opacity:.75;">Город</td><td style="padding:3px 6px;">' + val(prof.city) + '</td></tr>' +
        '<tr><td style="padding:3px 6px;opacity:.75;">Деятельность</td><td style="padding:3px 6px;">' + val(prof.occupation) + '</td></tr>' +
        '<tr><td style="padding:3px 6px;opacity:.75;">Контакты</td><td style="padding:3px 6px;">' + val(prof.links) + '</td></tr>' +
        '</table>' +
        '<div style="font-weight:bold;margin-bottom:4px;">:: Витрина :: (Фото: ' + photos.length + ' / Видео: ' + videos.length + ')</div>' +
        '<div id="varaAutoShowcase">' + mediaHtml + '</div>';

      var anchorBtn = null;
      var btns = global.document.querySelectorAll("button, a");
      for (var i = 0; i < btns.length; i++) {
        if (/Редактировать профиль/i.test(String(btns[i].textContent || ""))) {
          anchorBtn = btns[i];
          break;
        }
      }
      var card = global.document.getElementById("varaRetroCard");
      if (anchorBtn && anchorBtn.parentNode) {
        anchorBtn.parentNode.insertBefore(panel, anchorBtn.nextSibling);
      } else if (card) {
        card.appendChild(panel);
      } else {
        global.document.body.appendChild(panel);
      }
    } catch (_) {}
  }

  global.varaEnsureStandardProfileBlocks = ensureStandardProfileBlocks;
  if (global.document && global.addEventListener) {
    var pending = false;
    var schedule = function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        ensureStandardProfileBlocks();
      }, 150);
    };
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", schedule, { once: true });
    } else {
      schedule();
    }
    if (global.MutationObserver) {
      var attachMo = function () {
        if (!global.document.body) return;
        new global.MutationObserver(schedule).observe(global.document.body, { childList: true, subtree: true });
      };
      if (global.document.body) attachMo();
      else global.document.addEventListener("DOMContentLoaded", attachMo, { once: true });
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
