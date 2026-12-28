(() => {
  const MAP = {
    vdFriends: { id: "fb", title: "Люди и друзья" },
    vdClans: { id: "cb", title: "Кланы" },
    vdFeed: { id: "varaFeedBox", title: "Лента новостей" }
  };

  let activeEl = null;
  let homeMark = null;
  let editOpened = false;

  function getProfileEditBtn() {
    const byId = getProfileEditBtn();
    if (byId) return byId;
    return Array.from(document.querySelectorAll("button, a")).find((el) => {
      if (el.id === "vdEdit" || (el.closest && el.closest("#varaDrawer, #varaTabStage"))) return false;
      return (el.textContent || "").trim() === "Редактировать профиль";
    }) || null;
  }

  function findEditBox() {
    const saveBtn = Array.from(document.querySelectorAll("button"))
      .find((b) => (b.textContent || "").includes("Сохранить профиль"));
    if (saveBtn) {
      let cur = saveBtn.parentElement;
      let best = cur;
      while (cur && cur.parentElement && cur.parentElement !== document.body) {
        if ((cur.textContent || "").includes(":: О себе ::")) break;
        if (cur.querySelectorAll("input, textarea").length >= 2) best = cur;
        cur = cur.parentElement;
      }
      if (best) return best;
    }
    return document.getElementById("varaEditBox") || document.getElementById("varaEditRow");
  }
    }
    return direct;
  }

  function hideSections() {
    const tog = getProfileEditBtn();
    if (tog) {
      tog.hidden = true;
      tog.style.setProperty("display", "none", "important");
    }
    if (!editOpened) {
      const box = findEditBox();
      if (box && box !== activeEl) {
        box.hidden = true;
        box.style.display = "none";
      }
    }
    ["fb", "cb", "varaFeedBox"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el === activeEl) return;
      el.hidden = true;
      el.style.display = "none";
      if (el.classList) el.classList.remove("open");
    });
  }

  function syncState(name) {
    window.__VARA_NAV_STATE = {
      active: name || "profile",
      items: [
        { label: "Мой профиль", hasSection: true, visible: !activeEl && !editOpened },
        { label: "Люди и друзья", hasSection: true, visible: !!(activeEl && activeEl.id === "fb") },
        { label: "Кланы", hasSection: true, visible: !!(activeEl && activeEl.id === "cb") },
        { label: "Лента новостей", hasSection: true, visible: !!(activeEl && activeEl.id === "varaFeedBox") },
        { label: "Редактировать профиль", hasSection: true, visible: editOpened }
      ]
    };
  }

  function ensureStage() {
    let stage = document.getElementById("varaTabStage");
    if (stage) return stage;
    stage = document.createElement("div");
    stage.id = "varaTabStage";
    stage.style.cssText = "position:fixed;inset:0;z-index:9000;background:#0c0608;color:#efe5e8;overflow-y:auto;padding:12px;display:none;";
    const inner = document.createElement("div");
    inner.style.cssText = "max-width:920px;margin:0 auto;";
    const bar = document.createElement("div");
    bar.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;margin-bottom:12px;background:#14090c;border:1px solid #3a1620;";
    const back = document.createElement("button");
    back.type = "button";
    back.textContent = "← Мой профиль";
    back.style.cssText = "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:5px 10px;cursor:pointer;font:inherit;";
    back.onclick = restore;
    const title = document.createElement("strong");
    title.id = "varaTabStageTitle";
    title.style.cssText = "color:#ffccd5;font-size:14px;";
    const slot = document.createElement("div");
    slot.id = "varaTabStageSlot";
    bar.append(back, title);
    inner.append(bar, slot);
    stage.appendChild(inner);
    document.body.appendChild(stage);
    return stage;
  }

  function clearBackdrop() {
    const d = document.getElementById("varaDrawer");
    const b = document.getElementById("varaDrawerBackdrop");
    if (d) { d.classList.remove("open"); d.style.transform = ""; }
    if (b) {
      b.classList.remove("open");
      b.style.setProperty("display", "none", "important");
      b.style.setProperty("pointer-events", "none", "important");
      b.style.setProperty("opacity", "0", "important");
    }
    if (document.body) {
      document.body.classList.remove("drawer-open", "menu-open", "no-scroll");
      document.body.style.overflow = "";
    }
    document.documentElement.style.overflow = "";
    document.querySelectorAll("[class*=backdrop], [id*=Backdrop]").forEach((el) => {
      el.classList.remove("open", "show", "active");
      el.style.setProperty("display", "none", "important");
    });
  }

  function restore() {
    if (window.__VARA_CLOSE_CHATS) window.__VARA_CLOSE_CHATS();
    if (activeEl && homeMark && homeMark.parentNode) {
      homeMark.parentNode.insertBefore(activeEl, homeMark);
      homeMark.parentNode.removeChild(homeMark);
      if (editOpened) {
        activeEl.hidden = true;
        activeEl.style.display = "none";
      }
    }
    activeEl = null;
    homeMark = null;
    editOpened = false;
    const stage = document.getElementById("varaTabStage");
    if (stage) stage.style.display = "none";
    clearBackdrop();
    hideSections();
    syncState("profile");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function mount(el, titleText, key) {
    if (!el) return;
    const stage = ensureStage();
    homeMark = document.createComment("vara-home");
    el.parentNode.insertBefore(homeMark, el);
    el.hidden = false;
    el.style.display = "block";
    if (el.classList) el.classList.add("open");
    document.getElementById("varaTabStageSlot").appendChild(el);
    activeEl = el;
    document.getElementById("varaTabStageTitle").textContent = titleText;
    stage.style.display = "block";
    stage.scrollTop = 0;
    syncState(key);
  }

  window.__VARA_NAV_RESET = restore;

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === "varaDrawerBackdrop") { clearBackdrop(); return; }
    if (t.closest && t.closest("#varaMenuBtn, [aria-controls='varaDrawer']")) {
      const b = document.getElementById("varaDrawerBackdrop");
      if (b) {
        b.style.removeProperty("display");
        b.style.removeProperty("pointer-events");
        b.style.removeProperty("opacity");
      }
      return;
    }
    const btn = t.closest && t.closest("#vdMyProf, #vdEdit, #vdFriends, #vdClans, #vdFeed");
    if (!btn) return;
    if (btn.id === "vdMyProf") {
      setTimeout(restore, 20);
    } else if (btn.id === "vdEdit") {
      e.preventDefault();
      e.stopImmediatePropagation();
      restore();
      const tog = getProfileEditBtn();
      if (tog) tog.click();
      setTimeout(() => {
        const box = findEditBox();
        editOpened = true;
        if (box) {
          box.hidden = false;
          box.style.setProperty("display", "block", "important");
        }
        mount(box, "Редактировать профиль", "edit");
      }, 80);
    } else {
      const meta = MAP[btn.id];
      const el = meta && document.getElementById(meta.id);
      if (el) setTimeout(() => { restore(); mount(el, meta.title, meta.id); }, 30);
    }
  }, true);

  new MutationObserver(hideSections).observe(document.documentElement, { childList: true, subtree: true });
  hideSections();
  syncState("profile");
})();
