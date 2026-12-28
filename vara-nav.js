(() => {
  const TABS = [
    { btnId: "vdMyProf", secId: "pb", label: "Мой профиль" },
    { btnId: "vdFeed", secId: "varaFeedBox", label: "Лента новостей" },
    { btnId: "vdFriends", secId: "fb", label: "Люди и друзья" },
    { btnId: "vdClans", secId: "cb", label: "Кланы" }
  ];

  const KEEP = new Set([
    "top-banner",
    "varaDrawer",
    "varaDrawerBackdrop",
    "varaChatModal",
    "varaDiagBtn",
    "varaDiagBox"
  ]);

  const TAB_IDS = new Set(["pb", "varaFeedBox", "fb", "cb"]);

  function collectSiblings(secEl) {
    const list = [];
    let cur = secEl;
    while (cur && cur !== document.body) {
      const parent = cur.parentElement;
      if (!parent) break;
      Array.from(parent.children).forEach((sib) => {
        if (sib === cur) return;
        if (KEEP.has(sib.id)) return;
        if (sib.tagName === "SCRIPT" || sib.tagName === "STYLE") return;
        if (sib.querySelector("#top-banner, #varaDrawer, #varaChatModal, #varaDiagBtn")) return;
        list.push(sib);
      });
      cur = parent;
    }
    return list;
  }

  let hiddenByTab = [];

  function restoreAll() {
    hiddenByTab.forEach((el) => {
      el.hidden = false;
      el.style.display = "";
    });
    hiddenByTab = [];
  }

  function openTab(btnId) {
    restoreAll();

    if (btnId === "vdMyProf" || btnId === "vdEdit") {
      ["varaFeedBox", "fb", "cb"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.hidden = true;
          el.style.display = "none";
        }
      });
      const pb = document.getElementById("pb");
      if (pb) {
        pb.hidden = false;
        pb.style.display = "block";
      }
      if (btnId === "vdEdit") {
        const tog = document.getElementById("varaEditToggle");
        if (tog) {
          tog.click();
          tog.scrollIntoView({ behavior: "instant", block: "center" });
        }
      }
    } else {
      const tab = TABS.find((t) => t.btnId === btnId);
      const sec = tab && document.getElementById(tab.secId);
      if (sec) {
        TAB_IDS.forEach((id) => {
          if (id === tab.secId) return;
          const other = document.getElementById(id);
          if (other) {
            other.hidden = true;
            other.style.display = "none";
          }
        });
        sec.hidden = false;
        sec.style.display = "block";
        hiddenByTab = collectSiblings(sec);
        hiddenByTab.forEach((el) => {
          el.hidden = true;
          el.style.display = "none";
        });
      }
    }

    const drawer = document.getElementById("varaDrawer");
    const backdrop = document.getElementById("varaDrawerBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");

    window.__VARA_NAV_STATE = {
      active: btnId,
      items: TABS.map((t) => {
        const el = document.getElementById(t.secId);
        return {
          label: t.label,
          hasSection: !!el,
          visible: !!(el && getComputedStyle(el).display !== "none" && !el.hidden)
        };
      })
    };
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.__VARA_NAV_RESET = () => openTab("vdMyProf");

  window.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest && e.target.closest("#vdMyProf, #vdFeed, #vdFriends, #vdClans, #vdEdit");
    if (!btn) return;
    setTimeout(() => openTab(btn.id), 0);
  }, true);
})();
