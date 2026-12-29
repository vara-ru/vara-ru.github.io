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
      "#bo {",
      "  display: none !important;",
      "  visibility: hidden !important;",
      "  pointer-events: none !important;",
      "}",
      "#vEditBox #vSaveAllBtn {",
      "  display: inline-block !important;",
      "  visibility: visible !important;",
      "  pointer-events: auto !important;",
      "}",
      "body[data-vara-tab=\"feed\"] #top-banner,",
      "body[data-vara-tab=\"feed\"] #varaRetroCard,",
      "body[data-vara-tab=\"feed\"] > .wrap,",
      "body[data-vara-tab=\"friends\"] #top-banner,",
      "body[data-vara-tab=\"friends\"] #varaRetroCard,",
      "body[data-vara-tab=\"friends\"] > .wrap,",
      "body[data-vara-tab=\"clans\"] #top-banner,",
      "body[data-vara-tab=\"clans\"] #varaRetroCard,",
      "body[data-vara-tab=\"clans\"] > .wrap,",
      "body[data-vara-tab=\"edit\"] #top-banner,",
      "body[data-vara-tab=\"edit\"] #varaRetroCard,",
      "body[data-vara-tab=\"edit\"] > .wrap {",
      "  display: none !important;",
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
    if (!document.getElementById("vEditBox") && typeof window.getOrBuildBox === "function") {
      try { window.getOrBuildBox(stage); } catch (_) {}
    }
    ["varaFeedBox", "fb", "cb", "vEditBox"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el && el.parentNode !== stage) {
        stage.appendChild(el);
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
        { label: "Кланы", hasSection: has("cb"), visible: activeTab === "clans" },
        { label: "Редактировать", hasSection: has("vEditBox"), visible: activeTab === "edit" }
      ]
    };
  }

  function applyVisibility() {
    if (!document.body) return;
    document.body.dataset.varaTab = activeTab;
    mountTabContainers();
    const stage = getStage();
    if (!stage) return;

    const map = {
      feed: "varaFeedBox",
      friends: "fb",
      clans: "cb",
      edit: "vEditBox"
    };

    ["varaFeedBox", "fb", "cb", "vEditBox"].forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      const show = map[activeTab] === id;
      el.classList.toggle("open", show);
      el.style.setProperty("display", show ? (id === "vEditBox" ? "flex" : "block") : "none", "important");
    });

    const showStage = Boolean(map[activeTab]);
    stage.style.setProperty("display", showStage ? "block" : "none", "important");
    syncNavDiagState();
  }

  function switchTab(target) {
    activeTab = target || "profile";
    setMenuOpen(false);
    applyVisibility();
    if (activeTab === "friends") {
      const rf = document.getElementById("rf");
      if (rf) setTimeout(function () { rf.click(); }, 50);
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

  function start() {
    injectCleanCss();
    applyVisibility();
  }

  injectCleanCss();
  syncNavDiagState();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  window.addEventListener("load", applyVisibility);
  window.switchVaraSection = switchTab;
})();
