(function () {
  let activeTab = "profile";

  function trimHeavyStorage() {
    try {
      const keep = ["vara_active_build", "vara_avatar_url", "avatar_url"];
      Object.keys(localStorage).forEach((key) => {
        if (keep.includes(key) || /^sb-.*auth/i.test(key) || /session|token/i.test(key)) {
          return;
        }
        const val = localStorage.getItem(key) || "";
        if (val.length > 200000) {
          localStorage.removeItem(key);
        }
      });
    } catch (err) {
      // игнорируем ограничения доступа к хранилищу
    }
  }

  function injectCleanProfileCss() {
    if (document.getElementById("varaNavHardFixCss")) return;
    const style = document.createElement("style");
    style.id = "varaNavHardFixCss";
    style.textContent = [
      "#vBottomEditBtn,",
      "#varaEditToggle,",
      "#pb #bs,",
      "#pb [data-action=\"edit-profile\"] {",
      "  display: none !important;",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function hideButtonsInsideProfile() {
    const pb = document.getElementById("pb");
    if (!pb) return;
    pb.querySelectorAll("button, a").forEach((el) => {
      const label = (el.textContent || "").trim().toLowerCase();
      if (
        el.id === "vBottomEditBtn" ||
        el.id === "varaEditToggle" ||
        el.id === "bs" ||
        label === "изменить" ||
        label === "редактировать профиль"
      ) {
        el.remove();
      }
    });
  }

  function ensureEditBox() {
    let box = document.getElementById("varaEditBox");
    if (!box) {
      box = document.createElement("section");
      box.id = "varaEditBox";
      box.style.cssText = "display:none;max-width:920px;margin:12px auto;padding:12px;";
      const pb = document.getElementById("pb");
      if (pb && pb.parentNode) {
        pb.parentNode.insertBefore(box, pb.nextSibling);
      } else {
        document.body.appendChild(box);
      }
    }

    if (!box.dataset.ready) {
      box.dataset.ready = "1";
      const wrap = document.createElement("div");
      wrap.style.cssText = "background:#16090b;border:1px solid #471a20;border-radius:8px;padding:12px;color:#f1e6e7;";

      const title = document.createElement("div");
      title.style.cssText = "color:#d96b78;font-weight:700;margin-bottom:10px;";
      title.textContent = ":: Редактировать профиль ::";

      const slot = document.createElement("div");
      slot.id = "varaEditSlot";
      slot.style.cssText = "display:grid;gap:8px;";

      wrap.appendChild(title);
      wrap.appendChild(slot);
      box.appendChild(wrap);
    }

    const slot = document.getElementById("varaEditSlot");
    const legacyForm =
      document.getElementById("editForm") ||
      document.getElementById("profileEditForm") ||
      document.getElementById("varaEditForm");

    if (legacyForm && slot && legacyForm.parentNode !== slot) {
      legacyForm.style.display = "block";
      slot.appendChild(legacyForm);
    }

    return box;
  }

  function setVisible(id, show) {
    const el = document.getElementById(id);
    if (el) el.style.setProperty("display", show ? "block" : "none", "important");
  }

  function syncNavDiagState() {
    const hasSection = (id) => Boolean(document.getElementById(id));
    window.__VARA_NAV_STATE = {
      activeTab: activeTab,
      items: [
        { label: "Профиль", hasSection: hasSection("pb"), visible: activeTab === "profile" },
        { label: "Лента", hasSection: hasSection("varaFeedBox") || hasSection("fb"), visible: activeTab === "feed" },
        { label: "Кланы", hasSection: hasSection("cb"), visible: activeTab === "clans" },
        { label: "Редактировать", hasSection: hasSection("varaEditBox"), visible: activeTab === "edit" }
      ]
    };
  }

  function switchTab(target) {
    activeTab = target || "profile";
    const drawer = document.getElementById("varaDrawer");
    const backdrop = document.getElementById("varaDrawerBackdrop");
    if (drawer) drawer.style.display = "none";
    if (backdrop) backdrop.style.display = "none";

    ensureDrawerBackdrop();
    ensureEditBox();
    setVisible("pb", activeTab === "profile");
    setVisible("varaFeedBox", activeTab === "feed");
    setVisible("fb", activeTab === "feed");
    setVisible("cb", activeTab === "clans");
    setVisible("varaEditBox", activeTab === "edit");

    const chatBox =
      document.getElementById("varaChatBox") ||
      document.getElementById("chatBox");
    if (chatBox) {
      chatBox.style.setProperty("display", activeTab === "messages" ? "block" : "none", "important");
    }

    hideButtonsInsideProfile();
    syncDrawerLayer();
    syncNavDiagState();
  }

  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest("button, a");
      if (!btn) return;

      const id = btn.id || "";
      const text = (btn.textContent || "").trim().toLowerCase();

      if (id === "vdEdit" || (btn.closest("#varaDrawer") && text === "редактировать профиль")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("edit");
        return;
      }

      if (id === "vdFeed") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("feed");
        return;
      }

      if (id === "vdMessages") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("messages");
        return;
      }

      if (id === "vdClans" || id === "bcl") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("clans");
        return;
      }

      if (btn.closest("#varaDrawer") && text === "мой профиль") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        switchTab("profile");
      }
    },
    true
  );

  function ensureDrawerBackdrop() {
    let bd = document.getElementById("varaDrawerBackdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "varaDrawerBackdrop";
      bd.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:999;display:none;";
      bd.onclick = function () {
        const dr = document.getElementById("varaDrawer");
        if (dr) dr.style.display = "none";
        bd.style.display = "none";
      };
      document.body.appendChild(bd);
    }
    return bd;
  }

  function syncDrawerLayer() {
    const dr = document.getElementById("varaDrawer");
    const bd = document.getElementById("varaDrawerBackdrop");
    if (!dr) return;
    dr.style.setProperty("z-index", "1000", "important");
    if (getComputedStyle(dr).position === "static") {
      dr.style.setProperty("position", "fixed", "important");
      dr.style.setProperty("top", "0", "important");
      dr.style.setProperty("left", "0", "important");
      dr.style.setProperty("bottom", "0", "important");
    }
    if (bd) {
      const isOpen = getComputedStyle(dr).display !== "none";
      bd.style.display = isOpen ? "block" : "none";
    }
  }

  function start() {
    trimHeavyStorage();
    injectCleanProfileCss();
    ensureEditBox();
    hideButtonsInsideProfile();
    syncNavDiagState();

    const observer = new MutationObserver(function () { hideButtonsInsideProfile(); syncDrawerLayer(); });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] });
  }

  syncNavDiagState();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

  window.addEventListener("load", syncNavDiagState);
  window.switchVaraSection = switchTab;
})();
