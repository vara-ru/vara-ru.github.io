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
    "vara-app.js",
    "vara-showcase-merge.js",
    "vara-realtime.js"
  ];
  let inFlight = false;

  function replaceScriptTag(file, build) {
    return new Promise((resolve) => {
      const nextSrc = "./" + file + "?t=" + encodeURIComponent(build);
      const old = Array.from(document.scripts).find((el) =>
        (el.getAttribute("src") || "").includes(file)
      );
      if (old && old.parentNode) old.parentNode.removeChild(old);

      const s = document.createElement("script");
      s.src = nextSrc;
      s.async = false;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  async function applySilentUpdate(latest) {
    const probe = await fetch("./vara-nav.js?t=" + encodeURIComponent(latest), {
      cache: "no-store"
    });
    if (!probe.ok) return false;

    for (let i = 0; i < HOT_MODULES.length; i += 1) {
      await replaceScriptTag(HOT_MODULES[i], latest);
    }

    window.VARA_LIVE_BUILD = latest;
    localStorage.setItem(BUILD_KEY, latest);

    if (typeof window.varaKillExtraLogout === "function") {
      window.varaKillExtraLogout();
    }

    const currentTab =
      (document.body && document.body.dataset && document.body.dataset.varaTab) || "";
    if (currentTab && typeof window.switchVaraSection === "function") {
      window.switchVaraSection(currentTab);
    }

    window.dispatchEvent(new CustomEvent("vara:build-updated", { detail: { build: latest } }));
    return true;
  }

  async function checkBuild() {
    if (inFlight) return;
    inFlight = true;
    try {
      const res = await fetch("./version.json?t=" + Date.now(), {
        cache: "no-store"
      });
      if (!res.ok) return;
      const data = await res.json();
      const latest = String(data.build || "").trim();
      if (!latest) return;

      const domSrc =
        (Array.from(document.scripts).find((el) =>
          (el.getAttribute("src") || "").includes("vara-nav.js")
        ) || {}).src || "";

      if (domSrc.includes("t=" + latest) && window.VARA_LIVE_BUILD === latest) {
        return;
      }

      await applySilentUpdate(latest);
    } catch (err) {
      // повторим через 8 секунд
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
