(function () {
  const CHECK_MS = 10000;
  const BUILD_KEY = "vara_active_build";
  const GUARD_KEY = "vara_reloaded_for_build";

  async function warmFreshIndex(build) {
    try {
      await fetch("./index.html?t=" + encodeURIComponent(build), {
        cache: "reload",
        headers: { "Cache-Control": "no-cache" }
      });
    } catch (err) {
      // продолжаем даже если браузер ограничил режим reload
    }
  }

  async function clearCachesAndOldLogs() {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      Object.keys(localStorage).forEach((k) => {
        if (/last.?err|diag.?log|js.?err/i.test(k)) {
          localStorage.removeItem(k);
        }
      });
    } catch (err) {
      // игнорируем ограничения доступа
    }
  }

  async function checkBuild() {
    try {
      const res = await fetch("./version.json?t=" + Date.now(), {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" }
      });
      if (!res.ok) return;
      const data = await res.json();
      const latest = String(data.build || "").trim();
      if (!latest) return;

      const saved = localStorage.getItem(BUILD_KEY);
      if (saved === latest) return;

      if (sessionStorage.getItem(GUARD_KEY) === latest) {
        localStorage.setItem(BUILD_KEY, latest);
        return;
      }

      sessionStorage.setItem(GUARD_KEY, latest);
      localStorage.setItem(BUILD_KEY, latest);
      await clearCachesAndOldLogs();
      await warmFreshIndex(latest);
      location.reload();
    } catch (err) {
      // ждём следующую проверку
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkBuild();
  });
  window.addEventListener("focus", checkBuild);
  window.addEventListener("pageshow", checkBuild);
  setInterval(checkBuild, CHECK_MS);
  checkBuild();
})();
