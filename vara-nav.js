(() => {
  const MAP = {
    vdFriends: { id: "fb", title: "Люди и друзья" },
    vdClans: { id: "cb", title: "Кланы" },
    vdFeed: { id: "varaFeedBox", title: "Лента новостей" }
  };
  let activeEl = null;
  let homeMark = null;
  let editOpened = false;

  function nativeEditBtn() {
    const byId = document.getElementById("vBottomEditBtn") || document.getElementById("varaEditToggle");
    if (byId) return byId;
    const list = document.querySelectorAll("button, a");
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (el.id === "vdEdit") continue;
      if (el.closest && el.closest("#varaDrawer, #varaTabStage")) continue;
      if ((el.textContent || "").trim() === "Редактировать профиль") return el;
    }
    return null;
  }

  function editFormBox() {
    const direct = document.getElementById("varaEditBox") || document.getElementById("varaEditRow");
    if (direct && direct.querySelectorAll("input, textarea").length > 0) return direct;
    const btns = document.querySelectorAll("button");
    for (let i = 0; i < btns.length; i++) {
      if (btns[i].id !== "bs" && (btns[i].textContent || "").indexOf("Сохранить") === -1) continue;
      let cur = btns[i].parentElement;
      let best = cur;
      while (cur && cur.parentElement && cur.parentElement !== document.body) {
        if ((cur.textContent || "").indexOf(":: О себе ::") !== -1) break;
        if (cur.querySelectorAll("input, textarea").length >= 2) best = cur;
        cur = cur.parentElement;
      }
      return best;
    }
    return direct;
  }

  function sync(name) {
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
  function hideProfileExtras() {
    const b = nativeEditBtn();
    if (b) { b.hidden = true; b.style.setProperty("display", "none", "important"); }
    if (!editOpened) {
      const f = editFormBox();
      if (f && f !== activeEl) { f.hidden = true; f.style.setProperty("display", "none", "important"); }
    }
    ["fb", "cb", "varaFeedBox"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el === activeEl) return;
      el.hidden = true;
      el.style.display = "none";
      if (el.classList) el.classList.remove("open");
    });
  }

  function clearDim() {
    const d = document.getElementById("varaDrawer");
    const bd = document.getElementById("varaDrawerBackdrop");
    if (d) { d.classList.remove("open"); d.style.transform = ""; }
    if (bd) {
      bd.classList.remove("open");
      bd.style.setProperty("display", "none", "important");
      bd.style.setProperty("pointer-events", "none", "important");
      bd.style.setProperty("opacity", "0", "important");
    }
    if (document.body) document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }

  function ensureStage() {
    let st = document.getElementById("varaTabStage");
    if (st) return st;
    st = document.createElement("div");
    st.id = "varaTabStage";
    st.style.cssText = "position:fixed;inset:0;z-index:9000;background:#0c0608;color:#efe5e8;overflow-y:auto;padding:12px;display:none;";
    const inner = document.createElement("div");
    inner.style.cssText = "max-width:920px;margin:0 auto;";
    const bar = document.createElement("div");
    bar.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 10px;margin-bottom:12px;background:#14090c;border:1px solid #3a1620;";
    const back = document.createElement("button");
    back.type = "button";
    back.textContent = "← Мой профиль";
    back.style.cssText = "background:#210d13;color:#efe5e8;border:1px solid #6b2434;padding:5px 10px;cursor:pointer;font:inherit;";
    back.onclick = restore;
    const ttl = document.createElement("strong");
    ttl.id = "varaTabStageTitle";
    ttl.style.cssText = "color:#ffccd5;font-size:14px;";
    const slot = document.createElement("div");
    slot.id = "varaTabStageSlot";
    bar.append(back, ttl);
    inner.append(bar, slot);
    st.appendChild(inner);
    document.body.appendChild(st);
    return st;
  }

  function restore() {
    if (window.__VARA_CLOSE_CHATS) window.__VARA_CLOSE_CHATS();
    if (activeEl && homeMark && homeMark.parentNode) {
      homeMark.parentNode.insertBefore(activeEl, homeMark);
      homeMark.parentNode.removeChild(homeMark);
      if (editOpened) { activeEl.hidden = true; activeEl.style.setProperty("display", "none", "important"); }
    }
    activeEl = null;
    homeMark = null;
    editOpened = false;
    const st = document.getElementById("varaTabStage");
    if (st) st.style.display = "none";
    clearDim();
    hideProfileExtras();
    sync("profile");
  }

  function mount(el, title, key) {
    if (!el) return;
    const st = ensureStage();
    homeMark = document.createComment("vara-home");
    el.parentNode.insertBefore(homeMark, el);
    el.hidden = false;
    el.style.setProperty("display", "block", "important");
    if (el.classList) el.classList.add("open");
    document.getElementById("varaTabStageSlot").appendChild(el);
    activeEl = el;
    document.getElementById("varaTabStageTitle").textContent = title;
    st.style.display = "block";
    sync(key);
  }

  window.__VARA_NAV_RESET = restore;
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === "varaDrawerBackdrop") { clearDim(); return; }
    if (t.closest && t.closest("#varaMenuBtn, [aria-controls='varaDrawer']")) {
      const bd = document.getElementById("varaDrawerBackdrop");
      if (bd) { bd.style.removeProperty("display"); bd.style.removeProperty("pointer-events"); bd.style.removeProperty("opacity"); }
      return;
    }
    const btn = t.closest && t.closest("button, a");
    if (!btn) return;
    const isEdit = btn.id === "vdEdit" || !!(btn.closest && btn.closest("#varaDrawer") && (btn.textContent || "").trim() === "Редактировать профиль");
    if (isEdit) {
      e.preventDefault();
      e.stopImmediatePropagation();
      restore();
      const nb = nativeEditBtn();
      if (nb) nb.click();
      setTimeout(() => { editOpened = true; mount(editFormBox(), "Редактировать профиль", "edit"); }, 60);
      return;
    }
    if (btn.id === "vdMyProf") { setTimeout(restore, 20); return; }
    const meta = MAP[btn.id];
    if (meta) {
      const el = document.getElementById(meta.id);
      if (el) setTimeout(() => { restore(); mount(el, meta.title, meta.id); }, 30);
    }
  }, true);

  sync("profile");
  new MutationObserver(hideProfileExtras).observe(document.documentElement, { childList: true, subtree: true });
})();
