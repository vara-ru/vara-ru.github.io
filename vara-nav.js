(() => {
  const TABS = [
    { btnId: "vdMyProf", secId: "pb", label: "Мой профиль" },
    { btnId: "vdFeed", secId: "varaFeedBox", label: "Лента новостей" },
    { btnId: "vdFriends", secId: "fb", label: "Люди и друзья" },
    { btnId: "vdClans", secId: "cb", label: "Кланы" }
  ];

  function editNode() {
    return document.getElementById("varaEditBox") || document.getElementById("varaEditToggle");
  }

  function isShown(el) {
    return !!(el && getComputedStyle(el).display !== "none" && !el.hidden);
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
    if (btnId === "vdEdit") {
      TABS.forEach((t) => {
        const el = document.getElementById(t.secId);
        if (!el) return;
        const on = t.secId === "pb";
        el.hidden = !on;
        el.style.display = on ? "block" : "none";
      });
      const tog = document.getElementById("varaEditToggle");
      if (tog) {
        tog.click();
        tog.scrollIntoView({ behavior: "instant", block: "center" });
      }
      syncDiag("vdEdit");
      return;
    }

    TABS.forEach((t) => {
      const el = document.getElementById(t.secId);
      if (!el) return;
      const on = t.btnId === btnId;
      el.hidden = !on;
      el.style.display = on ? "block" : "none";
    });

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
