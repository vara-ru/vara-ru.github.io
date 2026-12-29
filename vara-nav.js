(function () {
  let activeTab = "profile";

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

  function ensureEditBox() {
    let box = document.getElementById("varaEditBox");
    if (!box) {
      box = document.createElement("section");
      box.id = "varaEditBox";
      box.style.cssText = "display:none;max-width:1040px;margin:12px auto;padding:14px;border:1px solid #4a1c1c;background:#140608;border-radius:6px;";
      const anchor = document.getElementById("varaFeedBox") || document.getElementById("varaRetroCard");
      if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(box, anchor.nextSibling);
      } else {
        document.body.appendChild(box);
      }
    }
    return box;
  }

  function syncNavDiagState() {
    const has = (id) => Boolean(document.getElementById(id));
    window.__VARA_NAV_STATE = {
      activeTab: activeTab,
      items: [
        { label: "Профиль", hasSection: has("varaRetroCard") || has("pb"), visible: activeTab === "profile" },
        { label: "Лента", hasSection: has("varaFeedBox"), visible: activeTab === "feed" },
        { label: "Кланы", hasSection: has("cb"), visible: activeTab === "clans" },
        { label: "Редактировать", hasSection: has("varaEditBox"), visible: activeTab === "edit" }
      ]
    };
  }

  function switchTab(target) {
    activeTab = target || "profile";
    setMenuOpen(false);

    const card = document.getElementById("varaRetroCard");
    if (card) card.style.display = activeTab === "profile" ? "" : "none";

    const feed = document.getElementById("varaFeedBox");
    if (feed) {
      feed.classList.toggle("open", activeTab === "feed");
      feed.style.display = activeTab === "feed" ? "block" : "none";
    }

    const edit = ensureEditBox();
    edit.style.display = activeTab === "edit" ? "block" : "none";

    const clans = document.getElementById("cb");
    if (clans) clans.style.display = activeTab === "clans" ? "block" : "none";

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

      if (target.closest("#vdMyProf")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("profile");
        return;
      }

      if (target.closest("#vdFeed")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("feed");
        return;
      }

      if (target.closest("#vdEdit")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("edit");
        return;
      }

      if (target.closest("#vdClans")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("clans");
      }
    },
    true
  );

  function init() {
    injectHardHideCss();
    removeLegacyBackdrop();
    ensureEditBox();
    syncNavDiagState();
  }

  injectHardHideCss();
  syncNavDiagState();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.switchVaraSection = switchTab;
})();
