(function () {
  const CHECK_MS = 8000;
  const BUILD_KEY = "vara_active_build";
  const HOT_MODULES = [
    "vara-core.js",
    "vara-media.js",
    "vara-diag.js",
    "vara-chat.js",
    "vara-nav.js",
    "vara-admin.js",
    "vara-app.js"
  ];
  let inFlight = false;

  function loadScriptSilent(file, build) {
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "./" + file + "?t=" + encodeURIComponent(build);
      s.async = false;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  async function verifyServerHasBuild(build) {
    try {
      const probe = await fetch("./vara-nav.js?t=" + encodeURIComponent(build), {
        cache: "no-store"
      });
      return probe.ok;
    } catch (err) {
      return false;
    }
  }

  function clearStaleErrorLogs() {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (/last.?err|diag.?log|js.?err/i.test(k)) {
          localStorage.removeItem(k);
        }
      });
    } catch (err) {
      // игнорируем ограничения хранилища
    }
  }

  async function applySilentUpdate(latest) {
    const ready = await verifyServerHasBuild(latest);
    if (!ready) return false;

    clearStaleErrorLogs();
    for (let i = 0; i < HOT_MODULES.length; i += 1) {
      await loadScriptSilent(HOT_MODULES[i], latest);
    }

    if (typeof window.renderAll === "function") {
      try {
        window.renderAll();
      } catch (err) {
        // не ломаем экран при повторной инициализации
      }
    }

    localStorage.setItem(BUILD_KEY, latest);
    return true;
  }

  async function checkBuild() {
    if (inFlight) return;
    inFlight = true;
    try {
      const res = await fetch("./version.json?t=" + Date.now(), {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" }
      });
      if (!res.ok) return;
      const data = await res.json();
      const latest = String(data.build || "").trim();
      if (!latest) return;

      const current = localStorage.getItem(BUILD_KEY);
      if (!current) {
        localStorage.setItem(BUILD_KEY, latest);
        return;
      }
      if (current === latest) return;

      await applySilentUpdate(latest);
    } catch (err) {
      // повторим на следующем тике
    } finally {
      inFlight = false;
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkBuild();
  });
  window.addEventListener("focus", checkBuild);
  setInterval(checkBuild, CHECK_MS);
  checkBuild();
})();
