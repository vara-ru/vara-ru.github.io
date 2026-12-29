(function () {
  let activeTab = "profile";

  function injectCleanCss() {
    if (!document.head || document.getElementById("varaHardCleanCss")) return;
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

  function hideExtraLogout() {
    if (!document.body) return;
    document.querySelectorAll("button, a").forEach(function (el) {
      if (el.id === "vdLogout" || (el.closest && el.closest("#varaDrawer"))) return;
      const txt = (el.textContent || "").trim().toLowerCase();
      if (txt === "выйти") {
        el.style.setProperty("display", "none", "important");
        el.style.setProperty("visibility", "hidden", "important");
      }
    });
  }

  function setMenuOpen(open) {
    const dr = document.getElementById("varaDrawer");
    const bd = document.getElementById("varaBackdrop");
    if (dr) dr.classList.toggle("open", Boolean(open));
    if (bd) bd.classList.toggle("open", Boolean(open));
  }

  function getStage() {
    if (!document.body) return null;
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
    if (!stage) return;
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
    if (!document.body) return;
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
    const has = function (id) { return Boolean(document.getElementById(id)); };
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

  function triggerFriendsRefresh() {
    const fb = document.getElementById("fb");
    if (!fb) return;
    const refreshBtn = Array.from(fb.querySelectorAll("button")).find(function (b) {
      return (b.textContent || "").trim().toLowerCase() === "обновить";
    });
    if (refreshBtn) refreshBtn.click();
  }

  function applyVisibility() {
    if (!document.body) return;
    mountTabContainers();
    const stage = getStage();
    if (!stage) return;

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

    hideExtraLogout();
    syncNavDiagState();
  }

  function switchTab(target) {
    activeTab = target || "profile";
    setMenuOpen(false);
    applyVisibility();
    if (activeTab === "friends") {
      setTimeout(triggerFriendsRefresh, 60);
    }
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

      const keys = Object.keys(routeMap);
      for (let i = 0; i < keys.length; i += 1) {
        if (t.closest(keys[i])) {
          const nextTab = routeMap[keys[i]];
          setTimeout(function () {
            switchTab(nextTab);
          }, 0);
          return;
        }
      }

      const btn = t.closest("button, a");
      if (btn && btn.closest("#fb")) {
        const label = (btn.textContent || "").trim().toLowerCase();
        if (label === "открыть профиль" || label === "смотреть профиль") {
          setTimeout(function () {
            switchTab("profile");
          }, 120);
        }
      }
    },
    true
  );

  function keepActiveTabLocked() {
    if (activeTab !== "friends" || !document.body) return;
    const fb = document.getElementById("fb");
    const stage = document.getElementById("varaTabStage");
    if (fb && fb.style.display !== "block") {
      fb.style.setProperty("display", "block", "important");
    }
    if (stage && stage.style.display !== "block") {
      stage.style.setProperty("display", "block", "important");
    }
  }

  function start() {
    injectCleanCss();
    hideExtraLogout();
    applyVisibility();
    setInterval(hideExtraLogout, 700);
    setInterval(keepActiveTabLocked, 300);
  }

  injectCleanCss();
  syncNavDiagState();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  window.addEventListener("load", applyVisibility);
  window.varaKillExtraLogout = hideExtraLogout;
  window.switchVaraSection = switchTab;
})();
