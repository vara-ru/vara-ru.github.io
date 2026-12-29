(function () {
  let activeTab = "profile";

  function injectCleanCss() {
    if (document.getElementById("varaHardCleanCss")) return;
    const st = document.createElement("style");
    st.id = "varaHardCleanCss";
    st.textContent = [
      "#vAboutEditCorner,",
      "#vBottomEditBtn,",
      "#varaEditToggle,",
      "#vSaveAllBtn {",
      "  display: none !important;",
      "  visibility: hidden !important;",
      "  pointer-events: none !important;",
      "}",
      "#varaBackdrop { z-index: 950 !important; }",
      "#varaDrawer { z-index: 960 !important; }",
      "#varaDrawer.open {",
      "  display: flex !important;",
      "  transform: translateX(0) !important;",
      "  visibility: visible !important;",
      "  opacity: 1 !important;",
      "}",
      "#varaTabStage {",
      "  max-width: 1040px;",
      "  margin: 12px auto;",
      "  padding: 0 12px 72px;",
      "  box-sizing: border-box;",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function setMenuOpen(open) {
    const dr = document.getElementById("varaDrawer");
    const bd = document.getElementById("varaBackdrop");
    if (dr) dr.classList.toggle("open", Boolean(open));
    if (bd) bd.classList.toggle("open", Boolean(open));
  }

  function getStage() {
    let stage = document.getElementById("varaTabStage");
    if (!stage) {
      stage = document.createElement("main");
      stage.id = "varaTabStage";
      const top = document.getElementById("varaTopBar");
      if (top && top.parentNode) {
        top.parentNode.insertBefore(stage, top.nextSibling);
      } else {
        document.body.appendChild(stage);
      }
    }
    return stage;
  }

  function mountTabContainers() {
    const stage = getStage();
    ["varaFeedBox", "fb", "cb", "pb"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el && el.parentNode !== stage) {
        stage.appendChild(el);
      }
    });
  }

  function isChrome(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.tagName === "LINK") return true;
    const id = el.id || "";
    if (
      id === "varaTopBar" ||
      id === "varaDrawer" ||
      id === "varaBackdrop" ||
      id === "varaTabStage" ||
      /diag|admin|chat/i.test(id)
    ) {
      return true;
    }
    return getComputedStyle(el).position === "fixed";
  }

  function setProfileBodyHidden(hide) {
    Array.from(document.body.children).forEach(function (child) {
      if (isChrome(child)) return;
      if (hide) {
        if (child.dataset.varaPrevDisplay === undefined) {
          child.dataset.varaPrevDisplay = child.style.display || "";
        }
        child.style.setProperty("display", "none", "important");
      } else if (child.dataset.varaPrevDisplay !== undefined) {
        child.style.display = child.dataset.varaPrevDisplay;
        delete child.dataset.varaPrevDisplay;
      }
    });
  }

  function syncNavDiagState() {
    const has = (id) => Boolean(document.getElementById(id));
    window.__VARA_NAV_STATE = {
      activeTab: activeTab,
      items: [
        { label: "Профиль", hasSection: has("varaRetroCard") || has("pb"), visible: activeTab === "profile" },
        { label: "Лента", hasSection: has("varaFeedBox"), visible: activeTab === "feed" },
        { label: "Друзья", hasSection: has("fb"), visible: activeTab === "friends" },
        { label: "Кланы", hasSection: has("cb"), visible: activeTab === "clans" }
      ]
    };
  }

  function applyVisibility() {
    mountTabContainers();
    const stage = getStage();
    const map = {
      feed: "varaFeedBox",
      friends: "fb",
      clans: "cb",
      edit: "pb"
    };

    ["varaFeedBox", "fb", "cb", "pb"].forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      const show = map[activeTab] === id;
      el.classList.toggle("open", show);
      el.style.setProperty("display", show ? "block" : "none", "important");
    });

    if (activeTab === "profile" || activeTab === "messages") {
      stage.style.setProperty("display", "none", "important");
      setProfileBodyHidden(false);
    } else {
      setProfileBodyHidden(true);
      stage.style.setProperty("display", "block", "important");
    }

    syncNavDiagState();
  }

  function switchTab(target) {
    window.__varaSwitchingTab = true;
    setTimeout(function () { window.__varaSwitchingTab = false; }, 350);
    activeTab = target || "profile";
    setMenuOpen(false);
    applyVisibility();
    hideExtraLogoutButtons();
    new MutationObserver(hideExtraLogoutButtons).observe(document.body, { childList: true, subtree: true });
    window.scrollTo(0, 0);
  }

  document.addEventListener(
    "click",
    function (e) {
      const t = e.target;
      if (!t || !t.closest) return;

      if (t.closest("#varaMenuBtn")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const dr = document.getElementById("varaDrawer");
        setMenuOpen(!(dr && dr.classList.contains("open")));
        return;
      }

      if (t.closest("#varaDrawerClose") || t.id === "varaBackdrop") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setMenuOpen(false);
        return;
      }

      const routeMap = {
        "#vdMyProf": "profile",
        "#vdFeed": "feed",
        "#vdFriends": "friends",
        "#vdClans": "clans",
        "#vdEdit": "edit",
        "#vdMessages": "messages"
      };

      const btnEl = t.closest("button, a");
      if (btnEl && !btnEl.closest("#varaDrawer")) {
        const label = (btnEl.textContent || "").trim().toLowerCase();
        if (label === "открыть профиль" || label === "смотреть профиль") {
          setTimeout(function () { switchTab("profile"); }, 40);
          setTimeout(function () { switchTab("profile"); }, 220);
        }
      }

      const keys = Object.keys(routeMap);
      for (let i = 0; i < keys.length; i += 1) {
        if (t.closest(keys[i])) {
          const next = routeMap[keys[i]];
          setTimeout(function () { switchTab(next); }, 20);
          return;
        }
      }
    },
    true
  );

  function hideExtraLogoutButtons() {
    document.querySelectorAll("button, a").forEach(function (el) {
      if (el.id === "vdLogout" || el.closest("#varaDrawer")) return;
      const txt = (el.textContent || "").trim().toLowerCase();
      if (txt === "выйти") {
        el.style.setProperty("display", "none", "important");
      }
    });
  }

  function boot() {
    injectCleanCss();
    applyVisibility();
  }

  injectCleanCss();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.addEventListener("load", applyVisibility);
  window.switchVaraSection = switchTab;

function varaKillExtraLogout() {
  document.querySelectorAll("button, a").forEach(function (el) {
    if (el.id === "vdLogout" || (el.closest && el.closest("#varaDrawer"))) return;
    const txt = (el.textContent || "").trim().toLowerCase();
    if (txt === "выйти") {
      el.style.setProperty("display", "none", "important");
      el.style.setProperty("visibility", "hidden", "important");
    }
  });
}
varaKillExtraLogout();
setInterval(varaKillExtraLogout, 700);

  function forceShowProfileNow() {
    activeTab = "profile";
    setMenuOpen(false);
    const stage = document.getElementById("varaTabStage");
    if (stage) stage.style.setProperty("display", "none", "important");
    setProfileBodyHidden(false);
    syncNavDiagState();
  }

  function watchExternalProfileOpen() {
    const fb = document.getElementById("fb");
    if (!fb || fb.dataset.varaWatched) return;
    fb.dataset.varaWatched = "1";
    const obs = new MutationObserver(function () {
      if (activeTab !== "friends" || window.__varaSwitchingTab) return;
      const hidden = fb.style.display === "none" || getComputedStyle(fb).display === "none";
      if (hidden) setTimeout(forceShowProfileNow, 180);
    });
    obs.observe(fb, { attributes: true, attributeFilter: ["style", "class", "hidden"] });
  }

  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest ? e.target.closest("button, a") : null;
    if (!btn || btn.closest("#varaDrawer")) return;
    const label = (btn.textContent || "").trim().toLowerCase();
    if (label.indexOf("открыть профиль") !== -1 || label.indexOf("смотреть профиль") !== -1) {
      forceShowProfileNow();
    }
  }, true);

  watchExternalProfileOpen();
  setInterval(watchExternalProfileOpen, 500);
})();
