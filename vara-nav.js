(function () {
  let activeTab = "profile";
  const movedOrigin = new Map();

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
      stage.style.display = "none";
      const top = document.getElementById("varaTopBar");
      if (top && top.parentNode) {
        top.parentNode.insertBefore(stage, top.nextSibling);
      } else {
        document.body.appendChild(stage);
      }
    }
    return stage;
  }

  function restoreMovedNodes() {
    movedOrigin.forEach(function (info, el) {
      if (info.parent) {
        if (info.next && info.next.parentNode === info.parent) {
          info.parent.insertBefore(el, info.next);
        } else {
          info.parent.appendChild(el);
        }
      }
      el.style.display = info.prevDisplay;
    });
    movedOrigin.clear();
  }

  function moveIntoStage(el) {
    if (!el) return;
    if (!movedOrigin.has(el)) {
      movedOrigin.set(el, {
        parent: el.parentNode,
        next: el.nextSibling,
        prevDisplay: el.style.display
      });
    }
    el.style.setProperty("display", "block", "important");
    el.classList.add("open");
    getStage().appendChild(el);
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

  function findTargetNode(tab) {
    if (tab === "feed") return document.getElementById("varaFeedBox");
    if (tab === "friends") return document.getElementById("fb");
    if (tab === "clans") return document.getElementById("cb");
    if (tab === "edit") {
      return (
        document.getElementById("varaEditBox") ||
        document.getElementById("editForm") ||
        document.getElementById("profileEditForm")
      );
    }
    return null;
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

  function switchTab(target) {
    activeTab = target || "profile";
    setMenuOpen(false);
    restoreMovedNodes();

    const stage = getStage();
    stage.innerHTML = "";

    if (activeTab === "messages") {
      stage.style.display = "none";
      setProfileBodyHidden(false);
      syncNavDiagState();
      return;
    }

    if (activeTab === "profile") {
      stage.style.display = "none";
      setProfileBodyHidden(false);
      window.scrollTo(0, 0);
      syncNavDiagState();
      return;
    }

    setProfileBodyHidden(true);
    stage.style.display = "block";
    const node = findTargetNode(activeTab);
    if (node) {
      moveIntoStage(node);
    }
    window.scrollTo(0, 0);
    syncNavDiagState();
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

      if (t.closest("#vdMyProf")) {
        setTimeout(function () { switchTab("profile"); }, 0);
      } else if (t.closest("#vdFeed")) {
        setTimeout(function () { switchTab("feed"); }, 0);
      } else if (t.closest("#vdFriends")) {
        setTimeout(function () { switchTab("friends"); }, 0);
      } else if (t.closest("#vdClans")) {
        setTimeout(function () { switchTab("clans"); }, 0);
      } else if (t.closest("#vdEdit")) {
        setTimeout(function () { switchTab("edit"); }, 0);
      } else if (t.closest("#vdMessages")) {
        setTimeout(function () { switchTab("messages"); }, 0);
      }
    },
    true
  );

  injectCleanCss();
  syncNavDiagState();
  window.addEventListener("load", syncNavDiagState);
  window.switchVaraSection = switchTab;
})();
