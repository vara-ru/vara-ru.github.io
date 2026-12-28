(() => {
  const TABS = [
    { btnId: "vdMyProf", secId: "pb", label: "Мой профиль" },
    { btnId: "vdFeed", secId: "varaFeedBox", label: "Лента новостей" },
    { btnId: "vdFriends", secId: "fb", label: "Люди и друзья" },
    { btnId: "vdClans", secId: "cb", label: "Кланы" },
    { btnId: "vdEdit", secId: "varaEditBox", label: "Редактировать профиль" }
  ];

  function syncDiag(activeId) {
    window.__VARA_NAV_STATE = {
      active: activeId || "",
      items: TABS.map((t) => {
        const el = document.getElementById(t.secId);
        const vis = !!(el && getComputedStyle(el).display !== "none" && !el.hidden);
        return { label: t.label, hasSection: !!el, visible: vis };
      })
    };
  }

  function openOnly(btnId) {
    const target = TABS.find((t) => t.btnId === btnId);
    if (!target) return;

    TABS.forEach((t) => {
      const el = document.getElementById(t.secId);
      if (!el) return;
      const on = t.btnId === target.btnId;
      el.hidden = !on;
      el.style.display = on ? "block" : "none";
      if (t.secId === "varaEditBox") {
        el.classList.toggle("open", on);
      }
    });

    const backdrop = document.getElementById("varaDrawerBackdrop");
    const drawer = document.getElementById("varaDrawer");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");

    syncDiag(target.btnId);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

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
