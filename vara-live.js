(function () {
  const CHECK_MS = 60000;
  const BUILD_KEY = "vara_active_build";
  let inFlight = false;
  async function check() {
    if (inFlight) return;
    inFlight = true;
    try {
      const res = await fetch("./version.json?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const latest = String(data.build || "").trim();
      if (!latest) return;
      if (localStorage.getItem(BUILD_KEY) === latest) return;
      localStorage.setItem(BUILD_KEY, latest);
      location.reload();
    } catch (err) {
      // повторим позже
    } finally {
      inFlight = false;
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") check();
  });
  window.addEventListener("focus", check);
  setInterval(check, CHECK_MS);
  check();
})();
