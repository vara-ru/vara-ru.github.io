(function (global) {
  "use strict";

  var MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  var MAX_VIDEO_BYTES = 45 * 1024 * 1024;
  var ALLOWED_IMAGE = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  var ALLOWED_VIDEO = ["video/mp4", "video/webm", "video/quicktime"];
  var LAST_SEEN_COOLDOWN_MS = 120000;
  var lastSeenSentAt = 0;

  function sanitizeFileName(name) {
    var raw = String(name || "file").trim().toLowerCase();
    var clean = raw.replace(/[^a-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
    return (clean || "file").slice(0, 64);
  }

  function validateMediaFile(file, kind) {
    if (!file || typeof file.size !== "number") {
      return { ok: false, error: "Файл не выбран." };
    }
    var mime = String(file.type || "").toLowerCase();
    var isVideo = kind === "video" || mime.indexOf("video/") === 0;
    if (isVideo) {
      if (ALLOWED_VIDEO.indexOf(mime) === -1) {
        return { ok: false, error: "Поддерживаются видео MP4, WebM и MOV." };
      }
      if (file.size > MAX_VIDEO_BYTES) {
        return { ok: false, error: "Видео больше 45 МБ. Сожми ролик перед загрузкой." };
      }
      return { ok: true, kind: "video" };
    }
    if (ALLOWED_IMAGE.indexOf(mime) === -1) {
      return { ok: false, error: "Поддерживаются фото JPG, PNG, WebP и GIF." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: "Изображение больше 8 МБ." };
    }
    return { ok: true, kind: "image" };
  }

  function buildStoragePath(userId, fileName, nowTs) {
    var uid = String(userId || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if (!uid) return "";
    var ts = typeof nowTs === "number" ? nowTs : Date.now();
    return uid + "/" + ts + "_" + sanitizeFileName(fileName);
  }

  async function pingLastSeen(nowTs) {
    var now = typeof nowTs === "number" ? nowTs : Date.now();
    if (global.document && global.document.hidden) return false;
    if (now - lastSeenSentAt < LAST_SEEN_COOLDOWN_MS) return false;
    if (typeof global.getCfg !== "function" || typeof global.getSession !== "function") return false;

    var cfg = global.getCfg();
    var ses = cfg && global.getSession(cfg);
    var uid = ses && ses.user && ses.user.id;
    if (!cfg || !uid || !ses.access_token) return false;

    lastSeenSentAt = now;
    try {
      var res = await global.fetch(
        cfg.url + "/rest/v1/profiles?id=eq." + encodeURIComponent(uid),
        {
          method: "PATCH",
          headers: {
            "apikey": cfg.key,
            "Authorization": "Bearer " + ses.access_token,
            "Content-Type": "application/json",
            "Prefer": "return=minimal"
          },
          body: JSON.stringify({ last_seen: new Date(now).toISOString() })
        }
      );
      return Boolean(res && res.ok);
    } catch (_) {
      return false;
    }
  }

  global.varaMedia = {
    validateMediaFile: validateMediaFile,
    buildStoragePath: buildStoragePath,
    sanitizeFileName: sanitizeFileName,
    pingLastSeen: pingLastSeen
  };

  if (global.document && global.addEventListener) {
    var trigger = function () { pingLastSeen(); };
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", trigger, { once: true });
    } else {
      trigger();
    }
    global.document.addEventListener("visibilitychange", trigger);
  }
})(typeof window !== "undefined" ? window : globalThis);
