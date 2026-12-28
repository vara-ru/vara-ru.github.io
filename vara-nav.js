(() => {
  const LABELS = [
    "Мой профиль",
    "Лента новостей",
    "Люди и друзья",
    "Кланы",
    "Редактировать профиль"
  ];

  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();

  function getNavButtons() {
    const out = [];
    document.querySelectorAll("button, a").forEach((el) => {
      const t = norm(el.textContent);
      if (LABELS.includes(t) && !out.some((x) => x.label === t)) {
        out.push({ label: t, el });
      }
    });
    return out;
  }

  function findSection(label) {
    const needles = {
      "Мой профиль": [":: О себе ::", "В наушниках"],
      "Лента новостей": ["Лента новостей"],
      "Люди и друзья": ["Поиск по @логину", "Входящие заявки", "Друзья"],
      "Кланы": ["Кланы", "Клан"],
      "Редактировать профиль": ["Сохранить профиль", "Выбрать аватарку"]
    }[label] || [label];

    const nodes = Array.from(document.querySelectorAll("section, main > div, div"))
      .filter((el) => {
        if (el.id === "varaChatModal" || el.id === "varaDiagBox") return false;
        const txt = el.textContent || "";
        if (txt.length < 15 || txt.length > 15000) return false;
        if (LABELS.every((l) => txt.includes(l))) return false;
        return needles.some((n) => txt.includes(n));
      });

    nodes.sort((a, b) => (a.textContent || "").length - (b.textContent || "").length);
    return nodes[0] || null;
  }

  function mapTabs() {
    const items = getNavButtons();
    const mapped = items.map((item) => ({
      label: item.label,
      btn: item.el,
      sec: findSection(item.label)
    }));
    window.__VARA_NAV_STATE = {
      items: mapped.map((x) => ({
        label: x.label,
        hasSection: !!x.sec,
        visible: !!(x.sec && x.sec.style.display !== "none" && !x.sec.hidden)
      }))
    };
    return mapped;
  }

  function activate(targetLabel) {
    const mapped = mapTabs();
    const chosen = mapped.find((x) => x.label === targetLabel);
    if (!chosen || !chosen.sec) return;

    const used = new Set();
    mapped.forEach((x) => {
      if (!x.sec || used.has(x.sec)) return;
      used.add(x.sec);
      const on = x.sec === chosen.sec;
      x.sec.hidden = !on;
      x.sec.style.display = on ? "" : "none";
      x.btn.dataset.varaTabActive = on ? "1" : "0";
    });

    window.__VARA_NAV_STATE = {
      active: targetLabel,
      items: mapped.map((x) => ({
        label: x.label,
        hasSection: !!x.sec,
        visible: !!(x.sec && x.sec.style.display !== "none" && !x.sec.hidden)
      }))
    };
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.addEventListener("click", (e) => {
    const el = e.target && e.target.closest && e.target.closest("button, a");
    if (!el) return;
    const label = norm(el.textContent);
    if (!LABELS.includes(label)) return;
    setTimeout(() => activate(label), 30);
  }, true);

  function init() {
    if (!document.body) return;
    mapTabs();
  }

  new MutationObserver(init).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
