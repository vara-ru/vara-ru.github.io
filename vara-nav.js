(() => {
  const MAP = {
    vdFriends: { id: "fb", title: "Люди и друзья" },
    vdClans: { id: "cb", title: "Кланы" },
    vdFeed: { id: "varaFeedBox", title: "Лента новостей" }
  };

  let activeEl = null;
  let homeMark = null;

  function updateNavState(activeName) {
    window.__VARA_NAV_STATE = {
      active: activeName || "profile",
      items: [
        { label: "Мой профиль", hasSection: !!document.getElementById("pb"), visible: !activeEl },
        { label: "Люди и друзья", hasSection: !!document.getElementById("fb"), visible: !!(activeEl && activeEl.id === "fb") },
        { label: "Кланы", hasSection: !!document.getElementById("cb"), visible: !!(activeEl && activeEl.id === "cb") },
        { label: "Лента новостей", hasSection: !!document.getElementById("varaFeedBox"), visible: !!(activeEl && activeEl.id === "varaFeedBox") },
        { label: "Редактировать профиль", hasSection: !!document.getElementById("varaEditToggle"), visible: false }
      ]
    };
  }

  function hideSectionsOnProfile() {
    ["fb", "cb", "varaFeedBox"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el === activeEl) return;
      el.hidden = true;
      el.style.display = "none";
      if (el.classList) el.classList.remove("open");
    });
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

  function closeDrawer() {
    const d = document.getElementById("varaDrawer");
    const b = document.getElementById("varaDrawerBackdrop");
    if (d) { d.classList.remove("open"); d.style.transform = ""; }
    if (b) { b.classList.remove("open"); b.style.display = "none"; b.style.pointerEvents = "none"; b.style.opacity = "0"; }
    if (document.body) document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }

  function restore() {
    if (activeEl && homeMark && homeMark.parentNode) {
      homeMark.parentNode.insertBefore(activeEl, homeMark);
      homeMark.parentNode.removeChild(homeMark);
    }
    activeEl = null;
    homeMark = null;
    const stage = document.getElementById("varaTabStage");
    if (stage) stage.style.display = "none";
    closeDrawer();
    hideSectionsOnProfile();
    updateNavState("profile");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openSection(btnId) {
    const meta = MAP[btnId];
    if (!meta) return;
    const el = document.getElementById(meta.id);
    if (!el) return;
    restore();
    closeDrawer();
    const stage = ensureStage();
    const slot = document.getElementById("varaTabStageSlot");
    const title = document.getElementById("varaTabStageTitle");
    homeMark = document.createComment("vara-home");
    el.parentNode.insertBefore(homeMark, el);
    el.hidden = false;
    el.style.display = "block";
    if (el.classList) el.classList.add("open");
    slot.appendChild(el);
    activeEl = el;
    title.textContent = meta.title;
    stage.style.display = "block";
    updateNavState(meta.id);
    stage.scrollTop = 0;
  }

  window.__VARA_NAV_RESET = restore;

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === "varaDrawerBackdrop") { closeDrawer(); return; }
    if (t.closest && t.closest("#varaMenuBtn, [aria-controls='varaDrawer']")) {
      const b = document.getElementById("varaDrawerBackdrop");
      if (b) { b.style.display = ""; b.style.pointerEvents = ""; b.style.opacity = ""; }
      return;
    }
    const btn = t.closest && t.closest("#vdMyProf, #vdEdit, #vdFriends, #vdClans, #vdFeed");
    if (!btn) return;
    if (btn.id === "vdMyProf" || btn.id === "vdEdit") {
      setTimeout(restore, 30);
    } else {
      setTimeout(() => openSection(btn.id), 40);
    }
  }, true);

  new MutationObserver(hideSectionsOnProfile).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hideSectionsOnProfile);
  } else {
    hideSectionsOnProfile();
    updateNavState("profile");
  }
  if (typeof updateNavState === "function") updateNavState("profile");
})();
