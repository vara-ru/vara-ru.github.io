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

  global.varaEsc = varaEsc;
  global.varaSafeUrl = varaSafeUrl;
  global.varaSyncOwnerFromUrl = syncOwnerFromUrl;
  global.varaSanitizeNode = function () {};

  syncOwnerFromUrl();
  if (global.addEventListener) {
    global.addEventListener("popstate", syncOwnerFromUrl);
    global.addEventListener("hashchange", syncOwnerFromUrl);
  }
})(typeof window !== "undefined" ? window : globalThis);
