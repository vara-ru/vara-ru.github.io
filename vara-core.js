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
})(typeof window !== "undefined" ? window : globalThis);
