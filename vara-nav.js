(function () {
  let activeTab = "profile";
  const hiddenByTab = [];

  function injectHardHideCss() {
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
      ".vara-tab-screen {",
      "  max-width: 1040px;",
      "  margin: 12px auto;",
      "  padding: 14px;",
      "  border: 1px solid #4a1c1c;",
      "  background: #140608;",
      "  border-radius: 6px;",
      "  color: #f7e8e8;",
      "  box-sizing: border-box;",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function removeLegacyBackdrop() {
    const fake = document.getElementById("varaDrawerBackdrop");
    if (fake && fake.parentNode) fake.parentNode.removeChild(fake);
  }

  function setMenuOpen(open) {
    removeLegacyBackdrop();
    const dr = document.getElementById("varaDrawer");
    const bd = document.getElementById("varaBackdrop");
    if (dr) dr.classList.toggle("open", Boolean(open));
    if (bd) bd.classList.toggle("open", Boolean(open));
  }

  function ensureSection(id, titleText) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("section");
      el.id = id;
      el.className = "vara-tab-screen";
      el.style.display = "none";
      const h = document.createElement("div");
      h.style.cssText = "font-size:16px;font-weight:700;color:#d96b78;margin-bottom:10px;";
      h.textContent = titleText;
      el.appendChild(h);
      document.body.appendChild(el);
    }
    return el;
  }

  function ensureAllTabScreens() {
    ensureSection("varaFeedBox", ":: Лента новостей ::");
    ensureSection("varaFriendsBox", ":: Люди и друзья ::");
    ensureSection("varaMessagesBox", ":: Сообщения (ЛС) ::");
    ensureSection("varaClansBox", ":: Кланы ::");
    ensureSection("varaEditBox", ":: Редактировать профиль ::");
  }

  function isPersistentChrome(el) {
    if (!el || el.nodeType !== 1) return true;
    const tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK") return true;
    const id = el.id || "";
    if (
      id === "varaTopBar" ||
      id === "varaDrawer" ||
      id === "varaBackdrop" ||
      id === "varaDiagBar" ||
      id === "varaAdminBar" ||
      /diag|admin/i.test(id)
    ) {
      return true;
    }
    const pos = getComputedStyle(el).position;
    if (pos === "fixed") return true;
    return false;
  }

  function restoreProfileChildren() {
    while (hiddenByTab.length > 0) {
      const entry = hiddenByTab.pop();
      if (entry.el) {
        entry.el.style.display = entry.prevDisplay;
      }
    }
  }

  function getActiveContainer(tab) {
    if (tab === "feed") return document.getElementById("varaFeedBox");
    if (tab === "friends") return document.getElementById("varaFriendsBox") || document.getElementById("fb");
    if (tab === "messages") {
      return (
        document.getElementById("varaChatBox") ||
        document.getElementById("chatBox") ||
        document.getElementById("varaMessagesBox")
      );
    }
    if (tab === "clans") return document.getElementById("cb") || document.getElementById("varaClansBox");
    if (tab === "edit") return document.getElementById("varaEditBox");
    return null;
  }

  function hideAllTabScreens() {
    [
      "varaFeedBox",
      "varaFriendsBox",
      "varaMessagesBox",
      "varaClansBox",
      "varaEditBox",
      "varaChatBox",
      "chatBox",
      "fb",
      "cb"
    ].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove("open");
        el.style.setProperty("display", "none", "important");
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
        { label: "Друзья", hasSection: has("varaFriendsBox") || has("fb"), visible: activeTab === "friends" },
        { label: "Сообщения", hasSection: has("varaMessagesBox") || has("varaChatBox"), visible: activeTab === "messages" },
        { label: "Кланы", hasSection: has("cb") || has("varaClansBox"), visible: activeTab === "clans" },
        { label: "Редактировать", hasSection: has("varaEditBox"), visible: activeTab === "edit" }
      ]
    };
  }

  function switchTab(target) {
    activeTab = target || "profile";
    setMenuOpen(false);
    ensureAllTabScreens();
    restoreProfileChildren();
    hideAllTabScreens();

    if (activeTab === "profile") {
      syncNavDiagState();
      window.scrollTo(0, 0);
      return;
    }

    const activeBox = getActiveContainer(activeTab);

    Array.from(document.body.children).forEach(function (child) {
      if (isPersistentChrome(child)) return;
      if (activeBox && (child === activeBox || child.contains(activeBox))) return;
      hiddenByTab.push({ el: child, prevDisplay: child.style.display });
      child.style.setProperty("display", "none", "important");
    });

    if (activeBox) {
      if (activeBox.parentNode !== document.body) {
        document.body.appendChild(activeBox);
      }
      activeBox.classList.add("open");
      activeBox.style.setProperty("display", "block", "important");
    }

    window.scrollTo(0, 0);
    syncNavDiagState();
  }

  document.addEventListener(
    "click",
    function (e) {
      const target = e.target;
      if (!target || !target.closest) return;

      if (target.closest("#varaMenuBtn")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const dr = document.getElementById("varaDrawer");
        const isOpen = Boolean(dr && dr.classList.contains("open"));
        setMenuOpen(!isOpen);
        return;
      }

      if (target.closest("#varaDrawerClose") || target.id === "varaBackdrop") {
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
        "#vdMessages": "messages",
        "#vdClans": "clans",
        "#vdEdit": "edit"
      };

      const selectors = Object.keys(routeMap);
      for (let i = 0; i < selectors.length; i += 1) {
        const sel = selectors[i];
        if (target.closest(sel)) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          switchTab(routeMap[sel]);
          return;
        }
      }
    },
    true
  );

  function init() {
    injectHardHideCss();
    removeLegacyBackdrop();
    ensureAllTabScreens();
    hideAllTabScreens();
    syncNavDiagState();
  }

  injectHardHideCss();
  syncNavDiagState();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.addEventListener("load", syncNavDiagState);
  window.switchVaraSection = switchTab;
})();
