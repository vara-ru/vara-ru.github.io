(() => {
  const TABS = [
    { btnId: "vdMyProf", secId: "pb", label: "Мой профиль" },
    { btnId: "vdFeed", secId: "varaFeedBox", label: "Лента новостей" },
    { btnId: "vdFriends", secId: "fb", label: "Люди и друзья" },
    { btnId: "vdClans", secId: "cb", label: "Кланы" }
  ];

  const PROTECTED_IDS = new Set([
    "top-banner",
    "varaDrawer",
    "varaDrawerBackdrop",
    "varaChatModal",
    "varaDiagBtn",
    "varaDiagBox",
    "varaFeedBox",
    "fb",
    "cb"
  ]);

  function findProfileBlocks() {
    const blocks = new Set();
    const pb = document.getElementById("pb");
    if (pb) blocks.add(pb);

    const markers = Array.from(document.querySelectorAll("h1, h2, h3, div, section"))
      .filter((el) => {
        if (el.children.length > 3) return false;
        const t = (el.textContent || "").trim();
        return t === ":: О себе ::" || t === ":: Витрина ::" || t === "Записи" || t === "Новая запись";
      });

    markers.forEach((m) => {
      let cur = m;
      let candidate = null;
      while (cur && cur !== document.body) {
        if (PROTECTED_IDS.has(cur.id)) break;
        const containsOtherTab =
          cur.querySelector("#fb, #cb, #varaFeedBox, #top-banner, #varaDrawer") !== null;
        if (containsOtherTab) break;
        candidate = cur;
        cur = cur.parentElement;
      }
      if (candidate) blocks.add(candidate);
    });

    const editTog = document.getElementById("varaEditToggle");
    if (editTog && !editTog.closest("#fb, #cb, #varaFeedBox")) {
      blocks.add(editTog);
    }

    return Array.from(blocks);
  }

  function editNode() {
    return document.getElementById("varaEditBox") || document.getElementById("varaEditToggle");
  }

  function isShown(el) {
    return !!(el && getComputedStyle(el).display !== "none" && !el.hidden);
  }

  function setVisible(el, on) {
    if (!el) return;
    el.hidden = !on;
    el.style.display = on ? "" : "none";
  }

  function syncDiag(activeId) {
    const items = TABS.map((t) => {
      const el = document.getElementById(t.secId);
      return { label: t.label, hasSection: !!el, visible: isShown(el) };
    });
    const ed = editNode();
    items.push({
      label: "Редактировать профиль",
      hasSection: !!ed,
      visible: !!(ed && ed.classList && ed.classList.contains("open"))
    });
    window.__VARA_NAV_STATE = { active: activeId || "", items };
  }

  function openOnly(btnId) {
    const showProfile = btnId === "vdMyProf" || btnId === "vdEdit";
    findProfileBlocks().forEach((el) => setVisible(el, showProfile));

    TABS.forEach((t) => {
      if (t.secId === "pb") return;
      const el = document.getElementById(t.secId);
      if (!el) return;
      const on = t.btnId === btnId;
      el.hidden = !on;
      el.style.display = on ? "block" : "none";
    });

    if (btnId === "vdEdit") {
      const tog = document.getElementById("varaEditToggle");
      if (tog) {
        tog.hidden = false;
        tog.style.display = "";
        tog.click();
        tog.scrollIntoView({ behavior: "instant", block: "center" });
      }
    }

    const drawer = document.getElementById("varaDrawer");
    const backdrop = document.getElementById("varaDrawerBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");

    syncDiag(btnId);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.__VARA_NAV_RESET = () => openOnly("vdMyProf");

  window.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest && e.target.closest("#vdMyProf, #vdFeed, #vdFriends, #vdClans, #vdEdit");
    if (!btn) return;
    setTimeout(() => openOnly(btn.id), 0);
  }, true);

  function init() {
    if (!document.body) return;
    syncDiag("");
  }

  new MutationObserver(init).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
